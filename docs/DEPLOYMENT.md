# 云之家 Channel 插件 - 生产环境部署指南

**更新时间**: 2026-03-07 17:35  
**外网地址**: https://yunzhijiachannel.kingdee.space/  
**内网端口**: 18790

---

## 🌐 网络配置

### 端口映射

```
外网 HTTPS: https://yunzhijiachannel.kingdee.space/
    ↓
内网 HTTP: http://127.0.0.1:18790/yunzhijia/webhook/default
```

### 云之家后台配置

登录云之家开放平台，配置对话机器人：

1. **应用配置**
   - 应用 ID: `YOUR_APP_ID`
   - 应用密钥：`YOUR_APP_SECRET`
   - Token: `YOUR_TOKEN`

2. **消息接收地址**
   ```
   https://yunzhijiachannel.kingdee.space/yunzhijia/webhook/default
   ```

3. **Webhook 配置**
   - 复制 Webhook Token
   - 填入 OpenClaw 配置的 `webhookToken` 字段

---

## ⚙️ OpenClaw 配置

### 1. 编辑配置文件

```bash
nano /root/.openclaw/openclaw.json
```

### 2. 更新云之家配置

```json5
{
  "channels": {
    "yunzhijia": {
      "enabled": true,
      "accounts": {
        "default": {
          "enabled": true,
          "appId": "从云之家获取",
          "appSecret": "从云之家获取",
          "token": "从云之家获取",
          "webhookToken": "从机器人设置复制",
          "webhookPort": 18790,
          "webhookHost": "0.0.0.0",
          "dmPolicy": "allowlist",
          "allowFrom": ["user1", "user2"],
          "groupPolicy": "allowlist",
          "groupAllowFrom": ["user1", "user2"]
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

### 3. 重启 Gateway

```bash
openclaw gateway restart
```

### 4. 验证服务

```bash
# 检查端口监听
netstat -tlnp | grep 18790

# 查看日志
tail -f /tmp/openclaw/openclaw.log | grep yunzhijia
```

应该看到：
```
[default] 启动云之家 webhook 服务 (path=/yunzhijia/webhook/default, port=18790)
[default] Webhook server running at http://0.0.0.0:18790/yunzhijia/webhook/default
```

---

## 🔒 安全配置

### 1. 访问控制

**DM 策略** (`dmPolicy`):
- `pairing` - 需要配对（默认）
- `allowlist` - 白名单模式（推荐）
- `open` - 开放模式（不推荐）
- `disabled` - 禁用

**白名单配置**:
```json5
{
  "dmPolicy": "allowlist",
  "allowFrom": ["user_openid_1", "user_openid_2"]
}
```

### 2. 获取用户 OpenID

方法 1：查看日志
```bash
tail -f /tmp/openclaw/openclaw.log | grep operatorOpenid
```

方法 2：使用测试脚本发送消息，从日志中提取

### 3. 插件安全

```json5
{
  "plugins": {
    "allow": ["yunzhijia"]  // 只允许信任的插件
  }
}
```

---

## 🧪 测试步骤

### 1. 本地测试

```bash
cd /zed/workspace/projects/yunzhijiachannel
./test-webhook.sh
```

### 2. 外网测试

```bash
# 使用 curl 测试外网地址
curl -X POST https://yunzhijiachannel.kingdee.space/yunzhijia/webhook/default \
  -H "Content-Type: application/json; charset=utf-8" \
  -H "sign: <签名>" \
  -H "sessionId: test-123" \
  -d '{"type":2,"robotId":"test","robotName":"test","operatorOpenid":"user1","operatorName":"test","time":123,"msgId":"test","content":"hello"}'
```

### 3. 云之家测试

1. 在云之家群组中 @机器人
2. 发送消息：`你好`
3. 查看日志确认收到和回复

---

## 📊 监控和日志

### 实时日志

```bash
tail -f /tmp/openclaw/openclaw.log | grep -E "(yunzhijia|webhook)"
```

### 日志级别

```json5
{
  "logging": {
    "level": "info",        // trace | debug | info | warn | error
    "consoleLevel": "info"
  }
}
```

### 关键日志

| 日志 | 说明 |
|------|------|
| `启动云之家 webhook 服务` | 服务启动成功 |
| `Webhook server running` | 端口监听成功 |
| `Received message from` | 收到消息 |
| `拒绝未授权用户` | 访问控制生效 |
| `已发送回复` | 回复成功 |
| `发送失败` | 需要检查 webhookToken |

---

## 🐛 故障排查

### 1. 收不到消息

**检查项**:
- [ ] 云之家配置的消息地址是否正确
- [ ] 外网映射是否正常
- [ ] 防火墙是否开放端口
- [ ] Gateway 是否运行

**测试命令**:
```bash
# 检查端口
netstat -tlnp | grep 18790

# 检查进程
ps aux | grep openclaw

# 测试本地访问
curl http://127.0.0.1:18790/yunzhijia/webhook/default
```

### 2. 签名验证失败

**检查项**:
- [ ] appSecret 是否正确
- [ ] 签名计算方法是否匹配

**测试**:
```bash
./test-webhook.sh  # 使用正确的签名
```

### 3. 无法发送回复

**检查项**:
- [ ] webhookToken 是否正确
- [ ] 网络是否通畅
- [ ] 云之家 Webhook 是否启用

**查看日志**:
```bash
tail /tmp/openclaw/openclaw.log | grep "发送失败"
```

### 4. 插件未加载

**检查项**:
- [ ] 插件路径是否正确
- [ ] 是否已编译
- [ ] 配置中是否启用

**命令**:
```bash
openclaw plugins list | grep yunzhijia
openclaw plugins info yunzhijia
```

---

## 📝 配置示例

### 完整配置示例

```json5
{
  "channels": {
    "yunzhijia": {
      "enabled": true,
      "accounts": {
        "default": {
          "enabled": true,
          "appId": "app_12345",
          "appSecret": "secret_abcdef",
          "token": "token_xyz",
          "webhookToken": "webhook_token_123",
          "webhookPort": 18790,
          "webhookHost": "0.0.0.0",
          "dmPolicy": "allowlist",
          "allowFrom": [
            "5b6527cee1234567890abcde",
            "5b65280ae1234567890abcdf"
          ],
          "groupPolicy": "allowlist",
          "groupAllowFrom": [
            "5b6527cee1234567890abcde"
          ],
          "groups": {
            "group_123": {
              "requireMention": true,
              "groupPolicy": "open"
            }
          }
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

---

## 🔧 维护命令

### 查看插件状态

```bash
openclaw plugins list
openclaw plugins info yunzhijia
```

### 更新插件

```bash
cd /zed/workspace/projects/yunzhijiachannel
npm run build
openclaw gateway restart
```

### 查看配置

```bash
openclaw config get channels.yunzhijia
```

### 重新加载配置

```bash
openclaw gateway restart
```

---

## 📞 获取帮助

### 日志位置

```bash
/tmp/openclaw/openclaw.log
```

### 插件文档

- `README.md` - 使用说明
- `IMPLEMENTATION.md` - 实现细节
- `TEST_RESULTS.md` - 测试报告
- `YUNZHIJIA_API.md` - API 文档

### 云之家文档

- 开放平台：https://open.yunzhijia.com/
- 开发文档：https://www.yunzhijia.com/opendocs/

---

## ✅ 部署检查清单

- [ ] 编译插件：`npm run build`
- [ ] 安装插件：`openclaw plugins install -l ...`
- [ ] 配置云之家应用信息
- [ ] 配置 Webhook Token
- [ ] 配置外网映射
- [ ] 配置 allowFrom 白名单
- [ ] 重启 Gateway
- [ ] 测试本地 Webhook
- [ ] 测试外网 Webhook
- [ ] 云之家真实消息测试
- [ ] 验证回复功能
- [ ] 检查日志无错误

---

**部署完成时间**: 2026-03-07  
**外网地址**: https://yunzhijiachannel.kingdee.space/  
**版本**: v1.0.25
