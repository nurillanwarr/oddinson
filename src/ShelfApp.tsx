import { useCallback, useEffect, useMemo, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import {
  Archive,
  ArrowUpDown,
  Check,
  ClipboardPaste,
  Code2,
  Copy,
  Eye,
  File,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Palette,
  Pause,
  Play,
  RefreshCw,
  ScanText,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api, events } from "./lib/tauri";
import { extractDroppedImageUrl } from "./lib/dropUrl";
import { PixelWeaponIcon } from "./components/PixelWeaponIcon";
import {
  formatClock,
  ShelfTimerTab,
  type TimerMode,
} from "./components/ShelfTimerTab";
import { ShelfNotesTab } from "./components/ShelfNotesTab";
import type {
  NoteItem,
  PaletteColor,
  PetPrefs,
  ShelfItem,
  ShelfPreview,
} from "./types/oddinson";

type ShelfTab = "files" | "timer" | "notes";
type SortMode = "newest" | "name" | "size";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function KindIcon({ kind, className }: { kind: string; className?: string }) {
  switch (kind) {
    case "image":
      return <ImageIcon className={className} />;
    case "pdf":
    case "doc":
      return <FileText className={className} />;
    case "video":
      return <Film className={className} />;
    case "archive":
      return <Archive className={className} />;
    case "code":
      return <Code2 className={className} />;
    default:
      return <File className={className} />;
  }
}

function badgeColor(ext: string): string {
  switch (ext) {
    case "png":
      return "bg-emerald-500/85 text-white";
    case "jpg":
    case "jpeg":
    case "webp":
      return "bg-sky-500/85 text-white";
    case "zip":
    case "rar":
    case "7z":
      return "bg-amber-500/90 text-[#181A1F]";
    case "pdf":
      return "bg-rose-500/85 text-white";
    default:
      return "bg-white/15 text-[#E6E9EF]";
  }
}

export function ShelfApp() {
  const [activeTab, setActiveTab] = useState<ShelfTab>("files");
  const [animState, setAnimState] = useState<"in" | "out">("in");
  const [animKey, setAnimKey] = useState(0);

  // Files state
  const [items, setItems] = useState<ShelfItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"strip" | "list">("strip");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);

  const [preview, setPreview] = useState<ShelfPreview | null>(null);
  const [paletteModal, setPaletteModal] = useState<{
    name: string;
    colors: PaletteColor[];
  } | null>(null);
  const [ocrModal, setOcrModal] = useState<{ name: string; text: string } | null>(
    null
  );
  const [showConvertMenu, setShowConvertMenu] = useState(false);

  // Pet prefs (for Pause/Resume button right in header)
  const [petPrefs, setPetPrefs] = useState<PetPrefs>({
    paused: false,
    skin: "classic",
    low_animation: false,
  });

  // Notes state
  const [notes, setNotes] = useState<NoteItem[]>([]);

  // Timer state
  const [timerMode, setTimerMode] = useState<TimerMode>("pomodoro");
  const [timerRunning, setTimerRunning] = useState(false);
  const [pomoPresetMin, setPomoPresetMin] = useState(25);
  const [pomoRound, setPomoRound] = useState(1);
  const [isBreak, setIsBreak] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(10);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 1800);
  }, []);

  const closeWithAnimation = useCallback(() => {
    setAnimState("out");
    window.setTimeout(() => {
      api.hideShelfWindow();
    }, 135);
  }, []);

  // Auto-adjust window height cleanly per tab (compact 252px on Files, 388px on Timer/Notes)
  useEffect(() => {
    const hasModal = Boolean(preview || paletteModal || ocrModal);
    const targetHeight =
      hasModal || activeTab !== "files" ? 388 : selectedIds.length > 0 ? 276 : 244;
    getCurrentWindow()
      .setSize(new LogicalSize(670, targetHeight))
      .catch(() => {});
  }, [activeTab, selectedIds.length, preview, paletteModal, ocrModal]);

  const refreshAll = useCallback(async () => {
    try {
      const [fileList, noteList, prefs] = await Promise.all([
        api.getShelfItems(),
        api.getNotes(),
        api.getPetPrefs(),
      ]);
      setItems(fileList);
      setNotes(noteList);
      setPetPrefs(prefs);
    } catch (err) {
      showToast(String(err));
    }
  }, [showToast]);

  useEffect(() => {
    refreshAll();

    const unlisteners: Array<() => void> = [];
    events
      .onShelfUpdated((updated) => setItems(updated))
      .then((fn) => unlisteners.push(fn));
    events
      .onNotesUpdated((updated) => setNotes(updated))
      .then((fn) => unlisteners.push(fn));
    events
      .onPetPrefsUpdated((p) => setPetPrefs(p))
      .then((fn) => unlisteners.push(fn));
    events
      .onShelfAnimateIn(() => {
        setAnimState("in");
        setAnimKey((k) => k + 1);
      })
      .then((fn) => unlisteners.push(fn));
    events
      .onShelfAnimateOut(() => closeWithAnimation())
      .then((fn) => unlisteners.push(fn));

    getCurrentWebview()
      .onDragDropEvent(async (event) => {
        if (event.payload.type === "over" || event.payload.type === "enter") {
          setIsDraggingOver(true);
        } else if (event.payload.type === "leave") {
          setIsDraggingOver(false);
        } else if (event.payload.type === "drop") {
          setIsDraggingOver(false);
          const paths = event.payload.paths;
          if (paths.length > 0) {
            try {
              const updated = await api.addShelfFiles(paths);
              setItems(updated);
              setActiveTab("files");
              showToast(`+${paths.length} added`);
            } catch (err) {
              showToast(String(err));
            }
          }
        }
      })
      .then((fn) => unlisteners.push(fn));

    return () => {
      unlisteners.forEach((u) => u());
    };
  }, [refreshAll, showToast, closeWithAnimation]);

  // Timer tick & broadcast to Thor Pet
  useEffect(() => {
    if (!timerRunning) {
      api.broadcastTimerStatus({
        running: false,
        mode: timerMode,
        display:
          timerMode === "stopwatch"
            ? formatClock(elapsedSeconds)
            : formatClock(secondsLeft),
        label: isBreak ? "BREAK" : timerMode.toUpperCase(),
        finished: false,
      });
      return;
    }

    const tick = window.setInterval(() => {
      if (timerMode === "stopwatch") {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          api.broadcastTimerStatus({
            running: true,
            mode: "stopwatch",
            display: formatClock(next),
            label: "SW",
            finished: false,
          });
          return next;
        });
      } else {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setTimerRunning(false);
            api.broadcastTimerStatus({
              running: false,
              mode: timerMode,
              display: "00:00",
              label: isBreak ? "BREAK" : "FOCUS",
              finished: true,
            });
            if (timerMode === "pomodoro") {
              if (!isBreak) {
                setIsBreak(true);
                setTotalSeconds(5 * 60);
                return 5 * 60;
              } else {
                setIsBreak(false);
                setPomoRound((r) => (r >= 4 ? 1 : r + 1));
                setTotalSeconds(pomoPresetMin * 60);
                return pomoPresetMin * 60;
              }
            }
            return 0;
          }
          const next = prev - 1;
          api.broadcastTimerStatus({
            running: true,
            mode: timerMode,
            display: formatClock(next),
            label: isBreak ? "BREAK" : "FOCUS",
            finished: false,
          });
          return next;
        });
      }
    }, 1000);

    return () => window.clearInterval(tick);
  }, [timerRunning, timerMode, isBreak, pomoPresetMin]);

  const sortedItems = useMemo(() => {
    const copy = [...items];
    if (sortMode === "name") {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortMode === "size") {
      copy.sort((a, b) => b.size_bytes - a.size_bytes);
    }
    return copy;
  }, [items, sortMode]);

  const selectedItems = useMemo(
    () => sortedItems.filter((i) => selectedIds.includes(i.id)),
    [sortedItems, selectedIds]
  );
  const primarySelected = selectedItems[0] ?? null;

  const handleToggleSelect = (id: string, multi: boolean) => {
    setShowConvertMenu(false);
    if (multi) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      setSelectedIds((prev) =>
        prev.length === 1 && prev[0] === id ? [] : [id]
      );
    }
  };

  const handlePaste = useCallback(async () => {
    try {
      const updated = await api.pasteToShelf();
      setItems(updated);
      setActiveTab("files");
      showToast("Pasted to tray");
    } catch (err) {
      showToast(String(err));
    }
  }, [showToast]);

  const handleCopyFiles = useCallback(async () => {
    const targets = selectedItems.length > 0 ? selectedItems : sortedItems;
    if (targets.length === 0) return;
    try {
      await api.copyShelfFilesToClipboard(targets.map((t) => t.path));
      showToast(`Copied ${targets.length} file(s) — Ctrl+V anywhere`);
    } catch (err) {
      showToast(String(err));
    }
  }, [selectedItems, sortedItems, showToast]);

  const handleOpenPreview = useCallback(
    async (item: ShelfItem | null) => {
      if (!item) return;
      try {
        const data = await api.getShelfPreview(item.path);
        setPreview(data);
      } catch (err) {
        showToast(String(err));
      }
    },
    [showToast]
  );

  const handleConvert = async (
    item: ShelfItem,
    format: "png" | "jpg" | "webp" | "pdf"
  ) => {
    setShowConvertMenu(false);
    setBusyLabel(`Converting to ${format.toUpperCase()}...`);
    try {
      const res = await api.convertShelfImage(item.path, format);
      setItems(res.items);
      const outName = res.output_path.split("\\").pop() ?? res.output_path;
      showToast(`Saved ${outName}`);
    } catch (err) {
      showToast(String(err));
    } finally {
      setBusyLabel(null);
    }
  };

  const handlePalette = async (item: ShelfItem) => {
    setBusyLabel("Extracting palette...");
    try {
      const colors = await api.extractImagePalette(item.path);
      setPaletteModal({ name: item.name, colors });
    } catch (err) {
      showToast(String(err));
    } finally {
      setBusyLabel(null);
    }
  };

  const handleOcr = async (item: ShelfItem) => {
    setBusyLabel("Running Windows OCR...");
    try {
      const text = await api.runWindowsOcr(item.path);
      setOcrModal({
        name: item.name,
        text: text || "(No text detected in this image.)",
      });
    } catch (err) {
      showToast(String(err));
    } finally {
      setBusyLabel(null);
    }
  };

  const handleRemoveSelected = useCallback(async () => {
    if (selectedIds.length === 0) return;
    const updated = await api.removeShelfItems(selectedIds);
    setItems(updated);
    setSelectedIds([]);
  }, [selectedIds]);

  const cycleSort = () => {
    setSortMode((prev) =>
      prev === "newest" ? "name" : prev === "name" ? "size" : "newest"
    );
  };

  const togglePausePet = async () => {
    const next = { ...petPrefs, paused: !petPrefs.paused };
    setPetPrefs(next);
    await api.updatePetPrefs({
      paused: next.paused,
      skin: next.skin,
      lowAnimation: next.low_animation,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (preview) setPreview(null);
        else if (paletteModal) setPaletteModal(null);
        else if (ocrModal) setOcrModal(null);
        else if (showConvertMenu) setShowConvertMenu(false);
        else closeWithAnimation();
        return;
      }

      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (e.ctrlKey && e.key === "1") {
        e.preventDefault();
        setActiveTab("files");
        return;
      }
      if (e.ctrlKey && e.key === "2") {
        e.preventDefault();
        setActiveTab("timer");
        return;
      }
      if (e.ctrlKey && e.key === "3") {
        e.preventDefault();
        setActiveTab("notes");
        return;
      }

      if (activeTab !== "files") return;

      if (e.ctrlKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        handlePaste();
      } else if (e.ctrlKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setSelectedIds(sortedItems.map((i) => i.id));
      } else if (e.ctrlKey && e.key.toLowerCase() === "c" && sortedItems.length > 0) {
        e.preventDefault();
        handleCopyFiles();
      } else if (e.key === " " && primarySelected) {
        e.preventDefault();
        if (preview) setPreview(null);
        else handleOpenPreview(primarySelected);
      } else if (e.key === "Delete" && selectedIds.length > 0) {
        e.preventDefault();
        handleRemoveSelected();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeTab,
    preview,
    paletteModal,
    ocrModal,
    showConvertMenu,
    sortedItems,
    primarySelected,
    selectedIds,
    closeWithAnimation,
    handlePaste,
    handleCopyFiles,
    handleOpenPreview,
    handleRemoveSelected,
  ]);

  return (
    <div
      key={animKey}
      className={`relative flex h-screen w-screen flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1A1B1F]/96 shadow-2xl backdrop-blur-md ${
        animState === "in" ? "animate-shelf-in" : "animate-shelf-out"
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        const url = extractDroppedImageUrl(e.dataTransfer);
        if (!url) return;
        setBusyLabel("Fetching image...");
        try {
          const updated = await api.addShelfImageUrl(url);
          setItems(updated);
          setActiveTab("files");
          showToast("Image caught ⚡");
        } catch (err) {
          showToast(String(err));
        } finally {
          setBusyLabel(null);
        }
      }}
    >
      {/* Compact 1-Row Header */}
      <div
        data-tauri-drag-region
        className="flex items-center justify-between border-b border-white/8 px-3.5 py-2"
      >
        <div data-tauri-drag-region className="flex items-center gap-2.5">
          <span
            data-tauri-drag-region
            className="text-[13px] font-semibold tracking-tight text-[#ECEFF4]"
          >
            Oddinson
          </span>

          <div className="flex items-center gap-0.5 rounded-lg bg-white/5 p-0.5">
            {(
              [
                { id: "files", label: "Files" },
                { id: "timer", label: "Timer" },
                { id: "notes", label: "Notes" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
                  activeTab === t.id
                    ? "bg-white/12 text-[#ECEFF4]"
                    : "text-[#8B949E] hover:text-[#ECEFF4]"
                }`}
              >
                {t.label}
                {t.id === "timer" && timerRunning && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                )}
              </button>
            ))}
          </div>

          {activeTab === "files" && (
            <span className="text-[11px] text-[#7D8796]">
              {items.length} {items.length === 1 ? "item" : "items"}
            </span>
          )}
        </div>

        {/* Right Compact Controls */}
        <div className="flex items-center gap-1">
          {activeTab === "files" && (
            <>
              <div className="flex items-center rounded-lg bg-white/5 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("strip")}
                  className={`rounded-md p-1 transition ${
                    viewMode === "strip"
                      ? "bg-white/12 text-[#ECEFF4]"
                      : "text-[#8B949E] hover:text-[#ECEFF4]"
                  }`}
                  title="Card strip view"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-1 transition ${
                    viewMode === "list"
                      ? "bg-white/12 text-[#ECEFF4]"
                      : "text-[#8B949E] hover:text-[#ECEFF4]"
                  }`}
                  title="List view"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={cycleSort}
                className="rounded-lg bg-white/5 p-1.5 text-[#9AA4B2] transition hover:bg-white/10 hover:text-[#ECEFF4]"
                title={`Sort: ${sortMode}`}
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={togglePausePet}
            className={`rounded-lg p-1.5 transition ${
              petPrefs.paused
                ? "bg-sky-400/20 text-sky-300"
                : "bg-white/5 text-[#9AA4B2] hover:bg-white/10 hover:text-[#ECEFF4]"
            }`}
            title={petPrefs.paused ? "Resume Thor" : "Pause Thor"}
          >
            {petPrefs.paused ? (
              <Play className="h-3.5 w-3.5" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}
          </button>

          {activeTab === "files" && (
            <>
              <div className="mx-0.5 h-4 w-px bg-white/10" />
              <button
                type="button"
                onClick={handlePaste}
                className="rounded-lg bg-white/5 p-1.5 text-[#9AA4B2] transition hover:bg-white/10 hover:text-yellow-300"
                title="Paste image/file (Ctrl+V)"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    const updated = await api.clearShelf();
                    setItems(updated);
                    setSelectedIds([]);
                    showToast("Cleared");
                  }}
                  className="rounded-lg bg-white/5 p-1.5 text-[#9AA4B2] transition hover:bg-red-500/15 hover:text-red-400"
                  title="Clear tray"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={closeWithAnimation}
            className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#22242A] transition hover:border-sky-400/50 hover:bg-white/10"
            title="Hide tray (Esc / Alt+Q)"
          >
            <PixelWeaponIcon skin={petPrefs.skin} size={18} />
          </button>
        </div>
      </div>

      {/* Inline subtle toast */}
      {(toast || busyLabel) && (
        <div className="flex items-center justify-center gap-1.5 border-b border-white/8 bg-[#22242A] px-3 py-1 text-[11px] text-sky-300">
          {busyLabel && <Loader2 className="h-3 w-3 animate-spin" />}
          <span>{busyLabel ?? toast}</span>
        </div>
      )}

      {/* TAB 1: COMPACT HORIZONTAL FILES STRIP */}
      {activeTab === "files" && (
        <>
          <div className="relative flex-1 overflow-x-auto overflow-y-hidden p-3">
            {sortedItems.length === 0 ? (
              <div className="flex h-full items-center justify-center gap-3 rounded-xl border border-dashed border-white/12 bg-white/[0.02] px-4 text-center">
                <Upload className="h-4 w-4 text-sky-400" />
                <p className="text-xs text-[#9AA4B2]">
                  Drop files onto Thor or here, or press{" "}
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-[#ECEFF4]">
                    Ctrl+V
                  </kbd>{" "}
                  to paste.
                </p>
              </div>
            ) : viewMode === "strip" ? (
              <div className="flex h-full items-center gap-2.5">
                {sortedItems.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) =>
                        handleToggleSelect(item.id, e.ctrlKey || e.metaKey)
                      }
                      onDoubleClick={() => handleOpenPreview(item)}
                      className={`group relative flex h-[152px] w-[116px] shrink-0 flex-col overflow-hidden rounded-xl border p-1.5 text-left transition ${
                        isSelected
                          ? "border-sky-400/70 bg-white/10"
                          : "border-white/8 bg-[#22242A] hover:border-white/20"
                      }`}
                    >
                      <div className="relative flex h-[96px] w-full items-center justify-center overflow-hidden rounded-lg bg-[#15161A]">
                        {item.thumbnail_data_url ? (
                          <img
                            src={item.thumbnail_data_url}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <KindIcon
                            kind={item.kind}
                            className="h-7 w-7 text-[#7D8796]"
                          />
                        )}

                        {/* Top-left format pill */}
                        <span
                          className={`absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 font-mono-code text-[9px] font-bold uppercase shadow ${badgeColor(
                            item.extension
                          )}`}
                        >
                          {item.extension || "FILE"}
                        </span>

                        {isSelected && (
                          <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-sky-400 text-[#181A1F]">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 px-0.5 text-center">
                        <p className="truncate text-[11px] font-medium text-[#ECEFF4]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 font-mono-code text-[9.5px] text-[#7D8796]">
                          {formatBytes(item.size_bytes)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="h-full space-y-1 overflow-y-auto pr-1">
                {sortedItems.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) =>
                        handleToggleSelect(item.id, e.ctrlKey || e.metaKey)
                      }
                      onDoubleClick={() => handleOpenPreview(item)}
                      className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left transition ${
                        isSelected
                          ? "border-sky-400/70 bg-white/10"
                          : "border-white/6 bg-[#22242A] hover:border-white/15"
                      }`}
                    >
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono-code text-[9px] font-bold uppercase ${badgeColor(
                          item.extension
                        )}`}
                      >
                        {item.extension || "FILE"}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs text-[#ECEFF4]">
                        {item.name}
                      </span>
                      <span className="font-mono-code text-[10px] text-[#7D8796]">
                        {formatBytes(item.size_bytes)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {isDraggingOver && (
              <div className="pointer-events-none absolute inset-2 z-30 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-sky-400 bg-[#1A1B1F]/90">
                <Upload className="h-5 w-5 text-sky-400" />
                <span className="text-xs font-semibold text-[#ECEFF4]">
                  Drop to park in Oddinson
                </span>
              </div>
            )}
          </div>

          {/* Sleek Selection Action Strip (only when item(s) selected) */}
          {selectedIds.length > 0 && primarySelected && (
            <div className="relative flex items-center justify-between border-t border-white/8 bg-[#22242A] px-3 py-1.5">
              {showConvertMenu && primarySelected.kind === "image" && (
                <div className="absolute bottom-11 left-3 z-20 flex items-center gap-1 rounded-lg border border-white/10 bg-[#1A1B1F] p-1 shadow-xl">
                  {(["png", "jpg", "webp", "pdf"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleConvert(primarySelected, fmt)}
                      className="rounded-md px-2 py-1 font-mono-code text-[10.5px] font-medium uppercase text-[#ECEFF4] transition hover:bg-sky-400 hover:text-[#181A1F]"
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleCopyFiles}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-400 px-2.5 py-1 text-[11px] font-semibold text-[#181A1F] transition hover:bg-sky-300"
              >
                <Copy className="h-3 w-3" />
                Copy {selectedItems.length} file{selectedItems.length > 1 ? "s" : ""}
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleOpenPreview(primarySelected)}
                  className="rounded-md bg-white/6 p-1.5 text-[#ECEFF4] hover:bg-white/12"
                  title="Quick Preview (Space)"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                {primarySelected.kind === "image" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowConvertMenu((v) => !v)}
                      className="rounded-md bg-white/6 p-1.5 text-[#ECEFF4] hover:bg-white/12"
                      title="Convert PNG / JPG / WebP / PDF"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePalette(primarySelected)}
                      className="rounded-md bg-white/6 p-1.5 text-[#ECEFF4] hover:bg-white/12"
                      title="Color Palette"
                    >
                      <Palette className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOcr(primarySelected)}
                      className="rounded-md bg-white/6 p-1.5 text-[#ECEFF4] hover:bg-white/12"
                      title="Windows OCR"
                    >
                      <ScanText className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => api.revealInExplorer(primarySelected.path)}
                  className="rounded-md bg-white/6 p-1.5 text-[#9AA4B2] hover:text-[#ECEFF4]"
                  title="Show in Explorer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRemoveSelected}
                  className="rounded-md bg-white/6 p-1.5 text-[#9AA4B2] hover:text-red-400"
                  title="Remove (Del)"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: TIMER */}
      {activeTab === "timer" && (
        <div className="flex-1 overflow-hidden">
          <ShelfTimerTab
            mode={timerMode}
            running={timerRunning}
            secondsLeft={secondsLeft}
            totalSeconds={totalSeconds}
            elapsedSeconds={elapsedSeconds}
            pomoPresetMin={pomoPresetMin}
            pomoRound={pomoRound}
            isBreak={isBreak}
            customMinutes={customMinutes}
            onChangeMode={(m) => {
              setTimerRunning(false);
              setTimerMode(m);
              if (m === "pomodoro") {
                setIsBreak(false);
                setSecondsLeft(pomoPresetMin * 60);
                setTotalSeconds(pomoPresetMin * 60);
              } else if (m === "timer") {
                setIsBreak(false);
                setSecondsLeft(customMinutes * 60);
                setTotalSeconds(customMinutes * 60);
              } else {
                setElapsedSeconds(0);
              }
            }}
            onSelectPomoPreset={(min) => {
              setTimerRunning(false);
              setIsBreak(false);
              setPomoPresetMin(min);
              setSecondsLeft(min * 60);
              setTotalSeconds(min * 60);
            }}
            onChangeCustomMinutes={(min) => {
              setTimerRunning(false);
              setCustomMinutes(min);
              setSecondsLeft(min * 60);
              setTotalSeconds(min * 60);
            }}
            onToggleRun={() => setTimerRunning((r) => !r)}
            onReset={() => {
              setTimerRunning(false);
              if (timerMode === "stopwatch") {
                setElapsedSeconds(0);
              } else if (timerMode === "pomodoro") {
                const dur = (isBreak ? 5 : pomoPresetMin) * 60;
                setSecondsLeft(dur);
                setTotalSeconds(dur);
              } else {
                setSecondsLeft(customMinutes * 60);
                setTotalSeconds(customMinutes * 60);
              }
            }}
            onSkip={() => {
              setTimerRunning(false);
              if (!isBreak) {
                setIsBreak(true);
                setSecondsLeft(5 * 60);
                setTotalSeconds(5 * 60);
              } else {
                setIsBreak(false);
                setPomoRound((r) => (r >= 4 ? 1 : r + 1));
                setSecondsLeft(pomoPresetMin * 60);
                setTotalSeconds(pomoPresetMin * 60);
              }
            }}
          />
        </div>
      )}

      {/* TAB 3: NOTES */}
      {activeTab === "notes" && (
        <div className="flex-1 overflow-hidden">
          <ShelfNotesTab
            notes={notes}
            onSaveNote={async (payload) => {
              const updated = await api.upsertNote(payload);
              setNotes(updated);
            }}
            onDeleteNote={async (id) => {
              const updated = await api.deleteNote(id);
              setNotes(updated);
              showToast("Note deleted");
            }}
            onPopOutSticky={async (noteId) => {
              try {
                await api.openStickyNote(noteId);
                showToast("Sticky note pinned to desktop ⚡");
              } catch (err) {
                showToast(String(err));
              }
            }}
          />
        </div>
      )}

      {/* Quick Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-40 flex flex-col bg-[#1A1B1F]/97 p-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#ECEFF4]">
                {preview.name}
              </p>
              <p className="font-mono-code text-[10px] text-[#7D8796]">
                {formatBytes(preview.size_bytes)}
                {preview.width && preview.height
                  ? ` · ${preview.width} × ${preview.height} px`
                  : ""}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => api.openFileDefault(preview.path)}
                className="rounded bg-white/10 px-2 py-1 text-[11px] text-[#ECEFF4] hover:bg-white/15"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded p-1 text-[#9AA4B2] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex flex-1 items-center justify-center overflow-auto rounded-lg border border-white/8 bg-[#15161A] p-2">
            {preview.image_data_url ? (
              <img
                src={preview.image_data_url}
                alt={preview.name}
                className="max-h-full max-w-full rounded object-contain"
              />
            ) : preview.text_content !== null ? (
              <pre className="h-full w-full overflow-auto whitespace-pre-wrap break-words p-2 font-mono-code text-[11px] text-[#ECEFF4]">
                {preview.text_content}
              </pre>
            ) : (
              <div className="text-center text-xs text-[#9AA4B2]">
                <KindIcon
                  kind={preview.kind}
                  className="mx-auto mb-2 h-8 w-8 text-[#7D8796]"
                />
                <p>No inline preview for this file type.</p>
                <button
                  type="button"
                  onClick={() => api.openFileDefault(preview.path)}
                  className="mt-2 rounded-md bg-sky-400 px-3 py-1 text-xs font-semibold text-[#181A1F]"
                >
                  Open with Default App
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Palette Modal */}
      {paletteModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#22242A] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-[#ECEFF4]">
                  Color Palette
                </h3>
                <p className="truncate text-[11px] text-[#7D8796]">
                  {paletteModal.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaletteModal(null)}
                className="text-[#9AA4B2] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-1.5">
              {paletteModal.colors.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={async () => {
                    await api.copyToClipboard(c.hex);
                    showToast(`Copied ${c.hex}`);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-white/8 bg-[#1A1B1F] px-2.5 py-1.5 text-left hover:border-sky-400/50"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-5 w-5 rounded ring-1 ring-white/15"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="font-mono-code text-xs font-semibold text-[#ECEFF4]">
                      {c.hex}
                    </span>
                  </div>
                  <span className="rounded bg-white/8 px-2 py-0.5 font-mono-code text-[10px] text-sky-300">
                    {c.tailwind}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* OCR Modal */}
      {ocrModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="flex max-h-[85%] w-full max-w-md flex-col rounded-xl border border-white/10 bg-[#22242A] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-[#ECEFF4]">
                  Windows OCR Result
                </h3>
                <p className="truncate text-[11px] text-[#7D8796]">
                  {ocrModal.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOcrModal(null)}
                className="text-[#9AA4B2] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="mt-3 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/8 bg-[#1A1B1F] p-3 font-mono-code text-xs leading-relaxed text-[#ECEFF4]">
              {ocrModal.text}
            </pre>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  await api.copyToClipboard(ocrModal.text);
                  showToast("OCR text copied");
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-400 px-3 py-1.5 text-xs font-semibold text-[#181A1F] hover:bg-sky-300"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Text
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default ShelfApp;
