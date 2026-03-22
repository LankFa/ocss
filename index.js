/**
 * OCSS 2.0 - OpenClaw System Score
 * 
 * 通用化系统评估执行标准
 * 
 * 使用方法：
 * const { OCSSEngine } = require('./ocss-modules');
 * 
 * const engine = new OCSSEngine();
 * const results = await engine.runAllChecks();
 * console.log(results.system_score);
 */

const { OCSSEngine, WEIGHTS } = require('./ocss-engine');
const selfHealing = require('./01-self-healing');
const resilience = require('./02-resilience');
const skills = require('./03-skill-learning');
const workflow = require('./04-workflow');

module.exports = {
    version: '2.0.0',
    OCSSEngine,
    WEIGHTS,
    modules: {
        selfHealing,
        resilience,
        skills,
        workflow
    }
};
