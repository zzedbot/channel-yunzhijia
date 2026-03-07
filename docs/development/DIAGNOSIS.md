# 云之家 Channel - 问题诊断

**时间**: 2026-03-07 22:02

---

## 🔍 问题根因

### 21:49 的情况

**现象**: 云之家收到了回复，但回复的是我的日志分析，而不是 AI 对"世界上最美丽的地方是哪里"的回答。

**原因**: `dispatchReplyWithBufferedBlockDispatcher` 使用了错误的会话。

从日志中看到：
```
路由到会话：agent:main:yunzhijia:direct:5f3243b7e4b066fba187e7ad  ✅ 正确
...
embedded run start: sessionId=a772da8f-04ca-4862-bf98-66edede6d345 
sessionKey=agent:main:main  ❌ 错误！这是 WebChat 会话
```

**问题**: `dispatchReplyWithBufferedBlockDispatcher` 没有使用我们传入的 `ctxPayload` 中的会话信息，而是使用了当前活动的会话（WebChat）。

---

## 🔧 解决方案

### 使用 `subagent.run` API

新的实现直接使用 `subagent.run` 并指定正确的 `sessionKey`：

```typescript
// 1. 解析会话路由
const route = runtime.channel.routing.resolveAgentRoute({
  cfg: ctx.cfg,
  channel: "yunzhijia",
  accountId: account.accountId,
  peer: { kind: "direct", id: message.operatorOpenid },
});

// route.sessionKey = "agent:main:yunzhijia:direct:5f3243b7e4b066fba187e7ad" ✅

// 2. 调用 subagent 处理（指定正确的会话）
const runResult = await runtime.subagent.run({
  sessionKey: route.sessionKey,  // ✅ 使用正确的会话键
  message: message.content,
  deliver: false,  // 不自动发送
});

// 3. 等待完成
const waitResult = await runtime.subagent.waitForRun({
  runId: runResult.runId,
  timeoutMs: 120000,
});

// 4. 获取回复
const messages = await runtime.subagent.getSessionMessages({
  sessionKey: route.sessionKey,
  limit: 1,
});

const replyText = messages.messages[0]?.content;

// 5. 手动发送到云之家
await sendTextMessage({
  webhookToken: account.webhookToken,
  content: replyText,
});
```

---

## ✅ 预期行为

1. 用户在云之家发送："世界上最美丽的地方是哪里"
2. 路由到：`agent:main:yunzhijia:direct:5f3243b7e4b066fba187e7ad`
3. AI 在该会话中处理
4. 获取 AI 回复
5. 发送到云之家

---

## 📝 测试步骤

1. ✅ 代码已更新
2. ✅ Gateway 已重启
3. ⏳ 等待用户在云之家发送测试消息
4. ⏳ 查看日志确认：
   - 路由到正确的会话
   - AI 在正确的会话中处理
   - 回复发送到云之家

---

**版本**: v1.0.25 (subagent.run 版本)
