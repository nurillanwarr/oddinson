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
      <div className="col-span-5 flex flex-col overflow-hidden border-r border-[#2C2F36]">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-1.5">
          <span className="text-[11px] text-[#606570]">
            {snippets.length} snippets
          </span>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-[#E5E7EB] transition hover:bg-white/[0.12]"
          >
            <Plus className="h-3 w-3" />
            New
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {snippets.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#606570]">
              No matching snippets.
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
                      ? "bg-[#31343C] ring-1 ring-white/15"
                      : "hover:bg-[#25272D]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-[#ECEFF4]">
                      {item.title}
                    </span>
                    <span className="shrink-0 rounded bg-[#1C1D21] px-1.5 py-0.5 text-[10px] text-[#93C5FD]/90 ring-1 ring-[#2C2F36]">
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
      <div className="col-span-7 flex h-full flex-col overflow-hidden bg-[#25272D]/60 p-4">
        {isFormOpen ? (
          <form onSubmit={handleSubmit} className="flex h-full flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#E5E7EB]">
                {editingId ? "Edit snippet" : "New snippet"}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="text-[#606570] hover:text-[#E5E7EB]"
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
                placeholder="Title"
                className="col-span-2 rounded-md bg-[#1C1D21] px-2.5 py-1.5 text-xs text-[#E5E7EB] placeholder-[#606570] outline-none ring-1 ring-white/[0.07]"
                autoFocus
              />
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Tag"
                className="rounded-md bg-[#1C1D21] px-2.5 py-1.5 text-xs text-[#E5E7EB] placeholder-[#606570] outline-none ring-1 ring-white/[0.07]"
              />
            </div>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Prompt, command, or code snippet..."
              className="flex-1 resize-none rounded-lg bg-[#1C1D21] p-3 font-mono-code text-xs leading-relaxed text-[#E5E7EB] placeholder-[#606570] outline-none ring-1 ring-white/[0.07]"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-md bg-white/[0.06] px-3 py-1.5 text-xs text-[#8B909A] hover:text-[#E5E7EB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#3B82F6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2563EB]"
              >
                Save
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
                <span className="mt-0.5 inline-block rounded bg-[#1C1D21] px-1.5 py-0.5 text-[10px] text-[#93C5FD] ring-1 ring-[#2C2F36]">
                  #{active.category}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onCopy(active.content)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#3B82F6] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#2563EB]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => openEditForm(active)}
                  className="rounded-md border border-[#2C2F36] bg-[#31343C] p-1.5 text-[#94A0B4] hover:text-[#ECEFF4]"
                  title="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSnippet(active.id)}
                  className="rounded-md border border-[#2C2F36] bg-[#31343C] p-1.5 text-[#94A0B4] hover:border-red-500/40 hover:text-red-400"
                  title="Hapus"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <pre className="mt-3 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#2C2F36] bg-[#1C1D21] p-3 font-mono-code text-xs leading-relaxed text-[#ECEFF4]">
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
