#!/bin/bash
# 测试云之家 Webhook 接收

WEBHOOK_URL="http://127.0.0.1:18790/yunzhijia/webhook/default"
APP_SECRET="test-app-secret"

# 测试消息内容
ROBOT_ID="test-robot-id"
ROBOT_NAME="测试机器人"
OPERATOR_OPENID="user123"
OPERATOR_NAME="测试用户"
TIME=$(date +%s000)
MSG_ID="msg-$(date +%s)"
CONTENT="你好，机器人！"

# 计算签名
DIGEST="${ROBOT_ID},${ROBOT_NAME},${OPERATOR_OPENID},${OPERATOR_NAME},${TIME},${MSG_ID},${CONTENT}"
SIGNATURE=$(echo -n "$DIGEST" | openssl dgst -sha1 -hmac "$APP_SECRET" -binary | base64)

echo "发送测试请求到：$WEBHOOK_URL"
echo "签名：$SIGNATURE"
echo "消息内容：$CONTENT"
echo ""

# 发送 POST 请求
curl -X POST "$WEBHOOK_URL" \
  -H "Content-Type: application/json; charset=utf-8" \
  -H "sign: $SIGNATURE" \
  -H "sessionId: test-session-$(date +%s)" \
  -d "{
    \"type\": 2,
    \"robotId\": \"$ROBOT_ID\",
    \"robotName\": \"$ROBOT_NAME\",
    \"operatorOpenid\": \"$OPERATOR_OPENID\",
    \"operatorName\": \"$OPERATOR_NAME\",
    \"time\": $TIME,
    \"msgId\": \"$MSG_ID\",
    \"content\": \"$CONTENT\"
  }"

echo ""
echo ""
echo "请查看 OpenClaw 日志确认消息是否收到："
echo "tail -f /tmp/openclaw/openclaw.log | grep yunzhijia"
