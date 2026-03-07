# 云之家 Channel 插件 - AI 集成实现指南

**更新时间**: 2026-03-07 21:35  
**状态**: ✅ 找到完整 API

---

## 🎯 OpenClaw Plugin Runtime API

通过查看 OpenClaw 源代码，我找到了完整的 AI 集成 API！

### 可用的 Runtime API

在 plugin 中，可以通过 `api.runtime` 访问以下功能：

```typescript
api.runtime.channel.session.recordInboundSession
api.runtime.channel.reply.dispatchReplyWithBufferedBlockDispatcher
api.runtime.channel.routing.resolveAgentRoute
api.runtime.channel.reply.finalizeInboundContext
api.runtime.channel.reply.formatAgentEnvelope
api.runtime.subagent.run
```

---

## 📋 AI 集成实现步骤

### 步骤 1: 构建 Inbound 消息上下文

```typescript
import { finalizeInboundContext } from "openclaw/plugin-sdk";

const ctxPayload = finalizeInboundContext({
  cfg: api.config,
  channel: "yunzhijia",
  accountId: account.accountId,
  from: message.operatorOpenid,
  fromName: message.operatorName,
  body: message.content,
  timestamp: message.time,
  // 其他可选参数...
});
```

### 步骤 2: 解析会话路由

```typescript
import { resolveAgentRoute } from "openclaw/plugin-sdk";

const route = resolveAgentRoute({
  cfg: api.config,
  channel: "yunzhijia",
  accountId: account.accountId,
  peer: { kind: "direct", id: message.operatorOpenid },
});

// route.agentId - 使用的 agent ID
// route.sessionKey - 会话键
```

### 步骤 3: 记录 Inbound 会话

```typescript
import { recordInboundSession } from "openclaw/plugin-sdk";

const storePath = api.runtime.channel.session.resolveStorePath(undefined, {
  agentId: route.agentId,
});

await recordInboundSession({
  storePath,
  sessionKey: route.sessionKey,
  ctx: ctxPayload,
  onRecordError: (err) => {
    log.error(`记录会话失败：${err}`);
  },
});
```

### 步骤 4: 触发 AI 处理并发送回复

```typescript
import { dispatchReplyWithBufferedBlockDispatcher } from "openclaw/plugin-sdk";

await dispatchReplyWithBufferedBlockDispatcher({
  ctx: ctxPayload,
  cfg: api.config,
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
      log.error(`AI 处理失败：${err}, kind: ${info.kind}`);
    },
  },
});
```

---

## 🔄 完整实现示例

```typescript
// channel.ts - gateway.startAccount
gateway: {
  startAccount: async (ctx) => {
    const account = resolveYunzhiJiaAccount({ cfg: ctx.cfg, accountId: ctx.accountId });
    
    // ... Webhook 服务器启动代码 ...
    
    const webhookServer = await startWebhookServer({
      // ... 配置 ...
      onMessage: async (message: YunzhiJiaMessage, sessionId: string) => {
        // 1. 访问控制检查
        const allowFrom = account.config.allowFrom ?? [];
        const isAllowed = allowFrom.length === 0 || allowFrom.includes(message.operatorOpenid);
        if (!isAllowed) {
          ctx.log?.warn?.(`拒绝未授权用户 ${message.operatorName}`);
          return {};
        }
        
        // 2. 构建消息上下文
        const { finalizeInboundContext } = await import("openclaw/plugin-sdk");
        const ctxPayload = finalizeInboundContext({
          cfg: ctx.cfg,
          channel: "yunzhijia",
          accountId: account.accountId,
          from: message.operatorOpenid,
          fromName: message.operatorName,
          body: message.content,
          timestamp: message.time,
        });
        
        // 3. 解析会话路由
        const { resolveAgentRoute } = await import("openclaw/plugin-sdk");
        const route = resolveAgentRoute({
          cfg: ctx.cfg,
          channel: "yunzhijia",
          accountId: account.accountId,
          peer: { kind: "direct", id: message.operatorOpenid },
        });
        
        ctx.log?.info?.(`路由到会话：${route.sessionKey}`);
        
        // 4. 记录会话
        const { recordInboundSession, resolveStorePath } = await import("openclaw/plugin-sdk");
        const storePath = resolveStorePath(undefined, { agentId: route.agentId });
        
        await recordInboundSession({
          storePath,
          sessionKey: route.sessionKey,
          ctx: ctxPayload,
          onRecordError: (err) => {
            ctx.log?.error?.(`记录会话失败：${err}`);
          },
        });
        
        // 5. 触发 AI 处理
        const { dispatchReplyWithBufferedBlockDispatcher } = await import("openclaw/plugin-sdk");
        
        await dispatchReplyWithBufferedBlockDispatcher({
          ctx: ctxPayload,
          cfg: ctx.cfg,
          dispatcherOptions: {
            deliver: async (payload) => {
              // 发送 AI 回复到云之家
              const replyText = payload.text;
              if (account.webhookToken && replyText) {
                const result = await sendTextMessage({
                  webhookToken: account.webhookToken,
                  content: replyText,
                });
                ctx.log?.info?.(`已发送 AI 回复：${replyText}`);
              }
            },
            onError: (err, info) => {
              ctx.log?.error?.(`AI 处理失败：${err}, kind: ${info.kind}`);
            },
          },
        });
        
        return { reply: "AI 处理中..." };
      },
    });
    
    // ... 返回 Promise ...
  },
}
```

---

## 📦 需要的导入

```typescript
// 从 plugin-sdk 导入
import {
  finalizeInboundContext,
  resolveAgentRoute,
  recordInboundSession,
  resolveStorePath,
  dispatchReplyWithBufferedBlockDispatcher,
} from "openclaw/plugin-sdk";
```

---

## 🔍 关键 API 说明

### `finalizeInboundContext`

构建 inbound 消息的上下文对象，包含：
- 消息内容
- 发送者信息
- 时间戳
- 会话键

### `resolveAgentRoute`

根据配置解析消息应该路由到哪个 agent：
- 支持 bindings 配置
- 支持默认 agent
- 返回 `agentId` 和 `sessionKey`

### `recordInboundSession`

记录会话元数据：
- 更新最后活动时间
- 记录发送者信息
- 支持 DM owner pinning

### `dispatchReplyWithBufferedBlockDispatcher`

触发 AI 处理并发送回复：
- 调用配置的模型
- 支持工具调用
- 支持流式回复
- 自动处理上下文

---

## ✅ 优势

使用这个 API 的优势：

1. **完整集成 OpenClaw 系统**
   - 自动支持会话上下文
   - 支持工具调用（天气查询等）
   - 支持多 agent 路由

2. **符合 OpenClaw 架构**
   - 使用官方 API
   - 版本兼容性好
   - 有完整的错误处理

3. **功能完整**
   - 支持记忆系统
   - 支持工具调用
   - 支持流式回复
   - 支持上下文管理

---

## 📝 下一步

1. 更新 `channel.ts` 实现完整的 AI 集成
2. 测试消息收发和 AI 回复
3. 添加工具调用支持（天气查询等）
4. 优化错误处理和日志

---

**参考源码**:
- `/zed/workspace/projects/openclaw-sourcecode/src/plugins/runtime/types-channel.ts`
- `/zed/workspace/projects/openclaw-sourcecode/src/plugins/runtime/runtime-channel.ts`
- `/zed/workspace/projects/openclaw-sourcecode/src/telegram/bot-message-context.ts`
- `/zed/workspace/projects/openclaw-sourcecode/src/plugin-sdk/inbound-reply-dispatch.ts`
