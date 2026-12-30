import type {
  ConsoleCommandItem,
  ErrorEntry,
  GeneratorParams,
  NamingConventionItem,
  ProjectTrack,
  ShortcutItem,
  SnippetItem,
} from "../types";

export const PROJECT_TRACKS: ProjectTrack[] = [
  {
    id: "third-person",
    name: "Third-Person Action Prototype",
    shortDesc: "Character movement, spring-arm camera, combat/interact triggers, UMG HUD, and clean Win64 packaging.",
    recommendedWorkflow: "Hybrid (Blueprint + C++)",
    recommendedPlatform: "Windows 64-bit",
    phases: [
      {
        id: "tp-p1",
        number: "01",
        title: "Project Setup & Folder Structure",
        summary: "Initialize UE 4.27.2 project cleanly with scalable asset directories and version control.",
        steps: [
          {
            id: "tp-1-1",
            title: "Create Blank or Third-Person 4.27.2 project",
            menuPath: "Unreal Project Browser → Games → Blank / Third Person",
            instructions:
              "Choose Desktop / Console, Maximum Quality, Raytracing Disabled (unless your GPU needs DX12 RT), and Starter Content Off to keep initial cook size lean. Set the folder path without spaces or special characters.",
            pitfall: "Deep Windows paths over 260 characters break UnrealBuildTool and cook stages. Keep projects near drive root (e.g., D:\\UE4Projects\\MyGame).",
            askPrompt: "Walk me through the exact Unreal Project Browser settings for a new UE 4.27.2 Third-Person project with C++ enabled and Visual Studio 2019.",
          },
          {
            id: "tp-1-2",
            title: "Create Content folder skeleton",
            menuPath: "Content Browser → Right-click Content → New Folder",
            instructions:
              "Create top-level folders: Core, Characters, Environment, Materials, VFX, Audio, UI, Maps, and Animations. Place your project-specific assets inside a dedicated subfolder rather than mixing them into Engine or StarterContent.",
            askPrompt: "Give me a recommended Content folder structure for a UE 4.27.2 Third-Person action game and explain how to fix redirectors safely.",
          },
          {
            id: "tp-1-3",
            title: "Configure .gitignore before first commit",
            menuPath: "Project Root → .gitignore",
            instructions:
              "Ignore Binaries/, DerivedDataCache/, Intermediate/, Saved/, .vs/, *.sln, and Build/ (keep Build/*/FileOpenOrder or custom icons if needed). Track Config/, Content/, Source/, and your .uproject file.",
            askPrompt: "What files and folders should I commit vs ignore in Git LFS for an Unreal Engine 4.27.2 C++ and Blueprint project?",
          },
          {
            id: "tp-1-4",
            title: "Verify Visual Studio 2019 v142 toolchain (if using C++)",
            menuPath: "Edit → Editor Preferences → General → Source Code",
            instructions:
              "Confirm Source Code Editor is set to Visual Studio 2019. In VS Installer, verify 'Game development with C++', MSVC v142 build tools, Windows 10 SDK (10.0.18362 or newer), and .NET Framework 4.6.2+ targeting pack are installed.",
            pitfall: "UE 4.27.2 defaults to VS 2019. VS 2022 can work with tweaks, but v142 avoids mysterious linker errors.",
            askPrompt: "My UE 4.27.2 project fails to generate Visual Studio project files or compile C++. Which exact Visual Studio 2019 components do I need?",
          },
        ],
      },
      {
        id: "tp-p2",
        number: "02",
        title: "Input & Core Gameplay Framework",
        summary: "Wire GameMode, PlayerController, Character, and Legacy Action/Axis mappings.",
        steps: [
          {
            id: "tp-2-1",
            title: "Configure Legacy Action & Axis Mappings",
            menuPath: "Edit → Project Settings → Engine → Input → Bindings",
            instructions:
              "Add Action Mappings (Jump: SpaceBar, Interact: E, Attack: LeftMouseButton) and Axis Mappings (MoveForward: W=1, S=-1; MoveRight: D=1, A=-1; Turn: MouseX=1; LookUp: MouseY=-1).",
            pitfall: "Do not look for Enhanced Input inside default Project Settings in UE 4.27.2; standard Action/Axis Mappings are the production system in 4.27.",
            askPrompt: "How do I set up MoveForward, MoveRight, Turn, LookUp, Jump, and Interact input bindings manually in UE 4.27.2?",
          },
          {
            id: "tp-2-2",
            title: "Create GameMode, PlayerController, and Character",
            menuPath: "Content Browser → Core → Blueprint Class",
            instructions:
              "Create GM_MainGame (GameModeBase), PC_Main (PlayerController), and BP_PlayerCharacter (Character). Assign PC_Main and BP_PlayerCharacter inside GM_MainGame's Class Defaults.",
            askPrompt: "Explain how GameModeBase, PlayerController, Character, and PlayerState work together in UE 4.27.2 and how to assign them cleanly.",
          },
          {
            id: "tp-2-3",
            title: "Bind Default Maps & Global GameMode",
            menuPath: "Edit → Project Settings → Project → Maps & Modes",
            instructions:
              "Set Editor Startup Map and Game Default Map to your persistent test level (e.g., L_Sandbox), and set Default GameMode to GM_MainGame. Do not leave Untitled maps as defaults.",
            askPrompt: "What should I configure under Maps & Modes and Packaging Settings in UE 4.27.2 so my game boots straight into my main level?",
          },
          {
            id: "tp-2-4",
            title: "Configure SpringArm & Camera boom rotation",
            menuPath: "BP_PlayerCharacter → Components → SpringArm / Camera",
            instructions:
              "Disable 'Use Controller Rotation Yaw/Pitch/Roll' on the Character root. Enable 'Use Pawn Control Rotation' on the SpringArm, disable it on the Camera, and enable 'Orient Rotation to Movement' in CharacterMovement.",
            askPrompt: "My Third-Person character camera snaps weirdly or rotates with the capsule in UE 4.27.2. Which checkboxes should be on/off?",
          },
        ],
      },
      {
        id: "tp-p3",
        number: "03",
        title: "Interactions, Collision & UMG UI",
        summary: "Build decoupled actor interactions via Blueprint Interfaces and responsive HUD widgets.",
        steps: [
          {
            id: "tp-3-1",
            title: "Create a Blueprint Interface for interactions",
            menuPath: "Content Browser → Core → Blueprints → Blueprint Interface",
            instructions:
              "Create BPI_Interactable with a function `OnInteract(InstigatorActor: Actor)` and optional `GetPromptText() -> Text`. Implement it on doors, pickups, and NPCs to avoid hard Cast To chains and bloated memory loads.",
            askPrompt: "Show me step by step how to build a decoupled Line Trace interaction system using a Blueprint Interface (BPI_Interactable) in UE 4.27.2.",
          },
          {
            id: "tp-3-2",
            title: "Set up custom Collision Object Channel",
            menuPath: "Edit → Project Settings → Engine → Collision",
            instructions:
              "Add an `Interactable` trace channel (default Response: Ignore) so only interactable objects block your player's forward trace without hitting triggers or foliage.",
            askPrompt: "How do I configure custom Collision Channels and Presets in UE 4.27.2 so my interaction trace and overlap triggers never conflict?",
          },
          {
            id: "tp-3-3",
            title: "Create Event-Driven HUD Widget (UMG)",
            menuPath: "Content Browser → UI → User Interface → Widget Blueprint",
            instructions:
              "Create WBP_HUD and instantiate it inside PC_Main's BeginPlay (`Create Widget` → `Add to Viewport`). Update health, stamina, and prompts using Event Dispatchers instead of Property Bindings that tick every frame.",
            pitfall: "Binding UMG text/bars directly to Blueprint functions runs every single frame on the game thread.",
            askPrompt: "How do I update a UE 4.27.2 UMG HUD widget cleanly using Event Dispatchers instead of Tick or function bindings?",
          },
        ],
      },
      {
        id: "tp-p4",
        number: "04",
        title: "Lighting, Materials & Profiling",
        summary: "Tune Lightmass baking, Reflection Captures, and shader complexity before packaging.",
        steps: [
          {
            id: "tp-4-1",
            title: "Place Lightmass Importance Volume & Reflection Captures",
            menuPath: "Place Actors Panel → Volumes / Visual Effects",
            instructions:
              "Wrap the playable zone in a LightmassImportanceVolume. Place SphereReflectionCapture actors in key rooms and one Skylight (Stationary or Movable). Run Build → Build Lighting Only on Preview quality during blockout.",
            askPrompt: "What are the best manual lighting settings in UE 4.27.2 (DirectionalLight, SkyLight, Atmospheric Fog, PostProcessVolume) for a crisp outdoor scene?",
          },
          {
            id: "tp-4-2",
            title: "Verify Lightmap UVs & Mobility flags",
            menuPath: "Static Mesh Editor → Details → General Settings",
            instructions:
              "For Static meshes, confirm Light Map Coordinate Index points to UV Channel 1 (non-overlapping) and Light Map Resolution is a power of two (64–256 for props, 256–1024 for floors/walls).",
            pitfall: "Overlapping UVs on UV1 cause dark blotches and Lightmass warnings after baking.",
            askPrompt: "How do I fix dark splotches and overlapping Lightmap UV warnings on Static Meshes in UE 4.27.2?",
          },
          {
            id: "tp-4-3",
            title: "Run viewport performance checks",
            menuPath: "PIE Console (~) → stat unit / stat gpu",
            instructions:
              "Toggle `stat unit` to compare Frame, Game, Draw, and GPU milliseconds. Open View Mode → Optimization Viewmodes → Shader Complexity to spot overly expensive translucent or multi-layer materials.",
            askPrompt: "How do I read stat unit, stat gpu, and Shader Complexity in UE 4.27.2 to find and fix frame drops?",
          },
        ],
      },
      {
        id: "tp-p5",
        number: "05",
        title: "Cooking, Packaging & Pre-Ship Check",
        summary: "Fix redirectors, lock cooked maps, and produce a clean standalone build.",
        steps: [
          {
            id: "tp-5-1",
            title: "Fix Up Redirectors across Content",
            menuPath: "Content Browser → Right-click Content → Fix Up Redirectors in Folder",
            instructions:
              "Run Fix Up Redirectors after moving or renaming assets so cooked builds do not fail with missing soft/hard references.",
            askPrompt: "My moved assets are still leaving broken references when I package UE 4.27.2. How do I safely clean up redirectors?",
          },
          {
            id: "tp-5-2",
            title: "Restrict List of Maps to Package",
            menuPath: "Edit → Project Settings → Project → Packaging → Packaging (Advanced)",
            instructions:
              "Add only shipping levels to 'List of maps to include in a packaged build' so experimental sandbox maps and unused assets do not bloat cook time or final size.",
            askPrompt: "Walk me through the Packaging Settings checkboxes for a clean Windows 64-bit Shipping build in UE 4.27.2.",
          },
          {
            id: "tp-5-3",
            title: "Package Windows (64-bit) Shipping Build",
            menuPath: "File → Package Project → Build Configuration → Shipping → Windows (64-bit)",
            instructions:
              "Set Build Configuration to Shipping (or Development for console logs), choose an empty output directory outside the project folder, and verify the resulting .exe launches cleanly on another folder path.",
            pitfall: "Never package into the project's own root or Content folder.",
            askPrompt: "What's the exact RunUAT.bat BuildCookRun command to package a UE 4.27.2 Win64 Shipping build from PowerShell?",
          },
        ],
      },
    ],
  },
  {
    id: "first-person",
    name: "First-Person Shooter Core",
    shortDesc: "First-person camera rig, weapon actor & line trace/projectile firing, crosshair HUD, and enemy AI.",
    recommendedWorkflow: "Hybrid (Blueprint + C++)",
    recommendedPlatform: "Windows 64-bit",
    phases: [
      {
        id: "fp-p1",
        number: "01",
        title: "Core Rig & Viewmodel Setup",
        summary: "Separate world visibility from first-person arms mesh and configure FOV cleanly.",
        steps: [
          {
            id: "fp-1-1",
            title: "Attach Camera and First-Person Arms",
            menuPath: "BP_FPCharacter → Components",
            instructions:
              "Attach CameraComponent to CapsuleComponent at eye height (Z ≈ 64) with 'Use Pawn Control Rotation' enabled. Attach your first-person SkeletalMesh (arms) as a child of the Camera and check 'Only Owner See' + disable Cast Shadow.",
            askPrompt: "How do I set up a UE 4.27.2 First-Person arms rig and prevent weapons from clipping through walls?",
          },
          {
            id: "fp-1-2",
            title: "Set Field of View & Mouse Sensitivity",
            menuPath: "CameraComponent → Camera Settings / Project Settings → Input",
            instructions:
              "Use 85–95° horizontal FOV for responsive FPS feel. In Axis Mappings, verify Turn (`MouseX = 1.0`) and LookUp (`MouseY = -1.0`), then expose a float sensitivity multiplier in PlayerController.",
            askPrompt: "How do I add adjustable mouse sensitivity and invert-Y toggle in UE 4.27.2 using Legacy Input Mappings?",
          },
        ],
      },
      {
        id: "fp-p2",
        number: "02",
        title: "Weapon Actor & Ballistics",
        summary: "Implement hitscan traces, fire rate cooldowns, ammo tracking, and impact effects.",
        steps: [
          {
            id: "fp-2-1",
            title: "Create Base Weapon Actor (BP_WeaponBase)",
            menuPath: "Content Browser → Weapons → Blueprint Class → Actor",
            instructions:
              "Store MagazineSize, CurrentAmmo, FireRate, Range, and Damage as exposed variables. Attach weapon mesh to the `hand_r` or `weapon_r` socket on your FP arms skeleton.",
            askPrompt: "Show me how to design a modular BP_WeaponBase actor with hitscan LineTraceByChannel, fire rate timer, and reload logic in UE 4.27.2.",
          },
          {
            id: "fp-2-2",
            title: "Apply Damage & Surface Impact Decals",
            menuPath: "BP_WeaponBase → Fire Event Graph",
            instructions:
              "From the LineTrace Hit Result, call `Apply Point Damage` on Hit Actor, read Physical Material surface type, and spawn the matching Niagara/Cascade burst and decal.",
            askPrompt: "How do I use Physical Materials in UE 4.27.2 to spawn different bullet impact sounds and decals per surface?",
          },
        ],
      },
      {
        id: "fp-p3",
        number: "03",
        title: "AI Navigation & Packaging",
        summary: "Set up NavMesh, Behavior Trees, and verify packaged build performance.",
        steps: [
          {
            id: "fp-3-1",
            title: "Place NavMeshBoundsVolume & Press P",
            menuPath: "Place Actors → Volumes → NavMeshBoundsVolume",
            instructions:
              "Scale the volume around walkable floor space. Press `P` in the viewport to verify green navigable tiles appear across stairs and doorways.",
            askPrompt: "How do I build a basic patrol-and-chase enemy AI using AIController, Blackboard, and Behavior Tree in UE 4.27.2?",
          },
          {
            id: "fp-3-2",
            title: "Add AIModule if using C++ AI",
            menuPath: "Source/<Project>/<Project>.Build.cs",
            instructions:
              "Include `AIModule`, `GameplayTasks`, and `NavigationSystem` in `PublicDependencyModuleNames`, regenerate project files, and rebuild.",
            askPrompt: "Which modules must be added to .Build.cs for AIController, Behavior Trees, and NavigationSystem in UE 4.27.2?",
          },
          {
            id: "fp-3-3",
            title: "Package & smoke-test input focus",
            menuPath: "File → Package Project → Windows (64-bit)",
            instructions:
              "Ensure `Set Input Mode Game Only` and `Set Show Mouse Cursor = false` run on BeginPlay in PlayerController so clicking in the standalone build locks the cursor smoothly.",
            askPrompt: "In my packaged UE 4.27.2 FPS build, the mouse cursor stays visible or requires a second click. How do I fix input mode properly?",
          },
        ],
      },
    ],
  },
  {
    id: "archviz",
    name: "ArchViz Interior Walkthrough",
    shortDesc: "Clean CAD/FBX scale, GPU/CPU Lightmass baking, material instances, and high-res packaging.",
    recommendedWorkflow: "Blueprint Only",
    recommendedPlatform: "Windows 64-bit",
    phases: [
      {
        id: "av-p1",
        number: "01",
        title: "Project & Rendering Baseline",
        summary: "Configure color accuracy, Auto Exposure lock, and Static lighting support.",
        steps: [
          {
            id: "av-1-1",
            title: "Enable GPU Lightmass (Optional DX12 RTX)",
            menuPath: "Edit → Plugins → Built-in → GPU Lightmass",
            instructions:
              "On DX12 RTX GPUs, enable Ray Tracing + Virtual Texturing off (unless needed) and turn on the built-in GPU Lightmass plugin in UE 4.27.2 for drastically faster bounce lighting previews.",
            pitfall: "GPU Lightmass requires DirectX 12 RHI (`Default RHI = DirectX 12`) in Project Settings → Platforms → Windows.",
            askPrompt: "How do I enable and configure the built-in GPU Lightmass plugin in Unreal Engine 4.27.2 without crashes or out-of-memory errors?",
          },
          {
            id: "av-1-2",
            title: "Lock Post Process Auto Exposure",
            menuPath: "PostProcessVolume → Exposure → Unbound = True",
            instructions:
              "Set Metering Mode to `Manual` or set both Min and Max Brightness to `1.0` while balancing lights so brightness does not shift wildly when moving between dark corners and windows.",
            askPrompt: "Give me clean starting PostProcessVolume settings for a photorealistic interior ArchViz scene in UE 4.27.2.",
          },
        ],
      },
      {
        id: "av-p2",
        number: "02",
        title: "Geometry Import & Lightmass Baking",
        summary: "Optimize UV channels, Lightmap density, and World Settings Lightmass values.",
        steps: [
          {
            id: "av-2-1",
            title: "Import FBX or Datasmith at exact cm scale",
            menuPath: "Content Browser → Add/Import (or Datasmith plugin)",
            instructions:
              "Confirm 1 Unreal Unit = 1 cm. Turn off 'Generate Lightmap UVs' if you authored clean non-overlapping UV1s in Blender/3ds Max; keep it on for quick blockouts.",
            askPrompt: "What are the best FBX export/import settings from Blender into Unreal Engine 4.27.2 for ArchViz meshes and UV1 lightmaps?",
          },
          {
            id: "av-2-2",
            title: "Tune World Settings Lightmass parameters",
            menuPath: "Settings → World Settings → Lightmass",
            instructions:
              "For clean CPU Lightmass interiors, start with Static Lighting Level Scale `0.5`, Num Indirect Lighting Bounces `100`, Num Sky Lighting Bounces `10`, Indirect Lighting Quality `4`, and Smoothness `0.7`.",
            askPrompt: "My baked interior shadows look blotchy in UE 4.27.2 Lightmass. How should I tune BaseLightmass.ini vs World Settings?",
          },
          {
            id: "av-2-3",
            title: "Place Lightmass Portals & Reflection Captures",
            menuPath: "Place Actors → Lights → Lightmass Portal / Box Reflection Capture",
            instructions:
              "Fit LightmassPortal actors tightly over every exterior window opening to guide sky rays indoors. Place BoxReflectionCapture actors matching rectangular rooms.",
            askPrompt: "How should I place Lightmass Portals, Rect Lights, and Box Reflection Captures in a UE 4.27.2 interior room?",
          },
        ],
      },
      {
        id: "av-p3",
        number: "03",
        title: "Material Instances & Walkthrough Export",
        summary: "Build parameterized master materials and package a smooth 60 FPS executable.",
        steps: [
          {
            id: "av-3-1",
            title: "Build one Master PBR Material + Instances",
            menuPath: "Content Browser → Materials → Right-click M_Master → Create Material Instance",
            instructions:
              "Expose BaseColor, Roughness multiplier, Normal strength, and UV Tiling parameters inside M_Master. Create lightweight Material Instances (`MI_Concrete`, `MI_Oak`) instead of recompiling dozens of shaders.",
            askPrompt: "Walk me through building a clean ArchViz Master Material in UE 4.27.2 with UV tiling, roughness min/max, and world-aligned options.",
          },
          {
            id: "av-3-2",
            title: "Disable Motion Blur & Chromatic Aberration",
            menuPath: "PostProcessVolume / Project Settings → Rendering",
            instructions:
              "Turn off Motion Blur for crisp camera inspection and set Anti-Aliasing Method to TemporalAA (with `r.TemporalAA.Upsampling 1` or ScreenPercentage 100).",
            askPrompt: "Which UE 4.27.2 console commands and rendering settings produce the sharpest packaged ArchViz walkthrough?",
          },
        ],
      },
    ],
  },
  {
    id: "vr-quest",
    name: "VR / Oculus Quest (Android)",
    shortDesc: "Forward renderer, MSAA, OpenXR/Oculus setup, and Android Studio 4.0 + NDK r21 packaging.",
    recommendedWorkflow: "Blueprint Only",
    recommendedPlatform: "Oculus Quest (Android VR)",
    phases: [
      {
        id: "vr-p1",
        number: "01",
        title: "Android & VR Toolchain Setup",
        summary: "Align the exact SDK/NDK versions required by Unreal Engine 4.27.2.",
        steps: [
          {
            id: "vr-1-1",
            title: "Install Android Studio 4.0 & NDK r21b–r21e",
            menuPath: "Engine/Extras/Android/SetupAndroid.bat",
            instructions:
              "UE 4.27.2 requires Java JDK 8 (or embedded), Android SDK Platform 29/30, Build-Tools 29.0.2+, and NDK r21b (21.1.6352462) or r21e. Do not install NDK r23+ as it breaks UE 4.27 Gradle/Clang builds.",
            pitfall: "Newer Android Studio versions automatically install incompatible JDK 17 / NDK 25+. Set exact paths in Project Settings → Platforms → Android SDK.",
            askPrompt: "Give me the exact Android Studio, SDK, NDK, and Java versions and path settings for Unreal Engine 4.27.2 Oculus Quest packaging.",
          },
          {
            id: "vr-1-2",
            title: "Enable Forward Shading & Multi-View",
            menuPath: "Edit → Project Settings → Engine → Rendering → VR",
            instructions:
              "Enable Forward Shading, Anti-Aliasing Method = MSAA (4x), Instanced Stereo (for PCVR) or Mobile Multi-View (for Quest), and disable Mobile HDR if targeting maximum 72/90 Hz Quest framerate.",
            askPrompt: "Which Rendering and XR plugin settings should I enable for Oculus Quest 2 standalone in UE 4.27.2?",
          },
        ],
      },
      {
        id: "vr-p2",
        number: "02",
        title: "VR Pawn & Interaction",
        summary: "Wire OpenXR/Oculus motion controllers, teleport locomotion, and grab components.",
        steps: [
          {
            id: "vr-2-1",
            title: "Configure VR Plugin & Start in VR",
            menuPath: "Edit → Plugins → Virtual Reality → OpenXR / OculusVR",
            instructions:
              "Enable OculusVR (or OpenXR) and disable unused XR plugins like SteamVR if targeting Quest only. In Project Settings → Description → Start in VR = checked.",
            askPrompt: "Should I use OpenXR or OculusVR plugin for Quest 2 builds in Unreal Engine 4.27.2, and how do I configure hand/controller inputs?",
          },
          {
            id: "vr-2-2",
            title: "Keep draw calls & materials mobile-safe",
            menuPath: "Content Browser → Materials / Viewport View Mode",
            instructions:
              "Avoid heavy translucency, real-time shadows on dynamic lights, and high-poly un-LOD'd meshes. Bake lighting or use Unlit/simple Roughness materials targeting steady 72/90 Hz.",
            askPrompt: "How do I profile GPU and draw calls on Oculus Quest 2 with a UE 4.27.2 build?",
          },
        ],
      },
    ],
  },
  {
    id: "cpp-blank",
    name: "C++ Blank Foundation",
    shortDesc: "Clean Visual Studio 2019 C++ project architecture, custom modules, Build.cs, and CLI rebuilds.",
    recommendedWorkflow: "C++ Only",
    recommendedPlatform: "Windows 64-bit",
    phases: [
      {
        id: "cpp-p1",
        number: "01",
        title: "Solution & Module Setup",
        summary: "Set up clean headers, module dependencies, and reliable compile habits.",
        steps: [
          {
            id: "cpp-1-1",
            title: "Generate Visual Studio 2019 project files",
            menuPath: "Right-click .uproject → Generate Visual Studio project files",
            instructions:
              "After cloning or editing `.Build.cs` / `.Target.cs`, right-click your `.uproject` file and regenerate `.sln`. Build `Development Editor | Win64` inside Visual Studio before launching the editor.",
            askPrompt: "Explain the difference between Development Editor, Development, and Shipping build configurations in Visual Studio 2019 for UE 4.27.2.",
          },
          {
            id: "cpp-1-2",
            title: "Use Forward Declarations & Minimal Includes",
            menuPath: "Source/<Project>/Public/*.h",
            instructions:
              "Forward-declare component classes (`class UStaticMeshComponent;`) in `.h` headers and `#include` their concrete headers only inside `.cpp` files to slash compile times and eliminate circular dependencies.",
            askPrompt: "Show me best practices for UE 4.27.2 C++ header includes, UPROPERTY/UFUNCTION specifiers, and fast incremental compiles.",
          },
          {
            id: "cpp-1-3",
            title: "Close Editor Before Structural Header Changes",
            menuPath: "Visual Studio → Build → Build Solution (Ctrl+Shift+B)",
            instructions:
              "Hot Reload in UE 4.27.2 frequently corrupts CDOs (Class Default Objects) when adding/changing `UPROPERTY` fields or constructors. Close the editor, rebuild in VS, then relaunch.",
            pitfall: "Hot Reload crashes and ghost property resets are a top cause of wasted hours in UE 4.27.2 C++ development.",
            askPrompt: "My UE 4.27.2 Blueprint lost its C++ default values after Hot Reload. How do I safely recover and prevent it?",
          },
        ],
      },
      {
        id: "cpp-p2",
        number: "02",
        title: "Build Hygiene & Automation",
        summary: "Use Build.bat and RunUAT.bat cleanly for reproducible builds.",
        steps: [
          {
            id: "cpp-2-1",
            title: "Clean stale caches safely when builds desync",
            menuPath: "Project Root → Delete Binaries / Intermediate / .vs / *.sln",
            instructions:
              "When header reflection breaks unexpectedly, close UE4 and Visual Studio, delete `Binaries/`, `Intermediate/`, `Saved/ShaderDebugInfo/`, and `.sln`, then regenerate project files and rebuild.",
            askPrompt: "Which folders are completely safe to delete when troubleshooting a corrupted UE 4.27.2 C++ build, and which must never be deleted?",
          },
          {
            id: "cpp-2-2",
            title: "Test headless build via RunUAT.bat",
            menuPath: "PowerShell / Command Prompt",
            instructions:
              "Use the snippet generator in the Templates tab to run `BuildCookRun` directly. Headless UAT catches missing includes, unreferenced shaders, and cook errors cleanly.",
            askPrompt: "Walk me through the common flags for RunUAT.bat BuildCookRun in UE 4.27.2 (`-cook`, `-stage`, `-pak`, `-archive`, `-clientconfig`).",
          },
        ],
      },
    ],
  },
];

export function sanitizeIdentifier(input: string, fallback: string): string {
  const cleaned = input.replace(/[^A-Za-z0-9_]/g, "");
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

export function buildSnippets(params: GeneratorParams): SnippetItem[] {
  const project = sanitizeIdentifier(params.projectName, "MyProject");
  const apiMacro = `${project.toUpperCase()}_API`;
  const rawClass = sanitizeIdentifier(params.className, "InteractableDoor");
  const actorClass = rawClass.startsWith("A") ? rawClass : `A${rawClass}`;
  const headerBase = actorClass.slice(1);
  const uePath = (params.ueInstallPath || "C:\\Program Files\\Epic Games\\UE_4.27").replace(/[\\/]+$/, "");
  const projPath = (params.projectPath || `D:\\UE4Projects\\${project}\\${project}.uproject`).trim();
  const buildConfig = params.buildConfig || "Shipping";
  const targetPlatform = params.targetPlatform || "Win64";

  return [
    {
      id: "cpp-actor-h",
      title: `Actor Header (${headerBase}.h)`,
      category: "C++ Classes",
      filename: `Source/${project}/Public/${headerBase}.h`,
      language: "cpp",
      description:
        "UE 4.27.2 AActor header with forward-declared mesh & overlap trigger box, editable Blueprint properties, and OnOverlap handler.",
      note: `Keep '${apiMacro}' exported so other modules and Blueprints can link to this class.`,
      code: `#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "${headerBase}.generated.h"

class UStaticMeshComponent;
class UBoxComponent;

UCLASS()
class ${apiMacro} ${actorClass} : public AActor
{
    GENERATED_BODY()

public:
    ${actorClass}();

protected:
    virtual void BeginPlay() override;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Components")
    UStaticMeshComponent* MeshComp;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Components")
    UBoxComponent* TriggerBox;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Interaction")
    bool bIsActivated;

    UFUNCTION()
    void OnTriggerBeginOverlap(
        UPrimitiveComponent* OverlappedComp,
        AActor* OtherActor,
        UPrimitiveComponent* OtherComp,
        int32 OtherBodyIndex,
        bool bFromSweep,
        const FHitResult& SweepResult
    );

public:
    UFUNCTION(BlueprintCallable, Category = "Interaction")
    void ToggleActivation();
};`,
    },
    {
      id: "cpp-actor-cpp",
      title: `Actor Implementation (${headerBase}.cpp)`,
      category: "C++ Classes",
      filename: `Source/${project}/Private/${headerBase}.cpp`,
      language: "cpp",
      description:
        "Matches UE 4.27.2 constructor setup, collision profile wiring, and safe AddDynamic overlap binding inside BeginPlay.",
      note: "Disable PrimaryActorTick.bCanEverTick when tick is unused to save game-thread overhead.",
      code: `#include "${headerBase}.h"
#include "Components/StaticMeshComponent.h"
#include "Components/BoxComponent.h"

${actorClass}::${actorClass}()
{
    PrimaryActorTick.bCanEverTick = false;

    MeshComp = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("MeshComp"));
    RootComponent = MeshComp;

    TriggerBox = CreateDefaultSubobject<UBoxComponent>(TEXT("TriggerBox"));
    TriggerBox->SetupAttachment(RootComponent);
    TriggerBox->SetBoxExtent(FVector(100.f, 100.f, 100.f));
    TriggerBox->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
    TriggerBox->SetCollisionResponseToAllChannels(ECR_Ignore);
    TriggerBox->SetCollisionResponseToChannel(ECC_Pawn, ECR_Overlap);

    bIsActivated = false;
}

void ${actorClass}::BeginPlay()
{
    Super::BeginPlay();

    if (TriggerBox)
    {
        TriggerBox->OnComponentBeginOverlap.AddDynamic(this, &${actorClass}::OnTriggerBeginOverlap);
    }
}

void ${actorClass}::OnTriggerBeginOverlap(
    UPrimitiveComponent* OverlappedComp,
    AActor* OtherActor,
    UPrimitiveComponent* OtherComp,
    int32 OtherBodyIndex,
    bool bFromSweep,
    const FHitResult& SweepResult)
{
    if (OtherActor && OtherActor != this)
    {
        ToggleActivation();
    }
}

void ${actorClass}::ToggleActivation()
{
    bIsActivated = !bIsActivated;
    UE_LOG(LogTemp, Log, TEXT("%s activation state: %s"), *GetName(), bIsActivated ? TEXT("ON") : TEXT("OFF"));
}`,
    },
    {
      id: "build-cs",
      title: `Module Build Rules (${project}.Build.cs)`,
      category: "Build (.cs)",
      filename: `Source/${project}/${project}.Build.cs`,
      language: "csharp",
      description:
        "Standard UE 4.27.2 Build.cs using explicit or shared PCHs and commonly needed gameplay/UI modules uncommented as needed.",
      note: "Whenever you edit .Build.cs, right-click your .uproject and select 'Generate Visual Studio project files'.",
      code: `using UnrealBuildTool;

public class ${project} : ModuleRules
{
    public ${project}(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

        PublicDependencyModuleNames.AddRange(new string[]
        {
            "Core",
            "CoreUObject",
            "Engine",
            "InputCore"
            // Uncomment modules as needed in UE 4.27.2:
            // "UMG",
            // "Slate",
            // "SlateCore",
            // "AIModule",
            // "GameplayTasks",
            // "NavigationSystem",
            // "Niagara"
        });

        PrivateDependencyModuleNames.AddRange(new string[] { });
    }
}`,
    },
    {
      id: "default-input-ini",
      title: "Legacy Input Mappings (DefaultInput.ini)",
      category: "Config (.ini)",
      filename: "Config/DefaultInput.ini",
      language: "ini",
      description:
        "Drop-in UE 4.27.2 WASD movement, mouse look, jump, sprint, and interact Action/Axis bindings.",
      note: "Restart the editor after manually editing .ini files under Config/.",
      code: `[/Script/Engine.InputSettings]
+ActionMappings=(ActionName="Jump",bShift=False,bCtrl=False,bAlt=False,bCmd=False,Key=SpaceBar)
+ActionMappings=(ActionName="Interact",bShift=False,bCtrl=False,bAlt=False,bCmd=False,Key=E)
+ActionMappings=(ActionName="Sprint",bShift=False,bCtrl=False,bAlt=False,bCmd=False,Key=LeftShift)
+ActionMappings=(ActionName="PrimaryAction",bShift=False,bCtrl=False,bAlt=False,bCmd=False,Key=LeftMouseButton)
+ActionMappings=(ActionName="Pause",bShift=False,bCtrl=False,bAlt=False,bCmd=False,Key=Escape)

+AxisMappings=(AxisName="MoveForward",Scale=1.000000,Key=W)
+AxisMappings=(AxisName="MoveForward",Scale=-1.000000,Key=S)
+AxisMappings=(AxisName="MoveRight",Scale=1.000000,Key=D)
+AxisMappings=(AxisName="MoveRight",Scale=-1.000000,Key=A)
+AxisMappings=(AxisName="Turn",Scale=1.000000,Key=MouseX)
+AxisMappings=(AxisName="LookUp",Scale=-1.000000,Key=MouseY)`,
    },
    {
      id: "default-engine-ini",
      title: "Clean Rendering Baseline (DefaultEngine.ini)",
      category: "Config (.ini)",
      filename: "Config/DefaultEngine.ini",
      language: "ini",
      description:
        "Balanced UE 4.27.2 DX11/Windows rendering and shader settings without unwanted auto-exposure jumps.",
      note: "Switch DefaultGraphicsRHI to DefaultGraphicsRHI_DX12 if using GPU Lightmass or Ray Tracing.",
      code: `[/Script/Engine.RendererSettings]
r.DefaultFeature.AutoExposure=False
r.DefaultFeature.MotionBlur=False
r.DefaultFeature.AntiAliasing=2
r.SupportStationarySkylight=True
r.AllowStaticLighting=True
r.ReflectionCaptureResolution=256

[/Script/WindowsTargetPlatform.WindowsTargetSettings]
DefaultGraphicsRHI=DefaultGraphicsRHI_DX11
MinimumOSVersion=MSOS_Windows7

[/Script/EngineSettings.GameMapsSettings]
EditorStartupMap=/Game/Maps/L_Sandbox.L_Sandbox
GameDefaultMap=/Game/Maps/L_Sandbox.L_Sandbox`,
    },
    {
      id: "runuat-package",
      title: `Package Command (RunUAT.bat — ${targetPlatform} ${buildConfig})`,
      category: "Commands (CLI)",
      filename: "package_build.bat",
      language: "powershell",
      description:
        "Reliable headless BuildCookRun command for UE 4.27.2 to build, cook, pak, and archive directly to a clean output directory.",
      note: "Close any running UE4Editor instance first if compiling C++ alongside packaging.",
      code: `& "${uePath}\\Engine\\Build\\BatchFiles\\RunUAT.bat" BuildCookRun \`
  -project="${projPath}" \`
  -noP4 \`
  -platform=${targetPlatform} \`
  -clientconfig=${buildConfig} \`
  -serverconfig=${buildConfig} \`
  -cook \`
  -allmaps \`
  -build \`
  -stage \`
  -pak \`
  -archive \`
  -archivedirectory="${projPath.replace(/\\[^\\]+$/, "")}\\Builds\\${targetPlatform}_${buildConfig}"`,
    },
    {
      id: "regen-build-cli",
      title: "Regenerate Solution & Compile Editor (CLI)",
      category: "Commands (CLI)",
      filename: "rebuild_editor.bat",
      language: "powershell",
      description:
        "Command-line fallback when Visual Studio 2019 context menu fails to generate project files or compile your editor target.",
      code: `# 1) Regenerate .sln project files
& "${uePath}\\Engine\\Binaries\\DotNET\\UnrealBuildTool.exe" \`
  -projectfiles -project="${projPath}" -game -rocket -progress

# 2) Build Development Editor target (Win64)
& "${uePath}\\Engine\\Build\\BatchFiles\\Build.bat" \`
  ${project}Editor Win64 Development "${projPath}" -waitmutex`,
    },
    {
      id: "ue4-gitignore",
      title: "UE 4.27.2 .gitignore",
      category: "Structure",
      filename: ".gitignore",
      language: "bash",
      description:
        "Excludes generated binaries, shader/DDC caches, and Visual Studio temporary artifacts while preserving Source, Config, and Content.",
      code: `# Visual Studio / IDE files
.vs/
*.sln
*.VC.db
*.opensdf
*.opendb
*.sdf
*.suo
*.xcworkspace
*.xcodeproj

# Unreal Engine generated directories
Binaries/
DerivedDataCache/
Intermediate/
Saved/
Builds/
Script/

# Compiled binaries and logs
*.log
*.pdb
*.obj`,
    },
    {
      id: "folder-layout",
      title: "Recommended Content/ Hierarchy",
      category: "Structure",
      filename: "folder_structure.txt",
      language: "bash",
      description:
        "Keep project assets isolated inside Content/<Project>/ or top-level semantic folders so migrations and asset audits stay clean.",
      code: `${project}/
├── Config/
│   ├── DefaultEngine.ini
│   ├── DefaultGame.ini
│   └── DefaultInput.ini
├── Content/
│   ├── Core/              (GM_, PC_, GI_, BPI_)
│   ├── Characters/        (BP_, SK_, ABP_, Montages)
│   ├── Environment/       (Static meshes, props, decals)
│   ├── Materials/         (Master M_ and MI_ instances)
│   ├── Textures/          (T_ albedo, normal, ORM packed)
│   ├── UI/                (WBP_ widgets, fonts, icons)
│   ├── VFX/               (NS_ Niagara, P_ Cascade)
│   ├── Audio/             (SW_ waves, SC_ cues)
│   └── Maps/              (L_ persistent & sublevels)
├── Source/
│   └── ${project}/
│       ├── ${project}.Build.cs
│       ├── Public/
│       └── Private/
└── ${project}.uproject`,
    },
  ];
}

export const ERROR_CATALOG: ErrorEntry[] = [
  {
    id: "err-vs2019-toolchain",
    title: "ERROR: Visual Studio 2019 must be installed / Target rules missing",
    category: "Compiler / VS2019",
    symptom: "Project fails to create a C++ class, generate .sln, or displays 'Visual Studio 2019 (v142) not found'.",
    rootCause: "Missing MSVC v142 build tools, Windows 10 SDK, or UE 4.27.2 pointing at a newer/unconfigured IDE.",
    fixes: [
      "Open Visual Studio Installer → Modify Visual Studio 2019.",
      "Enable the workload 'Game development with C++'.",
      "Under Individual Components, verify 'MSVC v142 - VS 2019 C++ x64/x86 build tools' and 'Windows 10 SDK (10.0.18362.0+)' are checked.",
      "In Unreal Editor, open Edit → Editor Preferences → General → Source Code and pick Visual Studio 2019.",
      "Right-click your .uproject → Generate Visual Studio project files, then rebuild.",
    ],
    askPrompt: "I'm getting a Visual Studio 2019 toolchain or target rules error in Unreal Engine 4.27.2. Help me diagnose which component or config is missing.",
  },
  {
    id: "err-lnk2019",
    title: "LNK2019: Unresolved external symbol",
    category: "Compiler / VS2019",
    symptom: "C++ compiles individual .cpp files cleanly, then fails during linking with error LNK2019 referencing UUserWidget, UNiagaraComponent, or AAIController.",
    rootCause: "Missing module dependency inside <Project>.Build.cs or missing <MODULE>_API macro on a cross-module class.",
    fixes: [
      "Identify the UE4 class in the linker message (e.g., UUserWidget → UMG, AAIController → AIModule, UNiagaraSystem → Niagara).",
      "Open Source/<Project>/<Project>.Build.cs and add that module name to PublicDependencyModuleNames.",
      "If referencing a custom class from another plugin/module, ensure it has the MYMODULE_API macro.",
      "Close the editor, regenerate Visual Studio project files, and rebuild Development Editor | Win64.",
    ],
    askPrompt: "I have a LNK2019 unresolved external symbol error in my UE 4.27.2 C++ build. How do I map the symbol to the right .Build.cs module?",
  },
  {
    id: "err-accessed-none",
    title: "Blueprint Runtime Error: Accessed None trying to read property",
    category: "Blueprint",
    symptom: "PIE exits with Message Log warnings stating 'Accessed None trying to read property CallFunc_...' or a variable reference is invalid.",
    rootCause: "A Blueprint node executes against an Object/Actor reference that is null, destroyed, or not yet initialized in BeginPlay order.",
    fixes: [
      "Click the blue underlined node link at the end of the Message Log line to jump straight to the failing node.",
      "Place an `Is Valid` macro (question mark icon version with Exec pins) right before accessing the reference.",
      "Avoid relying on BeginPlay execution order between two independent actors; use Event Dispatchers or initialize references in GameMode/PlayerController.",
      "Check Cast To nodes: if the Cast Failed pin isn't handled, downstream pure gets will emit Accessed None.",
    ],
    askPrompt: "How do I trace and cleanly fix 'Accessed None trying to read property' Blueprint errors in Unreal Engine 4.27.2?",
  },
  {
    id: "err-cook-failed",
    title: "Cook Failed / PackagingResults: Error: Unknown Cook Failure",
    category: "Cook / Package",
    symptom: "Packaging runs for several minutes then aborts with 'Unknown Cook Failure' near the end of the Output Log.",
    rootCause: "'Unknown Cook Failure' is just the wrapper summary. The real error is 20–100 lines earlier in red (often a broken Blueprint, missing map, or corrupt asset).",
    fixes: [
      "Open Window → Developer Tools → Output Log and search upward for `Error:` (do not stop at the final summary line).",
      "Fix any Blueprint compile errors or missing parent class warnings across Content/.",
      "Right-click Content → Fix Up Redirectors in Folder.",
      "Verify every path listed in Project Settings → Packaging → List of maps to include actually exists.",
      "If shaders or cached data look stale, delete Intermediate/ and Saved/Cooked/, then repackage.",
    ],
    askPrompt: "My Unreal Engine 4.27.2 project says 'Unknown Cook Failure'. I'll paste the Output Log lines above it—help me find the real root cause.",
  },
  {
    id: "err-lighting-rebuild",
    title: "Lighting Needs to Be Rebuilt / Black Meshes After Bake",
    category: "Lighting",
    symptom: "Viewport warns 'LIGHTING NEEDS TO BE REBUILT (N unbuilt objects)' or static meshes turn pitch black / blotchy after baking.",
    rootCause: "Static lights/meshes moved without re-baking, UV channel 1 overlaps, or Lightmass Importance Volume is missing.",
    fixes: [
      "Verify all static architectural meshes have a clean, non-overlapping Lightmap UV on channel 1 (Static Mesh Editor → UV dropdown → UV Channel 1).",
      "Check 'Light Map Coordinate Index' is set to `1` (not `0`) in Static Mesh Editor Details.",
      "Confirm a LightmassImportanceVolume covers the playable space.",
      "Run Build → Build Lighting Only. If testing quickly, temporarily set Lights to Movable while iterating geometry.",
    ],
    askPrompt: "Why did my meshes turn black or show dark seams after building lighting in UE 4.27.2, and how do I fix it?",
  },
  {
    id: "err-android-ndk",
    title: "Android Packaging Failed: NDK / SDK / Gradle Error",
    category: "Android / SDK",
    symptom: "UE 4.27.2 Android build fails with 'Unable to locate local.properties', 'NDK not configured', or Gradle/Java version exceptions.",
    rootCause: "UE 4.27.2 only supports JDK 8 (1.8), Android SDK Platform 29/30, and NDK r21b–r21e. Newer toolchains break Gradle 6.1.1 / AGP.",
    fixes: [
      "Run `<UE_4.27>/Engine/Extras/Android/SetupAndroid.bat` with Android Studio 4.0 installed.",
      "In Edit → Project Settings → Platforms → Android SDK, verify NDK path ends at version `21.1.6352462` (r21b) or `21.4.7075529` (r21e).",
      "Set SDK API Level to `matchndk` or `android-29` and NDK API Level to `android-21` or `android-29`.",
      "Delete `<Project>/Intermediate/Android` before retrying after changing SDK paths.",
    ],
    askPrompt: "Help me fix my Unreal Engine 4.27.2 Android NDK/Gradle packaging error step by step.",
  },
  {
    id: "err-infinite-loop",
    title: "Infinite Loop Detected in Blueprint",
    category: "Blueprint",
    symptom: "PIE stops instantly with 'Infinite Loop detected in <BlueprintName>, asserted during ...'.",
    rootCause: "A ForLoop/WhileLoop exceeds the default iteration limit (1,000,000), or a node triggers itself recursively (e.g., calling SetText inside OnTextChanged).",
    fixes: [
      "Inspect the Blueprint call stack shown in the error log to find the repeating node.",
      "Verify WhileLoop exit conditions actually mutate inside the loop body.",
      "Guard recursive events with a DoOnce or boolean state flag.",
      "For legitimately large batch initialization, split work across frames using `Set Timer by Event` instead of raising Max Loop Iteration Count.",
    ],
    askPrompt: "I got an 'Infinite Loop detected' error in a UE 4.27.2 Blueprint. How do I debug and refactor it safely?",
  },
  {
    id: "err-uproject-version",
    title: "Project Built With a Different Engine Version / Missing Modules",
    category: "Editor / Project",
    symptom: "Double-clicking .uproject prompts 'The following modules are missing or built with a different engine version' and fails to rebuild.",
    rootCause: "Binaries were compiled with another engine patch, or EngineAssociation in .uproject does not match your installed 4.27.2 build.",
    fixes: [
      "Right-click the `.uproject` file → Switch Unreal Engine version → select `4.27`.",
      "Delete `Binaries/`, `Intermediate/`, and `.vs/` folders (never delete `Content/`, `Config/`, or `Source/`).",
      "Right-click `.uproject` → Generate Visual Studio project files.",
      "Open the `.sln` in Visual Studio 2019 and build `Development Editor | Win64` to see any real C++ errors directly.",
    ],
    askPrompt: "My UE 4.27.2 project says 'modules are missing or built with a different engine version' and won't rebuild automatically. Walk me through fixing it.",
  },
];

export const EDITOR_SHORTCUTS: ShortcutItem[] = [
  { group: "Viewport", keys: "RMB + W / A / S / D", action: "Fly camera forward / left / back / right" },
  { group: "Viewport", keys: "RMB + Q / E", action: "Move camera down / up" },
  { group: "Viewport", keys: "F", action: "Focus camera on selected actor or component" },
  { group: "Viewport", keys: "G", action: "Toggle Game View (hide editor icons & gizmos)" },
  { group: "Viewport", keys: "P", action: "Toggle NavMesh visualization overlay" },
  { group: "Viewport", keys: "Ctrl + Shift + H", action: "Toggle HUD stats or use ~ for console" },
  { group: "Actors & Transform", keys: "W / E / R", action: "Translate / Rotate / Scale gizmo" },
  { group: "Actors & Transform", keys: "End", action: "Snap selected actor straight down onto floor surface" },
  { group: "Actors & Transform", keys: "Alt + Drag", action: "Duplicate selected actor while moving" },
  { group: "Actors & Transform", keys: "Ctrl + E", action: "Open asset editor for selected actor's mesh/Blueprint" },
  { group: "Actors & Transform", keys: "H / Ctrl + H", action: "Hide selected actor / unhide all actors" },
  { group: "Blueprint Graph", keys: "B + LMB", action: "Insert Branch node" },
  { group: "Blueprint Graph", keys: "D + LMB", action: "Insert Delay node" },
  { group: "Blueprint Graph", keys: "S + LMB", action: "Insert Sequence node" },
  { group: "Blueprint Graph", keys: "F + LMB", action: "Insert ForEachLoop (or use context menu)" },
  { group: "Blueprint Graph", keys: "G + LMB", action: "Insert Gate node" },
  { group: "Blueprint Graph", keys: "C", action: "Wrap selected nodes in a Comment box" },
  { group: "Blueprint Graph", keys: "Q", action: "Straighten selected wire connections" },
  { group: "Blueprint Graph", keys: "Alt + LMB (pin)", action: "Break wire connection on pin" },
  { group: "Blueprint Graph", keys: "F9", action: "Toggle Blueprint debugging breakpoint on selected node" },
  { group: "Content Browser", keys: "Ctrl + Space", action: "Note: 4.27 uses docked Content Browser (Ctrl+Shift+Space focuses)" },
  { group: "Content Browser", keys: "Ctrl + B", action: "Browse to selected actor's asset in Content Browser" },
  { group: "Content Browser", keys: "F2", action: "Rename selected asset (remember Fix Up Redirectors)" },
  { group: "Content Browser", keys: "Ctrl + Shift + S", action: "Save All modified levels and assets" },
  { group: "Play & Debug", keys: "Alt + P", action: "Play In Editor (PIE)" },
  { group: "Play & Debug", keys: "Alt + S", action: "Simulate In Editor without possessing Pawn" },
  { group: "Play & Debug", keys: "F8", action: "Eject from Player Pawn during PIE to inspect scene" },
  { group: "Play & Debug", keys: "Shift + F1", action: "Release mouse cursor while inside PIE" },
  { group: "Play & Debug", keys: "` (Tilde)", action: "Open console command input bar" },
];

export const CONSOLE_COMMANDS: ConsoleCommandItem[] = [
  { command: "stat fps", category: "Performance", effect: "Displays live frames per second and millisecond frame time." },
  { command: "stat unit", category: "Performance", effect: "Splits Frame time into Game Thread, Draw Thread, and GPU time." },
  { command: "stat gpu", category: "Performance", effect: "Shows per-pass GPU breakdown (ShadowDepths, BasePass, Translucency, PostProcessing)." },
  { command: "stat scenerendering", category: "Performance", effect: "Shows draw call count, triangles drawn, and primitive render stats." },
  { command: "r.ScreenPercentage 75", category: "Rendering", effect: "Scales internal rendering resolution to 75% (set 100 for native)." },
  { command: "viewmode shadercomplexity", category: "Rendering", effect: "Color-codes expensive pixel shaders (green = cheap, red/white = expensive)." },
  { command: "r.SetRes 1920x1080f", category: "Rendering", effect: "Switches packaged game window to 1080p fullscreen (use `w` for windowed)." },
  { command: "ShowFlag.Collision 1", category: "Physics & Collision", effect: "Renders collision bounds for meshes and trigger volumes in-game." },
  { command: "slomo 0.25", category: "Physics & Collision", effect: "Slows world time dilation to 25% for inspecting animations/hits (1 resets)." },
  { command: "stat memory", category: "Memory & Debug", effect: "Tracks physical/virtual memory pools used by textures, meshes, and audio." },
  { command: "obj list class=StaticMesh", category: "Memory & Debug", effect: "Lists loaded StaticMesh objects and memory footprint in Output Log." },
  { command: "DisableAllScreenMessages", category: "Memory & Debug", effect: "Hides on-screen PrintString and 'Lighting needs to be rebuilt' messages." },
];

export const NAMING_CONVENTIONS: NamingConventionItem[] = [
  { prefix: "BP_", assetType: "Blueprint Class", example: "BP_InteractableDoor", folder: "Characters / Core" },
  { prefix: "GM_", assetType: "GameMode Base", example: "GM_MainGame", folder: "Core" },
  { prefix: "PC_", assetType: "PlayerController", example: "PC_MainPlayer", folder: "Core" },
  { prefix: "BPI_", assetType: "Blueprint Interface", example: "BPI_Interactable", folder: "Core" },
  { prefix: "ABP_", assetType: "Animation Blueprint", example: "ABP_HeroLocomotion", folder: "Animations" },
  { prefix: "WBP_", assetType: "UMG Widget Blueprint", example: "WBP_PlayerHUD", folder: "UI" },
  { prefix: "SM_", assetType: "Static Mesh", example: "SM_ConcreteWall_4m", folder: "Environment" },
  { prefix: "SK_", assetType: "Skeletal Mesh", example: "SK_Mannequin", folder: "Characters" },
  { prefix: "M_", assetType: "Master Material", example: "M_ArchVizMaster", folder: "Materials" },
  { prefix: "MI_", assetType: "Material Instance", example: "MI_BrushedSteel", folder: "Materials" },
  { prefix: "T_", assetType: "Texture (suffix _D/_N/_ORM)", example: "T_StoneWall_ORM", folder: "Textures" },
  { prefix: "NS_ / P_", assetType: "Niagara / Cascade VFX", example: "NS_BulletImpact", folder: "VFX" },
  { prefix: "SW_ / SC_", assetType: "Sound Wave / Sound Cue", example: "SC_DoorOpen", folder: "Audio" },
  { prefix: "L_", assetType: "Level / Map", example: "L_Sandbox", folder: "Maps" },
  { prefix: "DA_ / DT_", assetType: "DataAsset / DataTable", example: "DT_WeaponStats", folder: "Core" },
  { prefix: "E_ / F_", assetType: "Enum / Struct", example: "E_WeaponState", folder: "Core" },
];

export const STARTER_PROMPTS = [
  {
    title: "C++ Actor with Overlap Trigger",
    prompt: "Walk me through manually creating a C++ Actor in UE 4.27.2 with a StaticMeshComponent and BoxComponent overlap trigger, then exposing an event to Blueprint.",
  },
  {
    title: "Blueprint Interaction System",
    prompt: "Show me step by step how to wire a clean LineTraceByChannel interaction system using a Blueprint Interface (BPI_Interactable) in UE 4.27.2.",
  },
  {
    title: "Clean Interior Lightmass Bake",
    prompt: "What exact Lightmass settings, Lightmass Portals, and UV checks should I use manually for a clean interior bake in Unreal Engine 4.27.2?",
  },
  {
    title: "Package Windows 64-bit Shipping Build",
    prompt: "Walk me through every Project Settings check and the RunUAT.bat command to package a Windows 64-bit Shipping build in UE 4.27.2.",
  },
];
