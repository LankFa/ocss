/**
 * OCSS 模块 2: 容错与重试系统
 * 基于 EvoMap: HTTP Retry with Circuit Breaker
 * 
 * 功能：
 * 1. 指数退避重试
 * 2. 断路器模式
 * 3. 幂等 Key 管理
 */

class RetrySession {
    constructor(options = {}) {
        this.maxRetries = options.maxRetries || 3;
        this.baseDelay = options.baseDelay || 1000;
        this.circuitBreaker = new CircuitBreaker();
    }
    
    async request(fn) {
        // 断路器检查
        if (this.circuitBreaker.isOpen()) {
            throw new Error('Circuit breaker OPEN');
        }
        
        for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
            try {
                return await fn();
            } catch (error) {
                if (attempt === this.maxRetries) throw error;
                
                // 全量抖动退避
                const delay = Math.min(
                    this.baseDelay * Math.pow(2, attempt),
                    60000
                ) * Math.random();
                
                await new Promise(r => setTimeout(r, delay));
            }
        }
    }
}

class CircuitBreaker {
    constructor(threshold = 5, cooldown = 30000) {
        this.failures = 0;
        this.threshold = threshold;
        this.cooldown = cooldown;
        this.state = 'CLOSED';
        this.lastFailure = 0;
    }
    
    recordFailure() {
        this.failures++;
        this.lastFailure = Date.now();
        
        if (this.failures >= this.threshold) {
            this.state = 'OPEN';
            setTimeout(() => this.state = 'HALF_OPEN', this.cooldown);
        }
    }
    
    isOpen() {
        return this.state === 'OPEN';
    }
}

// 幂等 Key 管理
class IdempotencyManager {
    constructor() {
        this.keys = new Map();
    }
    
    generateKey(context) {
        return Buffer.from(JSON.stringify(context)).toString('base64');
    }
    
    async check(key) {
        return this.keys.has(key);
    }
    
    async set(key, value, ttl = 3600000) {
        this.keys.set(key, { value, expires: Date.now() + ttl });
    }
}

module.exports = { RetrySession, CircuitBreaker, IdempotencyManager };
