import { useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { api, events } from "./lib/tauri";
import type { NoteChecklistItem, NoteItem } from "./types/oddinson";

const THEME_STYLES: Record<
  string,
  { bg: string; border: string; dot: string }
> = {
  slate: {
    bg: "bg-[#1E2028]/95",
    border: "border-slate-500/40",
    dot: "bg-slate-400",
  },
  emerald: {
    bg: "bg-[#13221C]/95",
    border: "border-emerald-500/40",
    dot: "bg-emerald-400",
  },
  amber: {
    bg: "bg-[#262013]/95",
    border: "border-yellow-500/40",
    dot: "bg-yellow-400",
  },
  sky: {
    bg: "bg-[#12202B]/95",
    border: "border-sky-400/45",
    dot: "bg-sky-400",
  },
  rose: {
    bg: "bg-[#26141A]/95",
    border: "border-rose-500/40",
    dot: "bg-rose-400",
  },
};

export function StickyNoteApp() {
  const noteId = new URLSearchParams(window.location.search).get("id") ?? "";
  const [note, setNote] = useState<NoteItem | null>(null);
  const [newItemText, setNewItemText] = useState("");

  useEffect(() => {
    api.getNotes().then((list) => {
      const found = list.find((n) => n.id === noteId) ?? null;
      setNote(found);
    });

    let unlisten: (() => void) | undefined;
    events.onNotesUpdated((list) => {
      const found = list.find((n) => n.id === noteId) ?? null;
      setNote(found);
    }).then((fn) => {
      unlisten = fn;
    });

    return () => unlisten?.();
  }, [noteId]);

  if (!note) {
    return (
      <div className="flex h-screen w-screen items-center justify-center rounded-xl border border-[#333842] bg-[#1E1E1E]/95 text-xs text-[#8B949E]">
        Loading note...
      </div>
    );
  }

  const theme = THEME_STYLES[note.color] ?? THEME_STYLES.slate;

  const savePatch = (patch: Partial<NoteItem>) => {
    const next: NoteItem = { ...note, ...patch };
    setNote(next);
    api.upsertNote({
      id: next.id,
      title: next.title,
      isChecklist: next.is_checklist,
      content: next.content,
      items: next.items,
      color: next.color,
      pinned: next.pinned,
    });
  };

  const addItem = () => {
    if (!newItemText.trim()) return;
    const item: NoteChecklistItem = {
      id: `item-${Date.now()}`,
      text: newItemText.trim(),
      done: false,
    };
    savePatch({ items: [...note.items, item] });
    setNewItemText("");
  };

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden rounded-xl border shadow-2xl backdrop-blur-md ${theme.bg} ${theme.border}`}
    >
      {/* Draggable Sticky Header */}
      <div
        data-tauri-drag-region
        className="flex items-center justify-between gap-2 px-3 py-2"
      >
        <div data-tauri-drag-region className="flex min-w-0 flex-1 items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${theme.dot}`} />
          <input
            type="text"
            value={note.title}
            onChange={(e) => savePatch({ title: e.target.value })}
            className="w-full bg-transparent text-xs font-semibold text-[#ECEFF4] outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => api.closeStickyNote(note.id)}
          className="rounded p-0.5 text-[#8B949E] transition hover:text-[#ECEFF4]"
          title="Tutup sticky note (tetap tersimpan di Shelf)"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col overflow-hidden px-3 pb-3">
        {note.is_checklist ? (
          <>
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {note.items.map((item) => (
                <div key={item.id} className="group flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      savePatch({
                        items: note.items.map((i) =>
                          i.id === item.id ? { ...i, done: !i.done } : i
                        ),
                      })
                    }
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                      item.done
                        ? "border-emerald-400 bg-emerald-400 text-[#181A1F]"
                        : "border-white/30 hover:border-sky-400"
                    }`}
                  >
                    {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </button>
                  <span
                    className={`flex-1 text-xs ${
                      item.done ? "text-white/40 line-through" : "text-[#ECEFF4]"
                    }`}
                  >
                    {item.text}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      savePatch({
                        items: note.items.filter((i) => i.id !== item.id),
                      })
                    }
                    className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-1.5 border-t border-white/10 pt-2">
              <Plus className="h-3 w-3 text-white/50" />
              <input
                type="text"
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addItem();
                }}
                placeholder="Add an item..."
                className="flex-1 bg-transparent text-xs text-[#ECEFF4] placeholder-white/40 outline-none"
              />
            </div>
          </>
        ) : (
          <textarea
            value={note.content}
            onChange={(e) => savePatch({ content: e.target.value })}
            placeholder="Type your note..."
            className="flex-1 resize-none bg-transparent text-xs leading-relaxed text-[#ECEFF4] placeholder-white/40 outline-none"
          />
        )}
      </div>
    </div>
  );
}

export default StickyNoteApp;
