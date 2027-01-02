import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  FileCode2,
  FolderSync,
  GitCommitHorizontal,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api, events } from "../lib/tauri";
import type {
  GitProgressReport,
  PackedContextResult,
  ProjectFileEntry,
  ProjectInfo,
  WatcherActivity,
  WatcherRule,
} from "../types/oddinson";

interface AutomationTabProps {
  projects: ProjectInfo[];
  searchQuery: string;
  onToast: (msg: string) => void;
}

type SubMode = "packer" | "gitlog" | "watcher";

export function AutomationTab({
  projects,
  searchQuery,
  onToast,
}: AutomationTabProps) {
  const [mode, setMode] = useState<SubMode>("packer");

  const [selectedProjectPath, setSelectedProjectPath] = useState<string>(
    projects[0]?.path ?? ""
  );
  const [projectFiles, setProjectFiles] = useState<ProjectFileEntry[]>([]);
  const [chosenFiles, setChosenFiles] = useState<string[]>([]);
  const [promptNote, setPromptNote] = useState("");
  const [packedResult, setPackedResult] = useState<PackedContextResult | null>(
    null
  );

  const [gitScopePath, setGitScopePath] = useState<string>("");
  const [gitDays, setGitDays] = useState<number>(7);
  const [gitReport, setGitReport] = useState<GitProgressReport | null>(null);

  const [rules, setRules] = useState<WatcherRule[]>([]);
  const [activities, setActivities] = useState<WatcherActivity[]>([]);
  const [newAutoShelf, setNewAutoShelf] = useState(true);
  const [newAutoWebp, setNewAutoWebp] = useState(false);

  useEffect(() => {
    if (!selectedProjectPath && projects.length > 0) {
      setSelectedProjectPath(projects[0].path);
    }
  }, [projects, selectedProjectPath]);

  useEffect(() => {
    if (!selectedProjectPath) return;
    api
      .listProjectFiles(selectedProjectPath)
      .then((files) => {
        setProjectFiles(files);
        setChosenFiles([]);
        setPackedResult(null);
      })
      .catch((err) => onToast(String(err)));
  }, [selectedProjectPath, onToast]);

  useEffect(() => {
    api.getWatcherRules().then(setRules).catch(() => {});
    api.getWatcherActivity().then(setActivities).catch(() => {});
    let unlisten: (() => void) | undefined;
    events.onWatcherActivity((items) => setActivities(items)).then((u) => {
      unlisten = u;
    });
    return () => unlisten?.();
  }, []);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projectFiles;
    return projectFiles.filter((f) => f.relative_path.toLowerCase().includes(q));
  }, [projectFiles, searchQuery]);

  const toggleFile = (rel: string) => {
    setChosenFiles((prev) =>
      prev.includes(rel) ? prev.filter((x) => x !== rel) : [...prev, rel]
    );
  };

  const handlePack = async () => {
    if (!selectedProjectPath || chosenFiles.length === 0) return;
    try {
      const res = await api.packProjectContext({
        projectPath: selectedProjectPath,
        relativePaths: chosenFiles,
        promptNote: promptNote.trim() || undefined,
      });
      setPackedResult(res);
      onToast(`Copied (${res.file_count} files · ~${res.estimated_tokens} tokens)`);
    } catch (err) {
      onToast(String(err));
    }
  };

  const handleGenerateGitLog = async (
    daysOverride?: number,
    scopeOverride?: string
  ) => {
    const d = daysOverride ?? gitDays;
    const s = scopeOverride !== undefined ? scopeOverride : gitScopePath;
    try {
      const report = await api.generateGitProgressLog({
        projectPath: s || undefined,
        days: d,
      });
      setGitReport(report);
    } catch (err) {
      onToast(String(err));
    }
  };

  useEffect(() => {
    if (mode === "gitlog" && !gitReport) {
      handleGenerateGitLog();
    }
  }, [mode]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center gap-1 border-b border-white/[0.07] bg-[#1C1D21] px-3 py-1.5">
        <button
          type="button"
          onClick={() => setMode("packer")}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
            mode === "packer"
              ? "bg-white/[0.11] text-[#E5E7EB]"
              : "text-[#8B909A] hover:text-[#E5E7EB]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Context Packer
        </button>
        <button
          type="button"
          onClick={() => setMode("gitlog")}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
            mode === "gitlog"
              ? "bg-white/[0.11] text-[#E5E7EB]"
              : "text-[#8B909A] hover:text-[#E5E7EB]"
          }`}
        >
          <GitCommitHorizontal className="h-3.5 w-3.5" />
          Git Progress
        </button>
        <button
          type="button"
          onClick={() => setMode("watcher")}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
            mode === "watcher"
              ? "bg-white/[0.11] text-[#E5E7EB]"
              : "text-[#8B909A] hover:text-[#E5E7EB]"
          }`}
        >
          <FolderSync className="h-3.5 w-3.5" />
          Folder Watcher
          {rules.filter((r) => r.enabled).length > 0 && (
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          )}
        </button>
      </div>

      {mode === "packer" && (
        <div className="grid flex-1 grid-cols-12 overflow-hidden">
          <div className="col-span-6 flex flex-col overflow-hidden border-r border-white/[0.07] p-3">
            <select
              value={selectedProjectPath}
              onChange={(e) => setSelectedProjectPath(e.target.value)}
              className="rounded-md bg-[#25272D] px-2.5 py-1.5 text-xs text-[#E5E7EB] outline-none ring-1 ring-white/[0.07]"
            >
              {projects.map((p) => (
                <option key={p.path} value={p.path}>
                  {p.name}
                </option>
              ))}
            </select>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setChosenFiles(
                    projectFiles
                      .filter((f) => f.is_modified)
                      .map((f) => f.relative_path)
                  )
                }
                className="rounded bg-white/[0.07] px-2 py-0.5 text-[10px] text-[#E5E7EB] hover:bg-white/[0.12]"
              >
                + Git Modified
              </button>
              <button
                type="button"
                onClick={() =>
                  setChosenFiles(
                    projectFiles
                      .filter((f) => f.is_doc)
                      .map((f) => f.relative_path)
                  )
                }
                className="rounded bg-white/[0.07] px-2 py-0.5 text-[10px] text-[#E5E7EB] hover:bg-white/[0.12]"
              >
                + Docs (.md)
              </button>
              {chosenFiles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setChosenFiles([])}
                  className="ml-auto text-[10px] text-[#606570] hover:text-red-400"
                >
                  Clear ({chosenFiles.length})
                </button>
              )}
            </div>

            <div className="mt-2 flex-1 space-y-0.5 overflow-y-auto pr-1">
              {filteredFiles.map((f) => {
                const checked = chosenFiles.includes(f.relative_path);
                return (
                  <button
                    key={f.relative_path}
                    type="button"
                    onClick={() => toggleFile(f.relative_path)}
                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${
                      checked ? "bg-white/[0.09]" : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <span
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? "border-[#3B82F6] bg-[#3B82F6] text-white"
                          : "border-white/25"
                      }`}
                    >
                      {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#606570]" />
                    <span className="truncate font-mono-code text-[11px] text-[#E5E7EB]">
                      {f.relative_path}
                    </span>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      {f.is_modified && (
                        <span className="rounded bg-white/10 px-1 text-[9px] text-[#E5E7EB]">
                          M
                        </span>
                      )}
                      {f.is_doc && (
                        <span className="rounded bg-white/10 px-1 text-[9px] text-[#8B909A]">
                          DOC
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-span-6 flex flex-col overflow-hidden bg-[#25272D]/50 p-3">
            <label className="text-[11px] text-[#8B909A]">
              Instruction (optional)
            </label>
            <textarea
              value={promptNote}
              onChange={(e) => setPromptNote(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              rows={2}
              placeholder="Add prompt or note..."
              className="mt-1.5 resize-none rounded-lg bg-[#1C1D21] p-2 text-xs text-[#E5E7EB] placeholder-[#606570] outline-none ring-1 ring-white/[0.07]"
            />

            <button
              type="button"
              disabled={chosenFiles.length === 0}
              onClick={handlePack}
              className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#2563EB] disabled:opacity-40"
            >
              <Copy className="h-3.5 w-3.5" />
              Pack &amp; Copy ({chosenFiles.length})
            </button>

            {packedResult ? (
              <div className="mt-2.5 flex flex-1 flex-col overflow-hidden rounded-lg border border-white/[0.07] bg-[#1C1D21]">
                <div className="flex items-center justify-between border-b border-white/[0.07] px-2.5 py-1 font-mono-code text-[10px] text-emerald-400">
                  <span>
                    {packedResult.file_count} files · ~{packedResult.estimated_tokens} tokens
                  </span>
                  <span>{packedResult.char_count.toLocaleString()} chars</span>
                </div>
                <pre className="flex-1 overflow-auto whitespace-pre-wrap break-words p-2.5 font-mono-code text-[10px] text-[#8B909A]">
                  {packedResult.markdown.slice(0, 3500)}
                  {packedResult.markdown.length > 3500
                    ? "\n\n... (full output copied)"
                    : ""}
                </pre>
              </div>
            ) : (
              <div className="mt-2.5 flex flex-1 items-center justify-center rounded-lg border border-dashed border-white/[0.08] p-4 text-center text-xs text-[#606570]">
                Select files to pack
              </div>
            )}
          </div>
        </div>
      )}

      {mode === "gitlog" && (
        <div className="flex flex-1 flex-col overflow-hidden p-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={gitScopePath}
              onChange={(e) => {
                setGitScopePath(e.target.value);
                handleGenerateGitLog(gitDays, e.target.value);
              }}
              className="rounded-md bg-[#25272D] px-2.5 py-1.5 text-xs text-[#E5E7EB] outline-none ring-1 ring-white/[0.07]"
            >
              <option value="">All workspace projects</option>
              {projects
                .filter((p) => p.git_branch)
                .map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.name}
                  </option>
                ))}
            </select>

            <div className="flex items-center gap-0.5 rounded-md bg-white/[0.05] p-0.5">
              {[
                { label: "Today", days: 1 },
                { label: "7 Days", days: 7 },
                { label: "30 Days", days: 30 },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => {
                    setGitDays(opt.days);
                    handleGenerateGitLog(opt.days, gitScopePath);
                  }}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition ${
                    gitDays === opt.days
                      ? "bg-[#3B82F6] text-white"
                      : "text-[#8B909A] hover:text-[#E5E7EB]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {gitReport && (
              <button
                type="button"
                onClick={async () => {
                  await api.copyToClipboard(gitReport.markdown);
                  onToast("Copied Markdown");
                }}
                className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-[#3B82F6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2563EB]"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            )}
          </div>

          <div className="mt-2.5 flex flex-1 flex-col overflow-hidden rounded-lg border border-white/[0.07] bg-[#1C1D21]">
            {gitReport && (
              <div className="border-b border-white/[0.07] px-3 py-1 font-mono-code text-[10px] text-[#8B909A]">
                {gitReport.total_commits} commits · {gitReport.project_count} projects
              </div>
            )}
            <pre className="flex-1 overflow-auto whitespace-pre-wrap break-words p-3 font-mono-code text-xs leading-relaxed text-[#E5E7EB]">
              {gitReport?.markdown ?? "Loading..."}
            </pre>
          </div>
        </div>
      )}

      {mode === "watcher" && (
        <div className="grid flex-1 grid-cols-12 overflow-hidden">
          <div className="col-span-7 flex flex-col overflow-hidden border-r border-white/[0.07] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#E5E7EB]">
                Watched folders
              </span>
              <button
                type="button"
                onClick={async () => {
                  const picked = await api.pickFolderDialog();
                  if (!picked) return;
                  const updated = await api.upsertWatcherRule({
                    folderPath: picked,
                    enabled: true,
                    autoAddToShelf: newAutoShelf,
                    autoConvertWebp: newAutoWebp,
                  });
                  setRules(updated);
                  onToast("Watcher added");
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#3B82F6] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2563EB]"
              >
                <Plus className="h-3 w-3" />
                Add folder
              </button>
            </div>

            <div className="mt-2 flex items-center gap-4 text-[11px] text-[#8B909A]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={newAutoShelf}
                  onChange={(e) => setNewAutoShelf(e.target.checked)}
                  className="accent-[#3B82F6]"
                />
                Auto add to tray
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={newAutoWebp}
                  onChange={(e) => setNewAutoWebp(e.target.checked)}
                  className="accent-[#3B82F6]"
                />
                Auto WebP
              </label>
            </div>

            <div className="mt-2.5 flex-1 space-y-1.5 overflow-y-auto">
              {rules.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/[0.08] py-8 text-center text-xs text-[#606570]">
                  No watched folders
                </div>
              ) : (
                rules.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#25272D] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono-code text-[11px] text-[#E5E7EB]">
                        {r.folder_path}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#8B909A]">
                        {[
                          r.auto_add_to_shelf && "Auto Tray",
                          r.auto_convert_webp && "Auto WebP",
                        ]
                          .filter(Boolean)
                          .join(" · ") || "No actions"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await api.upsertWatcherRule({
                            id: r.id,
                            folderPath: r.folder_path,
                            enabled: !r.enabled,
                            autoAddToShelf: r.auto_add_to_shelf,
                            autoConvertWebp: r.auto_convert_webp,
                          });
                          setRules(updated);
                        }}
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                          r.enabled
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-white/[0.08] text-[#606570]"
                        }`}
                      >
                        {r.enabled ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await api.deleteWatcherRule(r.id);
                          setRules(updated);
                        }}
                        className="p-1 text-[#606570] hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="col-span-5 flex flex-col overflow-hidden bg-[#25272D]/50 p-3">
            <h4 className="text-xs font-medium text-[#8B909A]">Activity</h4>
            <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto">
              {activities.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-[#606570]">
                  No activity yet
                </p>
              ) : (
                activities.map((a, idx) => (
                  <div
                    key={`${a.timestamp}-${idx}`}
                    className="rounded-md bg-[#1C1D21] px-2.5 py-1.5"
                  >
                    <p className="truncate font-mono-code text-[11px] text-[#E5E7EB]">
                      {a.file_name}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#8B909A]">
                      {a.action}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
