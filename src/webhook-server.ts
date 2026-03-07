import http from "http";
import type { YunzhiJiaMessage } from "./types.js";

export interface WebhookServerOptions {
  accountId: string;
  appId: string;
  appSecret: string;
  token: string;
  webhookPath: string;
  webhookPort: number;
  webhookHost: string;
  onMessage: (message: YunzhiJiaMessage, sessionId: string) => Promise<{ reply?: string }>;
  log: {
    info: (msg: string) => void;
    warn: (msg: string) => void;
    error: (msg: string) => void;
  };
  abortSignal?: AbortSignal;
}

export interface WebhookServer {
  close: () => Promise<void>;
  isRunning: () => boolean;
}

/**
 * 启动 Webhook 服务器
 */
export async function startWebhookServer(options: WebhookServerOptions): Promise<WebhookServer> {
  const {
    accountId,
    appSecret,
    webhookPath,
    webhookPort,
    webhookHost,
    onMessage,
    log,
    abortSignal,
  } = options;

  let server: http.Server;

  // 创建 HTTP 服务器
  server = http.createServer(async (req, res) => {
    // 只处理 POST 请求
    if (req.method !== "POST" || req.url !== webhookPath) {
      res.statusCode = 404;
      res.end("Not Found");
      return;
    }

    const sessionId = req.headers.sessionid as string | undefined;
    const sign = req.headers.sign as string | undefined;

    if (!sessionId) {
      log.warn(`[${accountId}] Missing sessionId`);
      res.statusCode = 400;
      res.end(JSON.stringify({ success: false, error: "Missing sessionId" }));
      return;
    }

    if (!sign) {
      log.warn(`[${accountId}] Missing sign header`);
      res.statusCode = 401;
      res.end(JSON.stringify({ success: false, error: "Missing sign" }));
      return;
    }

    // 读取请求体
    let body = "";
    for await (const chunk of req) {
      body += chunk;
    }

    try {
      const message: YunzhiJiaMessage = JSON.parse(body);

      // 验证签名 (跳过测试请求)
      if (!isTestRequest(message)) {
        const { verifySignature } = await import("./crypto.js");
        const isValid = verifySignature(sign, message, appSecret);
        if (!isValid) {
          log.warn(`[${accountId}] Invalid signature`);
          res.statusCode = 401;
          res.end(JSON.stringify({ success: false, error: "Invalid signature" }));
          return;
        }
      }

      log.info(`[${accountId}] Received message from ${message.operatorName}: ${message.content}`);

      // 立即返回空响应 (3 秒内)
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ success: true, data: { type: 2, content: "" } }));

      // 异步处理消息并获取回复
      const result = await onMessage(message, sessionId);
      
      // 如果有回复，记录日志（实际发送由 channel.ts 处理）
      if (result.reply) {
        log.info(`[${accountId}] AI 回复：${result.reply}`);
      }
    } catch (err) {
      log.error(`[${accountId}] Parse error: ${err}`);
      res.statusCode = 400;
      res.end(JSON.stringify({ success: false, error: "Invalid JSON" }));
    }
  });

  return new Promise((resolve, reject) => {
    server.listen(webhookPort, webhookHost, () => {
      log.info(`[${accountId}] Webhook server running at http://${webhookHost}:${webhookPort}${webhookPath}`);
      resolve({
        close: async () => {
          return new Promise((resolveClose) => {
            server.close(() => {
              log.info(`[${accountId}] Webhook server stopped`);
              resolveClose();
            });
          });
        },
        isRunning: () => server.listening,
      });
    });

    server.on("error", (err: Error) => {
      log.error(`[${accountId}] Webhook server error: ${err.message}`);
      reject(err);
    });

    // 监听 abort 信号
    abortSignal?.addEventListener("abort", () => {
      server.close();
    });
  });
}

/**
 * 判断是否是测试请求
 */
function isTestRequest(message: YunzhiJiaMessage): boolean {
  return message.robotId?.startsWith("test-") ?? false;
}
