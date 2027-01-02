import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ExternalLink,
  ListTodo,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import type { NoteChecklistItem, NoteItem } from "../types/oddinson";

const COLOR_DOTS: Array<{ key: string; dot: string }> = [
  { key: "slate", dot: "bg-slate-400" },
  { key: "emerald", dot: "bg-emerald-400" },
  { key: "amber", dot: "bg-yellow-400" },
  { key: "sky", dot: "bg-sky-400" },
  { key: "rose", dot: "bg-rose-400" },
];

function dotClass(color: string): string {
  return COLOR_DOTS.find((c) => c.key === color)?.dot ?? "bg-slate-400";
}

interface ShelfNotesTabProps {
  notes: NoteItem[];
  onSaveNote: (note: {
    id?: string;
    title: string;
    isChecklist: boolean;
    content: string;
    items: NoteChecklistItem[];
    color: string;
    pinned: boolean;
  }) => void;
  onDeleteNote: (id: string) => void;
  onPopOutSticky: (noteId: string) => void;
}

export function ShelfNotesTab({
  notes,
  onSaveNote,
  onDeleteNote,
  onPopOutSticky,
}: ShelfNotesTabProps) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    notes[0]?.id ?? null
  );
  const [newItemText, setNewItemText] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.items.some((i) => i.text.toLowerCase().includes(q))
    );
  }, [notes, search]);

  useEffect(() => {
    if (!selectedId && notes.length > 0) {
      setSelectedId(notes[0].id);
    } else if (selectedId && !notes.some((n) => n.id === selectedId)) {
      setSelectedId(notes[0]?.id ?? null);
    }
  }, [notes, selectedId]);

  const active = notes.find((n) => n.id === selectedId) ?? null;

  const createNote = (isChecklist: boolean) => {
    onSaveNote({
      title: isChecklist ? "New checklist" : "New note",
      isChecklist,
      content: "",
      items: [],
      color: isChecklist ? "emerald" : "amber",
      pinned: false,
    });
  };

  const patchActive = (patch: Partial<NoteItem>) => {
    if (!active) return;
    onSaveNote({
      id: active.id,
      title: patch.title ?? active.title,
      isChecklist: patch.is_checklist ?? active.is_checklist,
      content: patch.content ?? active.content,
      items: patch.items ?? active.items,
      color: patch.color ?? active.color,
      pinned: patch.pinned ?? active.pinned,
    });
  };

  const handleAddChecklistItem = () => {
    if (!active || !newItemText.trim()) return;
    const nextItem: NoteChecklistItem = {
      id: `item-${Date.now()}`,
      text: newItemText.trim(),
      done: false,
    };
    patchActive({ items: [...active.items, nextItem] });
    setNewItemText("");
  };

  const doneCount = active?.items.filter((i) => i.done).length ?? 0;

  return (
    <div className="grid h-full grid-cols-12 overflow-hidden">
      {/* Left list */}
      <div className="col-span-5 flex flex-col overflow-hidden border-r border-[#333842]">
        <div className="flex items-center gap-1.5 border-b border-[#333842] px-2.5 py-2">
          <div className="flex flex-1 items-center gap-1.5 rounded-md border border-[#333842] bg-[#252526] px-2 py-1">
            <Search className="h-3 w-3 text-[#5F6B80]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder={`Search ${notes.length} notes...`}
              className="w-full bg-transparent text-[11px] text-[#ECEFF4] placeholder-[#5F6B80] outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => createNote(false)}
            className="rounded-md border border-[#333842] bg-[#252526] p-1.5 text-[#94A0B4] hover:text-sky-300"
            title="New Note"
          >
            <StickyNote className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => createNote(true)}
            className="rounded-md border border-[#333842] bg-[#252526] p-1.5 text-[#94A0B4] hover:text-emerald-400"
            title="New Checklist"
          >
            <ListTodo className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5F6B80]">
              Belum ada catatan.
            </div>
          ) : (
            filtered.map((n) => {
              const isSelected = n.id === selectedId;
              const done = n.items.filter((i) => i.done).length;
              const total = n.items.length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition ${
                    isSelected
                      ? "bg-[#2D3139] ring-1 ring-sky-400/40"
                      : "hover:bg-[#252526]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#ECEFF4]">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${dotClass(n.color)}`}
                      />
                      <span className="truncate">{n.title}</span>
                    </span>
                    {n.pinned && (
                      <Pin className="h-2.5 w-2.5 shrink-0 fill-yellow-300 text-yellow-300" />
                    )}
                  </div>

                  {n.is_checklist ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#1E1E1E]">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono-code text-[10px] text-[#8B949E]">
                        {done}/{total}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-1 truncate text-[11px] text-[#5F6B80]">
                      {n.content || "Catatan kosong..."}
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right editor */}
      <div className="col-span-7 flex h-full flex-col overflow-hidden bg-[#252526]/50 p-3.5">
        {active ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={active.title}
                onChange={(e) => patchActive({ title: e.target.value })}
                onKeyDown={(e) => e.stopPropagation()}
                className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#ECEFF4] outline-none"
                placeholder="Judul catatan..."
              />
              <div className="flex shrink-0 items-center gap-1">
                {COLOR_DOTS.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => patchActive({ color: c.key })}
                    className={`h-3 w-3 rounded-full ${c.dot} transition ${
                      active.color === c.key
                        ? "ring-2 ring-white ring-offset-1 ring-offset-[#1E1E1E]"
                        : "opacity-55 hover:opacity-100"
                    }`}
                    title={`Color: ${c.key}`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => patchActive({ pinned: !active.pinned })}
                  className={`ml-1 rounded p-1 transition ${
                    active.pinned
                      ? "text-yellow-300"
                      : "text-[#8B949E] hover:text-[#ECEFF4]"
                  }`}
                  title="Pin note"
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onPopOutSticky(active.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-400/15 px-2 py-1 text-[10px] font-semibold text-sky-300 transition hover:bg-sky-400/25"
                  title="Tempel sebagai Sticky Note melayang di Desktop!"
                >
                  <ExternalLink className="h-3 w-3" />
                  Sticky
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteNote(active.id)}
                  className="rounded p-1 text-[#8B949E] hover:text-red-400"
                  title="Hapus note"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {active.is_checklist ? (
              <div className="mt-2 flex flex-1 flex-col overflow-hidden">
                <p className="text-[10px] text-[#8B949E]">
                  {doneCount} of {active.items.length} done
                </p>

                <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {active.items.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-[#1E1E1E]/70"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          patchActive({
                            items: active.items.map((i) =>
                              i.id === item.id ? { ...i, done: !i.done } : i
                            ),
                          })
                        }
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                          item.done
                            ? "border-emerald-400 bg-emerald-400 text-[#181A1F]"
                            : "border-[#5F6B80] hover:border-sky-400"
                        }`}
                      >
                        {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </button>
                      <span
                        className={`flex-1 text-xs ${
                          item.done
                            ? "text-[#5F6B80] line-through"
                            : "text-[#ECEFF4]"
                        }`}
                      >
                        {item.text}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          patchActive({
                            items: active.items.filter((i) => i.id !== item.id),
                          })
                        }
                        className="opacity-0 transition group-hover:opacity-100 text-[#5F6B80] hover:text-red-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-2 flex items-center gap-1.5 border-t border-[#333842] pt-2">
                  <Plus className="h-3.5 w-3.5 text-[#5F6B80]" />
                  <input
                    type="text"
                    value={newItemText}
                    onChange={(e) => setNewItemText(e.target.value)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") handleAddChecklistItem();
                    }}
                    placeholder="Add an item..."
                    className="flex-1 bg-transparent text-xs text-[#ECEFF4] placeholder-[#5F6B80] outline-none"
                  />
                </div>
              </div>
            ) : (
              <textarea
                value={active.content}
                onChange={(e) => patchActive({ content: e.target.value })}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Tulis catatan cepat di sini..."
                className="mt-2.5 flex-1 resize-none rounded-lg border border-[#333842] bg-[#1E1E1E] p-2.5 text-xs leading-relaxed text-[#ECEFF4] placeholder-[#5F6B80] outline-none focus:border-sky-400/50"
              />
            )}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-[#5F6B80]">
            <p>Pilih atau buat catatan / checklist baru.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => createNote(false)}
                className="rounded-md bg-[#2D3139] px-3 py-1.5 text-xs text-[#ECEFF4] hover:bg-[#3A404B]"
              >
                + New Note
              </button>
              <button
                type="button"
                onClick={() => createNote(true)}
                className="rounded-md bg-sky-400 px-3 py-1.5 text-xs font-semibold text-[#181A1F] hover:bg-sky-300"
              >
                + New Checklist
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
