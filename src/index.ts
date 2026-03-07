import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { yunzhijiaPlugin } from "./channel.js";
import { setYunzhiJiaRuntime } from "./runtime.js";

const plugin = {
  id: "yunzhijia",
  name: "金蝶云之家",
  description: "金蝶云之家 (YunzhiJia) 消息渠道插件",
  configSchema: {
    type: "object",
    additionalProperties: false,
    properties: {},
  },
  register(api: OpenClawPluginApi) {
    setYunzhiJiaRuntime(api.runtime);
    api.registerChannel({ plugin: yunzhijiaPlugin });
  },
};

export default plugin;
