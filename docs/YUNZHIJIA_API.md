# 云之家 (YunzhiJia) 对话机器人 API 接口文档

> 来源：云之家开放平台官方文档  
> 整理时间：2026-02-24  
> 版本：v1.0

---

## 目录

1. [概述](#概述)
2. [消息接收接口](#消息接收接口)
3. [签名验证](#签名验证)
4. [会话管理](#会话管理)
5. [消息发送接口 (Webhook)](#消息发送接口-webhook)
6. [消息类型](#消息类型)
7. [通知功能](#通知功能)
8. [测试与调试](#测试与调试)
9. [常见问题](#常见问题)
10. [代码示例](#代码示例)

---

## 概述

### 对话机器人是什么

云之家对话机器人允许开发者通过 HTTPS 服务接收用户消息并发送回复，实现企业内部的智能助手集成。

### 对话流程

```
┌─────────┐    ① 用户@机器人    ┌─────────┐
│  用户   │ ─────────────────→ │ 云之家  │
└─────────┘                    └─────────┘
                                    │
                          ② POST 请求 (带签名)
                                    ↓
┌─────────┐                    ┌─────────────┐
│  用户   │ ←───────────────── │ 开发者服务器 │
└─────────┘   ④ 默认超时提示    └─────────────┘
     ↑                                │
     │                          ③ 3 秒内响应
     │                                │
     │                          ⑤ 异步处理
     │                                ↓
     │                          ┌─────────────┐
     │                          │ 云之家 API  │
     │                          └─────────────┘
     │                                │
     └────────────────────────────────┘
              ⑥ Webhook 推送回复
```

### 关键要求

| 项目 | 要求 |
|------|------|
| **响应时间** | 收到消息后 **3 秒内** 必须响应 |
| **内容长度** | 单条消息最大 **3000 字符** |
| **协议** | 必须使用 **HTTPS** |
| **签名验证** | 所有接收请求必须验证签名 |

---

## 消息接收接口

### 接口说明

当用户在云之家中 @机器人时，云之家会向开发者配置的 HTTPS 地址发起 POST 请求。

### 请求格式

#### HTTP Header

```http
Content-Type: application/json; charset=utf-8
sign: xxxxxxxxxx
sessionId: XXXXXX
```

#### HTTP Body

```json
{
  "type": 2,
  "robotId": "xxxx",
  "robotName": "提醒机器人",
  "operatorOpenid": "xxxx",
  "operatorName": "小明同学",
  "time": 1599727083000,
  "msgId": "xxx",
  "content": "多喝热水，身体健康"
}
```

### 请求参数说明

#### Header 参数

| 参数 | 说明 | 必填 |
|------|------|------|
| `Content-Type` | 固定为 `application/json; charset=utf-8` | 是 |
| `sign` | 签名值，用于验证请求合法性 | 是 |
| `sessionId` | 会话 ID，用于会话跟踪 | 是 |

#### Body 参数

| 参数 | 类型 | 说明 | 必填 |
|------|------|------|------|
| `type` | int | 消息类型，只支持文本 (type=2) | 是 |
| `robotId` | String | 加密的机器人 ID | 是 |
| `robotName` | String | 机器人名称 | 是 |
| `operatorOpenid` | String | 加密的发送者 ID | 是 |
| `operatorName` | String | 发送者名称 | 是 |
| `msgId` | String | 加密的消息 ID | 是 |
| `content` | String | 消息内容 | 是 |
| `time` | long | 当前时间戳 (毫秒) | 是 |

### 响应格式

```json
{
  "success": true,
  "data": {
    "type": 2,
    "content": "好风凭借力，送我上青云"
  }
}
```

### 响应参数说明

| 参数 | 类型 | 说明 | 必填 |
|------|------|------|------|
| `success` | boolean | 请求是否成功 (true-成功，false-失败) | 是 |
| `type` | int | 消息类型，目前仅支持 type=2 | 是 |
| `content` | String | 返回的消息内容 | 是 |

> **注意**: 如果无法在 3 秒内处理完成，可以先返回空 content，然后通过 Webhook 异步推送结果。

### 快速响应示例

```json
{
  "success": true,
  "data": {
    "type": 2,
    "content": ""
  }
}
```

---

## 签名验证

### 概述

`sign` 是每次请求的签名信息，开发者需进行验证以判定是否是来自云之家的合法请求，避免仿冒请求。

### 签名计算方法

1. **拼接摘要信息**: 将以下参数用逗号 `,` 连接
   ```
   robotId,robotName,operatorOpenid,operatorName,time,msgId,content
   ```

2. **计算签名**: 使用 `HmacSHA1` 算法 + `appSecret` 计算签名

3. **Base64 编码**: 对签名结果进行 Base64 encode

```
最终签名 = Base64(HmacSHA1(摘要信息，appSecret))
```

### Java 代码示例

```java
package util;

import org.apache.commons.codec.binary.Base64;
import org.apache.commons.lang3.StringUtils;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

public class Test {
    private static final String HMAC_SHA1_ALGORITHM = "HmacSHA1";
    
    public static void main(String[] args) throws NoSuchAlgorithmException, InvalidKeyException {
        String secret = "test-secret";
        String summaryInfo = getSummaryInfo();
        
        SecretKeySpec signKey = new SecretKeySpec(secret.getBytes(), HMAC_SHA1_ALGORITHM);
        Mac mac = Mac.getInstance(HMAC_SHA1_ALGORITHM);
        mac.init(signKey);
        byte[] signData = mac.doFinal(summaryInfo.getBytes());
        byte[] result = Base64.encodeBase64(signData);
        
        System.out.println(new String(result));
    }
    
    private static String getSummaryInfo() {
        String robotId = "this is robotId";
        String robotName = "this is robotName";
        String operatorOpenid = "this is operatorOpenid";
        String operatorName = "this is operatorName";
        String time = "" + new Date().getTime();
        String msgId = "this is msgId";
        String content = "this is content";
        
        return StringUtils.join(new String[]{
            robotId, robotName, operatorOpenid, operatorName, time, msgId, content
        }, ",");
    }
}
```

### Node.js 代码示例

```javascript
const crypto = require('crypto');

function calculateSignature(params, appSecret) {
  const { robotId, robotName, operatorOpenid, operatorName, time, msgId, content } = params;
  
  // 拼接摘要信息
  const digest = [robotId, robotName, operatorOpenid, operatorName, time, msgId, content].join(',');
  
  // HmacSHA1 签名
  const signature = crypto
    .createHmac('sha1', appSecret)
    .update(digest)
    .digest('base64');
  
  return signature;
}

function verifySignature(req, appSecret) {
  const receivedSign = req.headers.sign;
  const calculatedSign = calculateSignature(req.body, appSecret);
  
  return receivedSign === calculatedSign;
}
```

### 验证流程

```
收到请求
    ↓
提取 body 参数
    ↓
拼接摘要信息
    ↓
HmacSHA1 + appSecret 计算
    ↓
Base64 编码
    ↓
与 header 中的 sign 对比
    ↓
一致 → 合法请求
不一致 → 非法请求 (返回 401)
```

---

## 会话管理

### SessionID 说明

云之家提供会话 ID 用于处理上下文语境，避免多个用户同时对话产生混淆。

### 会话规则

| 规则 | 说明 |
|------|------|
| **相同 SessionID** | 同一个用户在同一个群组与同一个机器人的多次对话 |
| **会话超时** | 会话 ID 保存 **30 分钟**，超时后自动失效 |
| **新会话** | 超时后用户再次发消息会生成新的 SessionID |

### 使用建议

```javascript
// 构建会话键
const sessionKey = `${robotId}:${sessionId}`;

// 存储会话上下文
await sessionStore.set(sessionKey, {
  userId: operatorOpenid,
  messages: [],
  lastActiveAt: Date.now()
}, { ttl: 30 * 60 * 1000 }); // 30 分钟
```

---

## 消息发送接口 (Webhook)

### 接口地址

```
https://www.yunzhijia.com/gateway/robot/webhook/send?yzjtype=0&yzjtoken={yzjtoken}
```

### 参数说明

| 参数 | 位置 | 说明 |
|------|------|------|
| `yzjtype` | Query | 固定值 `0` |
| `yzjtoken` | Query | 授权码 (从机器人设置中复制) |

### 获取 Webhook

1. 进入群组设置 → 机器人设置
2. 找到已创建的机器人
3. 复制 Webhook 地址 (仅管理员可见)
4. `yzjtoken` 即为授权码，请妥善保管

> ⚠️ **安全提示**: 若怀疑 Webhook 已泄露，请删除该机器人再重建，使用新的 Webhook 地址。

### 请求方式

```bash
curl -X POST \
  -H "Content-Type: application/json" \
  -d '{"content": "大家好，我是天气预报机器人"}' \
  'https://www.yunzhijia.com/gateway/robot/webhook/send?yzjtype=0&yzjtoken=xxxxxxxxxxxxxxx'
```

---

## 消息类型

### 1. 文本消息

#### 请求格式

```json
{
  "content": "大家好，我是天气预报机器人，我将每天为大家推送天气信息。"
}
```

#### 参数说明

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `content` | String | 是 | 消息内容，最大 3000 字符 |

#### @全员功能

在 content 中添加 `@ALL` (不区分大小写) 可提醒所有人：

```json
{
  "content": "大家好，我是天气预报机器人，我将每天为大家推送天气信息。@ALL"
}
```

---

### 2. 应用类消息

#### 2.1 默认样式

```json
{
  "content": "张姝的周报。本周完成：群组机器人在线 DEMO",
  "msgType": 1,
  "param": {
    "appName": "工作汇报",
    "title": "张姝的工作汇报",
    "content": "标题：周报\r\n本周完成：群组机器人在线 DEMO；\r\n下周计划：同名@及高亮功能优化；",
    "lightAppId": "10619",
    "thumbUrl": "https://www.yunzhijia.com/mcloud/download.action?filename=101091429.png&type=1&t=1524560759000_4027",
    "webpageUrl": "https://www.yunzhijia.com",
    "customStyle": 0
  }
}
```

#### 2.2 主次内容样式 (customStyle=1)

```json
{
  "content": "张姝的周报。本周完成：群组机器人在线 DEMO",
  "msgType": 1,
  "param": {
    "appName": "工作汇报",
    "title": "张姝的工作汇报",
    "lightAppId": "10619",
    "thumbUrl": "https://www.yunzhijia.com/mcloud/download.action?filename=101091429.png&type=1&t=1524560759000_4027",
    "webpageUrl": "https://www.yunzhijia.com",
    "customStyle": 1,
    "primaryContent": "主要完成：群组机器人在线 DEMO",
    "content": "本周完成：群组机器人在线 DEMO；\r\n下周计划：同名@及高亮功能优化；"
  }
}
```

#### 2.3 内嵌图表样式 (customStyle=2)

```json
{
  "content": "累计完成收款率",
  "msgType": 1,
  "param": {
    "appName": "报表秀秀",
    "title": "累计完成收款率",
    "lightAppId": "10619",
    "thumbUrl": "https://www.yunzhijia.com/mcloud/download.action?filename=101091429.png&type=1&t=1524560759000_4027",
    "webpageUrl": "https://www.yunzhijia.com",
    "customStyle": 2,
    "contentUrl": "https://www.yunzhijia.com/connecterp-lapp/public/img/photo-example2.png"
  }
}
```

#### 应用类消息参数说明

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `content` | String | 是 | 消息摘要 (显示在通知栏) |
| `msgType` | int | 是 | 消息类型：`1`=应用消息 |
| `param.appName` | String | 是 | 应用名称 |
| `param.title` | String | 是 | 消息标题 |
| `param.content` | String | 否 | 详细内容 |
| `param.lightAppId` | String | 否 | 轻应用 ID |
| `param.thumbUrl` | String | 否 | 缩略图 URL |
| `param.webpageUrl` | String | 否 | 点击跳转 URL |
| `param.customStyle` | int | 否 | 样式：0-默认，1-主次内容，2-内嵌图表 |
| `param.primaryContent` | String | 否 | 主要内容 (customStyle=1 时使用) |
| `param.contentUrl` | String | 否 | 内嵌图片 URL (customStyle=2 时使用) |

---

### 3. 消息卡片类型

> 消息卡片格式与应用类消息类似，具体样式可在云之家管理后台配置。

---

## 通知功能

### @全员

在文本消息 content 中添加 `@ALL` 或 `@all`:

```json
{
  "content": "重要通知：今天下午 3 点召开全员会议。@ALL"
}
```

### @指定人员

通过 `notifyParams` 参数指定通知对象：

```json
{
  "content": "早啊~喝点热水心情好",
  "notifyParams": [
    {
      "type": "mobiles",
      "values": [
        "1368*******",
        "1376*******",
        "1324*******",
        "1861*******"
      ]
    },
    {
      "type": "openIds",
      "values": [
        "5b6527cee***************",
        "5b65280ae***************",
        "5b652863e***************",
        "5b652885e***************"
      ]
    }
  ]
}
```

#### 通知参数说明

| 参数 | 类型 | 说明 |
|------|------|------|
| `type` | String | 通知类型：`mobiles`(手机号) 或 `openIds`(OpenID) |
| `values` | Array | 通知对象列表 |

#### 注意事项

| 事项 | 说明 |
|------|------|
| **手机号格式** | 仅支持中国 11 位手机号码 |
| **自动去重** | 通过手机号或 OpenID 通知的人员会自动去重 |
| **人数限制** | 总人数不能超过 **100 人**，过多时建议使用 @ALL |
| **群组成员** | 被通知的人必须在群组内，否则无法收到 |

---

## 测试与调试

### 机器人测试请求

配置消息接收地址后，云之家会主动发起一次测试请求验证地址有效性。

#### 测试请求格式

```http
HTTP HEADER
{
  "Content-Type": "application/json; charset=utf-8",
  "sign": "jy/WTAtltv5UVQVDOb0f4H4JPqw=",
  "sessionId": "XXXXXX"
}

HTTP BODY
{
  "type": 2,
  "robotId": "test-robotId",
  "robotName": "test-robotName",
  "operatorOpenid": "test-userId",
  "operatorName": "test-userName",
  "time": 1599727083000,
  "msgId": "test-msgId",
  "content": "你好，你能做什么呢？"
}
```

#### 测试请求特点

| 项目 | 说明 |
|------|------|
| **签名 Secret** | 使用 `test-secret` 计算签名 |
| **参数前缀** | 所有参数值都以 `test-` 开头 |
| **响应时间** | 必须在 **3 秒内** 响应 |
| **sessionId** | 随机生成的字符串 |

#### 测试签名计算

```javascript
// 测试请求的签名计算
const testParams = {
  robotId: 'test-robotId',
  robotName: 'test-robotName',
  operatorOpenid: 'test-userId',
  operatorName: 'test-userName',
  time: '1599727083000',
  msgId: 'test-msgId',
  content: '你好，你能做什么呢？'
};

const testSecret = 'test-secret';
const signature = calculateSignature(testParams, testSecret);
// 输出：jy/WTAtltv5UVQVDOb0f4H4JPqw=
```

---

## 常见问题

### 机器人创建时的常见错误

| 错误描述 | 原因 | 解决方案 |
|----------|------|----------|
| **请求响应状态码错误 (code=xxx)** | 对消息接收地址的请求失败，code 为 HTTP 响应码 | 检查服务器是否可访问，HTTPS 证书是否有效 |
| **请求响应时间超过 3 秒** | 请求超时 | 优化处理逻辑，先返回空响应再异步处理 |
| **请求响应结果格式不符合要求** | 返回的数据格式错误 | 确保返回格式符合文档要求 |

### 请求超时解决方案

如果无法在 3 秒内响应请求：

1. **先返回空响应**:
   ```json
   {
     "success": true,
     "data": {
       "type": 2,
       "content": ""
     }
   }
   ```

2. **异步处理后通过 Webhook 推送**:
   ```javascript
   app.post('/receive', async (req, res) => {
     // 立即返回空响应
     res.json({ success: true, data: { type: 2, content: '' } });
     
     // 异步处理
     processMessageAsync(req.body).then(result => {
       sendViaWebhook(result);
     });
   });
   ```

### 用户超时提示

若 3 秒内未收到响应，用户会看到默认提示：

> 哎呀，出现了点小问题，要不等会再试试？

---

## 代码示例

### 完整服务器示例 (Node.js)

```javascript
const express = require('express');
const crypto = require('crypto');
const axios = require('axios');

const app = express();
app.use(express.json());

const APP_SECRET = process.env.YUNZHIJIA_APP_SECRET;
const WEBHOOK_TOKEN = process.env.YUNZHIJIA_WEBHOOK_TOKEN;
const WEBHOOK_URL = `https://www.yunzhijia.com/gateway/robot/webhook/send?yzjtype=0&yzjtoken=${WEBHOOK_TOKEN}`;

// 计算签名
function calculateSignature(params, secret) {
  const { robotId, robotName, operatorOpenid, operatorName, time, msgId, content } = params;
  const digest = [robotId, robotName, operatorOpenid, operatorName, time, msgId, content].join(',');
  return crypto
    .createHmac('sha1', secret)
    .update(digest)
    .digest('base64');
}

// 验证签名
function verifySignature(req, secret) {
  const receivedSign = req.headers.sign;
  const calculatedSign = calculateSignature(req.body, secret);
  return receivedSign === calculatedSign;
}

// 发送消息到云之家
async function sendToYunzhiJia(content, notifyParams = null) {
  const payload = { content };
  if (notifyParams) {
    payload.notifyParams = notifyParams;
  }
  
  const response = await axios.post(WEBHOOK_URL, payload, {
    headers: { 'Content-Type': 'application/json' }
  });
  
  return response.data;
}

// 接收消息
app.post('/receive', async (req, res) => {
  // 1. 验证签名
  if (!verifySignature(req, APP_SECRET)) {
    return res.status(401).json({ success: false, error: 'Invalid signature' });
  }
  
  // 2. 立即返回 (3 秒内)
  res.json({ success: true, data: { type: 2, content: '' } });
  
  // 3. 异步处理消息
  const { content, operatorOpenid, sessionId } = req.body;
  
  try {
    // 处理业务逻辑
    const reply = await processUserMessage(content, operatorOpenid, sessionId);
    
    // 通过 Webhook 发送回复
    await sendToYunzhiJia(reply);
  } catch (error) {
    console.error('处理消息失败:', error);
  }
});

// 模拟消息处理
async function processUserMessage(content, userId, sessionId) {
  // 这里实现你的业务逻辑
  return `收到您的消息：${content}`;
}

app.listen(3000, () => {
  console.log('YunzhiJia bot server running on port 3000');
});
```

### cURL 测试命令

#### 测试接收接口

```bash
# 计算测试签名
SIGNATURE=$(echo -n "test-robotId,test-robotName,test-userId,test-userName,1599727083000,test-msgId,你好，你能做什么呢？" | openssl dgst -sha1 -hmac "test-secret" -binary | base64)

# 发送测试请求
curl -X POST https://your-server.com/receive \
  -H "Content-Type: application/json; charset=utf-8" \
  -H "sign: $SIGNATURE" \
  -H "sessionId: test-session-123" \
  -d '{
    "type": 2,
    "robotId": "test-robotId",
    "robotName": "test-robotName",
    "operatorOpenid": "test-userId",
    "operatorName": "test-userName",
    "time": 1599727083000,
    "msgId": "test-msgId",
    "content": "你好，你能做什么呢？"
  }'
```

#### 测试发送接口

```bash
# 发送文本消息
curl -X POST 'https://www.yunzhijia.com/gateway/robot/webhook/send?yzjtype=0&yzjtoken=YOUR_TOKEN' \
  -H "Content-Type: application/json" \
  -d '{"content": "测试消息 @ALL"}'

# 发送应用类消息
curl -X POST 'https://www.yunzhijia.com/gateway/robot/webhook/send?yzjtype=0&yzjtoken=YOUR_TOKEN' \
  -H "Content-Type: application/json" \
  -d '{
    "content": "工作汇报",
    "msgType": 1,
    "param": {
      "appName": "工作汇报",
      "title": "本周工作总结",
      "content": "完成项目上线",
      "webpageUrl": "https://example.com"
    }
  }'
```

---

## 附录

### 错误码参考

| HTTP 状态码 | 说明 |
|------------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 签名验证失败 |
| 408 | 响应超时 |
| 500 | 服务器内部错误 |

### 安全建议

| 建议 | 说明 |
|------|------|
| **HTTPS** | 必须使用 HTTPS 部署接收端点 |
| **签名验证** | 生产环境必须启用签名验证 |
| **Token 保管** | webhookToken 不要泄露，不要提交到代码仓库 |
| **环境变量** | appSecret 和 webhookToken 通过环境变量配置 |
| **访问日志** | 记录所有请求便于排查问题 |

### 参考资料

- 云之家开放平台：https://open.yunzhijia.com/
- 云之家文档中心：https://www.yunzhijia.com/opendocs/

---

*本文档基于云之家官方文档整理，如有更新请以官方文档为准。*
