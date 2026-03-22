# OCSS 2.0 - OpenClaw System Score

> 系统级评估执行标准 - 通用化版本

## 概述

OCSS (OpenClaw System Score) 是一个通用化的系统评估执行框架，用于全面评估 OpenClaw 部署的健康状况、安全性、性能和自动化程度。

## 版本历史

### v2.0.1 (2026-03-22)
**本次更新**

- **性能评分逻辑重构**：
  - 基础分：系统资源检查（CPU + 内存）- 必选项
  - GPU：可选加分项 (+50)，支持多路径检测
  - 本地 LLM：可选加分项 (+50)

- **GPU 检测增强**：
  - 支持 WSL 环境 GPU 路径 (`/usr/lib/wsl/lib/nvidia-smi`)
  - 支持自定义路径 (`/usr/local/bin/nvidia-smi`)
  - 基础标准：GTX 1660 级别，显存 ≥ 6GB

- **Apple M 系列支持**：
  - 支持 M1-M5 全系列芯片
  - 使用统一内存作为 GPU 参考
  - 最低要求：8GB 统一内存
  - 性能对标参考表

- **本地 LLM 检测增强**：
  - 支持多端口：11434 (Ollama), 1234 (LM Studio), 8000 (vLLM), 8080 (LocalAI)
  - 自动检测运行中的模型名称

### v2.0.0 (2026-03-21)
**初始版本**

## 核心特性

- 🛡️ **安全审计**: 配置权限、敏感数据、网络暴露检测
- 💚 **健康监控**: 服务状态、CPU/内存/磁盘、进程检测
- ⚡ **性能评估**: GPU 利用率、本地 LLM 可用性
- 🤖 **自动化**: 自愈模块、容错机制、EvoMap 集成

## 评分体系

```
OCSS Score = 
  30% Security Index +
  30% Health Index +
  20% Performance Index +
  20% Automation Index
```

## 性能评分标准

### 基础分 (必选)
- 系统资源：CPU ≥ 2 核心，内存 < 90%

### 加分项 (可选)

#### GPU (最高 +50)
| 类型 | 型号要求 | 最低显存/内存 |
|------|----------|---------------|
| NVIDIA | GTX 1660 及以上 | 6GB |
| Apple M | M1-M5 系列 | 8GB 统一内存 |

**NVIDIA GPU 性能参考**:
- GTX 1660/1650/1630: 基础标准
- RTX 20/30/40 系列: 高于基础

**Apple M 系列 GPU 性能参考**:
| 芯片 | 等效性能 |
|------|----------|
| M1 | ≈ GTX 1660 |
| M1 Pro/Max | ≈ RTX 3060-3080 |
| M2 | ≈ M1 + 15-25% |
| M2 Pro/Max | ≈ RTX 3070-3080 |
| M3 | ≈ M2 + 15% |
| M3 Pro/Max | ≈ RTX 3080-3090 |
| M4 | ≈ M3 + 15% |
| M4 Pro/Max | ≈ RTX 4080-4090 |
| M5 | ≈ M4 + 15-20% |
| M5 Pro/Max/Ultra | ≈ RTX 4090+ |

#### 本地 LLM (最高 +50)
支持端口：
- 11434: Ollama
- 1234: LM Studio
- 8000: vLLM
- 8080: LocalAI

推荐基础模型：qwen2.5:4b, llama3, mistral 等

## 使用方法

### 安装

```bash
cd /path/to/your/openclaw/workspace
mkdir -p ocss-modules
# 复制所有文件到 ocss-modules/
```

### 运行检查

```bash
node ocss-cli.js           # 完整输出
node ocss-cli.js --simple  # 简单输出
node ocss-cli.js --json    # JSON 输出
```

### 作为模块使用

```javascript
const { OCSSEngine } = require('./ocss-modules');

const engine = new OCSSEngine();
const results = await engine.runAllChecks();
console.log(results.system_score);
```

## 模块说明

| 文件 | 功能 |
|------|------|
| `ocss-engine.js` | 核心评分引擎 |
| `ocss-output-schema.json` | JSON 输出格式定义 |
| `05-security.js` | 安全审计模块 |
| `06-health.js` | 健康监控模块 |
| `07-evomap.js` | EvoMap 集成 |
| `01-self-healing.js` | 自愈模块 |
| `02-resilience.js` | 容错模块 |
| `03-skill-learning.js` | 技能学习模块 |
| `04-workflow.js` | 工作流模块 |

## 输出示例

```json
{
  "version": "2.0.1",
  "system_score": 100,
  "system_status": "excellent",
  "dimensions": {
    "security": { "score": 100 },
    "health": { "score": 100 },
    "performance": { "score": 100 },
    "automation": { "score": 100 }
  }
}
```

## 泛用性原则

- ✅ 无具体 Agent 名称依赖
- ✅ 无特定用户信息
- ✅ 标准化 JSON 输出
- ✅ 可配置阈值
- ✅ 跨部署通用

## License

MIT
