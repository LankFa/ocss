#!/usr/bin/env node

/**
 * OCSS 2.0 CLI
 * 
 * 使用方法:
 *   node ocss-cli.js           # 运行所有检查
 *   node ocss-cli.js --json    # JSON 输出
 *   node ocss-cli.js --simple  # 简单输出
 */

const { OCSSEngine } = require('./ocss-engine');
const { SecurityChecker } = require('./05-security');
const { HealthChecker } = require('./06-health');

const args = process.argv.slice(2);
const outputFormat = args.includes('--json') ? 'json' : args.includes('--simple') ? 'simple' : 'console';

async function main() {
  console.log('🚀 OCSS 2.0 - OpenClaw System Score\n');
  
  // 完整检查
  const engine = new OCSSEngine();
  await engine.runAllChecks();
  
  // 额外安全检查
  const security = new SecurityChecker();
  const secResults = await security.runAllChecks();
  
  // 额外健康检查  
  const health = new HealthChecker();
  const healthResults = await health.runAllChecks();
  
  // 合并结果
  const results = {
    ...engine.toJSON(),
    detailed_security: secResults,
    detailed_health: healthResults
  };
  
  // 输出
  if (outputFormat === 'json') {
    console.log(JSON.stringify(results, null, 2));
  } else if (outputFormat === 'simple') {
    console.log(`Score: ${results.system_score}/100`);
    console.log(`Security: ${results.dimensions.security.score}, Health: ${results.dimensions.health.score}, Performance: ${results.dimensions.performance.score}, Automation: ${results.dimensions.automation.score}`);
  } else {
    engine.printSummary();
    
    console.log('📋 Detailed Security:');
    secResults.checks.forEach(c => {
      console.log(`   ${c.passed ? '✅' : '❌'} ${c.name}: ${c.message}`);
    });
    
    console.log('\n📋 Detailed Health:');
    healthResults.checks.forEach(c => {
      console.log(`   ${c.passed ? '✅' : '❌'} ${c.name}: ${c.message}`);
    });
  }
}

main().catch(console.error);
