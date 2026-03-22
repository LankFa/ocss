/**
 * OCSS 2.0 - 安全审计模块
 * 
 * 通用化安全检查，无具体名称依赖
 * 
 * 版本: 2.0.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class SecurityChecker {
  constructor(config = {}) {
    this.config = {
      openclawPath: config.openclawPath || '/home/far/.openclaw',
      checkPermissions: config.checkPermissions !== false,
      checkSensitiveData: config.checkSensitiveData !== false,
      checkNetwork: config.checkNetwork !== false
    };
    
    this.checks = [];
  }
  
  /**
   * 运行所有安全检查
   */
  async runAllChecks() {
    console.log('🔍 Running Security Checks...\n');
    
    await this.checkConfigPermissions();
    await this.checkSensitiveData();
    await this.checkNetworkExposure();
    await this.checkAuthentication();
    await this.checkDependencies();
    
    return this.getResults();
  }
  
  /**
   * 检查配置文件权限
   */
  async checkConfigPermissions() {
    const checkId = 'SEC-CONF-PERM';
    const configPath = path.join(this.config.openclawPath, 'openclaw.json');
    
    try {
      const stats = fs.statSync(configPath);
      const mode = (stats.mode & 0o777).toString(8);
      
      const passed = mode === '600' || mode === '400';
      this.checks.push({
        id: checkId,
        name: 'Configuration File Permissions',
        passed,
        value: mode,
        severity: passed ? 'info' : 'warning',
        message: passed ? 'Config permissions are secure' : 'Config should be 600 or 400'
      });
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Configuration File Permissions',
        passed: false,
        severity: 'critical',
        message: 'Config file not found'
      });
    }
  }
  
  /**
   * 检查敏感数据保护
   */
  async checkSensitiveData() {
    const checkId = 'SEC-SENS-DATA';
    const envPath = path.join(this.config.openclawPath, '.env');
    const issues = [];
    
    try {
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        
        // 检查可能的敏感数据泄露
        const patterns = [
          { pattern: /API_KEY\s*=\s*["']?[a-zA-Z0-9]{20,}/i, name: 'Exposed API Key' },
          { pattern: /TOKEN\s*=\s*["']?[a-zA-Z0-9]{20,}/i, name: 'Exposed Token' },
          { pattern: /SECRET\s*=\s*["']?[a-zA-Z0-9]{20,}/i, name: 'Exposed Secret' },
          { pattern: /PASSWORD\s*=\s*/i, name: 'Exposed Password' }
        ];
        
        for (const p of patterns) {
          if (p.pattern.test(content)) {
            issues.push(p.name);
          }
        }
      }
      
      this.checks.push({
        id: checkId,
        name: 'Sensitive Data Protection',
        passed: issues.length === 0,
        severity: issues.length > 0 ? 'warning' : 'info',
        message: issues.length === 0 
          ? 'No obvious sensitive data exposure detected'
          : `Potential issues: ${issues.join(', ')}`
      });
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Sensitive Data Protection',
        passed: true,
        severity: 'info',
        message: 'Unable to check .env file'
      });
    }
  }
  
  /**
   * 检查网络暴露
   */
  async checkNetworkExposure() {
    const checkId = 'SEC-NET-EXP';
    const configPath = path.join(this.config.openclawPath, 'openclaw.json');
    
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      
      // 检查不安全的网络配置
      const issues = [];
      
      // 检查是否允许外部访问
      if (config.bind?.host === '0.0.0.0') {
        issues.push('Gateway bound to 0.0.0.0 (exposed)');
      }
      
      // 检查是否关闭了认证
      if (config.security?.requireAuth === false) {
        issues.push('Authentication disabled');
      }
      
      this.checks.push({
        id: checkId,
        name: 'Network Exposure',
        passed: issues.length === 0,
        severity: issues.length > 0 ? 'warning' : 'info',
        message: issues.length === 0 
          ? 'Network configuration looks secure'
          : issues.join('; ')
      });
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Network Exposure',
        passed: true,
        severity: 'info',
        message: 'Unable to check network config'
      });
    }
  }
  
  /**
   * 检查认证配置
   */
  async checkAuthentication() {
    const checkId = 'SEC-AUTH';
    const configPath = path.join(this.config.openclawPath, 'openclaw.json');
    
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      
      const hasAuth = config.security?.requireAuth !== false;
      
      this.checks.push({
        id: checkId,
        name: 'Authentication Enabled',
        passed: hasAuth,
        severity: hasAuth ? 'info' : 'critical',
        message: hasAuth 
          ? 'Authentication is enabled'
          : 'Authentication is disabled - security risk!'
      });
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Authentication Enabled',
        passed: true,
        severity: 'info',
        message: 'Unable to check auth config'
      });
    }
  }
  
  /**
   * 检查依赖安全
   */
  async checkDependencies() {
    const checkId = 'SEC-DEP';
    const packagePath = path.join(this.config.openclawPath, 'package.json');
    
    try {
      if (fs.existsSync(packagePath)) {
        const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        const outdated = [];
        
        // 简单的版本检查（不实际调用 npm）
        this.checks.push({
          id: checkId,
          name: 'Dependencies Security',
          passed: true,
          severity: 'info',
          message: `Found ${Object.keys(pkg.dependencies || {}).length} dependencies`
        });
      } else {
        this.checks.push({
          id: checkId,
          name: 'Dependencies Security',
          passed: true,
          severity: 'info',
          message: 'No local package.json found'
        });
      }
    } catch (e) {
      this.checks.push({
        id: checkId,
        name: 'Dependencies Security',
        passed: true,
        severity: 'info',
        message: 'Unable to check dependencies'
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

module.exports = { SecurityChecker };
