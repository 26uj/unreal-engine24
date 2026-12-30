export type AppView =
  | "assistant"
  | "builder"
  | "templates"
  | "troubleshooter"
  | "bridge"
  | "reference";

export type PlatformTarget =
  | "Windows 64-bit"
  | "Android (ASTC / ETC2)"
  | "Linux 64-bit"
  | "Oculus Quest (Android VR)";

export type WorkflowMode =
  | "Blueprint Only"
  | "C++ Only"
  | "Hybrid (Blueprint + C++)";

export type TrackId =
  | "third-person"
  | "first-person"
  | "archviz"
  | "vr-quest"
  | "cpp-blank";

export interface ProjectContext {
  projectName: string;
  projectType: string;
  platform: PlatformTarget;
  workflow: WorkflowMode;
}

export interface ChatImageAttachment {
  mimeType: string;
  data: string;
  previewUrl: string;
  name: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  image?: ChatImageAttachment;
  error?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface BuildStep {
  id: string;
  title: string;
  menuPath: string;
  instructions: string;
  pitfall?: string;
  askPrompt: string;
  isCustom?: boolean;
}

export interface BuildPhase {
  id: string;
  number: string;
  title: string;
  summary: string;
  steps: BuildStep[];
}

export interface ProjectTrack {
  id: TrackId;
  name: string;
  shortDesc: string;
  recommendedWorkflow: WorkflowMode;
  recommendedPlatform: PlatformTarget;
  phases: BuildPhase[];
}

export interface GeneratorParams {
  projectName: string;
  className: string;
  ueInstallPath: string;
  projectPath: string;
  buildConfig: "Development" | "Shipping" | "DebugGame";
  targetPlatform: "Win64" | "Android" | "Linux";
}

export type SnippetCategory =
  | "All"
  | "C++ Classes"
  | "Config (.ini)"
  | "Build (.cs)"
  | "Commands (CLI)"
  | "Structure";

export interface SnippetItem {
  id: string;
  title: string;
  category: Exclude<SnippetCategory, "All">;
  filename: string;
  language: string;
  description: string;
  code: string;
  note?: string;
}

export type ErrorCategory =
  | "All"
  | "Compiler / VS2019"
  | "Cook / Package"
  | "Blueprint"
  | "Lighting"
  | "Android / SDK"
  | "Editor / Project";

export interface ErrorEntry {
  id: string;
  title: string;
  category: Exclude<ErrorCategory, "All">;
  symptom: string;
  rootCause: string;
  fixes: string[];
  askPrompt: string;
}

export interface ShortcutItem {
  group: "Viewport" | "Actors & Transform" | "Blueprint Graph" | "Content Browser" | "Play & Debug";
  keys: string;
  action: string;
}

export interface ConsoleCommandItem {
  command: string;
  category: "Performance" | "Rendering" | "Physics & Collision" | "Memory & Debug";
  effect: string;
}

export interface NamingConventionItem {
  prefix: string;
  assetType: string;
  example: string;
  folder: string;
}

export interface Ue4ConnectionConfig {
  bridgePort: number;
  rcPort: number;
  ueInstallPath: string;
  projectPath: string;
}

export interface Ue4BridgeStatus {
  checkedAt: number;
  bridge: {
    connected: boolean;
    port: number;
    info: {
      ok?: boolean;
      engineVersion?: string;
      mapName?: string;
      actorCount?: number;
      selectedActors?: string[];
    } | null;
    error: string | null;
  };
  remoteControl: {
    connected: boolean;
    port: number;
    info: Record<string, unknown> | null;
    error: string | null;
  };
}

export interface Ue4ActorInfo {
  label: string;
  name: string;
  className: string;
  location: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

export interface Ue4ExecResult {
  ok: boolean;
  output?: string;
  error?: string;
  via?: string;
}
