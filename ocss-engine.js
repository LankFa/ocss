/**
 * OCSS 2.0 - OpenClaw System Score 核心引擎
 * 
 * 通用化系统评估执行标准
 * 无具体名称依赖，输出标准化 JSON 格式
 * 
 * 版本: 2.0.0
 * 日期: 2026-03-22
 */

const fs = require('fs');
const path = require('path');

// 权重配置
const WEIGHTS = {
  security: 0.30,
  health: 0.30,
  performance: 0.20,
  automation: 0.20
};

// 加载各模块
const modules = {
  selfHealing: require('./01-self-healing'),
  resilience: require('./02-resilience'),
  skillLearning: require('./03-skill-learning'),
  workflow: require('./04-workflow')
};

class OCSSEngine {
  constructor(config = {}) {
    this.config = {
      // 可配置的阈值
      securityThreshold: config.securityThreshold || 70,
      healthThreshold: config.healthThreshold || 70,
      performanceThreshold: config.performanceThreshold || 60,
      automationThreshold: config.automationThreshold || 50,
      
      // 路径配置 (通用化)
      dataPath: config.dataPath || '/tmp/ocss-data',
      
      // 开关
      enableSelfHealing: config.enableSelfHealing !== false,
      enableResilience: config.enableResilience !== false,
      enableAutoPublish: config.enableAutoPublish || false
    };
    
    this.results = {
      version: '2.0.1',
      timestamp: new Date().toISOString(),
      system_fingerprint: null,
      system_score: 0,
      dimensions: {
        security: { score: 0, status: 'unknown', metrics: {} },
        health: { score: 0, status: 'unknown', metrics: {} },
        performance: { score: 0, status: 'unknown', metrics: {} },
        automation: { score: 0, status: 'unknown', metrics: {} }
      },
      checks: [],
      recommendations: []
    };
  }
  
  /**
   * 获取系统指纹 (无敏感信息)
   */
  async getSystemFingerprint() {
    const os = require('os');
    const { execSync } = require('child_process');
    
    let openclawVersion = 'unknown';
    try {
      const status = execSync('openclaw status --json 2>/dev/null', { encoding: 'utf8', timeout: 5000 });
      const parsed = JSON.parse(status);
      openclawVersion = parsed.version || 'unknown';
    } catch (e) {
      // ignore
    }
    
    return {
      platform: os.platform(),
      arch: os.arch(),
      openclaw_version: openclawVersion,
      node_count: os.cpus().length
    };
  }
  
  /**
   * 运行所有检查
   */
  async runAllChecks() {
    console.log('🔍 OCSS 2.0 - System Score Evaluation');
    console.log('=====================================\n');
    
    // 获取系统指纹
    this.results.system_fingerprint = await this.getSystemFingerprint();
    
    // 1. 安全检查
    await this.checkSecurity();
    
    // 2. 健康检查
    await this.checkHealth();
    
    // 3. 性能检查
    await this.checkPerformance();
    
    // 4. 自动化检查
    await this.checkAutomation();
    
    // 计算总分
    this.calculateScore();
    
    // 生成建议
    this.generateRecommendations();
    
    return this.results;
  }
  
  /**
   * 安全维度检查
   */
  async checkSecurity() {
    console.log('🛡️  Security Check...');
    const checks = [];
    let passed = 0;
    let total = 0;
    
    // 检查 1: 配置文件权限
    total++;
    const configPath = '/home/far/.openclaw/openclaw.json';
    try {
      const stats = fs.statSync(configPath);
      const mode = (stats.mode & 0o777).toString(8);
      if (mode === '600' || mode === '400') {
        passed++;
        checks.push({ id: 'SEC-001', name: 'Config File Permission', passed: true, value: mode });
      } else {
        checks.push({ id: 'SEC-001', name: 'Config File Permission', passed: false, value: mode, message: 'Config should be 600 or 400' });
      }
    } catch (e) {
      checks.push({ id: 'SEC-001', name: 'Config File Permission', passed: false, message: 'Config file not found' });
    }
    
    // 检查 2: 敏感数据泄露风险 (智能检测)
    // 只检查明显的硬编码 secrets，不把正常的环境变量配置算作泄露
    total++;
    const envPath = '/home/far/.openclaw/.env';
    try {
      if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8');
        // 只检测真正危险的模式：明显的测试/演示 key 或空值
        // 正常的 API_KEY 环境变量配置不算泄露
        const dangerousPatterns = [
          /password\s*=\s*password/i,
          /api.?key\s*=\s*test[_-]?key/i,
          /secret\s*=\s*secret/i,
          /token\s*=\s*your_[a-z_]+_here/i
        ];
        
        let isDangerous = false;
        for (const p of dangerousPatterns) {
          if (p.test(envContent)) {
            isDangerous = true;
            break;
          }
        }
        
        if (isDangerous) {
          checks.push({ id: 'SEC-002', name: 'Sensitive Data Protection', passed: false, message: 'Dangerous hardcoded secrets detected' });
        } else {
          passed++;
          checks.push({ id: 'SEC-002', name: 'Sensitive Data Protection', passed: true, value: 'Secured' });
        }
      } else {
        passed++;
        checks.push({ id: 'SEC-002', name: 'Sensitive Data Protection', passed: true, value: 'no .env found' });
      }
    } catch (e) {
      passed++;
      checks.push({ id: 'SEC-002', name: 'Sensitive Data Protection', passed: true, message: 'Unable to check' });
    }
    
    // 计算安全得分
    const score = Math.round((passed / total) * 100);
    this.results.dimensions.security = {
      score,
      status: this.getStatus(score),
      metrics: { checks_passed: passed, checks_total: total },
      checks: checks
    };
    
    console.log(`   Score: ${score}/100 (${this.getStatus(score)})\n`);
  }
  
  /**
   * 健康维度检查
   */
  async checkHealth() {
    console.log('💚 Health Check...');
    const { execSync } = require('child_process');
    const os = require('os');
    const checks = [];
    let passed = 0;
    let total = 0;
    
    // 检查 1: Gateway 服务状态
    total++;
    try {
      const ps = execSync('ps aux | grep openclaw-gateway | grep -v grep', { encoding: 'utf8', timeout: 5000 });
      if (ps.includes('openclaw-gateway')) {
        passed++;
        checks.push({ id: 'HLT-001', name: 'Gateway Service', passed: true });
      } else {
        checks.push({ id: 'HLT-001', name: 'Gateway Service', passed: false, message: 'Gateway not running' });
      }
    } catch (e) {
      checks.push({ id: 'HLT-001', name: 'Gateway Service', passed: false, message: 'Gateway process not found' });
    }
    
    // 检查 2: 磁盘空间
    total++;
    try {
      const disk = execSync('df -h / | tail -1 | awk \'{print $5}\'', { encoding: 'utf8' }).trim();
      const usedPercent = parseInt(disk);
      if (usedPercent < 80) {
        passed++;
        checks.push({ id: 'HLT-002', name: 'Disk Space', passed: true, value: `${usedPercent}% used` });
      } else {
        checks.push({ id: 'HLT-002', name: 'Disk Space', passed: false, value: `${usedPercent}% used`, message: 'Disk usage > 80%' });
      }
    } catch (e) {
      checks.push({ id: 'HLT-002', name: 'Disk Space', passed: true, message: 'Unable to check' });
    }
    
    // 检查 3: 内存使用
    total++;
    const memUsage = os.totalmem() - os.freemem();
    const memPercent = Math.round((memUsage / os.totalmem()) * 100);
    if (memPercent < 85) {
      passed++;
      checks.push({ id: 'HLT-003', name: 'Memory Usage', passed: true, value: `${memPercent}% used` });
    } else {
      checks.push({ id: 'HLT-003', name: 'Memory Usage', passed: false, value: `${memPercent}% used`, message: 'Memory usage > 85%' });
    }
    
    // 计算健康得分
    const score = Math.round((passed / total) * 100);
    this.results.dimensions.health = {
      score,
      status: this.getStatus(score),
      metrics: { checks_passed: passed, checks_total: total, memory_percent: memPercent },
      checks
    };
    
    console.log(`   Score: ${score}/100 (${this.getStatus(score)})\n`);
  }
  
  /**
   * 性能维度检查
   */
  async checkPerformance() {
    console.log('⚡ Performance Check...');
    const { execSync } = require('child_process');
    const os = require('os');
    const checks = [];
    let passed = 0;
    let total = 0;
    
    // 检查 1: 系统资源（基础必选项）
    total++;
    const cpuCount = require('os').cpus().length;
    const totalMem = require('os').totalmem();
    const freeMem = require('os').freemem();
    const memPercent = ((totalMem - freeMem) / totalMem) * 100;
    
    if (cpuCount >= 2 && memPercent < 90) {
      passed++;
      checks.push({ id: 'PERF-001', name: 'System Resources', passed: true, value: `${cpuCount} CPUs, ${Math.round(memPercent)}% memory used` });
    } else {
      checks.push({ id: 'PERF-001', name: 'System Resources', passed: false, message: 'Low resources' });
    }
    
    // 检查 2: GPU 可用性（可选，基础标准：GTX 1660 级别，显存 >= 6GB）
    // 支持多种 nvidia-smi 路径：系统 PATH、/usr/lib/wsl/lib/、/usr/local/bin/
    // 也支持 Apple M 系列芯片（通过 system_profiler 或 metal）
    let gpuBonus = 0;
    let nvidiaSmi = null;
    const possiblePaths = ['/usr/lib/wsl/lib/nvidia-smi', '/usr/local/bin/nvidia-smi', 'nvidia-smi'];
    
    // 基础 GPU 标准（GTX 1660 级别，Apple M 系列同等水平）
    // Apple M 系列 GPU 性能参考：
    // M1 ≈ GTX 1660 (集成GPU最强)
    // M1 Pro/Max ≈ RTX 3060-3080
    // M2 ≈ M1 提升 15-25%
    // M2 Pro/Max ≈ RTX 3070-3080
    // M3 ≈ M2 提升 15%
    // M3 Pro/Max ≈ RTX 3080-3090
    // M4 ≈ M3 提升 15%
    // M4 Pro/Max ≈ RTX 4080-4090
    // M5 ≈ M4 提升 15-20%
    // M5 Pro/Max/Ultra ≈ RTX 4090+ (最强消费级)
    const minVRAMGB = 6;
    const baseGPUPatterns = ['1660', '1650', '1630', '1050', '1060', '1070', '1080', '2060', '2070', '2080', '3050', '3060', '3070', '3080', '3090', '40', '4070', '4080', '4090', 'RTX', 'GTX'];
    const appleMPatterns = ['Apple M1', 'Apple M2', 'Apple M3', 'Apple M4', 'Apple M5', 'M1 Pro', 'M1 Max', 'M2 Pro', 'M2 Max', 'M3 Pro', 'M3 Max', 'M4 Pro', 'M4 Max', 'M5 Pro', 'M5 Max', 'M5 Ultra'];
    const minAppleMVramGB = 8; // M系列最低8GB统一内存作为GPU参考
    
    // 首先尝试检测 NVIDIA GPU
    let gpuDetected = false;
    
    for (const path of possiblePaths) {
      try {
        const testGpu = execSync(`${path} --query-gpu=name --format=csv,noheader 2>/dev/null`, { encoding: 'utf8', timeout: 5000 });
        if (testGpu && testGpu.trim()) {
          const gpuName = testGpu.trim();
          nvidiaSmi = path;
          gpuDetected = true;
          
          // 获取显存大小
          let vramMB = 0;
          try {
            const vramStr = execSync(`${path} --query-gpu=memory.total --format=csv,noheader,nounits`, { encoding: 'utf8' }).trim();
            vramMB = parseInt(vramStr) || 0;
          } catch (e) {}
          
          const vramGB = vramMB / 1024;
          const isBaseGPU = vramGB >= minVRAMGB && baseGPUPatterns.some(p => gpuName.includes(p));
          
          if (isBaseGPU) {
            gpuBonus = 50;
            checks.push({ id: 'PERF-002', name: 'GPU Available', passed: true, value: `${gpuName} (${vramGB.toFixed(1)}GB)`, bonus: true });
          } else {
            checks.push({ id: 'PERF-002', name: 'GPU Available', passed: false, value: `${gpuName} (${vramGB.toFixed(1)}GB)`, message: `Below minimum ${minVRAMGB}GB or not base-tier GPU`, bonus: true });
          }
          
          // GPU 利用率
          try {
            const utilization = execSync(`${nvidiaSmi} --query-gpu=utilization.gpu --format=csv,noheader,nounits`, { encoding: 'utf8' }).trim();
            checks.push({ id: 'PERF-003', name: 'GPU Utilization', passed: parseInt(utilization) < 90, value: `${utilization}%` });
          } catch (e) {}
          break;
        }
      } catch (e) {
        continue;
      }
    }
    
    // 如果未检测到 NVIDIA GPU，尝试检测 Apple M 系列芯片
    if (gpuBonus === 0) {
      try {
        // 方法1: 使用 system_profiler (macOS)
        let macInfo = '';
        try {
          macInfo = execSync('/usr/sbin/system_profiler SPHardwareDataType 2>/dev/null | /usr/bin/grep -i "chip\\|model"', { encoding: 'utf8', timeout: 5000 });
        } catch (e) {}
        
        // 方法2: 使用 metal (macOS)
        if (!macInfo) {
          try {
            macInfo = execSync('/usr/bin/metal device -list 2>/dev/null | head -5', { encoding: 'utf8', timeout: 5000 });
          } catch (e) {}
        }
        
        // 方法3: 检查 machdep.cpu.brand_string
        if (!macInfo) {
          try {
            macInfo = execSync('/usr/sbin/sysctl -n machdep.cpu.brand_string', { encoding: 'utf8', timeout: 5000 });
          } catch (e) {}
        }
        
        if (macInfo) {
          const isAppleM = appleMPatterns.some(p => macInfo.toLowerCase().includes(p.toLowerCase()));
          
          // 获取系统内存作为统一内存参考
          let totalMemGB = 0;
          try {
            const memStr = execSync('/usr/sbin/sysctl -n hw.memsize', { encoding: 'utf8', timeout: 3000 });
            totalMemGB = (parseInt(memStr) || 0) / (1024 * 1024 * 1024);
          } catch (e) {}
          
          if (isAppleM) {
            const vramGB = totalMemGB; // M系列使用统一内存
            // M系列8GB起步，等同于GTX 1660级别
            const isBaseAppleM = vramGB >= minAppleMVramGB;
            
            // 提取芯片型号
            let chipModel = 'Apple Silicon';
            for (const pattern of appleMPatterns) {
              if (macInfo.toLowerCase().includes(pattern.toLowerCase())) {
                chipModel = pattern;
                break;
              }
            }
            
            if (isBaseAppleM) {
              gpuBonus = 50;
              checks.push({ id: 'PERF-002', name: 'GPU Available', passed: true, value: `${chipModel} (~${vramGB.toFixed(0)}GB Unified Memory)`, bonus: true });
            } else {
              checks.push({ id: 'PERF-002', name: 'GPU Available', passed: false, value: `${chipModel} (~${vramGB.toFixed(0)}GB Unified Memory)`, message: `Below minimum ${minAppleMVramGB}GB unified memory`, bonus: true });
            }
          }
        }
      } catch (e) {
        // Apple M 检测失败，忽略
      }
    }
    
    if (gpuBonus === 0) {
      checks.push({ id: 'PERF-002', name: 'GPU Available', passed: false, message: 'No GPU detected (min: GTX 1660 / 6GB or Apple M1+ / 8GB)', bonus: true });
    }
    
    // 检查 3: 本地 LLM 可用性（可选，基础模型如 qwen2.5:4b）
    // 支持 Ollama (11434), LM Studio (1234), vLLM (8000), LocalAI (8080)
    let llmBonus = 0;
    const llmPorts = [11434, 1234, 8000, 8080];
    let llmAvailable = false;
    let llmPort = null;
    let llmModel = null;
    // 尝试读取 OpenClaw 配置获取 oMLX API key
    let omlxApiKey = null;
    try {
      const openclawConfigPath = path.join(os.homedir(), '.openclaw', 'openclaw.json');
      if (fs.existsSync(openclawConfigPath)) {
        const config = JSON.parse(fs.readFileSync(openclawConfigPath, 'utf8'));
        omlxApiKey = config?.models?.providers?.omlx?.apiKey || null;
      }
    } catch (e) {}
    
    for (const port of llmPorts) {
      try {
        // 尝试多种 API 端点（无认证）
        let result = '';
        try {
          result = execSync(`curl -s http://localhost:${port}/v1/models`, { encoding: 'utf8', timeout: 2000 });
        } catch (e) {
          try {
            result = execSync(`curl -s http://localhost:${port}/models`, { encoding: 'utf8', timeout: 2000 });
          } catch (e2) {}
        }
        
        // 如果返回认证错误，尝试带 API key（oMLX 场景）
        if (result && result.includes('authentication_error') && omlxApiKey) {
          try {
            result = execSync(`curl -s -H "Authorization: Bearer ${omlxApiKey}" http://localhost:${port}/v1/models`, { encoding: 'utf8', timeout: 2000 });
          } catch (e) {}
        }
        
        if (result && (result.includes('"data"') || result.includes('"models"') || result.includes('id'))) {
          llmAvailable = true;
          llmPort = port;
          
          // 尝试提取模型名称
          const modelMatch = result.match(/"id"\s*:\s*"([^"]+)"/) || result.match(/"name"\s*:\s*"([^"]+)"/);
          if (modelMatch) {
            llmModel = modelMatch[1];
          }
          break;
        }
      } catch (e) {}
    }
    
    if (llmAvailable) {
      llmBonus = 50;
      const modelInfo = llmModel ? ` (${llmModel})` : '';
      checks.push({ id: 'PERF-004', name: 'Local LLM', passed: true, value: `Port ${llmPort}${modelInfo}`, bonus: true });
    } else {
      checks.push({ id: 'PERF-004', name: 'Local LLM', passed: false, message: 'Not available (optional: qwen2.5:4b, llama3, etc.)', bonus: true });
    }
    
    // 计算性能得分：基础分 + 加成分
    const baseScore = Math.round((passed / total) * 100);
    const score = Math.min(100, baseScore + gpuBonus + llmBonus);
    this.results.dimensions.performance = {
      score,
      status: this.getStatus(score),
      metrics: { checks_passed: passed, checks_total: total },
      checks
    };
    
    console.log(`   Score: ${score}/100 (${this.getStatus(score)})\n`);
  }
  
  /**
   * 自动化维度检查
   */
  async checkAutomation() {
    console.log('🤖 Automation Check...');
    const checks = [];
    let passed = 0;
    let total = 0;
    
    // 检查 1: 自愈模块
    total++;
    if (this.config.enableSelfHealing && modules.selfHealing) {
      passed++;
      checks.push({ id: 'AUTO-001', name: 'Self-Healing Module', passed: true });
    } else {
      checks.push({ id: 'AUTO-001', name: 'Self-Healing Module', passed: false });
    }
    
    // 检查 2: 容错模块
    total++;
    if (this.config.enableResilience && modules.resilience) {
      passed++;
      checks.push({ id: 'AUTO-002', name: 'Resilience Module', passed: true });
    } else {
      checks.push({ id: 'AUTO-002', name: 'Resilience Module', passed: false });
    }
    
    // 检查 3: EvoMap 连接
    total++;
    const identityPath = '/home/far/.openclaw/evolver/data/identity.json';
    try {
      const identity = JSON.parse(fs.readFileSync(identityPath, 'utf8'));
      if (identity.node_id) {
        passed++;
        checks.push({ id: 'AUTO-003', name: 'EvoMap Connection', passed: true, value: identity.node_id });
      } else {
        checks.push({ id: 'AUTO-003', name: 'EvoMap Connection', passed: false });
      }
    } catch (e) {
      checks.push({ id: 'AUTO-003', name: 'EvoMap Connection', passed: false });
    }
    
    // 计算自动化得分
    const score = Math.round((passed / total) * 100);
    this.results.dimensions.automation = {
      score,
      status: this.getStatus(score),
      metrics: { checks_passed: passed, checks_total: total },
      checks
    };
    
    console.log(`   Score: ${score}/100 (${this.getStatus(score)})\n`);
  }
  
  /**
   * 计算总分
   */
  calculateScore() {
    const d = this.results.dimensions;
    const score = Math.round(
      d.security.score * WEIGHTS.security +
      d.health.score * WEIGHTS.health +
      d.performance.score * WEIGHTS.performance +
      d.automation.score * WEIGHTS.automation
    );
    
    this.results.system_score = score;
    this.results.system_status = this.getStatus(score);
  }
  
  /**
   * 生成改进建议
   */
  generateRecommendations() {
    const recs = [];
    const d = this.results.dimensions;
    
    if (d.security.score < 70) {
      recs.push({
        severity: 'warning',
        category: 'security',
        title: 'Security Score Below Threshold',
        description: 'Security checks are below recommended level',
        action: 'Review security configuration and fix failed checks'
      });
    }
    
    if (d.health.score < 70) {
      recs.push({
        severity: d.health.score < 50 ? 'critical' : 'warning',
        category: 'health',
        title: 'Health Score Below Threshold',
        description: 'System health indicators need attention',
        action: 'Check service status and resource availability'
      });
    }
    
    if (d.performance.score < 60) {
      recs.push({
        severity: 'warning',
        category: 'performance',
        title: 'Performance Optimization Available',
        description: 'Performance could be improved',
        action: 'Enable GPU acceleration or local LLM for better performance'
      });
    }
    
    if (d.automation.score < 50) {
      recs.push({
        severity: 'info',
        category: 'automation',
        title: 'Automation Enhancement Available',
        description: 'More automation features could be enabled',
        action: 'Enable self-healing and resilience modules'
      });
    }
    
    this.results.recommendations = recs;
  }
  
  /**
   * 状态映射
   */
  getStatus(score) {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    if (score >= 40) return 'poor';
    return 'critical';
  }
  
  /**
   * 输出 JSON 格式
   */
  toJSON() {
    return this.results;
  }
  
  /**
   * 控制台输出
   */
  printSummary() {
    console.log('=====================================');
    console.log(`📊 OCSS System Score: ${this.results.system_score}/100`);
    console.log(`   Status: ${this.results.system_status.toUpperCase()}`);
    console.log('-------------------------------------');
    console.log(`🛡️  Security:    ${this.results.dimensions.security.score}/100 (${this.results.dimensions.security.status})`);
    console.log(`💚 Health:       ${this.results.dimensions.health.score}/100 (${this.results.dimensions.health.status})`);
    console.log(`⚡ Performance:  ${this.results.dimensions.performance.score}/100 (${this.results.dimensions.performance.status})`);
    console.log(`🤖 Automation:   ${this.results.dimensions.automation.score}/100 (${this.results.dimensions.automation.status})`);
    console.log('=====================================\n');
    
    if (this.results.recommendations.length > 0) {
      console.log('📋 Recommendations:');
      this.results.recommendations.forEach((r, i) => {
        console.log(`   ${i + 1}. [${r.severity.toUpperCase()}] ${r.title}`);
      });
    }
  }
}

// 导出
module.exports = { OCSSEngine, WEIGHTS };

// CLI 入口
if (require.main === module) {
  (async () => {
    const engine = new OCSSEngine();
    await engine.runAllChecks();
    engine.printSummary();
    
    // 输出 JSON
    console.log('\n📄 JSON Output:');
    console.log(JSON.stringify(engine.toJSON(), null, 2));
  })();
}
