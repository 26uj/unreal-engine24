import type { Ue4ConnectionConfig } from "../types";

export interface BridgePreset {
  id: string;
  label: string;
  description: string;
  code: string;
}

export const BRIDGE_PRESETS: BridgePreset[] = [
  {
    id: "selected-actors",
    label: "Inspect selected actors",
    description: "Prints label, class, and world location for every actor currently selected in the viewport.",
    code: `import unreal

actors = unreal.EditorLevelLibrary.get_selected_level_actors()
if not actors:
    print("No actors selected in the viewport.")
else:
    for a in actors:
        loc = a.get_actor_location()
        print(f"{a.get_actor_label()} ({a.get_class().get_name()}) -> X={loc.x:.1f}, Y={loc.y:.1f}, Z={loc.z:.1f}")`,
  },
  {
    id: "spawn-point-light",
    label: "Spawn Point Light",
    description: "Places a clean Stationary Point Light at world position (0, 0, 260) with undo support.",
    code: `import unreal

with unreal.ScopedEditorTransaction("Spawn Point Light from UE4.27 Bench"):
    light = unreal.EditorLevelLibrary.spawn_actor_from_class(
        unreal.PointLight,
        unreal.Vector(0.0, 0.0, 260.0),
        unreal.Rotator(0.0, 0.0, 0.0),
    )
    light.set_actor_label("PL_BenchLight")
    comp = light.get_component_by_class(unreal.PointLightComponent)
    comp.set_editor_property("intensity", 8.0)
    print("Spawned:", light.get_actor_label())`,
  },
  {
    id: "spawn-cube",
    label: "Spawn blockout Cube",
    description: "Spawns a basic static mesh cube scaled to 4m x 4m x 0.2m as a quick floor pad.",
    code: `import unreal

cube_mesh = unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cube")
with unreal.ScopedEditorTransaction("Spawn Floor Pad from UE4.27 Bench"):
    actor = unreal.EditorLevelLibrary.spawn_actor_from_class(
        unreal.StaticMeshActor,
        unreal.Vector(0.0, 0.0, 0.0),
        unreal.Rotator(0.0, 0.0, 0.0),
    )
    actor.set_actor_label("SM_FloorPad_Bench")
    actor.static_mesh_component.set_static_mesh(cube_mesh)
    actor.set_actor_scale3d(unreal.Vector(4.0, 4.0, 0.2))
    print("Spawned floor pad:", actor.get_actor_label())`,
  },
  {
    id: "create-folders",
    label: "Create Content folders",
    description: "Creates the standard UE 4.27.2 Content/ folder hierarchy safely if missing.",
    code: `import unreal

folders = [
    "/Game/Core",
    "/Game/Characters",
    "/Game/Environment",
    "/Game/Materials",
    "/Game/Textures",
    "/Game/UI",
    "/Game/VFX",
    "/Game/Audio",
    "/Game/Maps",
]
created = []
for f in folders:
    if not unreal.EditorAssetLibrary.does_directory_exist(f):
        unreal.EditorAssetLibrary.make_directory(f)
        created.append(f)
print("Created folders:" if created else "All folders already exist.", created)`,
  },
  {
    id: "save-level",
    label: "Save current level",
    description: "Saves the currently open UE 4.27.2 level to disk.",
    code: `import unreal

ok = unreal.EditorLevelLibrary.save_current_level()
print("Save current level:", "SUCCESS" if ok else "FAILED")`,
  },
  {
    id: "fix-redirectors",
    label: "Fix Content redirectors",
    description: "Runs asset registry scan and fixes redirector references inside /Game.",
    code: `import unreal

registry = unreal.AssetRegistryHelpers.get_asset_registry()
ar_filter = unreal.ARFilter(package_paths=["/Game"], recursive_paths=True, class_names=["ObjectRedirector"])
assets = registry.get_assets(ar_filter)
print("Redirectors found:", len(assets))
if assets:
    redirectors = [a.get_asset() for a in assets]
    unreal.AssetToolsHelpers.get_asset_tools().fixup_referencers(redirectors)
    print("Fixed redirectors.")`,
  },
];

export function generateBridgePythonScript(port: number): string {
  const safePort = Number.isInteger(port) && port >= 1024 && port <= 65535 ? port : 30015;
  return `"""
UE 4.27.2 Local Python Bridge for UE4.27 Bench
----------------------------------------------
Safe localhost-only HTTP bridge (127.0.0.1:${safePort}) running inside Unreal Engine 4.27.2.
Every unreal.* call executes safely on UE4's main Slate tick thread via queue.Queue.

How to run inside UE 4.27.2:
1. Enable Plugins: Edit -> Plugins ->
     - Python Editor Script Plugin
     - Editor Scripting Utilities
     - Remote Control API (optional, port 30010)
   Restart UE 4.27.2.
2. In UE 4.27.2: File -> Execute Python Script... -> select this file (ue427_bridge.py)
   (Or run via Output Log Python console: py "C:/path/to/ue427_bridge.py")
"""

import builtins
import contextlib
import io
import json
import queue
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import unreal

HOST = "127.0.0.1"
PORT = ${safePort}

# Prevent duplicate listeners if executed twice in the same editor session
_OLD_SERVER = getattr(builtins, "_ue427_bench_server", None)
if _OLD_SERVER is not None:
    try:
        _OLD_SERVER.shutdown()
        _OLD_SERVER.server_close()
        unreal.log("[UE4.27 Bench] Stopped previous bridge server.")
    except Exception:
        pass

_OLD_TICK = getattr(builtins, "_ue427_bench_tick_handle", None)
if _OLD_TICK is not None:
    try:
        unreal.unregister_slate_post_tick_callback(_OLD_TICK)
    except Exception:
        pass

_TASK_QUEUE = queue.Queue()


def _run_on_main_thread(fn, timeout=15.0):
    done = threading.Event()
    box = {}

    def _wrapper():
        try:
            box["result"] = fn()
        except Exception:
            box["error"] = traceback.format_exc()
        finally:
            done.set()

    _TASK_QUEUE.put(_wrapper)
    if not done.wait(timeout=timeout):
        return {"ok": False, "error": "Timed out waiting for Unreal Editor main thread."}
    if "error" in box:
        return {"ok": False, "error": box["error"]}
    return box["result"]


def _tick_callback(_delta_time):
    processed = 0
    while processed < 8:
        try:
            task = _TASK_QUEUE.get_nowait()
        except queue.Empty:
            break
        task()
        processed += 1


def _get_status():
    world = unreal.EditorLevelLibrary.get_editor_world()
    map_name = world.get_name() if world else "None"
    actors = unreal.EditorLevelLibrary.get_all_level_actors()
    selected = unreal.EditorLevelLibrary.get_selected_level_actors()
    return {
        "ok": True,
        "engineVersion": unreal.SystemLibrary.get_engine_version(),
        "mapName": map_name,
        "actorCount": len(actors),
        "selectedActors": [a.get_actor_label() for a in selected],
    }


def _get_actors():
    actors = unreal.EditorLevelLibrary.get_all_level_actors()
    items = []
    for a in actors[:250]:
        try:
            loc = a.get_actor_location()
            rot = a.get_actor_rotation()
            scale = a.get_actor_scale3d()
            items.append({
                "label": a.get_actor_label(),
                "name": a.get_name(),
                "className": a.get_class().get_name(),
                "location": [round(loc.x, 2), round(loc.y, 2), round(loc.z, 2)],
                "rotation": [round(rot.pitch, 2), round(rot.yaw, 2), round(rot.roll, 2)],
                "scale": [round(scale.x, 2), round(scale.y, 2), round(scale.z, 2)],
            })
        except Exception:
            continue
    return {"ok": True, "actors": items, "total": len(actors)}


def _exec_python_code(code):
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    ns = {"unreal": unreal}
    try:
        with contextlib.redirect_stdout(stdout_buf), contextlib.redirect_stderr(stderr_buf):
            exec(compile(code, "<ue427_bench>", "exec"), ns, ns)
        out = stdout_buf.getvalue()
        err = stderr_buf.getvalue()
        combined = (out + ("\\n" + err if err else "")).strip()
        return {"ok": True, "output": combined or "Executed successfully (no stdout)."}
    except Exception:
        return {"ok": False, "error": traceback.format_exc(), "output": stdout_buf.getvalue()}


def _exec_console(command):
    world = unreal.EditorLevelLibrary.get_editor_world()
    unreal.SystemLibrary.execute_console_command(world, command)
    return {"ok": True, "via": "python-bridge", "output": "Executed console command: " + command}


class _BridgeHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Suppress noisy per-request console spam
        return

    def _send_json(self, status_code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/status":
            res = _run_on_main_thread(_get_status, timeout=5.0)
            self._send_json(200 if res.get("ok") else 500, res)
            return
        if self.path == "/actors":
            res = _run_on_main_thread(_get_actors, timeout=8.0)
            self._send_json(200 if res.get("ok") else 500, res)
            return
        self._send_json(404, {"ok": False, "error": "Unknown endpoint"})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(min(length, 200000)).decode("utf-8", errors="replace")
        try:
            body = json.loads(raw) if raw else {}
        except Exception:
            self._send_json(400, {"ok": False, "error": "Invalid JSON body"})
            return

        if self.path == "/exec-python":
            code = str(body.get("code", "")).strip()
            if not code:
                self._send_json(400, {"ok": False, "error": "Missing 'code' field"})
                return
            res = _run_on_main_thread(lambda: _exec_python_code(code), timeout=15.0)
            self._send_json(200 if res.get("ok") else 500, res)
            return

        if self.path == "/console":
            cmd = str(body.get("command", "")).strip()
            if not cmd:
                self._send_json(400, {"ok": False, "error": "Missing 'command' field"})
                return
            res = _run_on_main_thread(lambda: _exec_console(cmd), timeout=5.0)
            self._send_json(200 if res.get("ok") else 500, res)
            return

        self._send_json(404, {"ok": False, "error": "Unknown endpoint"})


_tick_handle = unreal.register_slate_post_tick_callback(_tick_callback)
_server = ThreadingHTTPServer((HOST, PORT), _BridgeHandler)
_thread = threading.Thread(target=_server.serve_forever, daemon=True)
_thread.start()

builtins._ue427_bench_server = _server
builtins._ue427_bench_tick_handle = _tick_handle

unreal.log("[UE4.27 Bench] Local Python Bridge listening on http://%s:%d" % (HOST, PORT))
`;
}

export function generateRemoteControlIni(rcPort: number): string {
  const safeRc = Number.isInteger(rcPort) && rcPort >= 1024 && rcPort <= 65535 ? rcPort : 30010;
  return `; Add to Config/DefaultEngine.ini (requires Remote Control API & Python Editor Script plugins enabled)

[/Script/RemoteControl.RemoteControlSettings]
RemoteControlHttpServerPort=${safeRc}
RemoteControlWebSocketServerPort=30020
bAutoStartWebServer=True
bAutoStartWebSocketServer=True

[/Script/PythonScriptPlugin.PythonScriptPluginSettings]
bDeveloperMode=True
bRemoteExecution=True`;
}

export function generateLauncherBat(config: Ue4ConnectionConfig): string {
  const uePath = (config.ueInstallPath || "C:\\Program Files\\Epic Games\\UE_4.27").replace(/[\\/]+$/, "");
  const projPath = config.projectPath || "D:\\UE4Projects\\MyProject\\MyProject.uproject";
  return `@echo off
REM Launches UE 4.27.2 and automatically starts ue427_bridge.py on port ${config.bridgePort}
set "UE4_EXE=${uePath}\\Engine\\Binaries\\Win64\\UE4Editor.exe"
set "PROJECT=${projPath}"
set "BRIDGE_PY=%~dp0ue427_bridge.py"

"%UE4_EXE%" "%PROJECT%" -ExecutePythonScript="%BRIDGE_PY%"`;
}
