import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  ClipboardList,
  FolderGit2,
  Layers,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import { api, events } from "./lib/tauri";
import type {
  ActiveTab,
  ClipboardItem,
  ProjectInfo,
  SnippetItem,
} from "./types/oddinson";
import { ProjectsTab } from "./components/ProjectsTab";
import { ClipboardTab } from "./components/ClipboardTab";
import { SnippetsTab } from "./components/SnippetsTab";
import { AutomationTab } from "./components/AutomationTab";
import { SettingsModal } from "./components/SettingsModal";
import { PixelMjolnirIcon } from "./components/PixelWeaponIcon";

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("projects");
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>([]);
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [workspaceRoots, setWorkspaceRoots] = useState<string[]>(["E:\\Coding"]);
  const [logsByPath, setLogsByPath] = useState<Record<string, string[]>>({});

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [draftSnippetContent, setDraftSnippetContent] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 1800);
  }, []);

  const loadAll = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [projs, clips, snips, settings] = await Promise.all([
        api.scanProjects(),
        api.getClipboardHistory(),
        api.getSnippets(),
        api.getSettings(),
      ]);
      setProjects(projs);
      setClipboardItems(clips);
      setSnippets(snips);
      setWorkspaceRoots(settings.workspace_roots);
    } catch (err) {
      showToast(`Gagal memuat data: ${String(err)}`);
    } finally {
      setIsRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
    searchRef.current?.focus();

    const unlisteners: Array<() => void> = [];

    events.onClipboardUpdated((items) => setClipboardItems(items)).then((u) =>
      unlisteners.push(u)
    );
    events
      .onServerLog(({ path, line }) => {
        setLogsByPath((prev) => {
          const next = [...(prev[path] ?? []), line].slice(-150);
          return { ...prev, [path]: next };
        });
      })
      .then((u) => unlisteners.push(u));
    events
      .onServerStatus(({ path, running }) => {
        setProjects((prev) =>
          prev.map((p) => (p.path === path ? { ...p, is_running: running } : p))
        );
      })
      .then((u) => unlisteners.push(u));

    const onWindowFocus = () => {
      searchRef.current?.focus();
    };
    window.addEventListener("focus", onWindowFocus);

    return () => {
      window.removeEventListener("focus", onWindowFocus);
      unlisteners.forEach((u) => u());
    };
  }, [loadAll]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.stacks.some((s) => s.toLowerCase().includes(q)) ||
        (p.git_branch?.toLowerCase().includes(q) ?? false) ||
        p.note.toLowerCase().includes(q)
    );
  }, [projects, query]);

  const filteredClipboard = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clipboardItems;
    return clipboardItems.filter((c) => c.content.toLowerCase().includes(q));
  }, [clipboardItems, query]);

  const filteredSnippets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return snippets;
    return snippets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q)
    );
  }, [snippets, query]);

  // Reset selection when tab or search changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [activeTab, query]);

  // Hydrate logs when selecting a running project
  const selectedProject = filteredProjects[selectedIndex];
  useEffect(() => {
    if (activeTab === "projects" && selectedProject?.is_running) {
      api.getServerLogs(selectedProject.path).then((lines) => {
        if (lines.length > 0) {
          setLogsByPath((prev) => ({ ...prev, [selectedProject.path]: lines }));
        }
      });
    }
  }, [activeTab, selectedProject?.path, selectedProject?.is_running]);

  const handleCopy = useCallback(
    async (text: string) => {
      await api.copyToClipboard(text);
      showToast("Disalin ke clipboard");
    },
    [showToast]
  );

  // Global keyboard shortcuts inside window
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else {
          api.hideWindow();
        }
        return;
      }

      if (e.ctrlKey && e.key === "1") {
        e.preventDefault();
        setActiveTab("projects");
        return;
      }
      if (e.ctrlKey && e.key === "2") {
        e.preventDefault();
        setActiveTab("clipboard");
        return;
      }
      if (e.ctrlKey && e.key === "3") {
        e.preventDefault();
        setActiveTab("snippets");
        return;
      }
      if (e.ctrlKey && e.key === "4") {
        e.preventDefault();
        setActiveTab("automation");
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        loadAll();
        return;
      }

      const activeTag = (document.activeElement?.tagName ?? "").toLowerCase();
      const isTextInput =
        activeTag === "textarea" ||
        (activeTag === "input" && document.activeElement !== searchRef.current);
      if (isTextInput || isSettingsOpen) return;

      const listLen =
        activeTab === "projects"
          ? filteredProjects.length
          : activeTab === "clipboard"
          ? filteredClipboard.length
          : filteredSnippets.length;

      if (e.key === "ArrowDown" && listLen > 0) {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % listLen);
      } else if (e.key === "ArrowUp" && listLen > 0) {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + listLen) % listLen);
      } else if (e.key === "Enter" && listLen > 0) {
        e.preventDefault();
        if (activeTab === "projects") {
          const target = filteredProjects[selectedIndex];
          if (target) {
            api.openInVsCode(target.path);
            showToast(`Membuka ${target.name} di VS Code`);
          }
        } else if (activeTab === "clipboard") {
          const target = filteredClipboard[selectedIndex];
          if (target) handleCopy(target.content);
        } else {
          const target = filteredSnippets[selectedIndex];
          if (target) handleCopy(target.content);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeTab,
    filteredProjects,
    filteredClipboard,
    filteredSnippets,
    selectedIndex,
    isSettingsOpen,
    handleCopy,
    loadAll,
    showToast,
  ]);

  const runningCount = projects.filter((p) => p.is_running).length;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1C1D21] shadow-2xl">
      {/* Top Drag + Search Bar */}
      <div
        data-tauri-drag-region
        className="flex items-center gap-2.5 border-b border-white/[0.07] px-3.5 py-2.5"
      >
        <div
          data-tauri-drag-region
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/[0.06]"
          title="Oddinson"
        >
          <PixelMjolnirIcon size={16} />
        </div>

        <div className="flex flex-1 items-center gap-2">
          <Search className="h-3.5 w-3.5 text-[#606570]" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === "projects"
                ? "Search projects..."
                : activeTab === "clipboard"
                ? "Search clipboard..."
                : "Search..."
            }
            className="w-full bg-transparent text-[13px] text-[#E5E7EB] placeholder-[#606570] outline-none"
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => api.openShelfAbovePet()}
            className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-[#E5E7EB] transition hover:bg-white/[0.11]"
            title="Open Tray (Alt+Q)"
          >
            <Layers className="h-3 w-3 text-[#8B909A]" />
            Tray
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="rounded-md p-1.5 text-[#8B909A] transition hover:bg-white/[0.06] hover:text-[#E5E7EB]"
            title="Refresh (Ctrl+R)"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="rounded-md p-1.5 text-[#8B909A] transition hover:bg-white/[0.06] hover:text-[#E5E7EB]"
            title="Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-1.5">
        <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
              activeTab === "projects"
                ? "bg-white/[0.11] text-[#E5E7EB]"
                : "text-[#8B909A] hover:text-[#E5E7EB]"
            }`}
          >
            <FolderGit2 className="h-3.5 w-3.5" />
            Projects
            <span className="font-mono-code text-[10px] text-[#606570]">
              {projects.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("clipboard")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
              activeTab === "clipboard"
                ? "bg-white/[0.11] text-[#E5E7EB]"
                : "text-[#8B909A] hover:text-[#E5E7EB]"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Clipboard
            <span className="font-mono-code text-[10px] text-[#606570]">
              {clipboardItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("snippets")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
              activeTab === "snippets"
                ? "bg-white/[0.11] text-[#E5E7EB]"
                : "text-[#8B909A] hover:text-[#E5E7EB]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Snippets
            <span className="font-mono-code text-[10px] text-[#606570]">
              {snippets.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("automation")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
              activeTab === "automation"
                ? "bg-white/[0.11] text-[#E5E7EB]"
                : "text-[#8B909A] hover:text-[#E5E7EB]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Context
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          {runningCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {runningCount} running
            </span>
          )}
          {toast && (
            <span className="rounded bg-white/[0.08] px-2 py-0.5 text-[#E5E7EB]">
              {toast}
            </span>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "projects" && (
          <ProjectsTab
            projects={filteredProjects}
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
            logsByPath={logsByPath}
            onOpenVsCode={(path) => {
              api.openInVsCode(path);
              showToast("Membuka di VS Code");
            }}
            onOpenExplorer={(path) => api.openInExplorer(path)}
            onOpenTerminal={(path) => api.openInTerminal(path)}
            onStartServer={async (path, command) => {
              try {
                setLogsByPath((prev) => ({ ...prev, [path]: [] }));
                await api.startDevServer(path, command);
                showToast("Dev server dijalankan");
              } catch (err) {
                showToast(String(err));
              }
            }}
            onStopServer={async (path) => {
              await api.stopDevServer(path);
              showToast("Dev server dihentikan");
            }}
            onSaveNote={async (path, note) => {
              await api.saveProjectNote(path, note);
              setProjects((prev) =>
                prev.map((p) => (p.path === path ? { ...p, note } : p))
              );
            }}
            onAddFolder={async () => {
              try {
                const picked = await api.pickFolderDialog();
                if (picked) {
                  await api.addPinnedFolder(picked);
                  await loadAll();
                  showToast("Folder ditambahkan ke Oddinson");
                }
              } catch (err) {
                showToast(String(err));
              }
            }}
            onRemovePinnedFolder={async (path) => {
              await api.removePinnedFolder(path);
              await loadAll();
              showToast("Folder dihapus dari pin");
            }}
          />
        )}

        {activeTab === "clipboard" && (
          <ClipboardTab
            items={filteredClipboard}
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
            onCopy={handleCopy}
            onTogglePin={async (id) => {
              const updated = await api.togglePinClipboard(id);
              setClipboardItems(updated);
            }}
            onDelete={async (id) => {
              const updated = await api.deleteClipboardItem(id);
              setClipboardItems(updated);
            }}
            onClearUnpinned={async () => {
              const updated = await api.clearUnpinnedClipboard();
              setClipboardItems(updated);
              showToast("Riwayat non-pin dibersihkan");
            }}
            onPromoteToSnippet={(content) => {
              setDraftSnippetContent(content);
              setActiveTab("snippets");
            }}
          />
        )}

        {activeTab === "snippets" && (
          <SnippetsTab
            snippets={filteredSnippets}
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
            onCopy={handleCopy}
            onSaveSnippet={async (payload) => {
              const updated = await api.upsertSnippet(payload);
              setSnippets(updated);
              showToast("Snippet tersimpan");
            }}
            onDeleteSnippet={async (id) => {
              const updated = await api.deleteSnippet(id);
              setSnippets(updated);
              showToast("Snippet dihapus");
            }}
            draftContent={draftSnippetContent}
            onClearDraft={() => setDraftSnippetContent(null)}
          />
        )}

        {activeTab === "automation" && (
          <AutomationTab
            projects={projects}
            searchQuery={query}
            onToast={showToast}
          />
        )}
      </div>

      {isSettingsOpen && (
        <SettingsModal
          roots={workspaceRoots}
          onClose={() => setIsSettingsOpen(false)}
          onSave={async (roots) => {
            const updated = await api.saveWorkspaceRoots(roots);
            setWorkspaceRoots(updated.workspace_roots);
            setIsSettingsOpen(false);
            await loadAll();
            showToast("Workspace diperbarui");
          }}
        />
      )}
    </div>
  );
}
export default App;
