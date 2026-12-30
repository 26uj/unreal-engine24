import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { GeneratorParams, SnippetCategory } from "../types";
import { buildSnippets } from "../data/ue427Data";
import { CodeBlock } from "./CodeBlock";

interface TemplatesViewProps {
  defaultProjectName: string;
}

const CATEGORIES: SnippetCategory[] = [
  "All",
  "C++ Classes",
  "Config (.ini)",
  "Build (.cs)",
  "Commands (CLI)",
  "Structure",
];

export function TemplatesView({ defaultProjectName }: TemplatesViewProps) {
  const [params, setParams] = useState<GeneratorParams>({
    projectName: defaultProjectName || "MyProject",
    className: "InteractableDoor",
    ueInstallPath: "C:\\Program Files\\Epic Games\\UE_4.27",
    projectPath: `D:\\UE4Projects\\${defaultProjectName || "MyProject"}\\${
      defaultProjectName || "MyProject"
    }.uproject`,
    buildConfig: "Shipping",
    targetPlatform: "Win64",
  });

  const [category, setCategory] = useState<SnippetCategory>("All");
  const [query, setQuery] = useState("");

  const snippets = useMemo(() => buildSnippets(params), [params]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snippets.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.filename.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
      );
    });
  }, [snippets, category, query]);

  const handleProjectNameChange = (val: string) => {
    const nextName = val.slice(0, 48);
    setParams((prev) => ({
      ...prev,
      projectName: nextName,
      projectPath: `D:\\UE4Projects\\${nextName || "MyProject"}\\${
        nextName || "MyProject"
      }.uproject`,
    }));
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        {/* Generator parameters */}
        <section className="rounded-xl border border-line bg-surface p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-ink">
              Live Template Parameters
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Update your project name, C++ class, or UE 4.27.2 install path below to regenerate every snippet and command instantly.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block space-y-1 text-xs text-ink-muted">
              <span>Project name (module)</span>
              <input
                type="text"
                value={params.projectName}
                onChange={(e) => handleProjectNameChange(e.target.value)}
                placeholder="MyProject"
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block space-y-1 text-xs text-ink-muted">
              <span>Actor class name</span>
              <input
                type="text"
                value={params.className}
                onChange={(e) =>
                  setParams((prev) => ({ ...prev, className: e.target.value.slice(0, 48) }))
                }
                placeholder="InteractableDoor"
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block space-y-1 text-xs text-ink-muted">
              <span>UE 4.27 install path</span>
              <input
                type="text"
                value={params.ueInstallPath}
                onChange={(e) =>
                  setParams((prev) => ({ ...prev, ueInstallPath: e.target.value }))
                }
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block space-y-1 text-xs text-ink-muted sm:col-span-2">
              <span>.uproject file path</span>
              <input
                type="text"
                value={params.projectPath}
                onChange={(e) =>
                  setParams((prev) => ({ ...prev, projectPath: e.target.value }))
                }
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1 text-xs text-ink-muted">
                <span>Platform</span>
                <select
                  value={params.targetPlatform}
                  onChange={(e) =>
                    setParams((prev) => ({
                      ...prev,
                      targetPlatform: e.target.value as GeneratorParams["targetPlatform"],
                    }))
                  }
                  className="w-full rounded-md border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="Win64">Win64</option>
                  <option value="Android">Android</option>
                  <option value="Linux">Linux</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs text-ink-muted">
                <span>Config</span>
                <select
                  value={params.buildConfig}
                  onChange={(e) =>
                    setParams((prev) => ({
                      ...prev,
                      buildConfig: e.target.value as GeneratorParams["buildConfig"],
                    }))
                  }
                  className="w-full rounded-md border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="Shipping">Shipping</option>
                  <option value="Development">Development</option>
                  <option value="DebugGame">DebugGame</option>
                </select>
              </label>
            </div>
          </div>
        </section>

        {/* Filter & Search bar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? "bg-accent text-white"
                    : "text-ink-muted hover:bg-elevated hover:text-ink"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter templates..."
              className="w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {/* Snippet list */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface px-6 py-12 text-center">
            <p className="text-sm text-ink-muted">No templates match your current filter.</p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setQuery("");
              }}
              className="mt-3 rounded-md bg-elevated px-4 py-1.5 text-xs font-medium text-ink border border-line hover:bg-subtle"
            >
              Show all templates
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-line bg-surface p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                  <span className="text-xs text-ink-faint">
                    {item.category} · <span className="font-mono">{item.filename}</span>
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-ink-muted">{item.description}</p>
                <CodeBlock
                  code={item.code}
                  language={item.language}
                  label={item.filename}
                  downloadName={item.filename}
                />
                {item.note && (
                  <p className="text-xs text-ink-muted">
                    <span className="font-medium text-ink">Note:</span> {item.note}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
