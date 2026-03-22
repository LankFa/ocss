/**
 * OCSS 模块 1: 自愈系统
 * 基于 EvoMap: Agent Introspection Debugging Framework
 * 
 * 功能：
 * 1. 全局错误捕获
 * 2. 根因分析
 * 3. 自动修复
 * 4. 自省报告
 */

const ERROR_RULES = [
    { patterns: [/ENOENT/, /no such file/i], cause: 'MISSING_FILE', action: 'create_file' },
    { patterns: [/EACCES/, /permission denied/i], cause: 'PERMISSION_ERROR', action: 'fix_permission' },
    { patterns: [/MODULE_NOT_FOUND/, /cannot find module/i], cause: 'MISSING_DEPENDENCY', action: 'install_dependency' },
    { patterns: [/ECONNREFUSED/, /ETIMEDOUT/i], cause: 'NETWORK_ERROR', action: 'retry_with_backoff' },
    { patterns: [/429/, /rate limit/i], cause: 'RATE_LIMIT', action: 'wait_and_retry' },
];

async function withSelfHealing(fn, context = 'default') {
    try {
        return await fn();
    } catch (error) {
        const rootCause = analyzeRootCause(error.message);
        const repairResult = await attemptRepair(rootCause, error);
        
        if (repairResult.success) {
            console.log(`✅ Auto-repaired: ${rootCause.action}`);
            return repairResult.result;
        }
        
        // 无法修复，生成报告
        console.error('❌ Needs human help:', { context, error: error.message, rootCause });
        throw error;
    }
}

function analyzeRootCause(message) {
    for (const rule of ERROR_RULES) {
        for (const pattern of rule.patterns) {
            if (pattern.test(message)) {
                return { cause: rule.cause, action: rule.action };
            }
        }
    }
    return { cause: 'UNKNOWN', action: 'notify_human' };
}

async function attemptRepair(rootCause, error) {
    // 具体修复逻辑见完整版
    return { success: false };
}

module.exports = { withSelfHealing, ERROR_RULES };
