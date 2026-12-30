import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = "gemini-helium";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

interface IncomingImage {
  mimeType: string;
  data: string;
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
  image?: IncomingImage;
}

interface ProjectContext {
  projectType?: string;
  platform?: string;
  workflow?: string;
  projectName?: string;
}

const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

function buildSystemInstruction(context: ProjectContext): string {
  const projectType = sanitizeLabel(context.projectType, "General UE 4.27.2 Project");
  const platform = sanitizeLabel(context.platform, "Windows 64-bit");
  const workflow = sanitizeLabel(context.workflow, "Hybrid (Blueprint + C++)");
  const projectName = sanitizeLabel(context.projectName, "MyProject");

  return [
    "You are an expert senior Unreal Engine 4.27.2 technical engineer helping a developer build projects manually in Unreal Engine 4.27.2.",
    "",
    "Strict Version Accuracy Rules (Unreal Engine 4.27.2):",
    "- Target ONLY Unreal Engine 4.27.2. Never give Unreal Engine 5 instructions as default (do not assume Lumen, Nanite, World Partition, One File Per Actor, MetaSounds, or UE5-only Blueprint/UI layouts).",
    "- Use UE 4.27.2 exact editor menu paths (for example: Edit → Project Settings → Engine → Input, File → Package Project → Windows (64-bit), Build → Build Lighting Only, Content Browser → Add/Import).",
    "- For input, use UE 4.27.2 Legacy Action Mappings and Axis Mappings (`BindAction`, `BindAxis`, `DefaultInput.ini`). Note that Enhanced Input is only an experimental plugin in 4.27 and not the default.",
    "- For lighting, use Lightmass (CPU or GPU Lightmass plugin), Stationary/Static lights, Reflection Captures, Lightmass Importance Volume, and SkyLight/Atmospheric Fog/Sky Atmosphere.",
    "- For C++ builds on Windows, target Visual Studio 2019 (MSVC v142 toolset), Windows 10 SDK, `.Build.cs` dependencies, `UnrealBuildTool`, and `RunUAT.bat BuildCookRun`.",
    "- For Android packaging in 4.27.2, reference Android Studio 4.0, SDK Platform 29/30, NDK r21b–r21e, and Gradle compatibility.",
    "- For physics, UE 4.27.2 defaults to PhysX (Chaos is preview/optional only).",
    "- For VFX, reference both Cascade (legacy) and Niagara (production in 4.27.2).",
    "- For Blueprint advice, write out exact node names, target pins, variable types, and execution pin order so the user can wire graphs manually without guesswork.",
    "",
    "Active User Project Context:",
    `- Project Name: ${projectName}`,
    `- Project Track: ${projectType}`,
    `- Target Platform: ${platform}`,
    `- Primary Workflow: ${workflow}`,
    "",
    "Response Style:",
    "- Be practical, structured, and immediately actionable for someone building manually inside the UE 4.27.2 editor or Visual Studio 2019.",
    "- Use clean markdown: short headings (`###`), numbered manual steps, exact menu paths in bold or inline code, and complete copy-ready C++ / `.ini` / `.Build.cs` / CLI code blocks with language tags (`cpp`, `ini`, `csharp`, `powershell`, `bash`).",
    "- Flag common UE 4.27.2 pitfalls (missing `*_API` macro, missing module in `.Build.cs`, overlapping Lightmap UVs, uncompiled Blueprints, stale `Intermediate/` or `Saved/` caches, unfixed redirectors).",
    "- If the user pastes an error log or attaches an editor screenshot, identify the exact root cause first, then provide the minimal ordered fix.",
    "- When the user asks to directly create, spawn, move, inspect, or automate tasks inside an open UE 4.27.2 editor, provide a complete, self-contained UE 4.27.2 Python script in a ```python code block (using `unreal.EditorLevelLibrary`, `unreal.EditorAssetLibrary`, `unreal.AssetToolsHelpers`, or `unreal.SystemLibrary` compatible with UE 4.27.2 Python 3.7). The user has a 'Run in UE4' button on Python code blocks when connected via the local UE4 Bridge tab.",
  ].join("\n");
}

function sanitizeLabel(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().slice(0, 80).replace(/[\r\n]/g, " ");
  return cleaned || fallback;
}

function validateMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 30) {
    return null;
  }
  const result: IncomingMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const msg = item as Record<string, unknown>;
    if (msg.role !== "user" && msg.role !== "assistant") return null;
    if (typeof msg.content !== "string") return null;
    const content = msg.content.trim().slice(0, 20000);
    let image: IncomingImage | undefined;
    if (msg.image && typeof msg.image === "object") {
      const img = msg.image as Record<string, unknown>;
      if (
        typeof img.mimeType === "string" &&
        ALLOWED_IMAGE_MIMES.has(img.mimeType) &&
        typeof img.data === "string" &&
        img.data.length > 0 &&
        img.data.length <= 6_000_000
      ) {
        image = { mimeType: img.mimeType, data: img.data };
      } else {
        return null;
      }
    }
    if (!content && !image) continue;
    result.push({ role: msg.role, content, image });
  }
  return result.length > 0 ? result : null;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage =
    err instanceof Error ? err.message : typeof err === "string" ? err : "Unknown upstream error";
  const lower = rawMessage.toLowerCase();

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: "Assistant service key is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      message:
        "The configured key was rejected or lacks permission. Please verify it in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Rate limit or quota reached. Please wait a moment and try again, or check your billing tier in Settings > Secrets.",
    };
  }
  return {
    status: 502,
    message: `Could not complete the assistant request: ${rawMessage.slice(0, 240)}`,
  };
}

function parseLocalPort(raw: unknown, fallback: number): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1024 || num > 65535) return fallback;
  return num;
}

async function fetchLocalJson(
  port: number,
  endpoint: string,
  options: RequestInit = {},
  timeoutMs = 3000
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`http://127.0.0.1:${port}${endpoint}`, {
      ...options,
      signal: controller.signal,
    });
    const text = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      parsed = { raw: text };
    }
    return { ok: response.ok, status: response.status, data: parsed };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Connection timed out"
          : err.message
        : "Unreachable";
    return { ok: false, status: 0, data: null, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Strictly localhost-only proxy endpoints for connecting a locally running instance to UE 4.27.2
  app.post("/api/ue4/status", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const bridgePort = parseLocalPort(body.bridgePort, 30015);
    const rcPort = parseLocalPort(body.rcPort, 30010);

    const [bridgeRes, rcRes] = await Promise.all([
      fetchLocalJson(bridgePort, "/status", { method: "GET" }, 2000),
      fetchLocalJson(rcPort, "/remote/info", { method: "GET" }, 2000),
    ]);

    res.json({
      checkedAt: Date.now(),
      bridge: {
        connected: bridgeRes.ok,
        port: bridgePort,
        info: bridgeRes.ok ? bridgeRes.data : null,
        error: bridgeRes.ok ? null : bridgeRes.error || `HTTP ${bridgeRes.status}`,
      },
      remoteControl: {
        connected: rcRes.ok,
        port: rcPort,
        info: rcRes.ok ? rcRes.data : null,
        error: rcRes.ok ? null : rcRes.error || `HTTP ${rcRes.status}`,
      },
    });
  });

  app.post("/api/ue4/actors", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const bridgePort = parseLocalPort(body.bridgePort, 30015);
    const result = await fetchLocalJson(bridgePort, "/actors", { method: "GET" }, 4000);
    if (!result.ok) {
      res.status(502).json({
        ok: false,
        error: result.error || `UE4 Python Bridge returned HTTP ${result.status}`,
      });
      return;
    }
    res.json(result.data ?? { ok: true, actors: [] });
  });

  app.post("/api/ue4/python", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const bridgePort = parseLocalPort(body.bridgePort, 30015);
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!code || code.length > 50000) {
      res.status(400).json({ ok: false, error: "Provide a non-empty Python script under 50 KB." });
      return;
    }

    const result = await fetchLocalJson(
      bridgePort,
      "/exec-python",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      },
      15000
    );

    if (!result.ok) {
      res.status(502).json({
        ok: false,
        error:
          (result.data?.error as string) ||
          result.error ||
          "Could not reach UE 4.27.2 Python Bridge on localhost. Make sure the app is running locally and ue427_bridge.py is active in Unreal Editor.",
      });
      return;
    }
    res.json(result.data ?? { ok: true, output: "" });
  });

  app.post("/api/ue4/console", async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const bridgePort = parseLocalPort(body.bridgePort, 30015);
    const rcPort = parseLocalPort(body.rcPort, 30010);
    const command = typeof body.command === "string" ? body.command.trim().slice(0, 1000) : "";
    if (!command) {
      res.status(400).json({ ok: false, error: "Provide a console command." });
      return;
    }

    // Prefer full Python bridge first
    const bridgeResult = await fetchLocalJson(
      bridgePort,
      "/console",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      },
      5000
    );

    if (bridgeResult.ok) {
      res.json(bridgeResult.data ?? { ok: true, via: "python-bridge" });
      return;
    }

    // Fallback to built-in UE 4.27.2 Remote Control API
    const rcResult = await fetchLocalJson(
      rcPort,
      "/remote/object/call",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectPath: "/Script/Engine.Default__KismetSystemLibrary",
          functionName: "ExecuteConsoleCommand",
          parameters: {
            WorldContextObject: "/Engine/Transient.UnrealEdEngine_0",
            Command: command,
          },
          generateTransaction: true,
        }),
      },
      5000
    );

    if (rcResult.ok) {
      res.json({ ok: true, via: "remote-control", output: `Executed via Remote Control: ${command}` });
      return;
    }

    res.status(502).json({
      ok: false,
      error:
        "Neither UE 4.27.2 Python Bridge (127.0.0.1:" +
        bridgePort +
        ") nor Remote Control API (127.0.0.1:" +
        rcPort +
        ") is reachable. Run this app locally alongside Unreal Editor.",
    });
  });

  app.post("/api/assistant", async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const messages = validateMessages(body?.messages);
    if (!messages) {
      res.status(400).json({ error: "Please provide at least one valid message (or supported PNG/JPG/WebP screenshot under 4MB)." });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "Assistant service key is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const context: ProjectContext =
      body?.context && typeof body.context === "object"
        ? (body.context as ProjectContext)
        : {};

    const inputSteps = messages.map((msg) => {
      if (msg.role === "assistant") {
        return {
          type: "model_output" as const,
          content: [{ type: "text" as const, text: msg.content }],
        };
      }
      const contentBlocks: Array<
        | { type: "text"; text: string }
        | { type: "image"; mime_type: string; data: string }
      > = [];
      if (msg.image) {
        contentBlocks.push({
          type: "image",
          mime_type: msg.image.mimeType,
          data: msg.image.data,
        });
      }
      contentBlocks.push({
        type: "text",
        text: msg.content || "Please analyze this Unreal Engine 4.27.2 screenshot and explain the next manual steps.",
      });
      return {
        type: "user_input" as const,
        content: contentBlocks,
      };
    });

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: MODEL,
        input: inputSteps,
        system_instruction: buildSystemInstruction(context),
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (res.writableEnded) break;
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          writeEvent({ type: "delta", text: event.delta.text });
        }
      }

      writeEvent({ type: "done" });
    } catch (err) {
      const formatted = formatApiError(err);
      writeEvent({ type: "error", message: formatted.message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`UE4.27 Bench server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
