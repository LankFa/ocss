/**
 * OCSS 2.0 - 健康监控模块
 * 
 * 通用化系统健康检查
 * 
 * 版本: 2.0.0
 */

const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const fs = require('fs');

class HealthChecker {
  constructor(config = {}) {
    this.config = {
      openclawPath: config.openclawPath || '/home/far/.openclaw',
      checkServices: config.checkServices !== false,
      checkResources: config.checkResources !== false,
      checkDisk: config.checkDisk !== false
    };
    
    this.checks = [];
  }
  
  /**
   * 运行所有健康检查
   */
  async runAllChecks() {
    console.log('💚 Running Health Checks...\n');
    
    await this.checkGatewayService();
    await this.checkMemory();
    await this.checkDisk();
    await this.checkCPU();
    await this.checkProcesses();
    await this.checkNodeStatus();
    
    return this.getResults();
  }
  
  /**
   * 检查 Gateway 服务状态
   */
  async checkGatewayService() {
    const checkId = 'HLT-GATEWAY';
    
    try {
      // 检查进程是否存在
      const ps = execSync('ps aux | grep openclaw-gateway | grep -v grep', { 
        encoding: 'utf8', 
        timeout: 5000 
      });
      
      const isRunning = ps.includes('openclaw-gateway');
      
      this.checks.push({
        id: checkId,
        name: 'Gateway Service',
        passed: isRunning,
        severity: isRunning ? 'info' : 'critical',
        message: isRunning ? 'Gateway is running' : 'Gateway is not running',
        value: isRunning ? 'running' : 'stopped'
      });
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Gateway Service',
        passed: false,
        severity: 'critical',
        message: 'Unable to check gateway status'
      });
    }
  }
  
  /**
   * 检查内存使用
   */
  async checkMemory() {
    const checkId = 'HLT-MEMORY';
    
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const percentUsed = Math.round((usedMem / totalMem) * 100);
    
    const passed = percentUsed < 85;
    
    this.checks.push({
      id: checkId,
      name: 'Memory Usage',
      passed,
      severity: percentUsed >= 90 ? 'critical' : percentUsed >= 85 ? 'warning' : 'info',
      message: `${percentUsed}% memory used`,
      value: {
        total_gb: Math.round(totalMem / 1024 / 1024 / 1024 * 100) / 100,
        used_gb: Math.round(usedMem / 1024 / 1024 / 1024 * 100) / 100,
        percent: percentUsed
      }
    });
  }
  
  /**
   * 检查磁盘空间
   */
  async checkDisk() {
    const checkId = 'HLT-DISK';
    
    try {
      const output = execSync('df -h / | tail -1', { encoding: 'utf8' });
      const parts = output.trim().split(/\s+/);
      
      const usedPercent = parseInt(parts[4]);
      const passed = usedPercent < 80;
      
      this.checks.push({
        id: checkId,
        name: 'Disk Space',
        passed,
        severity: usedPercent >= 90 ? 'critical' : usedPercent >= 80 ? 'warning' : 'info',
        message: `${usedPercent}% disk used`,
        value: `${parts[1]} used / ${parts[1]} total`
      });
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Disk Space',
        passed: true,
        severity: 'info',
        message: 'Unable to check disk usage'
      });
    }
  }
  
  /**
   * 检查 CPU 负载
   */
  async checkCPU() {
    const checkId = 'HLT-CPU';
    
    const loadAvg = os.loadavg();
    const cpuCount = os.cpus().length;
    const loadPercent = Math.round((loadAvg[0] / cpuCount) * 100);
    
    const passed = loadPercent < 80;
    
    this.checks.push({
      id: checkId,
      name: 'CPU Load',
      passed,
      severity: loadPercent >= 90 ? 'critical' : loadPercent >= 80 ? 'warning' : 'info',
      message: `${loadPercent}% load (1 min avg)`,
      value: {
        load: loadAvg,
        cpu_count: cpuCount,
        percent: loadPercent
      }
    });
  }
  
  /**
   * 检查关键进程
   */
  async checkProcesses() {
    const checkId = 'HLT-PROCESSES';
    
    const critical = ['node', 'gateway'];
    const running = [];
    const missing = [];
    
    try {
      const ps = execSync('ps aux 2>/dev/null', { encoding: 'utf8', timeout: 5000 });
      
      for (const proc of critical) {
        if (ps.includes(proc)) {
          running.push(proc);
        } else {
          missing.push(proc);
        }
      }
      
      this.checks.push({
        id: checkId,
        name: 'Critical Processes',
        passed: missing.length === 0,
        severity: missing.length > 0 ? 'warning' : 'info',
        message: missing.length === 0 
          ? `All critical processes running: ${running.join(', ')}`
          : `Missing processes: ${missing.join(', ')}`,
        value: { running, missing }
      });
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Critical Processes',
        passed: true,
        severity: 'info',
        message: 'Unable to check processes'
      });
    }
  }
  
  /**
   * 检查 Node 连接状态
   */
  async checkNodeStatus() {
    const checkId = 'HLT-NODE';
    
    const nodePath = path.join(this.config.openclawPath, 'data', 'node.json');
    
    try {
      if (fs.existsSync(nodePath)) {
        const nodeData = JSON.parse(fs.readFileSync(nodePath, 'utf8'));
        
        this.checks.push({
          id: checkId,
          name: 'Node Connection',
          passed: !!nodeData.deviceId || !!nodeData.paired,
          severity: 'info',
          message: nodeData.deviceId ? 'Node is paired' : 'Node not paired',
          value: nodeData.deviceId || 'unpaired'
        });
      } else {
        this.checks.push({
          id: checkId,
          name: 'Node Connection',
          passed: true,
          severity: 'info',
          message: 'No node data found'
        });
      }
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Node Connection',
        passed: true,
        severity: 'info',
        message: 'Unable to check node status'
      });
    }
  }
  
  /**
   * 获取检查结果
   */
  getResults() {
    const passed = this.checks.filter(c => c.passed).length;
    const total = this.checks.length;
    const score = Math.round((passed / total) * 100);
    
    return {
      score,
      passed,
      total,
      checks: this.checks,
      critical_issues: this.checks.filter(c => c.severity === 'critical' && !c.passed).length,
      warnings: this.checks.filter(c => c.severity === 'warning' && !c.passed).length
    };
  }
}

module.exports = { HealthChecker };
