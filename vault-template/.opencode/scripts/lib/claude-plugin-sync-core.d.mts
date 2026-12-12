// Types for claude-plugin-sync-core.mjs, for the TypeScript plugins.

export declare const HARNESS_PLUGINS: string[];

export declare function defaultClaudePluginsRoot(): string;
export declare function defaultOpenCodeGlobalRoot(): string;
export declare function pluginDir(name: string, marketplacesRoot?: string): string;
export declare function readEnabledPluginRefs(cwd?: string): Set<string>;
export declare function isPluginEnabled(name: string, cwd?: string): boolean;
export declare function enabledPluginDir(
  name: string,
  cwd?: string,
  marketplacesRoot?: string,
): string | null;

export interface PluginSkill {
  id: string;
  name: string;
  description?: string;
  autoinvoke?: boolean;
  path: string;
  content: string;
}

export declare function discoverPluginSkills(options?: {
  cwd?: string;
  marketplacesRoot?: string;
}): PluginSkill[];

export interface SyncReport {
  copied: string[];
  removed: string[];
  kept: string[];
}

export declare function syncUserPlugins(options?: {
  cwd?: string;
  marketplacesRoot?: string;
  openCodeGlobalRoot?: string;
}): SyncReport;
export declare function syncVaultAgents(cwd: string): SyncReport;

export declare function claudeAgentToOpenCode(text: string): string;

export interface PersonaInjection {
  characterName: string;
  level: string;
  full: string;
  reminder: string;
}

export declare function resolvePersonaInjection(options?: {
  cwd?: string;
  marketplacesRoot?: string;
}): PersonaInjection | null;
