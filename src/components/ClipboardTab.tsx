import { BookmarkPlus, Copy, Pin, Trash2 } from "lucide-react";
import type { ClipboardItem } from "../types/oddinson";

interface ClipboardTabProps {
  items: ClipboardItem[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  onCopy: (content: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onClearUnpinned: () => void;
  onPromoteToSnippet: (content: string) => void;
}

function formatTime(ts: number): string {
  const date = new Date(ts);
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ClipboardTab({
  items,
  selectedIndex,
  onSelectIndex,
  onCopy,
  onTogglePin,
  onDelete,
  onClearUnpinned,
  onPromoteToSnippet,
}: ClipboardTabProps) {
  const active = items[selectedIndex] ?? null;

  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 text-center text-sm text-[#5F6B80]">
        <p>Riwayat clipboard masih kosong.</p>
        <p className="text-xs">Salin teks apa saja di Windows — Oddinson otomatis mencatatnya.</p>
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-12 overflow-hidden">
      {/* Left list */}
      <div className="col-span-5 flex flex-col overflow-hidden border-r border-[#333842]">
        <div className="flex items-center justify-between border-b border-[#333842] px-3 py-1.5 text-[11px] text-[#5F6B80]">
          <span>{items.length} item tersimpan</span>
          <button
            type="button"
            onClick={onClearUnpinned}
            className="text-[#94A0B4] transition hover:text-red-400"
          >
            Bersihkan non-pin
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {items.map((item, idx) => {
            const isSelected = idx === selectedIndex;
            const preview = item.content.replace(/\s+/g, " ").trim();
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                onDoubleClick={() => onCopy(item.content)}
                className={`mb-1 flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? "bg-[#2D3139] ring-1 ring-sky-400/40"
                    : "hover:bg-[#252526]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="line-clamp-2 font-mono-code text-xs text-[#ECEFF4]">
                    {preview}
                  </span>
                  {item.pinned && (
                    <Pin className="h-3 w-3 shrink-0 fill-sky-300 text-sky-300" />
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-[#5F6B80]">
                  <span>{item.content.length} karakter</span>
                  <span>{formatTime(item.created_at)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right preview */}
      {active && (
        <div className="col-span-7 flex h-full flex-col overflow-hidden bg-[#252526]/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#94A0B4]">
              Preview Clipboard · {formatTime(active.created_at)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onCopy(active.content)}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-400 px-2.5 py-1.5 text-xs font-semibold text-[#1E1E1E] transition hover:bg-sky-300"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
              <button
                type="button"
                onClick={() => onTogglePin(active.id)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs transition ${
                  active.pinned
                    ? "border-sky-400/50 bg-sky-400/15 text-yellow-300"
                    : "border-[#333842] bg-[#2D3139] text-[#94A0B4] hover:text-[#ECEFF4]"
                }`}
                title="Pin item"
              >
                <Pin className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onPromoteToSnippet(active.content)}
                className="inline-flex items-center gap-1 rounded-md border border-[#333842] bg-[#2D3139] px-2 py-1.5 text-xs text-[#94A0B4] transition hover:text-[#ECEFF4]"
                title="Simpan sebagai Snippet"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(active.id)}
                className="inline-flex items-center gap-1 rounded-md border border-[#333842] bg-[#2D3139] px-2 py-1.5 text-xs text-[#94A0B4] transition hover:border-red-500/40 hover:text-red-400"
                title="Hapus"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <pre className="mt-3 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#333842] bg-[#1E1E1E] p-3 font-mono-code text-xs leading-relaxed text-[#ECEFF4]">
            {active.content}
          </pre>
        </div>
      )}
    </div>
  );
}
