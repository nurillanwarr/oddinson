import { useEffect, useState } from "react";
import {
  Code2,
  FolderOpen,
  FolderPlus,
  GitBranch,
  Pin,
  PinOff,
  Play,
  Square,
  Terminal,
  StickyNote,
  Check,
} from "lucide-react";
import type { ProjectInfo } from "../types/oddinson";

interface ProjectsTabProps {
  projects: ProjectInfo[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  logsByPath: Record<string, string[]>;
  onOpenVsCode: (path: string) => void;
  onOpenExplorer: (path: string) => void;
  onOpenTerminal: (path: string) => void;
  onStartServer: (path: string, command: string) => void;
  onStopServer: (path: string) => void;
  onSaveNote: (path: string, note: string) => void;
  onAddFolder: () => void;
  onRemovePinnedFolder: (path: string) => void;
}

export function ProjectsTab({
  projects,
  selectedIndex,
  onSelectIndex,
  logsByPath,
  onOpenVsCode,
  onOpenExplorer,
  onOpenTerminal,
  onStartServer,
  onStopServer,
  onSaveNote,
  onAddFolder,
  onRemovePinnedFolder,
}: ProjectsTabProps) {
  const active = projects[selectedIndex] ?? null;
  const [commandInput, setCommandInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    if (active) {
      setCommandInput(active.default_dev_command ?? "");
      setNoteInput(active.note ?? "");
      setNoteSaved(false);
    }
  }, [active?.path, active?.default_dev_command, active?.note]);

  const handleSaveNote = () => {
    if (!active) return;
    onSaveNote(active.path, noteInput);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 1500);
  };

  if (projects.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-[#5F6B80]">
        Tidak ada proyek yang cocok dengan pencarian.
      </div>
    );
  }

  const activeLogs = active ? logsByPath[active.path] ?? [] : [];

  return (
    <div className="grid h-full grid-cols-12 overflow-hidden">
      {/* Left list */}
      <div className="col-span-5 flex flex-col overflow-hidden border-r border-[#2C2F36]">
        <div className="flex items-center justify-between border-b border-[#2C2F36] px-3 py-1.5">
          <span className="text-[11px] text-[#5F6B80]">
            {projects.length} folder / proyek
          </span>
          <button
            type="button"
            onClick={onAddFolder}
            className="inline-flex items-center gap-1 rounded bg-sky-400/15 px-2 py-0.5 text-[11px] font-medium text-[#93C5FD] transition hover:bg-sky-400/25"
            title="Tambah folder mana saja dari PC-mu"
          >
            <FolderPlus className="h-3 w-3" />
            Tambah Folder
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
        {projects.map((proj, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={proj.path}
              type="button"
              onClick={() => onSelectIndex(idx)}
              onDoubleClick={() => onOpenVsCode(proj.path)}
              className={`mb-1 flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors ${
                isSelected
                  ? "bg-[#31343C] ring-1 ring-white/15"
                  : "hover:bg-[#25272D]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-[#ECEFF4]">
                  {proj.is_pinned && (
                    <Pin className="h-3 w-3 shrink-0 fill-yellow-300 text-[#E5E7EB]" />
                  )}
                  <span className="truncate">{proj.name}</span>
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {proj.is_running && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      RUN
                    </span>
                  )}
                  {proj.git_dirty_count > 0 && (
                    <span className="rounded bg-sky-400/15 px-1.5 py-0.5 font-mono-code text-[10px] text-[#E5E7EB]">
                      {proj.git_dirty_count}M
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-1">
                {proj.stacks.slice(0, 3).map((stack) => (
                  <span
                    key={stack}
                    className="rounded bg-[#1C1D21] px-1.5 py-0.5 text-[10px] text-[#94A0B4] ring-1 ring-[#2C2F36]"
                  >
                    {stack}
                  </span>
                ))}
                {proj.git_branch && (
                  <span className="ml-auto inline-flex items-center gap-1 font-mono-code text-[10px] text-[#5F6B80]">
                    <GitBranch className="h-2.5 w-2.5" />
                    <span className="max-w-[78px] truncate">{proj.git_branch}</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
        </div>
      </div>

      {/* Right detail */}
      {active && (
        <div className="col-span-7 flex h-full flex-col overflow-hidden bg-[#25272D]/60 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-[#ECEFF4]">
                {active.name}
              </h2>
              <p className="mt-0.5 truncate font-mono-code text-[11px] text-[#5F6B80]">
                {active.path}
              </p>
            </div>
            {active.is_pinned && (
              <button
                type="button"
                onClick={() => onRemovePinnedFolder(active.path)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#2C2F36] bg-[#1C1D21] px-2 py-1 text-[10px] text-[#94A0B4] hover:border-red-500/40 hover:text-red-400"
                title="Hapus dari folder ter-pin"
              >
                <PinOff className="h-3 w-3" />
                Unpin
              </button>
            )}
          </div>

          {/* Git Summary */}
          {active.git_branch && (
            <div className="mt-3 rounded-lg border border-[#2C2F36] bg-[#1C1D21]/70 px-3 py-2 text-xs">
              <div className="flex items-center justify-between text-[#94A0B4]">
                <span className="inline-flex items-center gap-1.5 font-mono-code text-[#93C5FD]">
                  <GitBranch className="h-3.5 w-3.5" />
                  {active.git_branch}
                </span>
                <span className="text-[11px]">
                  {active.git_dirty_count > 0
                    ? `${active.git_dirty_count} perubahan belum di-commit`
                    : "Working tree bersih"}
                </span>
              </div>
              {active.last_commit && (
                <p className="mt-1 truncate text-[11px] text-[#5F6B80]">
                  Last commit: <span className="text-[#94A0B4]">{active.last_commit}</span>
                </p>
              )}
            </div>
          )}

          {/* Primary Actions */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onOpenVsCode(active.path)}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-[#3B82F6] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#2563EB]"
            >
              <Code2 className="h-3.5 w-3.5" />
              VS Code
            </button>
            <button
              type="button"
              onClick={() => onOpenExplorer(active.path)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#2C2F36] bg-[#31343C] px-3 py-2 text-xs font-medium text-[#ECEFF4] transition hover:border-[#3A4459]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Explorer
            </button>
            <button
              type="button"
              onClick={() => onOpenTerminal(active.path)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#2C2F36] bg-[#31343C] px-3 py-2 text-xs font-medium text-[#ECEFF4] transition hover:border-[#3A4459]"
            >
              <Terminal className="h-3.5 w-3.5" />
              Terminal
            </button>
          </div>

          {/* Quick Note */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#94A0B4]">
                <StickyNote className="h-3 w-3 text-[#93C5FD]" />
                Catatan terakhir sampai mana
              </label>
              {noteSaved && (
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                  <Check className="h-3 w-3" /> Tersimpan
                </span>
              )}
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                onBlur={handleSaveNote}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.stopPropagation();
                    handleSaveNote();
                  }
                }}
                placeholder="Mis. lanjut integrasi auth & perbaiki bug sidebar..."
                className="w-full rounded-md border border-[#2C2F36] bg-[#1C1D21] px-2.5 py-1.5 text-xs text-[#ECEFF4] placeholder-[#5F6B80] outline-none focus:border-sky-400/60"
              />
            </div>
          </div>

          {/* Dev Server Runner */}
          <div className="mt-3 flex flex-1 flex-col overflow-hidden rounded-lg border border-[#2C2F36] bg-[#1C1D21]">
            <div className="flex items-center gap-2 border-b border-[#2C2F36] px-2.5 py-1.5">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Perintah dev server (mis. pnpm dev)"
                className="flex-1 bg-transparent font-mono-code text-[11px] text-[#ECEFF4] placeholder-[#5F6B80] outline-none"
              />
              {active.is_running ? (
                <button
                  type="button"
                  onClick={() => onStopServer(active.path)}
                  className="inline-flex items-center gap-1 rounded bg-red-500/20 px-2 py-1 text-[11px] font-medium text-red-400 transition hover:bg-red-500/30"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!commandInput.trim()}
                  onClick={() => onStartServer(active.path, commandInput)}
                  className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-1 text-[11px] font-medium text-emerald-400 transition hover:bg-emerald-500/30 disabled:opacity-40"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Run
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 font-mono-code text-[11px] leading-relaxed text-[#94A0B4]">
              {activeLogs.length === 0 ? (
                <span className="text-[#5F6B80]">
                  Log dev server akan muncul di sini saat dijalankan.
                </span>
              ) : (
                activeLogs.map((line, i) => (
                  <div key={i} className="whitespace-pre-wrap break-all">
                    {line}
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
