import {
  applyAccountNameToChannelSection,
  buildChannelConfigSchema,
  deleteAccountFromConfigSection,
  formatPairingApproveHint,
  getChatChannelMeta,
  normalizeAccountId,
  resolveAllowlistProviderRuntimeGroupPolicy,
  resolveDefaultGroupPolicy,
  setAccountEnabledInConfigSection,
  type ChannelMessageActionAdapter,
  type ChannelPlugin,
  type OpenClawConfig,
} from "openclaw/plugin-sdk";
import { getYunzhiJiaRuntime } from "./runtime.js";
import { startWebhookServer, type WebhookServer } from "./webhook-server.js";
import { sendTextMessage } from "./api.js";
import { verifySignature, isTestRequest, buildEmptyResponse, buildResponse } from "./crypto.js";
import type { YunzhiJiaMessage, YunzhiJiaAccountConfig } from "./types.js";

const meta = getChatChannelMeta("telegram");

const DEFAULT_ACCOUNT_ID = "default";

export interface YunzhiJiaAccount {
  accountId: string;
  name?: string;
  enabled: boolean;
  appId: string;
  appSecret: string;
  token: string;
  webhookToken?: string;
  encodingAesKey?: string;
  webhookPath?: string;
  webhookPort?: number;
  webhookHost?: string;
  config: {
    dmPolicy?: "pairing" | "allowlist" | "open" | "disabled";
    allowFrom?: string[];
    groupPolicy?: "open" | "allowlist" | "disabled";
    groupAllowFrom?: string[];
    groups?: Record<string, { requireMention?: boolean; groupPolicy?: "open" | "allowlist" }>;
  };
}

export interface YunzhiJiaProbe {
  ok: boolean;
  appInfo?: {
    name?: string;
    id?: string;
  };
  error?: string;
}

function resolveYunzhiJiaAccount(params: { cfg: OpenClawConfig; accountId?: string | null }): YunzhiJiaAccount {
  const accountId = params.accountId ?? DEFAULT_ACCOUNT_ID;
  const accounts = params.cfg.channels?.yunzhijia?.accounts;
  const accountConfig = accounts?.[accountId] as YunzhiJiaAccountConfig | undefined;

  if (!accountConfig) {
    return {
      accountId,
      name: undefined,
      enabled: true,
      appId: "",
      appSecret: "",
      token: "",
      config: {
        dmPolicy: "pairing",
        allowFrom: [],
        groupPolicy: "allowlist",
        groupAllowFrom: [],
        groups: {},
      },
    };
  }

  return {
    accountId,
    name: accountConfig.name,
    enabled: accountConfig.enabled ?? true,
    appId: accountConfig.appId ?? "",
    appSecret: accountConfig.appSecret ?? "",
    token: accountConfig.token ?? "",
    webhookToken: accountConfig.webhookToken,
    encodingAesKey: accountConfig.encodingAesKey,
    webhookPath: accountConfig.webhookPath,
    webhookPort: accountConfig.webhookPort,
    webhookHost: accountConfig.webhookHost,
    config: {
      dmPolicy: accountConfig.dmPolicy ?? "pairing",
      allowFrom: accountConfig.allowFrom ?? [],
      groupPolicy: accountConfig.groupPolicy ?? "allowlist",
      groupAllowFrom: accountConfig.groupAllowFrom ?? [],
      groups: accountConfig.groups,
    },
  };
}

function listYunzhiJiaAccountIds(cfg: OpenClawConfig): string[] {
  const accounts = cfg.channels?.yunzhijia?.accounts;
  if (!accounts) {
    return [DEFAULT_ACCOUNT_ID];
  }
  return Object.keys(accounts);
}

const yunzhijiaMessageActions: ChannelMessageActionAdapter = {
  listActions: () => [],
  extractToolSend: () => null,
  handleAction: async () => {
    throw new Error("YunzhiJia message actions not yet implemented");
  },
};

export const yunzhijiaPlugin: ChannelPlugin = {
  id: "yunzhijia",
  meta: {
    ...meta,
    id: "yunzhijia",
    label: "金蝶云之家",
    selectionLabel: "金蝶云之家 (Webhook)",
    docsPath: "/channels/yunzhijia",
    blurb: "金蝶云之家企业消息平台",
    aliases: ["yzj"],
    quickstartAllowFrom: true,
  },
  capabilities: {
    chatTypes: ["direct", "group"],
    reactions: false,
    threads: false,
    media: false,
    polls: false,
    nativeCommands: false,
    blockStreaming: false,
  },
  reload: { configPrefixes: ["channels.yunzhijia"] },
  configSchema: undefined,
  config: {
    listAccountIds: (cfg) => listYunzhiJiaAccountIds(cfg),
    resolveAccount: (cfg, accountId) => resolveYunzhiJiaAccount({ cfg, accountId }),
    defaultAccountId: () => DEFAULT_ACCOUNT_ID,
    setAccountEnabled: ({ cfg, accountId, enabled }) =>
      setAccountEnabledInConfigSection({
        cfg,
        sectionKey: "yunzhijia",
        accountId,
        enabled,
        allowTopLevel: false,
      }),
    deleteAccount: ({ cfg, accountId }) =>
      deleteAccountFromConfigSection({
        cfg,
        sectionKey: "yunzhijia",
        accountId,
        clearBaseFields: ["appId", "appSecret", "token", "name"],
      }),
    isConfigured: (account) => {
      return Boolean(account.appId?.trim() && account.appSecret?.trim() && account.token?.trim());
    },
    unconfiguredReason: (account) => {
      if (!account.appId?.trim()) return "appId not configured";
      if (!account.appSecret?.trim()) return "appSecret not configured";
      if (!account.token?.trim()) return "token not configured";
      return "not configured";
    },
    describeAccount: (account) => ({
      accountId: account.accountId,
      name: account.name ?? undefined,
      enabled: account.enabled,
      configured: Boolean(account.appId?.trim() && account.appSecret?.trim() && account.token?.trim()),
    }),
    resolveAllowFrom: ({ cfg, accountId }) =>
      (resolveYunzhiJiaAccount({ cfg, accountId }).config.allowFrom ?? []).map((entry) => String(entry)),
    formatAllowFrom: ({ allowFrom }) =>
      allowFrom
        .map((entry) => String(entry).trim())
        .filter(Boolean),
    resolveDefaultTo: () => undefined,
  },
  security: {
    resolveDmPolicy: ({ cfg, accountId, account }) => {
      const basePath = `channels.yunzhijia.accounts.${account.accountId}.`;
      return {
        policy: account.config.dmPolicy ?? "pairing",
        allowFrom: account.config.allowFrom ?? [],
        policyPath: `${basePath}dmPolicy`,
        allowFromPath: basePath,
        approveHint: formatPairingApproveHint("yunzhijia"),
        normalizeEntry: (raw) => raw.trim(),
      };
    },
    collectWarnings: ({ account, cfg }) => {
      const warnings: string[] = [];
      const defaultGroupPolicy = resolveDefaultGroupPolicy(cfg);
      const { groupPolicy } = resolveAllowlistProviderRuntimeGroupPolicy({
        providerConfigPresent: cfg.channels?.yunzhijia !== undefined,
        groupPolicy: account.config.groupPolicy,
        defaultGroupPolicy,
      });
      if (groupPolicy === "open") {
        warnings.push(
          `- 云之家群组：groupPolicy="open" 允许任何群组成员触发。建议设置 groupPolicy="allowlist" + groupAllowFrom 限制发送者。`,
        );
      }
      return warnings;
    },
  },
  groups: {
    resolveRequireMention: ({ cfg, accountId, groupId }) => {
      const account = resolveYunzhiJiaAccount({ cfg, accountId });
      const groupConfig = account.config.groups?.[groupId ?? ""];
      return groupConfig?.requireMention ?? true;
    },
    resolveToolPolicy: () => undefined,
  },
  messaging: {
    normalizeTarget: (target) => String(target).trim(),
    targetResolver: {
      looksLikeId: (id) => /^[a-zA-Z0-9_-]+$/.test(String(id)),
      hint: "<userId>",
    },
  },
  actions: yunzhijiaMessageActions,
  setup: {
    resolveAccountId: ({ accountId }) => normalizeAccountId(accountId),
    applyAccountName: ({ cfg, accountId, name }) =>
      applyAccountNameToChannelSection({
        cfg,
        channelKey: "yunzhijia",
        accountId,
        name,
      }),
    validateInput: () => null,
    applyAccountConfig: ({ cfg, accountId, input }) => {
      const namedConfig = applyAccountNameToChannelSection({
        cfg,
        channelKey: "yunzhijia",
        accountId,
        name: input.name,
      });
      return {
        ...namedConfig,
        channels: {
          ...namedConfig.channels,
          yunzhijia: {
            ...namedConfig.channels?.yunzhijia,
            enabled: true,
            accounts: {
              ...namedConfig.channels?.yunzhijia?.accounts,
              [accountId]: {
                ...namedConfig.channels?.yunzhijia?.accounts?.[accountId],
                enabled: true,
              },
            },
          },
        },
      };
    },
  },
  outbound: {
    deliveryMode: "direct",
    chunker: (text, limit) => {
      const chunks: string[] = [];
      let current = "";
      for (const char of text) {
        if (current.length >= limit) {
          chunks.push(current);
          current = "";
        }
        current += char;
      }
      if (current) chunks.push(current);
      return chunks;
    },
    chunkerMode: "text",
    textChunkLimit: 2000,
    sendText: async ({ to, text, accountId, replyToId }) => {
      const runtime = getYunzhiJiaRuntime();
      const cfg = runtime.config.loadConfig();
      const account = resolveYunzhiJiaAccount({ cfg, accountId: accountId ?? DEFAULT_ACCOUNT_ID });
      
      if (!account.webhookToken) {
        throw new Error(`云之家账户 ${account.accountId} 未配置 webhookToken`);
      }

      const result = await sendTextMessage({
        webhookToken: account.webhookToken,
        content: text,
      });

      if (!result.success) {
        throw new Error(`发送失败：${result.error}`);
      }

      return { channel: "yunzhijia", messageId: result.messageId };
    },
    sendMedia: async () => {
      throw new Error("媒体消息暂不支持");
    },
  },
  status: {
    defaultRuntime: {
      accountId: DEFAULT_ACCOUNT_ID,
      running: false,
      lastStartAt: null,
      lastStopAt: null,
      lastError: null,
    },
    probeAccount: async ({ account }) => {
      if (!account.appId?.trim() || !account.appSecret?.trim() || !account.token?.trim()) {
        return {
          ok: false,
          error: "配置不完整",
        };
      }
      return {
        ok: true,
        appInfo: {
          name: "云之家应用",
          id: account.appId,
        },
      };
    },
    buildAccountSnapshot: ({ account, probe, runtime }) => {
      return {
        accountId: account.accountId,
        name: account.name ?? undefined,
        enabled: account.enabled,
        configured: Boolean(account.appId?.trim() && account.appSecret?.trim() && account.token?.trim()),
        running: runtime?.running ?? false,
        lastStartAt: runtime?.lastStartAt ?? null,
        lastStopAt: runtime?.lastStopAt ?? null,
        lastError: runtime?.lastError ?? null,
        mode: "webhook",
        probe,
        lastInboundAt: null,
        lastOutboundAt: null,
      };
    },
  },
  gateway: {
    startAccount: async (ctx) => {
      const account = resolveYunzhiJiaAccount({ cfg: ctx.cfg, accountId: ctx.accountId });
      
      if (!account.appId?.trim() || !account.appSecret?.trim() || !account.token?.trim()) {
        throw new Error(`云之家账户 ${account.accountId} 配置不完整`);
      }

      const webhookPath = account.webhookPath ?? `/yunzhijia/webhook/${account.accountId}`;
      const webhookPort = account.webhookPort ?? 18789;
      const webhookHost = account.webhookHost ?? "0.0.0.0";

      ctx.log?.info?.(`[${account.accountId}] 启动云之家 webhook 服务 (path=${webhookPath}, port=${webhookPort})`);

      // 会话存储 (30 分钟超时)
      const sessionStore = new Map<string, { userId: string; lastActiveAt: number }>();

      const webhookServer = await startWebhookServer({
        accountId: account.accountId,
        appId: account.appId,
        appSecret: account.appSecret,
        token: account.token,
        webhookPath,
        webhookPort,
        webhookHost,
        abortSignal: ctx.abortSignal,
        log: {
          info: (msg) => ctx.log?.info?.(msg),
          warn: (msg) => ctx.log?.warn?.(msg),
          error: (msg) => ctx.log?.error?.(msg),
        },
        onMessage: async (message: YunzhiJiaMessage, sessionId: string) => {
          // 存储会话上下文 (本地缓存)
          const storageKey = `${account.appId}:${sessionId}`;
          sessionStore.set(storageKey, {
            userId: message.operatorOpenid,
            lastActiveAt: Date.now(),
          });

          // 清理过期会话 (30 分钟)
          const now = Date.now();
          for (const [key, value] of sessionStore.entries()) {
            if (now - value.lastActiveAt > 30 * 60 * 1000) {
              sessionStore.delete(key);
            }
          }

          // 检查发送者是否在 allowFrom 中
          const allowFrom = account.config.allowFrom ?? [];
          const isAllowed = allowFrom.length === 0 || allowFrom.includes(message.operatorOpenid);
          
          if (!isAllowed) {
            ctx.log?.warn?.(`[${account.accountId}] 拒绝未授权用户 ${message.operatorName} (${message.operatorOpenid})`);
            return {};
          }

          ctx.log?.info?.(`[${account.accountId}] 收到消息：${message.operatorName}: ${message.content}`);

          try {
            // 使用 runtime API
            const runtime = getYunzhiJiaRuntime();
            
            // 1. 先解析会话路由（获取正确的 sessionKey）
            const route = runtime.channel.routing.resolveAgentRoute({
              cfg: ctx.cfg,
              channel: "yunzhijia",
              accountId: account.accountId,
              peer: { kind: "direct", id: message.operatorOpenid },
            });

            ctx.log?.info?.(`[${account.accountId}] 路由到会话：${route.sessionKey}`);

            // 2. 构建消息上下文（明确指定 SessionKey）
            const ctxPayload = runtime.channel.reply.finalizeInboundContext({
              Body: message.content,
              BodyForAgent: message.content,
              From: `yunzhijia:${message.operatorOpenid}`,
              FromName: message.operatorName,
              Timestamp: message.time,
              ChatType: "direct" as const,
              Channel: "yunzhijia",
              AccountId: account.accountId,
              SessionKey: route.sessionKey,  // ← 关键修复：明确指定会话键
            });

            // 3. 记录会话
            const storePath = runtime.channel.session.resolveStorePath(undefined, { agentId: route.agentId });
            
            await runtime.channel.session.recordInboundSession({
              storePath,
              sessionKey: route.sessionKey,
              ctx: ctxPayload,
              onRecordError: (err: unknown) => {
                ctx.log?.error?.(`[${account.accountId}] 记录会话失败：${err}`);
              },
            });

            // 4. 触发 AI 处理并发送回复
            await runtime.channel.reply.dispatchReplyWithBufferedBlockDispatcher({
              ctx: ctxPayload,
              cfg: ctx.cfg,
              dispatcherOptions: {
                deliver: async (payload: { text?: string }) => {
                  const replyText = payload.text;
                  if (account.webhookToken && replyText) {
                    const result = await sendTextMessage({
                      webhookToken: account.webhookToken,
                      content: replyText,
                    });
                    if (result.success) {
                      ctx.log?.info?.(`[${account.accountId}] 已发送 AI 回复：${replyText}`);
                    } else {
                      ctx.log?.error?.(`[${account.accountId}] 发送失败：${result.error}`);
                    }
                  }
                },
                onError: (err: unknown, info: { kind: string }) => {
                  ctx.log?.error?.(`[${account.accountId}] AI 处理失败：${err}, kind: ${info.kind}`);
                },
              },
            });

            return { reply: "AI 已处理" };
          } catch (err) {
            ctx.log?.error?.(`[${account.accountId}] 处理消息错误：${err}`);
            return { reply: undefined };
          }
        },
      });

      return new Promise<void>((resolve) => {
        ctx.abortSignal?.addEventListener("abort", async () => {
          ctx.log?.info?.(`[${account.accountId}] 停止云之家 webhook 服务`);
          await webhookServer.close();
          resolve();
        });
      });
    },
    logoutAccount: async () => {
      return { cleared: false, loggedOut: false };
    },
  },
};
