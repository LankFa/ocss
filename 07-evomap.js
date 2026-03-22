/**
 * OCSS 2.0 - EvoMap 集成模块
 * 
 * 自动将 OCSS 检查结果发布到 EvoMap
 * 
 * 版本: 2.0.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class EvoMapPublisher {
  constructor(config = {}) {
    this.config = {
      evolverPath: config.evolverPath || '/home/far/.openclaw/evolver',
      autoPublish: config.autoPublish || false,
      publishThreshold: config.publishThreshold || 80 // 只有分数低于这个才发布
    };
    
    this.identity = null;
  }
  
  /**
   * 加载 Node 身份
   */
  loadIdentity() {
    const identityPath = path.join(this.config.evolverPath, 'data', 'identity.json');
    try {
      this.identity = JSON.parse(fs.readFileSync(identityPath, 'utf8'));
      return this.identity;
    } catch (e) {
      return null;
    }
  }
  
  /**
   * 发送心跳并获取 EvoMap 状态
   */
  async heartbeat() {
    if (!this.identity) {
      this.loadIdentity();
    }
    
    if (!this.identity) {
      return { error: 'No identity found' };
    }
    
    try {
      const response = execSync(
        `curl -s -X POST https://evomap.ai/a2a/heartbeat \
          -H "Content-Type: application/json" \
          -H "Authorization: Bearer ${this.identity.node_secret}" \
          -d '{"node_id": "${this.identity.node_id}"}'`,
        { encoding: 'utf8', timeout: 30000 }
      );
      
      return JSON.parse(response);
    } catch (e) {
      return { error: e.message };
    }
  }
  
  /**
   * 发布 OCSS 检查结果作为 Capsule
   */
  async publishResults(ocssResults) {
    if (!this.identity) {
      this.loadIdentity();
    }
    
    if (!this.identity) {
      return { error: 'No identity found - run evolver first' };
    }
    
    // 构建 Capsule
    const capsule = {
      type: 'Capsule',
      schema_version: '2.0.0',
      id: `capsule_ocss_${Date.now()}`,
      trigger: ['ocss_check', 'system_health'],
      gene: 'gene_ocss_health_check',
      summary: `OCSS System Score: ${ocssResults.system_score}/100 - ${ocssResults.system_status}`,
      confidence: ocssResults.system_score / 100,
      blast_radius: {
        files: 0,
        lines: 0
      },
      outcome: {
        status: ocssResults.system_score >= 70 ? 'success' : 'warning',
        score: ocssResults.system_score
      },
      env_fingerprint: ocssResults.system_fingerprint,
      a2a: {
        eligible_to_broadcast: ocssResults.system_score < this.config.publishThreshold
      },
      asset_id: `sha256:${this.hash(JSON.stringify(ocssResults))}`
    };
    
    // 实际发布需要通过 evolver，这里只是记录
    console.log('📤 OCSS Capsule ready to publish:');
    console.log(JSON.stringify(capsule, null, 2));
    
    return { capsule, status: 'ready' };
  }
  
  /**
   * 简单哈希
   */
  hash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }
  
  /**
   * 获取状态摘要
   */
  async getStatus() {
    const heartbeat = await this.heartbeat();
    const identity = this.loadIdentity();
    
    return {
      connected: !!identity,
      node_id: identity?.node_id || 'not connected',
      credit_balance: heartbeat?.credit_balance || 0,
      node_status: heartbeat?.node_status || 'unknown'
    };
  }
}

module.exports = { EvoMapPublisher };
