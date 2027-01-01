import { useCallback, useEffect, useMemo, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import {
  Archive,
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
  Layers,
  LayoutGrid,
  List,
  Loader2,
  Palette,
  RefreshCw,
  ScanText,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api, events } from "./lib/tauri";
import { extractDroppedImageUrl } from "./lib/dropUrl";
import type { PaletteColor, ShelfItem, ShelfPreview } from "./types/oddinson";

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

export function ShelfApp() {
  const [items, setItems] = useState<ShelfItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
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

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2000);
  }, []);

  const refreshItems = useCallback(async () => {
    try {
      const list = await api.getShelfItems();
      setItems(list);
    } catch (err) {
      showToast(String(err));
    }
  }, [showToast]);

  useEffect(() => {
    refreshItems();

    let unlistenDrop: (() => void) | undefined;
    let unlistenShelf: (() => void) | undefined;
    events.onShelfUpdated((updated) => setItems(updated)).then((fn) => {
      unlistenShelf = fn;
    });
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
              showToast(`+${paths.length} file masuk ke Shelf`);
            } catch (err) {
              showToast(String(err));
            }
          }
        }
      })
      .then((fn) => {
        unlistenDrop = fn;
      });

    return () => {
      unlistenDrop?.();
      unlistenShelf?.();
    };
  }, [refreshItems, showToast]);

  const selectedItems = useMemo(
    () => items.filter((i) => selectedIds.includes(i.id)),
    [items, selectedIds]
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
      showToast("Disimpan dari clipboard ke Shelf");
    } catch (err) {
      showToast(String(err));
    }
  }, [showToast]);

  const handleCopyFiles = useCallback(async () => {
    const targets = selectedItems.length > 0 ? selectedItems : items;
    if (targets.length === 0) return;
    try {
      await api.copyShelfFilesToClipboard(targets.map((t) => t.path));
      showToast(
        `${targets.length} file disalin — tinggal Ctrl+V di Figma/Explorer`
      );
    } catch (err) {
      showToast(String(err));
    }
  }, [selectedItems, items, showToast]);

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
    setBusyLabel(`Convert ke ${format.toUpperCase()}...`);
    try {
      const res = await api.convertShelfImage(item.path, format);
      setItems(res.items);
      const outName = res.output_path.split("\\").pop() ?? res.output_path;
      showToast(`✓ ${outName} ditambahkan ke Shelf`);
    } catch (err) {
      showToast(String(err));
    } finally {
      setBusyLabel(null);
    }
  };

  const handlePalette = async (item: ShelfItem) => {
    setBusyLabel("Mengekstrak warna...");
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
    setBusyLabel("Menjalankan Windows OCR...");
    try {
      const text = await api.runWindowsOcr(item.path);
      setOcrModal({
        name: item.name,
        text: text || "(Tidak ada teks yang terdeteksi pada gambar ini.)",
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

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (preview) {
          setPreview(null);
        } else if (paletteModal) {
          setPaletteModal(null);
        } else if (ocrModal) {
          setOcrModal(null);
        } else if (showConvertMenu) {
          setShowConvertMenu(false);
        } else {
          api.hideShelfWindow();
        }
        return;
      }

      if (e.ctrlKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        handlePaste();
        return;
      }

      if (e.ctrlKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setSelectedIds(items.map((i) => i.id));
        return;
      }

      if (e.ctrlKey && e.key.toLowerCase() === "c" && items.length > 0) {
        e.preventDefault();
        handleCopyFiles();
        return;
      }

      if (e.key === " " && primarySelected) {
        e.preventDefault();
        if (preview) {
          setPreview(null);
        } else {
          handleOpenPreview(primarySelected);
        }
        return;
      }

      if (e.key === "Delete" && selectedIds.length > 0) {
        e.preventDefault();
        handleRemoveSelected();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    preview,
    paletteModal,
    ocrModal,
    showConvertMenu,
    items,
    primarySelected,
    selectedIds,
    handlePaste,
    handleCopyFiles,
    handleOpenPreview,
    handleRemoveSelected,
  ]);

  return (
    <div
      className="relative flex h-screen w-screen flex-col overflow-hidden rounded-2xl border border-[#333842] bg-[#1E1E1E] shadow-2xl"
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
        setBusyLabel("Mengunduh gambar dari browser...");
        try {
          const updated = await api.addShelfImageUrl(url);
          setItems(updated);
          showToast("⚡ Gambar web masuk ke Shelf!");
        } catch (err) {
          showToast(String(err));
        } finally {
          setBusyLabel(null);
        }
      }}
    >
      {/* Draggable Header */}
      <div
        data-tauri-drag-region
        className="flex items-center justify-between border-b border-[#333842] px-3.5 py-2.5"
      >
        <div data-tauri-drag-region className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md border border-sky-400/40 bg-sky-400/10 text-sky-300">
            <Layers className="h-3.5 w-3.5" />
          </div>
          <span
            data-tauri-drag-region
            className="text-xs font-semibold tracking-wide text-[#ECEFF4]"
          >
            ODDINSON SHELF
          </span>
          <span className="rounded bg-[#252526] px-1.5 py-0.5 font-mono-code text-[10px] text-[#94A0B4]">
            {items.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePaste}
            className="rounded-md p-1.5 text-[#94A0B4] transition hover:bg-[#2D3139] hover:text-yellow-300"
            title="Paste gambar/file dari clipboard (Ctrl+V)"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
            className="rounded-md p-1.5 text-[#94A0B4] transition hover:bg-[#2D3139] hover:text-[#ECEFF4]"
            title="Ganti tampilan Grid / List"
          >
            {viewMode === "grid" ? (
              <List className="h-3.5 w-3.5" />
            ) : (
              <LayoutGrid className="h-3.5 w-3.5" />
            )}
          </button>
          {items.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                const updated = await api.clearShelf();
                setItems(updated);
                setSelectedIds([]);
                showToast("Shelf dikosongkan");
              }}
              className="rounded-md p-1.5 text-[#94A0B4] transition hover:bg-[#2D3139] hover:text-red-400"
              title="Kosongkan Shelf"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => api.hideShelfWindow()}
            className="rounded-md p-1.5 text-[#94A0B4] transition hover:bg-[#2D3139] hover:text-[#ECEFF4]"
            title="Sembunyikan (Esc / Alt+Q)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Status / Toast Banner */}
      {(toast || busyLabel) && (
        <div className="flex items-center justify-center gap-2 border-b border-[#333842] bg-[#252526] px-3 py-1.5 text-[11px] text-yellow-300">
          {busyLabel && <Loader2 className="h-3 w-3 animate-spin" />}
          <span>{busyLabel ?? toast}</span>
        </div>
      )}

      {/* Main Drop Area */}
      <div className="relative flex-1 overflow-y-auto p-3">
        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-[#2A3242] bg-[#252526]/40 p-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300 ring-1 ring-sky-400/30">
              <Upload className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-[#ECEFF4]">
              Drop file atau gambar di sini
            </p>
            <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[#94A0B4]">
              Tarik file dari Explorer, atau tekan{" "}
              <kbd className="rounded bg-[#2D3139] px-1.5 py-0.5 font-mono-code text-[10px] text-yellow-300">
                Ctrl+V
              </kbd>{" "}
              untuk menangkap screenshot & gambar dari browser.
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 gap-2.5">
            {items.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) =>
                    handleToggleSelect(item.id, e.ctrlKey || e.metaKey)
                  }
                  onDoubleClick={() => handleOpenPreview(item)}
                  className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition ${
                    isSelected
                      ? "border-sky-400/70 bg-[#2D3139] ring-1 ring-sky-400/30"
                      : "border-[#333842] bg-[#252526] hover:border-[#3A4459]"
                  }`}
                >
                  {isSelected && (
                    <span className="absolute right-2 top-2 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-sky-400 text-[#1E1E1E]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  <div className="flex h-24 w-full items-center justify-center overflow-hidden bg-[#1E1E1E]">
                    {item.thumbnail_data_url ? (
                      <img
                        src={item.thumbnail_data_url}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <KindIcon
                        kind={item.kind}
                        className="h-7 w-7 text-[#5F6B80]"
                      />
                    )}
                  </div>
                  <div className="p-2">
                    <p className="truncate text-xs font-medium text-[#ECEFF4]">
                      {item.name}
                    </p>
                    <p className="mt-0.5 font-mono-code text-[10px] text-[#5F6B80]">
                      {item.extension.toUpperCase() || "FILE"} ·{" "}
                      {formatBytes(item.size_bytes)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-1.5">
            {items.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) =>
                    handleToggleSelect(item.id, e.ctrlKey || e.metaKey)
                  }
                  onDoubleClick={() => handleOpenPreview(item)}
                  className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                    isSelected
                      ? "border-sky-400/70 bg-[#2D3139]"
                      : "border-[#333842] bg-[#252526] hover:border-[#3A4459]"
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#1E1E1E]">
                    {item.thumbnail_data_url ? (
                      <img
                        src={item.thumbnail_data_url}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <KindIcon
                        kind={item.kind}
                        className="h-4 w-4 text-[#94A0B4]"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[#ECEFF4]">
                      {item.name}
                    </p>
                    <p className="font-mono-code text-[10px] text-[#5F6B80]">
                      {formatBytes(item.size_bytes)}
                      {item.width && item.height
                        ? ` · ${item.width}×${item.height}`
                        : ""}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Drag-over overlay */}
        {isDraggingOver && (
          <div className="pointer-events-none absolute inset-2 z-30 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-sky-300 bg-[#1E1E1E]/90 backdrop-blur-xs">
            <Upload className="h-7 w-7 text-sky-300" />
            <p className="mt-2 text-sm font-semibold text-yellow-300">
              Lepaskan file ke Oddinson Shelf
            </p>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      {items.length > 0 && (
        <div className="relative border-t border-[#333842] bg-[#252526] px-3 py-2">
          {showConvertMenu && primarySelected?.kind === "image" && (
            <div className="absolute bottom-12 left-3 z-20 flex items-center gap-1 rounded-lg border border-[#333842] bg-[#1E1E1E] p-1.5 shadow-xl">
              {(["png", "jpg", "webp", "pdf"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleConvert(primarySelected, fmt)}
                  className="rounded-md px-2.5 py-1 font-mono-code text-[11px] font-medium uppercase text-[#ECEFF4] transition hover:bg-sky-400 hover:text-[#1E1E1E]"
                >
                  {fmt}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={handleCopyFiles}
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-400 px-2.5 py-1.5 text-xs font-semibold text-[#1E1E1E] transition hover:bg-sky-300"
              title="Salin file ke clipboard (Ctrl+C) lalu Ctrl+V di Figma/Explorer"
            >
              <Copy className="h-3.5 w-3.5" />
              {selectedItems.length > 0
                ? `Copy ${selectedItems.length} File`
                : `Copy Semua (${items.length})`}
            </button>

            {primarySelected && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleOpenPreview(primarySelected)}
                  className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#ECEFF4] transition hover:border-sky-400/50"
                  title="Quick Preview (Space)"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>

                {primarySelected.kind === "image" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowConvertMenu((v) => !v)}
                      className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#ECEFF4] transition hover:border-sky-400/50"
                      title="Convert (PNG / JPG / WebP / PDF)"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePalette(primarySelected)}
                      className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#ECEFF4] transition hover:border-sky-400/50"
                      title="Extract Color Palette (HEX + Tailwind)"
                    >
                      <Palette className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOcr(primarySelected)}
                      className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#ECEFF4] transition hover:border-sky-400/50"
                      title="Windows OCR (Ekstrak Teks)"
                    >
                      <ScanText className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => api.revealInExplorer(primarySelected.path)}
                  className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#94A0B4] transition hover:text-[#ECEFF4]"
                  title="Tampilkan di Explorer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleRemoveSelected}
                  className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#94A0B4] transition hover:border-red-500/40 hover:text-red-400"
                  title="Hapus dari Shelf (Del)"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer Hints */}
      <div className="flex items-center justify-between border-t border-[#333842] bg-[#1E1E1E] px-3 py-1 font-mono-code text-[10px] text-[#5F6B80]">
        <span>Ctrl+V paste · Space preview · Ctrl+C copy</span>
        <span>Alt+Q</span>
      </div>

      {/* Quick Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-40 flex flex-col bg-[#1E1E1E]/95 p-3 backdrop-blur-xs">
          <div className="flex items-center justify-between border-b border-[#333842] pb-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#ECEFF4]">
                {preview.name}
              </p>
              <p className="font-mono-code text-[10px] text-[#5F6B80]">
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
                className="rounded bg-[#2D3139] px-2 py-1 text-[11px] text-[#ECEFF4] hover:bg-[#333842]"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded p-1 text-[#94A0B4] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-1 items-center justify-center overflow-auto rounded-lg border border-[#333842] bg-[#252526] p-2">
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
              <div className="text-center text-xs text-[#94A0B4]">
                <KindIcon
                  kind={preview.kind}
                  className="mx-auto mb-2 h-8 w-8 text-[#5F6B80]"
                />
                <p>Preview langsung tidak tersedia untuk tipe file ini.</p>
                <button
                  type="button"
                  onClick={() => api.openFileDefault(preview.path)}
                  className="mt-2 rounded-md bg-sky-400 px-3 py-1 text-xs font-semibold text-[#1E1E1E]"
                >
                  Buka dengan Aplikasi Default
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Palette Modal */}
      {paletteModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full rounded-xl border border-[#333842] bg-[#252526] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-[#ECEFF4]">
                  Color Palette
                </h3>
                <p className="truncate text-[11px] text-[#5F6B80]">
                  {paletteModal.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaletteModal(null)}
                className="text-[#94A0B4] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {paletteModal.colors.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={async () => {
                    await api.copyToClipboard(c.hex);
                    showToast(`Disalin ${c.hex}`);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-[#333842] bg-[#1E1E1E] px-2.5 py-2 text-left transition hover:border-sky-400/50"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-6 w-6 rounded-md ring-1 ring-white/15"
                      style={{ backgroundColor: c.hex }}
                    />
                    <div>
                      <p className="font-mono-code text-xs font-semibold text-[#ECEFF4]">
                        {c.hex}
                      </p>
                      <p className="font-mono-code text-[10px] text-[#5F6B80]">
                        {c.rgb}
                      </p>
                    </div>
                  </div>
                  <span className="rounded bg-[#2D3139] px-2 py-0.5 font-mono-code text-[10px] text-yellow-300">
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
          <div className="flex max-h-[85%] w-full flex-col rounded-xl border border-[#333842] bg-[#252526] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-[#ECEFF4]">
                  Hasil Windows OCR
                </h3>
                <p className="truncate text-[11px] text-[#5F6B80]">
                  {ocrModal.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOcrModal(null)}
                className="text-[#94A0B4] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="mt-3 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#333842] bg-[#1E1E1E] p-3 font-mono-code text-xs leading-relaxed text-[#ECEFF4]">
              {ocrModal.text}
            </pre>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  await api.copyToClipboard(ocrModal.text);
                  showToast("Teks OCR disalin ke clipboard");
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-400 px-3 py-1.5 text-xs font-semibold text-[#1E1E1E] hover:bg-sky-300"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Teks
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default ShelfApp;
