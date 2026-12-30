import { useState } from "react";
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Download,
  MessageSquare,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";
import type { BuildStep, ProjectTrack, TrackId } from "../types";
import { PROJECT_TRACKS } from "../data/ue427Data";

interface BuilderViewProps {
  selectedTrackId: TrackId;
  onSelectTrack: (id: TrackId) => void;
  checkedSteps: Record<string, boolean>;
  onToggleStep: (stepId: string) => void;
  stepNotes: Record<string, string>;
  onUpdateNote: (stepId: string, note: string) => void;
  customSteps: Record<string, BuildStep[]>;
  onAddCustomStep: (trackId: TrackId, step: BuildStep) => void;
  onRemoveCustomStep: (trackId: TrackId, stepId: string) => void;
  onResetTrack: (trackId: TrackId) => void;
  onAskAssistant: (prompt: string) => void;
}

const STUDY_IMAGE = "/src/assets/images/ue4_lighting_study_1798632672822.jpg";

export function BuilderView({
  selectedTrackId,
  onSelectTrack,
  checkedSteps,
  onToggleStep,
  stepNotes,
  onUpdateNote,
  customSteps,
  onAddCustomStep,
  onRemoveCustomStep,
  onResetTrack,
  onAskAssistant,
}: BuilderViewProps) {
  const [expandedStepId, setExpandedStepId] = useState<string | null>("tp-1-1");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newMenuPath, setNewMenuPath] = useState("");
  const [newInstructions, setNewInstructions] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const track: ProjectTrack =
    PROJECT_TRACKS.find((t) => t.id === selectedTrackId) ?? PROJECT_TRACKS[0];
  const extras = customSteps[track.id] ?? [];

  const allSteps: BuildStep[] = [
    ...track.phases.flatMap((phase) => phase.steps),
    ...extras,
  ];
  const completedCount = allSteps.filter((s) => Boolean(checkedSteps[s.id])).length;
  const pct = allSteps.length === 0 ? 0 : Math.round((completedCount / allSteps.length) * 100);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const id = `custom-${track.id}-${Date.now()}`;
    onAddCustomStep(track.id, {
      id,
      title,
      menuPath: newMenuPath.trim() || "Custom UE 4.27.2 Task",
      instructions: newInstructions.trim() || "Complete this step manually in Unreal Engine 4.27.2.",
      askPrompt: `Help me manually complete this Unreal Engine 4.27.2 task: ${title}. ${newInstructions.trim()}`,
      isCustom: true,
    });
    setNewTitle("");
    setNewMenuPath("");
    setNewInstructions("");
    setShowAddForm(false);
    setExpandedStepId(id);
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      `# ${track.name} — UE 4.27.2 Manual Build Checklist`,
      "",
      `Progress: ${completedCount} / ${allSteps.length} (${pct}%)`,
      `Recommended Workflow: ${track.recommendedWorkflow} · Target: ${track.recommendedPlatform}`,
      "",
    ];
    for (const phase of track.phases) {
      lines.push(`## ${phase.number}. ${phase.title}`);
      lines.push(phase.summary, "");
      for (const step of phase.steps) {
        lines.push(`- [${checkedSteps[step.id] ? "x" : " "}] **${step.title}** — \`${step.menuPath}\``);
        if (stepNotes[step.id]?.trim()) {
          lines.push(`  - Note: ${stepNotes[step.id].trim()}`);
        }
      }
      lines.push("");
    }
    if (extras.length > 0) {
      lines.push("## Custom Project Tasks", "");
      for (const step of extras) {
        lines.push(`- [${checkedSteps[step.id] ? "x" : " "}] **${step.title}** — \`${step.menuPath}\``);
        if (stepNotes[step.id]?.trim()) {
          lines.push(`  - Note: ${stepNotes[step.id].trim()}`);
        }
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ue427-${track.id}-checklist.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        {/* Track switcher */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1">
          {PROJECT_TRACKS.map((item) => {
            const active = item.id === track.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTrack(item.id);
                  setConfirmReset(false);
                }}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? "bg-accent text-white"
                    : "text-ink-muted hover:bg-elevated hover:text-ink"
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        {/* Visual track header */}
        <div className="relative overflow-hidden rounded-xl border border-line bg-surface">
          <div className="relative grid grid-cols-1 items-stretch md:grid-cols-12">
            <div className="flex flex-col justify-between p-6 md:col-span-7">
              <div>
                <p className="text-xs text-ink-muted">
                  {track.recommendedWorkflow} · {track.recommendedPlatform}
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
                  {track.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {track.shortDesc}
                </p>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-muted">Manual build progress</span>
                  <span className="font-mono font-medium text-ink tabular-nums">
                    {completedCount} / {allSteps.length} steps ({pct}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-subtle">
                  <div
                    className="h-full rounded-full bg-accent transition-transform duration-200 origin-left"
                    style={{ transform: `scaleX(${pct / 100})` }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-elevated px-3 py-1.5 text-xs font-medium text-ink border border-line transition-colors hover:bg-subtle whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add custom step</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-md bg-elevated px-3 py-1.5 text-xs font-medium text-ink border border-line transition-colors hover:bg-subtle whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export checklist</span>
                  </button>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 text-xs">
                      <span className="text-amber-400">Clear ticks?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetTrack(track.id);
                          setConfirmReset(false);
                        }}
                        className="rounded-md bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-500"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-md px-2 py-1 text-ink-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="relative hidden min-h-[200px] md:col-span-5 md:block">
              {!imgFailed ? (
                <img
                  src={STUDY_IMAGE}
                  alt="Concrete architectural atrium demonstrating baked global illumination"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-[linear-gradient(135deg,#1e2228_0%,#121417_100%)]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/35 to-transparent" />
            </div>
          </div>
        </div>

        {/* Add custom step form */}
        {showAddForm && (
          <form
            onSubmit={handleAdd}
            className="space-y-3 rounded-xl border border-line bg-surface p-5"
          >
            <h3 className="text-sm font-semibold text-ink">Add a custom project step</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Step title (e.g., Wire save/load GameInstance)"
                className="rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
              />
              <input
                type="text"
                value={newMenuPath}
                onChange={(e) => setNewMenuPath(e.target.value)}
                placeholder="Editor menu path (optional)"
                className="rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={newInstructions}
              onChange={(e) => setNewInstructions(e.target.value)}
              placeholder="Manual notes or requirements for this step..."
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-md px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-accent px-4 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
              >
                Add step
              </button>
            </div>
          </form>
        )}

        {/* Phases */}
        <div className="space-y-6">
          {track.phases.map((phase) => (
            <section key={phase.id} className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="border-b border-line px-5 py-4">
                <h3 className="text-base font-semibold text-ink">
                  {phase.number}. {phase.title}
                </h3>
                <p className="mt-1 text-xs text-ink-muted">{phase.summary}</p>
              </div>
              <div className="divide-y divide-line">
                {phase.steps.map((step) => {
                  const done = Boolean(checkedSteps[step.id]);
                  const open = expandedStepId === step.id;
                  return (
                    <div key={step.id} className="transition-colors">
                      <div className="flex items-start gap-3 px-5 py-3.5 hover:bg-elevated/60">
                        <button
                          type="button"
                          onClick={() => onToggleStep(step.id)}
                          aria-label={done ? `Mark ${step.title} incomplete` : `Mark ${step.title} complete`}
                          className="mt-0.5 shrink-0 text-ink-muted hover:text-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          {done ? (
                            <CheckSquare className="h-4.5 w-4.5 text-accent-soft" />
                          ) : (
                            <Square className="h-4.5 w-4.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setExpandedStepId(open ? null : step.id)}
                          className="min-w-0 flex-1 text-left focus-visible:outline-none"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span
                              className={`text-sm font-medium ${
                                done ? "text-ink-faint line-through" : "text-ink"
                              }`}
                            >
                              {step.title}
                            </span>
                            {open ? (
                              <ChevronDown className="h-4 w-4 shrink-0 text-ink-faint" />
                            ) : (
                              <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" />
                            )}
                          </div>
                          <p className="mt-0.5 truncate font-mono text-xs text-ink-faint">
                            {step.menuPath}
                          </p>
                        </button>
                      </div>

                      {open && (
                        <div className="border-t border-line bg-canvas/70 px-5 py-4 pl-12 space-y-3">
                          <p className="text-sm leading-relaxed text-[#D8DCE3]">
                            {step.instructions}
                          </p>
                          {step.pitfall && (
                            <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200">
                              <strong className="font-semibold text-amber-300">Watch out:</strong>{" "}
                              {step.pitfall}
                            </p>
                          )}
                          <div>
                            <label className="mb-1 block text-xs text-ink-muted">
                              Personal notes (saved locally)
                            </label>
                            <textarea
                              rows={2}
                              value={stepNotes[step.id] ?? ""}
                              onChange={(e) => onUpdateNote(step.id, e.target.value)}
                              placeholder="Record asset paths, values, or reminders..."
                              className="w-full rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => onAskAssistant(step.askPrompt)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>Ask assistant about this step</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {/* Custom steps section */}
          {extras.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="border-b border-line px-5 py-4">
                <h3 className="text-base font-semibold text-ink">Custom Project Tasks</h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Tasks you added specifically for this build track.
                </p>
              </div>
              <div className="divide-y divide-line">
                {extras.map((step) => {
                  const done = Boolean(checkedSteps[step.id]);
                  const open = expandedStepId === step.id;
                  return (
                    <div key={step.id}>
                      <div className="flex items-start gap-3 px-5 py-3.5 hover:bg-elevated/60">
                        <button
                          type="button"
                          onClick={() => onToggleStep(step.id)}
                          className="mt-0.5 shrink-0 text-ink-muted hover:text-accent-soft"
                        >
                          {done ? (
                            <CheckSquare className="h-4.5 w-4.5 text-accent-soft" />
                          ) : (
                            <Square className="h-4.5 w-4.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedStepId(open ? null : step.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span
                            className={`text-sm font-medium ${
                              done ? "text-ink-faint line-through" : "text-ink"
                            }`}
                          >
                            {step.title}
                          </span>
                          <p className="mt-0.5 truncate font-mono text-xs text-ink-faint">
                            {step.menuPath}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomStep(track.id, step.id)}
                          title="Delete custom step"
                          className="rounded p-1 text-ink-faint hover:bg-subtle hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {open && (
                        <div className="border-t border-line bg-canvas/70 px-5 py-4 pl-12 space-y-3">
                          <p className="text-sm leading-relaxed text-[#D8DCE3]">
                            {step.instructions}
                          </p>
                          <button
                            type="button"
                            onClick={() => onAskAssistant(step.askPrompt)}
                            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Ask assistant about this step</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
