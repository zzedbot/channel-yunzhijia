import axios from "axios";
import type { YunzhiJiaSendResult } from "./types.js";

const WEBHOOK_BASE_URL = "https://www.yunzhijia.com/gateway/robot/webhook/send";
const WEBHOOK_DEFAULT_PARAMS = "?yzjtype=12&yzjtoken=";

/**
 * 发送文本消息
 */
export async function sendTextMessage(params: {
  webhookToken: string;
  content: string;
  notifyParams?: Array<{ type: string; values: string[] }>;
}): Promise<YunzhiJiaSendResult> {
  const { webhookToken, content, notifyParams } = params;

  // 使用配置的 yzjtype=12
  const url = `${WEBHOOK_BASE_URL}${WEBHOOK_DEFAULT_PARAMS}${webhookToken}`;

  const payload: Record<string, unknown> = { content };
  if (notifyParams) {
    payload.notifyParams = notifyParams;
  }

  try {
    const response = await axios.post(url, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return {
      messageId: `yj_${Date.now()}`,
      success: true,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      messageId: `yj_${Date.now()}`,
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * 发送应用类消息
 */
export async function sendAppMessage(params: {
  webhookToken: string;
  content: string;
  param: {
    appName: string;
    title: string;
    content?: string;
    lightAppId?: string;
    thumbUrl?: string;
    webpageUrl?: string;
    customStyle?: 0 | 1 | 2;
    primaryContent?: string;
    contentUrl?: string;
  };
}): Promise<YunzhiJiaSendResult> {
  const { webhookToken, content, param } = params;

  const url = `${WEBHOOK_BASE_URL}?yzjtype=0&yzjtoken=${webhookToken}`;

  const payload = {
    content,
    msgType: 1,
    param,
  };

  try {
    const response = await axios.post(url, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return {
      messageId: `yj_${Date.now()}`,
      success: true,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      messageId: `yj_${Date.now()}`,
      success: false,
      error: errorMessage,
    };
  }
}
