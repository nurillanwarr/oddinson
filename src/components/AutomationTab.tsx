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

  // Context Packer state
  const [selectedProjectPath, setSelectedProjectPath] = useState<string>(
    projects[0]?.path ?? ""
  );
  const [projectFiles, setProjectFiles] = useState<ProjectFileEntry[]>([]);
  const [chosenFiles, setChosenFiles] = useState<string[]>([]);
  const [promptNote, setPromptNote] = useState("");
  const [packedResult, setPackedResult] = useState<PackedContextResult | null>(
    null
  );

  // Git Progress state
  const [gitScopePath, setGitScopePath] = useState<string>("");
  const [gitDays, setGitDays] = useState<number>(7);
  const [gitReport, setGitReport] = useState<GitProgressReport | null>(null);

  // Folder Watcher state
  const [rules, setRules] = useState<WatcherRule[]>([]);
  const [activities, setActivities] = useState<WatcherActivity[]>([]);
  const [newFolder, setNewFolder] = useState("");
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
      onToast(
        `Context disalin (${res.file_count} file · ~${res.estimated_tokens} token)`
      );
    } catch (err) {
      onToast(String(err));
    }
  };

  const handleGenerateGitLog = async (daysOverride?: number, scopeOverride?: string) => {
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

  const handleAddRule = async () => {
    if (!newFolder.trim()) return;
    try {
      const updated = await api.upsertWatcherRule({
        folderPath: newFolder,
        enabled: true,
        autoAddToShelf: newAutoShelf,
        autoConvertWebp: newAutoWebp,
      });
      setRules(updated);
      setNewFolder("");
      onToast("Folder Watcher aktif");
    } catch (err) {
      onToast(String(err));
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Sub-mode switcher */}
      <div className="flex items-center gap-1.5 border-b border-[#333842] bg-[#1E1E1E] px-3 py-2">
        <button
          type="button"
          onClick={() => setMode("packer")}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
            mode === "packer"
              ? "bg-sky-400/15 text-yellow-300 ring-1 ring-sky-400/30"
              : "text-[#94A0B4] hover:text-[#ECEFF4]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          AI Context Packer
        </button>
        <button
          type="button"
          onClick={() => setMode("gitlog")}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
            mode === "gitlog"
              ? "bg-sky-400/15 text-yellow-300 ring-1 ring-sky-400/30"
              : "text-[#94A0B4] hover:text-[#ECEFF4]"
          }`}
        >
          <GitCommitHorizontal className="h-3.5 w-3.5" />
          Auto Git Progress
        </button>
        <button
          type="button"
          onClick={() => setMode("watcher")}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
            mode === "watcher"
              ? "bg-sky-400/15 text-yellow-300 ring-1 ring-sky-400/30"
              : "text-[#94A0B4] hover:text-[#ECEFF4]"
          }`}
        >
          <FolderSync className="h-3.5 w-3.5" />
          Folder Watcher
          {rules.filter((r) => r.enabled).length > 0 && (
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          )}
        </button>
      </div>

      {/* MODE 1: AI CONTEXT PACKER */}
      {mode === "packer" && (
        <div className="grid flex-1 grid-cols-12 overflow-hidden">
          <div className="col-span-6 flex flex-col overflow-hidden border-r border-[#333842] p-3">
            <select
              value={selectedProjectPath}
              onChange={(e) => setSelectedProjectPath(e.target.value)}
              className="rounded-md border border-[#333842] bg-[#252526] px-2.5 py-1.5 text-xs text-[#ECEFF4] outline-none focus:border-sky-400/60"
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
                    projectFiles.filter((f) => f.is_modified).map((f) => f.relative_path)
                  )
                }
                className="rounded bg-[#2D3139] px-2 py-0.5 text-[10px] text-yellow-300 hover:bg-[#333842]"
              >
                + Git Modified
              </button>
              <button
                type="button"
                onClick={() =>
                  setChosenFiles(
                    projectFiles.filter((f) => f.is_doc).map((f) => f.relative_path)
                  )
                }
                className="rounded bg-[#2D3139] px-2 py-0.5 text-[10px] text-[#ECEFF4] hover:bg-[#333842]"
              >
                + Docs (.md)
              </button>
              {chosenFiles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setChosenFiles([])}
                  className="ml-auto text-[10px] text-[#5F6B80] hover:text-red-400"
                >
                  Clear ({chosenFiles.length})
                </button>
              )}
            </div>

            <div className="mt-2 flex-1 overflow-y-auto space-y-1 pr-1">
              {filteredFiles.map((f) => {
                const checked = chosenFiles.includes(f.relative_path);
                return (
                  <button
                    key={f.relative_path}
                    type="button"
                    onClick={() => toggleFile(f.relative_path)}
                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${
                      checked
                        ? "bg-[#2D3139] ring-1 ring-sky-400/40"
                        : "hover:bg-[#252526]"
                    }`}
                  >
                    <span
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? "border-sky-400 bg-sky-400 text-[#1E1E1E]"
                          : "border-[#3A4459]"
                      }`}
                    >
                      {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#5F6B80]" />
                    <span className="truncate font-mono-code text-[11px] text-[#ECEFF4]">
                      {f.relative_path}
                    </span>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      {f.is_modified && (
                        <span className="rounded bg-sky-400/20 px-1 text-[9px] font-semibold text-yellow-300">
                          M
                        </span>
                      )}
                      {f.is_doc && (
                        <span className="rounded bg-sky-500/15 px-1 text-[9px] text-sky-300">
                          DOC
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-span-6 flex flex-col overflow-hidden bg-[#252526]/60 p-3">
            <label className="text-[11px] font-medium text-[#94A0B4]">
              Instruksi / Pertanyaan untuk AI (opsional)
            </label>
            <textarea
              value={promptNote}
              onChange={(e) => setPromptNote(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              rows={3}
              placeholder="Mis. Tolong review arsitektur modul ini dan cari potensi bug..."
              className="mt-1.5 resize-none rounded-lg border border-[#333842] bg-[#1E1E1E] p-2.5 text-xs text-[#ECEFF4] placeholder-[#5F6B80] outline-none focus:border-sky-400/60"
            />

            <button
              type="button"
              disabled={chosenFiles.length === 0}
              onClick={handlePack}
              className="mt-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-400 px-3 py-2 text-xs font-semibold text-[#1E1E1E] transition hover:bg-sky-300 disabled:opacity-40"
            >
              <Copy className="h-3.5 w-3.5" />
              Pack & Copy {chosenFiles.length} File ke Clipboard
            </button>

            {packedResult ? (
              <div className="mt-3 flex flex-1 flex-col overflow-hidden rounded-lg border border-[#333842] bg-[#1E1E1E]">
                <div className="flex items-center justify-between border-b border-[#333842] px-2.5 py-1.5 font-mono-code text-[10px] text-emerald-400">
                  <span>
                    ✓ {packedResult.file_count} file · ~{packedResult.estimated_tokens} token
                  </span>
                  <span>{packedResult.char_count.toLocaleString()} chars</span>
                </div>
                <pre className="flex-1 overflow-auto whitespace-pre-wrap break-words p-2.5 font-mono-code text-[10px] text-[#94A0B4]">
                  {packedResult.markdown.slice(0, 3500)}
                  {packedResult.markdown.length > 3500 ? "\n\n... (seluruh isi sudah disalin ke clipboard)" : ""}
                </pre>
              </div>
            ) : (
              <div className="mt-3 flex flex-1 items-center justify-center rounded-lg border border-dashed border-[#333842] p-4 text-center text-xs text-[#5F6B80]">
                Pilih beberapa file di kiri lalu klik Pack & Copy untuk menghasilkan paket konteks Markdown siap tempel ke AI.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: AUTO GIT PROGRESS LOG */}
      {mode === "gitlog" && (
        <div className="flex flex-1 flex-col overflow-hidden p-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={gitScopePath}
              onChange={(e) => {
                setGitScopePath(e.target.value);
                handleGenerateGitLog(gitDays, e.target.value);
              }}
              className="rounded-md border border-[#333842] bg-[#252526] px-2.5 py-1.5 text-xs text-[#ECEFF4] outline-none"
            >
              <option value="">Semua Proyek Workspace</option>
              {projects
                .filter((p) => p.git_branch)
                .map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.name}
                  </option>
                ))}
            </select>

            <div className="flex items-center gap-1 rounded-md border border-[#333842] bg-[#252526] p-0.5">
              {[
                { label: "Hari ini", days: 1 },
                { label: "7 Hari", days: 7 },
                { label: "30 Hari", days: 30 },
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
                      ? "bg-sky-400 text-[#1E1E1E]"
                      : "text-[#94A0B4] hover:text-[#ECEFF4]"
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
                  onToast("Laporan progres Git disalin ke clipboard");
                }}
                className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-sky-400 px-3 py-1.5 text-xs font-semibold text-[#1E1E1E] hover:bg-sky-300"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Markdown
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-1 flex-col overflow-hidden rounded-lg border border-[#333842] bg-[#1E1E1E]">
            {gitReport && (
              <div className="border-b border-[#333842] px-3 py-1.5 font-mono-code text-[10px] text-[#94A0B4]">
                {gitReport.total_commits} commit terdeteksi di {gitReport.project_count} proyek
              </div>
            )}
            <pre className="flex-1 overflow-auto whitespace-pre-wrap break-words p-3 font-mono-code text-xs leading-relaxed text-[#ECEFF4]">
              {gitReport?.markdown ?? "Memuat riwayat commit Git..."}
            </pre>
          </div>
        </div>
      )}

      {/* MODE 3: SMART FOLDER WATCHER */}
      {mode === "watcher" && (
        <div className="grid flex-1 grid-cols-12 overflow-hidden">
          <div className="col-span-7 flex flex-col overflow-hidden border-r border-[#333842] p-3">
            <p className="text-xs font-medium text-[#ECEFF4]">
              Pantau Folder Otomatis (Opt-in)
            </p>
            <p className="mt-0.5 text-[11px] text-[#5F6B80]">
              File baru yang masuk ke folder pilihan otomatis diproses di background.
            </p>

            <div className="mt-2.5 flex gap-1.5">
              <input
                type="text"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") handleAddRule();
                }}
                placeholder="Contoh: E:\Coding\SmartWealthAI\foto referensi"
                className="flex-1 rounded-md border border-[#333842] bg-[#1E1E1E] px-2.5 py-1.5 font-mono-code text-[11px] text-[#ECEFF4] placeholder-[#5F6B80] outline-none focus:border-sky-400/60"
              />
              <button
                type="button"
                onClick={handleAddRule}
                className="inline-flex items-center gap-1 rounded-md bg-sky-400 px-2.5 py-1.5 text-xs font-semibold text-[#1E1E1E] hover:bg-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Pantau
              </button>
            </div>

            <div className="mt-2 flex items-center gap-4 text-[11px] text-[#94A0B4]">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={newAutoShelf}
                  onChange={(e) => setNewAutoShelf(e.target.checked)}
                  className="accent-sky-400"
                />
                Auto masuk Drop Shelf
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={newAutoWebp}
                  onChange={(e) => setNewAutoWebp(e.target.checked)}
                  className="accent-sky-400"
                />
                Auto buat versi WebP
              </label>
            </div>

            <div className="mt-3 flex-1 space-y-2 overflow-y-auto">
              {rules.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#333842] py-8 text-center text-xs text-[#5F6B80]">
                  Belum ada folder yang dipantau.
                </div>
              ) : (
                rules.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#333842] bg-[#252526] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono-code text-[11px] text-[#ECEFF4]">
                        {r.folder_path}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#94A0B4]">
                        {[
                          r.auto_add_to_shelf && "Auto Shelf",
                          r.auto_convert_webp && "Auto WebP",
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Tidak ada aksi"}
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
                            : "bg-[#2D3139] text-[#5F6B80]"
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
                        className="p-1 text-[#5F6B80] hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="col-span-5 flex flex-col overflow-hidden bg-[#252526]/60 p-3">
            <h4 className="text-xs font-medium text-[#94A0B4]">
              Aktivitas Otomatis Terbaru
            </h4>
            <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto">
              {activities.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-[#5F6B80]">
                  Menunggu file baru masuk ke folder pantauan...
                </p>
              ) : (
                activities.map((a, idx) => (
                  <div
                    key={`${a.timestamp}-${idx}`}
                    className="rounded-md border border-[#333842] bg-[#1E1E1E] px-2.5 py-1.5"
                  >
                    <p className="truncate font-mono-code text-[11px] text-[#ECEFF4]">
                      {a.file_name}
                    </p>
                    <p className="mt-0.5 text-[10px] text-yellow-300">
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
