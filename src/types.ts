/**
 * 云之家 Channel 插件类型定义
 */

export interface YunzhiJiaChannelConfig {
  enabled?: boolean;
  accounts?: Record<string, YunzhiJiaAccountConfig>;
}

export interface YunzhiJiaAccountConfig {
  enabled?: boolean;
  name?: string;
  appId: string;
  appSecret: string;
  token: string;
  webhookToken?: string;
  encodingAesKey?: string;
  webhookPath?: string;
  webhookPort?: number;
  webhookHost?: string;
  dmPolicy?: "pairing" | "allowlist" | "open" | "disabled";
  allowFrom?: string[];
  groupPolicy?: "open" | "allowlist" | "disabled";
  groupAllowFrom?: string[];
  groups?: Record<string, YunzhiJiaGroupConfig>;
}

export interface YunzhiJiaGroupConfig {
  requireMention?: boolean;
  groupPolicy?: "open" | "allowlist";
  allowFrom?: string[];
}

/**
 * 云之家消息接收格式 (POST body)
 */
export interface YunzhiJiaMessage {
  type: number;
  robotId: string;
  robotName: string;
  operatorOpenid: string;
  operatorName: string;
  time: number;
  msgId: string;
  content: string;
}

export interface YunzhiJiaWebhookRequest {
  signature: string;
  timestamp: number;
  nonce: string;
  encrypt?: string;
  msg_signature?: string;
}

export interface YunzhiJiaSendOptions {
  webhookToken: string;
  content: string;
  notifyParams?: Array<{ type: string; values: string[] }>;
}

export interface YunzhiJiaSendResult {
  messageId: string;
  success: boolean;
  error?: string;
}
