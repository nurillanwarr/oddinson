import { useState } from "react";
import { Copy, Pencil, Plus, Trash2, X } from "lucide-react";
import type { SnippetItem } from "../types/oddinson";

interface SnippetsTabProps {
  snippets: SnippetItem[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  onCopy: (content: string) => void;
  onSaveSnippet: (payload: {
    id?: string;
    title: string;
    category: string;
    content: string;
  }) => void;
  onDeleteSnippet: (id: string) => void;
  draftContent?: string | null;
  onClearDraft?: () => void;
}

export function SnippetsTab({
  snippets,
  selectedIndex,
  onSelectIndex,
  onCopy,
  onSaveSnippet,
  onDeleteSnippet,
  draftContent,
  onClearDraft,
}: SnippetsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(Boolean(draftContent));
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("prompt");
  const [content, setContent] = useState(draftContent ?? "");

  // Sync if user promoted a clipboard item to snippet
  if (draftContent && !isFormOpen) {
    setIsFormOpen(true);
    setEditingId(null);
    setTitle("");
    setCategory("general");
    setContent(draftContent);
  }

  const active = snippets[selectedIndex] ?? null;

  const openNewForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("prompt");
    setContent("");
    setIsFormOpen(true);
  };

  const openEditForm = (item: SnippetItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setContent(item.content);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    onClearDraft?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onSaveSnippet({
      id: editingId ?? undefined,
      title,
      category,
      content,
    });
    closeForm();
  };

  return (
    <div className="grid h-full grid-cols-12 overflow-hidden">
      {/* Left list */}
      <div className="col-span-5 flex flex-col overflow-hidden border-r border-[#333842]">
        <div className="flex items-center justify-between border-b border-[#333842] px-3 py-1.5">
          <span className="text-[11px] text-[#5F6B80]">
            {snippets.length} snippet
          </span>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1 rounded bg-sky-400/15 px-2 py-0.5 text-[11px] font-medium text-yellow-300 transition hover:bg-sky-400/25"
          >
            <Plus className="h-3 w-3" />
            Baru
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {snippets.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5F6B80]">
              Belum ada snippet yang cocok.
            </div>
          ) : (
            snippets.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectIndex(idx);
                    if (isFormOpen) closeForm();
                  }}
                  onDoubleClick={() => onCopy(item.content)}
                  className={`mb-1 flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors ${
                    isSelected && !isFormOpen
                      ? "bg-[#2D3139] ring-1 ring-sky-400/40"
                      : "hover:bg-[#252526]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-[#ECEFF4]">
                      {item.title}
                    </span>
                    <span className="shrink-0 rounded bg-[#1E1E1E] px-1.5 py-0.5 text-[10px] text-sky-300/90 ring-1 ring-[#333842]">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-mono-code text-[11px] text-[#5F6B80]">
                    {item.content}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right pane: Form or Detail */}
      <div className="col-span-7 flex h-full flex-col overflow-hidden bg-[#252526]/60 p-4">
        {isFormOpen ? (
          <form onSubmit={handleSubmit} className="flex h-full flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#ECEFF4]">
                {editingId ? "Edit Snippet" : "Snippet Baru"}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="text-[#5F6B80] hover:text-[#ECEFF4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Judul snippet..."
                className="col-span-2 rounded-md border border-[#333842] bg-[#1E1E1E] px-2.5 py-1.5 text-xs text-[#ECEFF4] placeholder-[#5F6B80] outline-none focus:border-sky-400/60"
                autoFocus
              />
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Tag (git/prompt)"
                className="rounded-md border border-[#333842] bg-[#1E1E1E] px-2.5 py-1.5 text-xs text-[#ECEFF4] placeholder-[#5F6B80] outline-none focus:border-sky-400/60"
              />
            </div>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Tulis prompt AI, perintah terminal, atau potongan kode..."
              className="flex-1 resize-none rounded-lg border border-[#333842] bg-[#1E1E1E] p-3 font-mono-code text-xs leading-relaxed text-[#ECEFF4] placeholder-[#5F6B80] outline-none focus:border-sky-400/60"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-md border border-[#333842] px-3 py-1.5 text-xs text-[#94A0B4] hover:text-[#ECEFF4]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-md bg-sky-400 px-3 py-1.5 text-xs font-semibold text-[#1E1E1E] hover:bg-sky-300"
              >
                Simpan Snippet
              </button>
            </div>
          </form>
        ) : active ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-[#ECEFF4]">
                  {active.title}
                </h3>
                <span className="mt-0.5 inline-block rounded bg-[#1E1E1E] px-1.5 py-0.5 text-[10px] text-sky-300 ring-1 ring-[#333842]">
                  #{active.category}
                </span>
              </div>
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
                  onClick={() => openEditForm(active)}
                  className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#94A0B4] hover:text-[#ECEFF4]"
                  title="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSnippet(active.id)}
                  className="rounded-md border border-[#333842] bg-[#2D3139] p-1.5 text-[#94A0B4] hover:border-red-500/40 hover:text-red-400"
                  title="Hapus"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <pre className="mt-3 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#333842] bg-[#1E1E1E] p-3 font-mono-code text-xs leading-relaxed text-[#ECEFF4]">
              {active.content}
            </pre>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[#5F6B80]">
            Pilih snippet atau klik &quot;Baru&quot; untuk menambah.
          </div>
        )}
      </div>
    </div>
  );
}
