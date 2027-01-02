import { useEffect, useState } from "react";
import { FolderOpen, Plus, Power, Sparkles, Trash2, X } from "lucide-react";
import { api } from "../lib/tauri";

interface SettingsModalProps {
  roots: string[];
  onClose: () => void;
  onSave: (roots: string[]) => void;
}

export function SettingsModal({ roots, onClose, onSave }: SettingsModalProps) {
  const [list, setList] = useState<string[]>(roots);
  const [newPath, setNewPath] = useState("");
  const [autostart, setAutostart] = useState(false);

  useEffect(() => {
    api
      .getAutostartEnabled()
      .then(setAutostart)
      .catch(() => {});
  }, []);

  const addRoot = () => {
    const trimmed = newPath.trim();
    if (!trimmed || list.includes(trimmed)) return;
    setList([...list, trimmed]);
    setNewPath("");
  };

  const removeRoot = (target: string) => {
    setList(list.filter((r) => r !== target));
  };

  const handleToggleAutostart = async () => {
    try {
      const next = await api.setAutostartEnabled(!autostart);
      setAutostart(next);
    } catch {
      // Ignore if registry call fails in restricted env
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-[#31343C] bg-[#25272D] p-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#ECEFF4]">
            Pengaturan Oddinson
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#8B949E] hover:text-[#ECEFF4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Autostart + Thor Pet toggles */}
        <div className="mt-3 space-y-2 rounded-lg border border-[#31343C] bg-[#1C1D21] p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Power className="h-3.5 w-3.5 text-sky-400" />
              <div>
                <p className="text-xs font-medium text-[#ECEFF4]">
                  Jalankan otomatis saat Windows menyala
                </p>
                <p className="text-[10px] text-[#8B949E]">
                  Aktif langsung di System Tray tanpa buka terminal
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleAutostart}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                autostart
                  ? "bg-sky-400 text-[#181A1F]"
                  : "bg-[#31343C] text-[#8B949E] hover:text-[#ECEFF4]"
              }`}
            >
              {autostart ? "ON" : "OFF"}
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[#31343C] pt-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-yellow-400" />
              <div>
                <p className="text-xs font-medium text-[#ECEFF4]">
                  Thor & Mjölnir Desktop Pet
                </p>
                <p className="text-[10px] text-[#8B949E]">
                  Tampilkan / sembunyikan karakter berjalan di atas taskbar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => api.togglePetWindow()}
              className="rounded-md border border-sky-400/40 bg-sky-400/10 px-2.5 py-1 text-[11px] font-medium text-[#93C5FD] hover:bg-sky-400/20"
            >
              Toggle Pet
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs font-medium text-[#ECEFF4]">
          Folder Root Workspace
        </p>
        <p className="mt-0.5 text-[11px] text-[#8B949E]">
          Folder yang dipindai otomatis oleh Oddinson untuk mendeteksi proyek.
        </p>

        <div className="mt-2 flex gap-1.5">
          <input
            type="text"
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") addRoot();
            }}
            placeholder="Contoh: D:\Kuliah atau klik Browse..."
            className="flex-1 rounded-md border border-[#31343C] bg-[#1C1D21] px-2.5 py-1.5 font-mono-code text-xs text-[#ECEFF4] placeholder-[#6E7681] outline-none focus:border-sky-400/60"
          />
          <button
            type="button"
            onClick={async () => {
              const picked = await api.pickFolderDialog();
              if (picked && !list.includes(picked)) {
                setList([...list, picked]);
              }
            }}
            className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-400/10 px-2.5 py-1.5 text-xs font-medium text-[#93C5FD] hover:bg-sky-400/20"
            title="Pilih folder lewat Windows Explorer"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Browse
          </button>
          <button
            type="button"
            onClick={addRoot}
            className="inline-flex items-center gap-1 rounded-md bg-[#31343C] px-2.5 py-1.5 text-xs font-medium text-[#ECEFF4] hover:bg-[#3A404B]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2.5 max-h-32 space-y-1.5 overflow-y-auto">
          {list.map((item) => (
            <div
              key={item}
              className="flex items-center justify-between rounded-md border border-[#31343C] bg-[#1C1D21] px-2.5 py-1.5"
            >
              <span className="truncate font-mono-code text-xs text-[#ECEFF4]">
                {item}
              </span>
              <button
                type="button"
                onClick={() => removeRoot(item)}
                className="text-[#6E7681] hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#31343C] pt-3">
          <span className="font-mono-code text-[10px] text-[#8B949E]">
            Alt+Space · Shelf Alt+Q
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#31343C] px-3 py-1.5 text-xs text-[#8B949E] hover:text-[#ECEFF4]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onSave(list)}
              className="rounded-md bg-sky-400 px-3 py-1.5 text-xs font-semibold text-[#181A1F] hover:bg-sky-300"
            >
              Simpan & Scan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
