# 云之家 Channel 插件 - 生产配置完成

**完成时间**: 2026-03-07 17:42  
**状态**: ✅ 已部署，等待云之家配置

> ⚠️ **安全提示**: 本文档中的敏感信息已脱敏。实际部署时请从云之家后台获取真实值，并妥善保管，切勿提交到版本控制系统。

---

## 🌐 网络配置

### 外网访问

- **外网地址**: `https://yunzhijiachannel.kingdee.space/`
- **内网端口**: `18790`
- **Webhook 路径**: `/yunzhijia/webhook/default`
- **完整 URL**: `https://yunzhijiachannel.kingdee.space/yunzhijia/webhook/default`

### 云之家 Webhook

- **发送消息地址**: `https://www.yunzhijia.com/gateway/robot/webhook/send`
- **yzjtype**: `12`
- **yzjtoken**: `<从云之家后台获取>`

---

## 🔐 认证信息

> ⚠️ **重要**: 以下敏感信息已脱敏，实际值需要从云之家后台获取并配置到 `/root/.openclaw/openclaw.json` 中。

| 项目 | 值 | 说明 |
|------|------|------|
| **appSecret** | `<YOUR_APP_SECRET>` | ⚠️ 敏感信息，从云之家后台获取 |
| **webhookToken** | `<YOUR_WEBHOOK_TOKEN>` | ⚠️ 敏感信息，从云之家后台获取 |
| **appId** | 待配置 | 需要在云之家后台获取 |
| **token** | 待配置 | 需要在云之家后台获取 |

### 获取方式

1. 登录云之家开放平台：https://open.yunzhijia.com/
2. 进入机器人管理 → 选择机器人 → 编辑
3. 复制相应的密钥信息

---

## ⚙️ OpenClaw 配置

配置文件：`/root/.openclaw/openclaw.json`

```json5
{
  "channels": {
    "yunzhijia": {
      "enabled": true,
      "accounts": {
        "default": {
          "enabled": true,
          "appId": "<YOUR_APP_ID>",
          "appSecret": "<YOUR_APP_SECRET>",
          "token": "<YOUR_TOKEN>",
          "webhookToken": "<YOUR_WEBHOOK_TOKEN>",
          "webhookPort": 18790,
          "webhookHost": "0.0.0.0",
          "dmPolicy": "open",
          "allowFrom": ["*"],
          "groupPolicy": "open",
          "groupAllowFrom": ["*"]
        }
      }
    }
  },
  "plugins": {
    "allow": ["yunzhijia"],
    "entries": {
      "yunzhijia": {
        "enabled": true
      }
    }
  }
}
```

> ⚠️ **安全提示**: 
> - 不要将真实密钥提交到 Git
> - 建议使用环境变量或密钥管理工具
> - 定期轮换密钥

---

## ✅ 当前状态

### 服务状态

| 项目 | 状态 | 说明 |
|------|------|------|
| **插件加载** | ✅ 已加载 | v2.0.0 |
| **端口监听** | ✅ 运行中 | 0.0.0.0:18790 |
| **Gateway** | ✅ 运行中 | - |
| **Webhook 路径** | ✅ 已配置 | /yunzhijia/webhook/default |

### 待完成配置

- [ ] 在云之家后台配置 appId
- [ ] 在云之家后台配置 token
- [ ] 在云之家配置消息接收地址
- [ ] 测试真实消息收发

---

## 📋 云之家后台配置步骤

### 1. 登录云之家开放平台

访问：https://open.yunzhijia.com/

### 2. 创建/编辑对话机器人

进入：机器人管理 → 选择机器人 → 编辑

### 3. 配置消息接收地址

```
消息接收地址：https://yunzhijiachannel.kingdee.space/yunzhijia/webhook/default
```

### 4. 复制必要信息

从云之家后台复制以下信息到 OpenClaw 配置：

- **应用 ID (appId)**: 从应用详情获取
- **Token**: 从消息配置获取
- **appSecret**: 从安全设置获取
- **webhookToken**: 从 Webhook 设置获取

### 5. 更新 OpenClaw 配置

编辑 `/root/.openclaw/openclaw.json`：

```json5
{
  "channels": {
    "yunzhijia": {
      "accounts": {
        "default": {
          "appId": "<从云之家复制>",
          "appSecret": "<从云之家复制>",
          "token": "<从云之家复制>",
          "webhookToken": "<从云之家复制>"
        }
      }
    }
  }
}
```

### 6. 重启 Gateway

```bash
openclaw gateway restart
```

---

## 🧪 测试步骤

### 1. 本地测试

```bash
cd /zed/workspace/projects/yunzhijiachannel
./test-webhook.sh
```

### 2. 查看日志

```bash
tail -f /tmp/openclaw/openclaw.log | grep yunzhijia
```

### 3. 云之家测试

1. 在云之家群组中 @机器人
2. 发送消息：`你好`
3. 查看是否收到回复

---

## 🔒 安全配置

### 当前配置（测试用）

```json5
{
  "dmPolicy": "open",
  "allowFrom": ["*"]
}
```

### 生产环境推荐

```json5
{
  "dmPolicy": "allowlist",
  "allowFrom": [
    "user_openid_1",
    "user_openid_2"
  ]
}
```

### 获取用户 OpenID

方法 1：查看日志
```bash
tail -f /tmp/openclaw/openclaw.log | grep operatorOpenid
```

方法 2：用户首次发消息后，从日志中提取

---

## 📊 监控命令

### 查看服务状态

```bash
# 检查端口
netstat -tlnp | grep 18790

# 检查进程
ps aux | grep openclaw

# 查看插件
openclaw plugins list | grep yunzhijia
```

### 查看日志

```bash
# 实时日志
tail -f /tmp/openclaw/openclaw.log | grep yunzhijia

# 最近 100 条
tail -100 /tmp/openclaw/openclaw.log | grep yunzhijia
```

### 测试 Webhook

```bash
# 本地测试
curl -X POST http://127.0.0.1:18790/yunzhijia/webhook/default \
  -H "Content-Type: application/json" \
  -d '{"type":2,"robotId":"test","robotName":"test","operatorOpenid":"user1","operatorName":"test","time":123,"msgId":"test","content":"hello"}'

# 外网测试（需要配置签名）
curl -X POST https://yunzhijiachannel.kingdee.space/yunzhijia/webhook/default \
  -H "Content-Type: application/json" \
  -H "sign: <签名>" \
  -d '{"type":2,"robotId":"test","robotName":"test","operatorOpenid":"user1","operatorName":"test","time":123,"msgId":"test","content":"hello"}'
```

---

## 🐛 故障排查

### 收不到消息

1. 检查云之家配置的消息地址是否正确
2. 检查外网映射是否正常
3. 检查防火墙设置
4. 查看 Gateway 日志

### 签名验证失败

1. 确认 appSecret 是否正确
2. 确认签名计算方法是否匹配

### 无法发送回复

1. 检查 webhookToken 是否正确
2. 检查网络连接
3. 查看日志中的错误信息

---

## 📝 下一步

### 立即可做

1. **配置 appId 和 token** - 从云之家后台获取并更新配置
2. **配置消息接收地址** - 在云之家后台设置
3. **测试消息收发** - 在云之家中 @机器人测试

### 后续优化

1. **配置白名单** - 限制允许的用户
2. **集成 AI 处理** - 实现智能回复
3. **添加监控告警** - 服务异常时通知

---

## 📞 联系信息

### 项目位置

```
/zed/workspace/projects/yunzhijiachannel/
```

### 文档

- `README.md` - 使用说明
- `DEPLOYMENT.md` - 部署指南
- `IMPLEMENTATION.md` - 实现细节
- `TEST_RESULTS.md` - 测试报告
- `YUNZHIJIA_API.md` - API 文档

### 日志位置

```
/tmp/openclaw/openclaw.log
```

---

## 🔐 安全最佳实践

1. **不要提交敏感信息到 Git**
   - 使用占位符或环境变量
   - 将真实值保存在安全的配置管理中

2. **定期轮换密钥**
   - 建议每 90 天轮换一次
   - 泄露后立即轮换

3. **限制访问权限**
   - 使用 allowFrom 白名单
   - 限制 Webhook 访问来源

4. **监控异常**
   - 定期检查日志
   - 设置异常告警

---

**配置完成时间**: 2026-03-07 17:42  
**版本**: v2.0.0  
**状态**: 等待云之家配置完成
