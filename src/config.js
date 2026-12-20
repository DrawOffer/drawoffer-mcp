import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { DEFAULT_BASE_URL } from "./client.js";

export function defaultConfigPath(env = process.env) {
  const baseDir = env.XDG_CONFIG_HOME?.trim() || join(homedir(), ".config");
  return join(baseDir, "drawoffer", "config.json");
}

export function readStoredConfig(configPath = defaultConfigPath()) {
  try {
    const raw = readFileSync(configPath, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function resolveConfig({ env = process.env, configPath } = {}) {
  const stored = readStoredConfig(configPath ?? defaultConfigPath(env));
  const apiKey = env.DRAWOFFER_API_KEY?.trim() || (typeof stored.apiKey === "string" ? stored.apiKey.trim() : "");
  const baseUrl =
    env.DRAWOFFER_BASE_URL?.trim() ||
    (typeof stored.baseUrl === "string" && stored.baseUrl.trim()) ||
    DEFAULT_BASE_URL;
  return { apiKey, baseUrl };
}
