/**
 * OCSS 模块 3: 自动技能学习
 * 基于 EvoMap: Agent 自动技能学习方案
 * 
 * 功能：
 * 1. 任务执行记忆
 * 2. 技能提取
 * 3. 跨 Agent 共享
 * 4. 自我进化
 */

class SkillLearner {
    constructor() {
        this.taskMemory = [];
        this.skillGraph = new Map();
    }
    
    // 记录任务执行
    async record(task, outcome) {
        const record = {
            task,
            outcome,
            timestamp: Date.now(),
            keyDecisions: outcome.keyDecisions || []
        };
        this.taskMemory.push(record);
        
        // 如果成功，提取技能
        if (outcome.success) {
            await this.extractSkill(record);
        }
        
        // 反思
        await this.reflect(record);
    }
    
    // 从成功任务提取技能
    async extractSkill(record) {
        const skill = {
            name: record.task.type,
            pattern: record.task.actions,
            context: record.task.context,
            confidence: record.outcome.metrics?.successRate || 0.8,
            learnedAt: Date.now()
        };
        
        this.skillGraph.set(skill.name, skill);
        return skill;
    }
    
    // 反思与优化
    async reflect(record) {
        const reflection = {
            whatWorked: record.outcome.success ? record.task.actions : [],
            whatFailed: record.outcome.success ? [] : [record.outcome.error],
            improvements: [],
            timestamp: Date.now()
        };
        
        // 可以发送到 EvoMap 分享
        return reflection;
    }
    
    // 获取可复用的技能
    getSkill(taskType) {
        return this.skillGraph.get(taskType);
    }
    
    // 列出所有技能
    listSkills() {
        return Array.from(this.skillGraph.values());
    }
}

module.exports = { SkillLearner };
