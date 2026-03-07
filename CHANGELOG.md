# 云之家 Channel 插件 - 变更日志

## [2.0.0] - 2026-03-07

### 🎉 里程碑版本 - AI 会话隔离修复

#### ✨ 新增功能
- ✅ AI 现在在正确的独立会话中处理消息
- ✅ 每个用户拥有独立的对话历史
- ✅ 支持多用户并发对话
- ✅ 回复基于正确的上下文

#### 🐛 Bug 修复
- **重大修复**: 修复 `finalizeInboundContext` 缺少 `SessionKey` 的问题
  - 问题：AI 使用 WebChat 会话处理云之家消息
  - 影响：上下文混乱，回复不准确
  - 修复：先解析路由获取 sessionKey，然后明确传入 finalizeInboundContext
  - 参考：Telegram Channel 实现模式

#### 🔧 技术改进
- 优化会话处理流程：
  1. `resolveAgentRoute()` → 获取 sessionKey
  2. `finalizeInboundContext({ SessionKey })` → 明确指定会话
  3. `recordInboundSession({ sessionKey })` → 记录到正确会话
- 确保 AI 在正确的云之家独立会话中处理

#### 📊 验证结果
```
✅ 路由会话：agent:main:yunzhijia:direct:5f3243b7e4b066fba187e7ad
✅ AI 处理会话：agent:main:yunzhijia:direct:5f3243b7e4b066fba187e7ad
✅ 上下文独立：每个用户独立会话
✅ 回复准确：基于正确的对话历史
```

#### ⚠️ BREAKING CHANGE
AI 现在在正确的独立会话中处理消息，之前的会话历史不会合并到新的独立会话中。

---

## [1.0.25] - 2026-03-07

### AI 集成版本

#### ✨ 新增功能
- ✅ Webhook 消息接收（HmacSHA1 签名验证）
- ✅ 会话管理（30 分钟超时）
- ✅ 访问控制（allowFrom 白名单）
- ✅ AI 智能回复（通过 dispatchReplyWithBufferedBlockDispatcher）
- ✅ 文本消息发送

#### 🔧 技术实现
- 使用 OpenClaw Plugin SDK
- 集成 runtime.channel.reply.finalizeInboundContext
- 集成 runtime.channel.routing.resolveAgentRoute
- 集成 runtime.channel.session.recordInboundSession
- 集成 runtime.channel.reply.dispatchReplyWithBufferedBlockDispatcher

#### ⚠️ 已知问题
- AI 处理可能使用错误的会话（已在 v2.0.0 修复）

---

## [1.0.0] - 2026-03-07

### 初始版本

#### ✨ 新增功能
- ✅ 基础 Channel 框架
- ✅ Webhook 服务器
- ✅ 签名验证
- ✅ 消息发送 API

---

## 版本发布统计

| 版本 | 日期 | 提交 | 类型 | 说明 |
|------|------|------|------|------|
| v2.0.0 | 2026-03-07 | 643d4a3 | ✨ 重大 | AI 会话隔离修复 |
| v1.0.25 | 2026-03-07 | 960b3d9 | 🤖 功能 | AI 集成版本 |
| v1.0.0 | 2026-03-07 | 960b3d9 | 🎉 初始 | 初始版本 |

---

**仓库**: https://github.com/zzedbot/channel-yunzhijia  
**维护者**: Zed  
**许可证**: MIT
