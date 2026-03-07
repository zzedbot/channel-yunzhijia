import type { PluginRuntime } from "openclaw/plugin-sdk";

let runtime: PluginRuntime | undefined;

export function setYunzhiJiaRuntime(r: PluginRuntime) {
  runtime = r;
}

export function getYunzhiJiaRuntime(): PluginRuntime {
  if (!runtime) {
    throw new Error("YunzhiJia runtime not initialized");
  }
  return runtime;
}

export function hasYunzhiJiaRuntime(): boolean {
  return runtime !== undefined;
}
