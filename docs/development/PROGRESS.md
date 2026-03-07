# 云之家 Channel 插件 - 搭建进度总结

**更新时间**: 2026-03-07 17:10  
**当前版本**: v1.0.25 (框架版本)  
**编译状态**: ✅ 通过

---

## 📊 整体进度：70%

### ✅ 已完成模块

| 模块 | 文件 | 状态 | 说明 |
|------|------|------|------|
| **项目结构** | package.json, tsconfig.json | ✅ 完成 | NPM 包配置完整 |
| **插件清单** | openclaw.plugin.json | ✅ 完成 | OpenClaw 插件元数据 |
| **入口文件** | src/index.ts | ✅ 完成 | 插件注册逻辑 |
| **Channel 框架** | src/channel-simple.ts | ✅ 完成 | OpenClaw Channel 接口实现 |
| **Runtime 适配** | src/runtime.ts | ✅ 完成 | PluginRuntime 封装 |
| **类型定义** | src/types.ts | ✅ 完成 | TypeScript 类型 |
| **签名验证** | src/crypto.ts | ✅ 完成 | HmacSHA1 签名计算与验证 |
| **Webhook 服务器** | src/webhook-server.ts | ✅ 完成 | HTTP 服务器框架 |
| **消息 API** | src/api.ts | ✅ 完成 | 发送消息到云之家 |
| **文档** | README.md, DEVELOPMENT.md | ✅ 完成 | 使用说明和开发笔记 |

### ⏳ 待完成模块

| 模块 | 工作量 | 优先级 | 说明 |
|------|--------|--------|------|
| **消息路由** | ~100 行 | 🔴 高 | 将收到的消息路由到 OpenClaw 会话 |
| **完整 Channel 实现** | ~200 行 | 🔴 高 | 参考 Telegram 完成所有接口 |
| **Webhook 集成** | ~50 行 | 🔴 高 | 连接 Webhook 服务器和消息处理 |
| **媒体消息** | ~150 行 | 🟡 中 | 图片、文件等媒体类型 |
| **应用类消息** | ~100 行 | 🟡 中 | 卡片消息、报表消息 |
| **测试用例** | 可选 | 🟢 低 | Vitest 单元测试 |

---

## 📁 项目文件结构

```
yunzhijiachannel/
├── package.json              ✅ NPM 配置
├── openclaw.plugin.json      ✅ 插件清单
├── tsconfig.json             ✅ TypeScript 配置
├── README.md                 ✅ 使用说明
├── DEVELOPMENT.md            ✅ 开发笔记
├── YUNZHIJIA_API.md          ✅ API 接口文档
├── .gitignore                ✅ Git 忽略
├── src/
│   ├── index.ts              ✅ 插件入口
│   ├── channel-simple.ts     ✅ Channel 框架 (简化版)
│   ├── channel-full.ts.bak   ⚠️  完整版 (有类型错误)
│   ├── runtime.ts            ✅ Runtime 适配
│   ├── types.ts              ✅ 类型定义
│   ├── crypto.ts             ✅ 签名验证
│   ├── webhook-server.ts     ✅ Webhook 服务器
│   └── api.ts                ✅ 消息发送 API
└── dist/                     ✅ 编译输出
    ├── index.js
    ├── channel-simple.js
    ├── runtime.js
    ├── types.js
    ├── crypto.js
    ├── webhook-server.js
    └── api.js
```

---

## 🎯 核心功能实现状态

### 1. ✅ 签名验证 (src/crypto.ts)

```typescript
// 计算签名
export function calculateSignature(params, appSecret): string {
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

// 验证签名
export function verifySignature(sign, body, appSecret): boolean {
  const calculatedSign = calculateSignature(body, appSecret);
  return sign === calculatedSign;
}
```

### 2. ✅ Webhook 服务器 (src/webhook-server.ts)

```typescript
export async function startWebhookServer(options) {
  // HTTP POST 端点
  // 签名验证
  // 会话管理 (30 分钟超时)
  // 异步消息处理
}
```

### 3. ✅ 消息发送 API (src/api.ts)

```typescript
export async function sendTextMessage({ webhookToken, content }) {
  const url = `https://www.yunzhijia.com/gateway/robot/webhook/send?yzjtype=0&yzjtoken=${webhookToken}`;
  const response = await axios.post(url, { content });
  return { messageId: `yj_${Date.now()}`, success: true };
}
```

### 4. ⏳ 消息路由 (待实现)

需要实现：
- 将 Webhook 收到的消息转换为 OpenClaw 格式
- 创建/获取会话上下文
- 调用 OpenClaw 处理流程
- 将回复发送回云之家

---

## 🚀 下一步工作

### 优先级 1: 完成消息路由

1. 在 `channel-simple.ts` 中实现完整的 `gateway.startAccount`
2. 将 `webhook-server.ts` 的 `onMessage` 回调连接到 OpenClaw
3. 实现消息格式转换

### 优先级 2: 测试和调试

1. 链接到 OpenClaw: `openclaw plugins install -l /zed/workspace/projects/yunzhijiachannel`
2. 配置测试账户
3. 启动 Gateway 测试 Webhook 接收
4. 测试消息发送

### 优先级 3: 完善功能

1. 实现媒体消息
2. 实现应用类消息
3. 添加单元测试

---

## 📝 配置示例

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
          allowFrom: ["user123"]
        }
      }
    }
  }
}
```

---

## 🔗 参考资料

- **API 文档**: `YUNZHIJIA_API.md`
- **Telegram 插件**: `/usr/lib/node_modules/openclaw/extensions/telegram/`
- **OpenClaw 插件文档**: `/tools/plugin`
- **云之家官方文档**: https://open.yunzhijia.com/
