import { useMemo, useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import {
  CONSOLE_COMMANDS,
  EDITOR_SHORTCUTS,
  NAMING_CONVENTIONS,
} from "../data/ue427Data";

type RefTab = "shortcuts" | "console" | "naming";

export function ReferenceView() {
  const [tab, setTab] = useState<RefTab>("shortcuts");
  const [query, setQuery] = useState("");
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  const shortcuts = useMemo(
    () =>
      EDITOR_SHORTCUTS.filter(
        (s) =>
          !q ||
          s.keys.toLowerCase().includes(q) ||
          s.action.toLowerCase().includes(q) ||
          s.group.toLowerCase().includes(q)
      ),
    [q]
  );

  const commands = useMemo(
    () =>
      CONSOLE_COMMANDS.filter(
        (c) =>
          !q ||
          c.command.toLowerCase().includes(q) ||
          c.effect.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
      ),
    [q]
  );

  const conventions = useMemo(
    () =>
      NAMING_CONVENTIONS.filter(
        (n) =>
          !q ||
          n.prefix.toLowerCase().includes(q) ||
          n.assetType.toLowerCase().includes(q) ||
          n.example.toLowerCase().includes(q) ||
          n.folder.toLowerCase().includes(q)
      ),
    [q]
  );

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd(null), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-1">
            {(
              [
                { id: "shortcuts", label: "Editor Shortcuts" },
                { id: "console", label: "Console Commands" },
                { id: "naming", label: "Naming Conventions" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? "bg-accent text-white"
                    : "text-ink-muted hover:bg-elevated hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference..."
              className="w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          {tab === "shortcuts" && (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-medium text-ink-muted">
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Keys</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shortcuts.map((row, idx) => (
                  <tr key={idx} className="hover:bg-elevated/60">
                    <td className="px-4 py-2.5 text-xs text-ink-muted whitespace-nowrap">
                      {row.group}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <kbd className="rounded border border-line-strong bg-canvas px-2 py-0.5 font-mono text-xs text-ink">
                        {row.keys}
                      </kbd>
                    </td>
                    <td className="px-4 py-2.5 text-sm text-[#D8DCE3]">{row.action}</td>
                  </tr>
                ))}
                {shortcuts.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-sm text-ink-muted">
                      No matching shortcuts.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === "console" && (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-medium text-ink-muted">
                  <th className="px-4 py-3">Command</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Effect</th>
                  <th className="px-4 py-3 text-right">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {commands.map((row) => (
                  <tr key={row.command} className="hover:bg-elevated/60">
                    <td className="px-4 py-2.5 font-mono text-xs text-ink whitespace-nowrap">
                      {row.command}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-[#D8DCE3]">{row.effect}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleCopyCommand(row.command)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-ink-muted hover:bg-subtle hover:text-ink"
                      >
                        {copiedCmd === row.command ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
                {commands.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-ink-muted">
                      No matching console commands.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === "naming" && (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-medium text-ink-muted">
                  <th className="px-4 py-3">Prefix</th>
                  <th className="px-4 py-3">Asset Type</th>
                  <th className="px-4 py-3">Example</th>
                  <th className="px-4 py-3">Folder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {conventions.map((row) => (
                  <tr key={row.prefix} className="hover:bg-elevated/60">
                    <td className="px-4 py-2.5 font-mono text-xs font-medium text-accent-soft whitespace-nowrap">
                      {row.prefix}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-ink">{row.assetType}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#D8DCE3] whitespace-nowrap">
                      {row.example}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-muted whitespace-nowrap">
                      {row.folder}
                    </td>
                  </tr>
                ))}
                {conventions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-ink-muted">
                      No matching naming conventions.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
