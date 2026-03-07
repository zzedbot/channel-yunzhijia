# 云之家 Channel - 恢复方案

**时间**: 2026-03-07 22:08

---

## 📊 当前状态

### ✅ 已验证工作的功能

1. **Webhook 接收** - ✅ 正常
2. **签名验证** - ✅ 正常
3. **会话路由** - ✅ 正常（路由到 `agent:main:yunzhijia:direct:xxx`）
4. **消息发送** - ✅ 21:49 时工作（发送了日志分析到云之家）

### ❌ 问题

**AI 处理错误的会话**：
- 路由到：`agent:main:yunzhijia:direct:5f3243b7e4b066fba187e7ad` ✅
- AI 处理：`agent:main:main`（WebChat 会话） ❌

### 🔍 尝试的方案

1. **dispatchReplyWithBufferedBlockDispatcher** - 发送成功，但 AI 处理错误会话
2. **subagent.run** - subagent 在 plugin runtime 中不可用

---

## 🔄 恢复方案

### 方案 A: 使用 21:49 的代码 + 修复会话问题

问题可能是 `finalizeInboundContext` 没有正确设置会话信息。

尝试添加更多上下文字段：

```typescript
const ctxPayload = runtime.channel.reply.finalizeInboundContext({
  Body: message.content,
  BodyForAgent: message.content,
  From: `yunzhijia:${message.operatorOpenid}`,
  FromName: message.operatorName,
  Timestamp: message.time,
  ChatType: "direct" as const,
  Channel: "yunzhijia",
  AccountId: account.accountId,
  SessionKey: route.sessionKey,  // ← 明确指定会话键
});
```

### 方案 B: 使用 Gateway HTTP API

通过 Gateway 的 HTTP API 触发 AI 处理：

```typescript
// 调用 Gateway API 处理消息
const response = await fetch(`http://127.0.0.1:18789/agent/run`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sessionKey: route.sessionKey,
    message: message.content,
  }),
});

const result = await response.json();
const replyText = result.reply;

// 发送到云之家
await sendTextMessage({
  webhookToken: account.webhookToken,
  content: replyText,
});
```

### 方案 C: 保持简单 - 使用关键词回复

暂时不使用 AI，使用关键词回复：

```typescript
const replyText = generateKeywordReply(message.content);
await sendTextMessage({
  webhookToken: account.webhookToken,
  content: replyText,
});
```

---

## 📝 下一步

1. 尝试方案 A（添加 SessionKey）
2. 如果不行，尝试方案 B（Gateway HTTP API）
3. 或者暂时使用方案 C（关键词回复）

---

**决策**: 需要确定哪个方案最可行。
