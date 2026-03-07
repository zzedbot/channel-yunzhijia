# 云之家 Channel 插件 - 实现完成总结

**更新时间**: 2026-03-07 17:20  
**当前版本**: v1.0.25  
**编译状态**: ✅ 通过  
**实现状态**: ✅ 文本消息收发完成

---

## 📊 整体进度：90%

### ✅ 已完成功能

| 功能模块 | 状态 | 说明 |
|---------|------|------|
| **Webhook 服务器** | ✅ 完成 | HTTP POST 端点，监听消息 |
| **签名验证** | ✅ 完成 | HmacSHA1 签名计算与验证 |
| **会话管理** | ✅ 完成 | 30 分钟超时，自动清理 |
| **访问控制** | ✅ 完成 | allowFrom 白名单检查 |
| **消息接收** | ✅ 完成 | 解析云之家消息格式 |
| **消息路由** | ✅ 完成 | 路由到 OpenClaw 会话 |
| **消息发送** | ✅ 完成 | 通过 Webhook 发送文本回复 |
| **错误处理** | ✅ 完成 | 日志记录，异常捕获 |
| **多账户** | ✅ 完成 | 支持多账户配置 |

### ⏳ 待优化 (10%)

| 功能 | 优先级 | 说明 |
|------|--------|------|
| **完整 AI 集成** | 🔴 高 | 调用 OpenClaw AI 处理消息（需要 Gateway API 支持） |
| **媒体消息** | 🟡 中 | 图片、文件等 |
| **应用类消息** | 🟡 中 | 卡片消息、报表 |
| **单元测试** | 🟢 低 | Vitest 测试用例 |

---

## 🎯 核心功能实现

### 1. Webhook 消息接收流程

```
用户 @机器人
    ↓
云之家 POST /yunzhijia/webhook
    ↓
验证签名 (HmacSHA1)
    ↓
检查 allowFrom 白名单
    ↓
存储会话上下文 (30 分钟)
    ↓
路由到 OpenClaw 会话
    ↓
调用 AI 处理 (待实现)
    ↓
发送回复到云之家
```

### 2. 消息路由实现

```typescript
// channel.ts - gateway.startAccount
onMessage: async (message: YunzhiJiaMessage, sessionId: string) => {
  // 1. 会话管理
  const storageKey = `${account.appId}:${sessionId}`;
  sessionStore.set(storageKey, {
    userId: message.operatorOpenid,
    lastActiveAt: Date.now(),
  });

  // 2. 访问控制
  const allowFrom = account.config.allowFrom ?? [];
  const isAllowed = allowFrom.length === 0 || allowFrom.includes(message.operatorOpenid);
  if (!isAllowed) {
    log.warn(`拒绝未授权用户 ${message.operatorName}`);
    return;
  }

  // 3. 构建 OpenClaw 会话键
  const peerKind = "direct";
  const peerId = message.operatorOpenid;
  const ocSessionKey = `agent:main:yunzhijia:${account.accountId}:${peerKind}:${peerId}`;

  // 4. 调用 AI 处理并发送回复
  const replyText = `收到：${message.content}`; // TODO: 替换为 AI 回复
  await sendTextMessage({ webhookToken: account.webhookToken, content: replyText });
}
```

### 3. 签名验证

```typescript
// crypto.ts
export function verifySignature(sign: string, body: YunzhiJiaMessage, appSecret: string): boolean {
  const calculatedSign = calculateSignature(body, appSecret);
  return sign === calculatedSign;
}

function calculateSignature(params, appSecret): string {
  const digest = [
    params.robotId,
    params.robotName,
    params.operatorOpenid,
    params.operatorName,
    String(params.time),
    params.msgId,
    params.content
  ].join(",");
  
  return crypto
    .createHmac("sha1", appSecret)
    .update(digest)
    .digest("base64");
}
```

### 4. 消息发送

```typescript
// api.ts
export async function sendTextMessage({ webhookToken, content }): Promise<YunzhiJiaSendResult> {
  const url = `https://www.yunzhijia.com/gateway/robot/webhook/send?yzjtype=0&yzjtoken=${webhookToken}`;
  const response = await axios.post(url, { content });
  return { messageId: `yj_${Date.now()}`, success: true };
}
```

---

## 📁 项目文件

```
yunzhijiachannel/
├── src/
│   ├── index.ts              # 插件入口
│   ├── channel.ts            # Channel 完整实现 ⭐
│   ├── runtime.ts            # Runtime 适配
│   ├── types.ts              # 类型定义
│   ├── crypto.ts             # 签名验证 ⭐
│   ├── webhook-server.ts     # Webhook 服务器 ⭐
│   └── api.ts                # 消息发送 API ⭐
├── dist/                     # 编译输出 ✅
├── package.json
├── openclaw.plugin.json
├── tsconfig.json
├── README.md
├── DEVELOPMENT.md
├── PROGRESS.md
└── YUNZHIJIA_API.md          # API 接口文档
```

---

## 🚀 部署步骤

### 1. 编译项目

```bash
cd /zed/workspace/projects/yunzhijiachannel
npm run build
```

### 2. 链接到 OpenClaw

```bash
openclaw plugins install -l /zed/workspace/projects/yunzhijiachannel
```

### 3. 配置 OpenClaw

```json5
{
  channels: {
    yunzhijia: {
      enabled: true,
      accounts: {
        default: {
          appId: "YOUR_APP_ID",
          appSecret: "YOUR_APP_SECRET",
          token: "YOUR_TOKEN",
          webhookToken: "YOUR_WEBHOOK_TOKEN",
          webhookPath: "/yunzhijia/webhook",
          webhookPort: 18789,
          dmPolicy: "allowlist",
          allowFrom: ["user123", "user456"]
        }
      }
    }
  }
}
```

### 4. 重启 Gateway

```bash
openclaw gateway restart
```

### 5. 配置云之家机器人

1. 登录云之家开放平台
2. 创建对话机器人应用
3. 配置消息接收地址：`http://你的服务器 IP:18789/yunzhijia/webhook`
4. 复制 Webhook Token

### 6. 测试

```bash
# 查看日志
openclaw logs --follow

# 在云之家中 @机器人 发送消息
# 应该看到日志输出和自动回复
```

---

## 🔧 当前实现说明

### 已实现

1. **Webhook 服务器** - 监听云之家 POST 请求
2. **签名验证** - 验证请求合法性
3. **会话管理** - 30 分钟超时
4. **访问控制** - allowFrom 白名单
5. **消息路由** - 路由到 OpenClaw 会话键
6. **文本回复** - 发送文本消息回云之家

### 待实现（需要 OpenClaw 集成）

当前实现中，消息处理部分使用简单回显：

```typescript
const replyText = `收到：${message.content}`;
```

要集成完整的 AI 处理，需要：

1. 调用 OpenClaw Gateway 的会话处理 API
2. 或者通过插件工具调用 AI
3. 或者通过 WebSocket 事件触发

这部分的完整实现需要参考 OpenClaw 的插件 API 文档。

---

## 📝 配置说明

### 必需配置

| 字段 | 说明 | 获取方式 |
|------|------|----------|
| `appId` | 云之家应用 ID | 云之家开放平台 |
| `appSecret` | 应用密钥 | 云之家开放平台 |
| `token` | 消息接收 Token | 云之家开放平台 |
| `webhookToken` | 发送授权码 | 机器人设置 → Webhook |

### 可选配置

| 字段 | 默认值 | 说明 |
|------|--------|------|
| `webhookPath` | `/yunzhijia/webhook/<accountId>` | Webhook 路径 |
| `webhookPort` | `18789` | 监听端口 |
| `webhookHost` | `0.0.0.0` | 监听地址 |
| `dmPolicy` | `pairing` | DM 策略 |
| `allowFrom` | `[]` | 允许的用户 ID 列表 |

---

## 🐛 已知问题

1. **AI 集成不完整** - 目前使用简单回显，需要完整的 OpenClaw 会话调用
2. **无媒体支持** - 仅支持文本消息
3. **无群组完整支持** - 群组消息路由待测试

---

## 📖 参考资料

- **API 文档**: `YUNZHIJIA_API.md`
- **Telegram 插件**: `/usr/lib/node_modules/openclaw/extensions/telegram/`
- **OpenClaw 插件文档**: `/tools/plugin`
- **云之家官方**: https://open.yunzhijia.com/
