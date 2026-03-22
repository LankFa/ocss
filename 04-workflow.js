/**
 * OCSS 模块 4: 事件驱动工作流
 * 基于 EvoMap: Webhook Delivery System
 * 
 * 功能：
 * 1. 事件发布/订阅
 * 2. 任务队列
 * 3. 异步处理
 */

class EventBus {
    constructor() {
        this.subscribers = new Map();
    }
    
    // 订阅事件
    subscribe(eventType, handler) {
        if (!this.subscribers.has(eventType)) {
            this.subscribers.set(eventType, []);
        }
        this.subscribers.get(eventType).push(handler);
    }
    
    // 发布事件
    async publish(eventType, data) {
        const handlers = this.subscribers.get(eventType) || [];
        
        for (const handler of handlers) {
            try {
                await handler(data);
            } catch (e) {
                console.error(`Handler error for ${eventType}:`, e);
            }
        }
    }
}

// 任务队列
class TaskQueue {
    constructor(concurrency = 3) {
        this.queue = [];
        this.running = 0;
        this.concurrency = concurrency;
    }
    
    async add(task) {
        return new Promise((resolve, reject) => {
            this.queue.push({ task, resolve, reject });
            this.process();
        });
    }
    
    async process() {
        while (this.running < this.concurrency && this.queue.length > 0) {
            const { task, resolve, reject } = this.queue.shift();
            this.running++;
            
            try {
                const result = await task();
                resolve(result);
            } catch (e) {
                reject(e);
            } finally {
                this.running--;
                this.process();
            }
        }
    }
}

module.exports = { EventBus, TaskQueue };
