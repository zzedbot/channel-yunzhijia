# 云之家 Channel - AI 回复发送问题

**问题**: AI 处理完成，但回复没有发送到云之家

**时间**: 2026-03-07 21:50

---

## 🔍 问题分析

### 当前实现

```typescript
await runtime.channel.reply.dispatchReplyWithBufferedBlockDispatcher({
  ctx: ctxPayload,
  cfg: ctx.cfg,
  dispatcherOptions: {
    deliver: async (payload) => {
      // 发送回复到云之家
      const replyText = payload.text;
      await sendTextMessage({
        webhookToken: account.webhookToken,
        content: replyText,
      });
    },
    onError: (err, info) => {
      ctx.log?.error?.(`AI 处理失败：${err}, kind: ${info.kind}`);
    },
  },
});
```

### 问题

`dispatchReplyWithBufferedBlockDispatcher` 可能没有使用我们提供的 `deliver` 回调，而是使用了 OpenClaw 内部的 delivery 系统，将回复发送到了 WebChat（agent:main:main 会话）。

从日志中看到：
- AI 处理完成：`embedded run agent end: runId=... isError=false`
- 会话状态变为 idle：`sessionKey=agent:main:main prev=processing new=idle`
- 但没有看到云之家的发送日志

---

## 🔧 解决方案

### 方案 1: 使用 subagent.run + 手动发送

不使用 `dispatchReplyWithBufferedBlockDispatcher`，而是直接调用 `subagent.run` 并手动处理回复。

```typescript
// 1. 调用 subagent 处理
const result = await runtime.subagent.run({
  sessionKey: route.sessionKey,
  message: message.content,
  deliver: false, // 不自动发送
});

// 2. 等待处理完成
const waitResult = await runtime.subagent.waitForRun({
  runId: result.runId,
});

// 3. 获取回复
const messages = await runtime.subagent.getSessionMessages({
  sessionKey: route.sessionKey,
  limit: 1,
});

const replyText = messages.messages[0]?.content;

// 4. 手动发送到云之家
await sendTextMessage({
  webhookToken: account.webhookToken,
  content: replyText,
});
```

### 方案 2: 使用 channel 的 outbound API

查看是否有 channel 专用的 outbound delivery API。

### 方案 3: 检查 ctxPayload 中的渠道信息

确保 `ctxPayload` 中包含正确的渠道信息，这样 `dispatchReplyWithBufferedBlockDispatcher` 才知道发送到哪个渠道。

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
  // 添加这些字段
  ChannelType: "yunzhijia",
  InboundChannel: "yunzhijia",
});
```

---

## 📝 下一步

1. 尝试方案 1（subagent.run + 手动发送）
2. 或者检查 `dispatchReplyWithBufferedBlockDispatcher` 的实现，看看它如何决定发送到哪个渠道
3. 或者查看 Telegram 插件是如何处理回复发送的

---

**参考**:
- `/zed/workspace/projects/openclaw-sourcecode/src/telegram/bot-message-context.ts`
- `/zed/workspace/projects/openclaw-sourcecode/src/plugins/runtime/types.ts`
