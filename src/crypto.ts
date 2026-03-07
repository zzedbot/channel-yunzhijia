import crypto from "crypto";
import type { YunzhiJiaMessage, YunzhiJiaWebhookRequest } from "./types.js";

/**
 * 计算签名
 * @param params 请求参数
 * @param appSecret 应用密钥
 * @returns Base64 编码的签名
 */
export function calculateSignature(params: {
  robotId: string;
  robotName: string;
  operatorOpenid: string;
  operatorName: string;
  time: number | string;
  msgId: string;
  content: string;
}, appSecret: string): string {
  const { robotId, robotName, operatorOpenid, operatorName, time, msgId, content } = params;
  
  // 拼接摘要信息
  const digest = [robotId, robotName, operatorOpenid, operatorName, String(time), msgId, content].join(",");
  
  // HmacSHA1 签名 + Base64 编码
  return crypto
    .createHmac("sha1", appSecret)
    .update(digest)
    .digest("base64");
}

/**
 * 验证签名
 * @param sign 请求中的签名
 * @param body 请求体
 * @param appSecret 应用密钥
 * @returns 签名是否有效
 */
export function verifySignature(sign: string, body: YunzhiJiaMessage, appSecret: string): boolean {
  const calculatedSign = calculateSignature(body, appSecret);
  return sign === calculatedSign;
}

/**
 * 验证测试请求
 * 测试请求使用 "test-secret" 作为密钥，所有参数以 "test-" 开头
 */
export function isTestRequest(body: YunzhiJiaMessage): boolean {
  return body.robotId?.startsWith("test-") ?? false;
}

/**
 * 构建云之家响应
 */
export function buildResponse(content: string, success: boolean = true): { success: boolean; data: { type: number; content: string } } {
  return {
    success,
    data: {
      type: 2, // 文本消息
      content,
    },
  };
}

/**
 * 构建空响应 (用于快速响应，异步推送)
 */
export function buildEmptyResponse(): { success: boolean; data: { type: number; content: string } } {
  return buildResponse("");
}
