# 云之家 Channel 开发笔记

## 项目结构

```
yunzhijiachannel/
├── package.json              # NPM 包配置
├── openclaw.plugin.json      # OpenClaw 插件清单
├── tsconfig.json             # TypeScript 配置
├── README.md                 # 使用说明
└── src/
    ├── index.ts              # 插件入口
    ├── channel.ts            # Channel 核心实现
    ├── runtime.ts            # Runtime 适配器
    └── types.ts              # 类型定义
```

## 参照 Telegram 实现的关键点

### 1. 插件注册模式

```typescript
// index.ts
export default function (api: OpenClawPluginApi) {
  setYunzhiJiaRuntime(api.runtime);
  api.registerChannel({ plugin: yunzhijiaPlugin });
}
```

### 2. Channel Plugin 接口

完整实现以下接口：

- `meta` - 元数据（label, docsPath, blurb 等）
- `capabilities` - 能力声明（chatTypes, media, reactions 等）
- `config` - 配置解析（listAccountIds, resolveAccount, isConfigured 等）
- `security` - 安全策略（resolveDmPolicy, collectWarnings）
- `groups` - 群组处理（resolveRequireMention, resolveToolPolicy）
- `messaging` - 消息目标解析
- `actions` - 消息动作（发送、删除、编辑等）
- `setup` - 安装向导
- `outbound` - 消息发送（sendText, sendMedia）
- `status` - 状态检查（probeAccount, buildAccountSnapshot）
- `gateway` - Gateway 生命周期（startAccount, logoutAccount）

### 3. Webhook 模式

云之家使用 **Webhook** 接收消息（类似 Telegram 的 webhook 模式）：

```typescript
// channel.ts - gateway.startAccount
gateway: {
  startAccount: async (ctx) => {
    const webhookPath = account.webhookPath ?? `/yunzhijia/webhook/${account.accountId}`;
    const webhookPort = account.webhookPort ?? 18789;
    
    // 启动 HTTP 服务器接收 webhook
    // await runtime.channel.yunzhijia.startWebhookServer({...})
  }
}
```

### 4. 配置结构

```json5
{
  channels: {
    yunzhijia: {
      accounts: {
        default: {
          appId: "...",
          appSecret: "...",
          token: "...",
          webhookPath: "/yunzhijia/webhook",
          dmPolicy: "allowlist",
          allowFrom: ["user123"]
        }
      }
    }
  }
}
```

## 已实现的核心功能

### 1. ✅ Webhook 服务器

位置：`src/webhook-server.ts`

功能：
- HTTP POST 端点接收消息
- ✅ 签名验证（HmacSHA1）
- ✅ 会话管理 (30 分钟超时)
- ✅ 测试请求识别
- ✅ 异步消息处理

### 2. ✅ 签名验证

位置：`src/crypto.ts`

```typescript
import crypto from "crypto";

function calculateSignature(params, appSecret) {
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

### 3. ✅ 消息发送 API

位置：`src/api.ts`

功能：
- ✅ 发送文本消息
- ✅ 发送应用类消息 (msgType=1)
- ✅ @全员支持
- ✅ 通知指定人员 (notifyParams)

## 待实现的功能

### 1. 消息路由到 OpenClaw

需要将收到的消息转换为 OpenClaw 格式并路由到相应会话。

### 2. 媒体消息

需要实现图片、文件等媒体类型的发送。

### 3. 应用类消息

需要实现卡片消息、报表消息等高级格式。

## 测试命令

```bash
# 构建
npm run build

# 链接到 OpenClaw
openclaw plugins install -l /zed/workspace/projects/yunzhijiachannel

# 检查插件
openclaw plugins info yunzhijia

# 重启 Gateway
openclaw gateway restart
```

## 参考资料

- Telegram 插件：`/usr/lib/node_modules/openclaw/extensions/telegram/`
- Google Chat 插件：`/usr/lib/node_modules/openclaw/extensions/googlechat/`
- Nextcloud Talk 插件：`/usr/lib/node_modules/openclaw/extensions/nextcloud-talk/`
