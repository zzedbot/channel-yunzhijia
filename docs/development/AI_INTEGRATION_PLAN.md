# 云之家 Channel 插件 - AI 集成方案

**更新时间**: 2026-03-07 21:25  
**当前状态**: ✅ 基础消息收发完成  
**AI 集成**: ⏳ 需要 Gateway 支持

---

## 📊 当前实现状态

### ✅ 已完成

| 功能 | 状态 | 说明 |
|------|------|------|
| Webhook 服务器 | ✅ 完成 | 监听云之家消息推送 |
| 签名验证 | ✅ 完成 | HmacSHA1 验证 |
| 消息接收 | ✅ 完成 | 解析消息格式 |
| 会话管理 | ✅ 完成 | 30 分钟超时 |
| 访问控制 | ✅ 完成 | allowFrom 白名单 |
| 简单回复 | ✅ 完成 | 回显消息 |

### ⏳ 待实现

| 功能 | 状态 | 说明 |
|------|------|------|
| AI 智能回复 | ⏳ 待实现 | 需要 Gateway 支持 |
| 会话上下文 | ⏳ 待实现 | 需要集成 OpenClaw 会话系统 |
| 工具调用 | ⏳ 待实现 | 天气查询等工具 |

---

## 🔄 当前消息流程

```
云之家用户发送消息
    ↓
云之家 POST 到 Webhook
    ↓
验证签名
    ↓
检查 allowFrom
    ↓
【当前】直接回复"收到：xxx"
    ↓
发送回复到云之家
```

---

## 🎯 目标消息流程（AI 集成）

```
云之家用户发送消息
    ↓
云之家 POST 到 Webhook
    ↓
验证签名
    ↓
检查 allowFrom
    ↓
【目标】调用 OpenClaw Gateway 处理
    ↓
Gateway 路由到 AI 会话
    ↓
AI 处理消息（可调用工具）
    ↓
Gateway 发送回复到云之家
    ↓
云之家推送回复给用户
```

---

## 🔧 AI 集成方案

### 方案 1: 使用 OpenClaw Gateway Delivery 系统（推荐）

OpenClaw Gateway 有内置的 message delivery 系统，可以自动处理 inbound 消息并触发 AI。

**实现步骤**:

1. **注册 Channel Inbound Handler**
   ```typescript
   // 在 channel.ts 中
   gateway: {
     startAccount: async (ctx) => {
       // 注册 inbound 消息处理器
       ctx.runtime.channel.registerInboundHandler({
         channel: "yunzhijia",
         accountId: account.accountId,
         handler: async (inbound) => {
           // Gateway 会自动路由到 AI
           return { ok: true };
         }
       });
     }
   }
   ```

2. **构建 Inbound 消息对象**
   ```typescript
   const inbound = {
     channel: "yunzhijia",
     accountId: account.accountId,
     peer: { kind: "direct", id: message.operatorOpenid },
     body: message.content,
     replyToId: message.msgId,
     timestamp: message.time,
   };
   ```

3. **调用 Gateway Delivery**
   ```typescript
   await ctx.runtime.delivery.dispatchInbound(inbound);
   ```

**优点**:
- 完整集成 OpenClaw 会话系统
- 自动支持上下文、工具调用
- 符合 OpenClaw 架构

**缺点**:
- 需要查看 OpenClaw 内部 API
- 可能需要修改 plugin-sdk

---

### 方案 2: 使用 WebSocket 事件触发

通过 Gateway 的 WebSocket API 触发消息处理。

**实现步骤**:

1. **连接到 Gateway WebSocket**
   ```typescript
   const ws = new WebSocket("ws://127.0.0.1:18789");
   ```

2. **发送消息事件**
   ```typescript
   ws.send(JSON.stringify({
     type: "event",
     event: "message.inbound",
     payload: {
       channel: "yunzhijia",
       from: message.operatorOpenid,
       text: message.content,
     }
   }));
   ```

**优点**:
- 使用公开 API
- 不需要修改核心代码

**缺点**:
- 增加复杂度
- 需要管理 WebSocket 连接

---

### 方案 3: 调用 Agent Session API

直接调用 OpenClaw 的 Agent Session API 处理消息。

**实现步骤**:

1. **获取会话**
   ```typescript
   const sessionKey = `agent:main:yunzhijia:default:direct:${message.operatorOpenid}`;
   ```

2. **调用 Agent 处理**
   ```typescript
   const result = await ctx.runtime.agent.run({
     sessionKey,
     message: message.content,
     channel: "yunzhijia",
   });
   ```

3. **发送回复**
   ```typescript
   await sendTextMessage({
     webhookToken: account.webhookToken,
     content: result.text,
   });
   ```

**优点**:
- 直接控制 AI 处理
- 可以自定义处理逻辑

**缺点**:
- 需要查看 runtime API
- 可能需要权限提升

---

## 📝 当前限制

### Plugin API 限制

当前 OpenClaw plugin-sdk 提供的 API 主要用于：
- 配置管理
- Outbound 消息发送
- Gateway HTTP 路由注册
- Tool 注册

**缺少**:
- Inbound 消息投递 API
- Session 直接调用 API
- Agent 直接调用 API

### 可能的解决方案

1. **扩展 plugin-sdk**
   - 添加 `runtime.delivery.dispatchInbound()` 方法
   - 添加 `runtime.agent.run()` 方法

2. **使用现有 Gateway 方法**
   - 注册 Gateway RPC 方法
   - 通过 RPC 调用内部 API

3. **直接导入内部模块**
   - 不推荐，会破坏封装性
   - 可能导致版本兼容问题

---

## 🔍 下一步行动

### 1. 查看 OpenClaw 源码

查看 OpenClaw 是如何处理其他 channel 的 inbound 消息的：

```bash
# 查看 Telegram 实现
grep -r "inbound\|delivery" /usr/lib/node_modules/openclaw/extensions/telegram/

# 查看 Gateway delivery 系统
grep -r "dispatchInbound\|deliverInbound" /usr/lib/node_modules/openclaw/dist/
```

### 2. 联系 OpenClaw 社区

询问如何在 plugin 中触发 inbound 消息处理：
- Discord: https://discord.com/invite/clawd
- GitHub: https://github.com/openclaw/openclaw

### 3. 临时方案

在完整 AI 集成之前，可以使用：
- 简单关键词回复
- 调用外部 API（天气、新闻等）
- 转发消息到 WebChat

---

## 📖 参考资料

- [OpenClaw Plugin SDK](/tools/plugin)
- [Channel Routing](/channels/channel-routing)
- [Gateway Delivery](/gateway/delivery) (404)
- [Plugin Agent Tools](/plugins/agent-tools)

---

**当前版本**: v1.0.25  
**AI 集成状态**: 调研中  
**预计完成**: 待确定
