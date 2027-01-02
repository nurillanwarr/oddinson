import { useEffect, useState } from "react";
import { FolderPlus, Trash2, X } from "lucide-react";
import { api } from "../lib/tauri";

interface SettingsModalProps {
  roots: string[];
  onClose: () => void;
  onSave: (roots: string[]) => void;
}

export function SettingsModal({ roots, onClose, onSave }: SettingsModalProps) {
  const [list, setList] = useState<string[]>(roots);
  const [autostart, setAutostart] = useState(false);

  useEffect(() => {
    api
      .getAutostartEnabled()
      .then(setAutostart)
      .catch(() => {});
  }, []);

  const handleAddFolder = async () => {
    const picked = await api.pickFolderDialog();
    if (!picked || list.includes(picked)) return;
    const next = [...list, picked];
    setList(next);
    onSave(next);
  };

  const handleRemoveFolder = (target: string) => {
    const next = list.filter((r) => r !== target);
    setList(next);
    onSave(next);
  };

  const handleToggleAutostart = async () => {
    try {
      const next = await api.setAutostartEnabled(!autostart);
      setAutostart(next);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-white/[0.08] bg-[#1C1D21] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-[#E5E7EB]">Settings</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#8B909A] hover:bg-white/[0.06] hover:text-[#E5E7EB]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* General Toggles */}
        <div className="mt-3 space-y-2 rounded-lg bg-[#25272D] p-2.5 text-xs">
          <button
            type="button"
            onClick={handleToggleAutostart}
            className="flex w-full items-center justify-between py-0.5 text-left"
          >
            <span className="text-[#E5E7EB]">Start with Windows</span>
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                autostart ? "bg-emerald-500" : "bg-white/15"
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full bg-white shadow transition-transform ${
                  autostart ? "translate-x-3.5" : "translate-x-0.5"
                }`}
              />
            </span>
          </button>

          <div className="border-t border-white/[0.06]" />

          <button
            type="button"
            onClick={() => api.togglePetWindow()}
            className="flex w-full items-center justify-between py-0.5 text-left"
          >
            <span className="text-[#E5E7EB]">Thor desktop pet</span>
            <span className="rounded-md bg-white/[0.08] px-2 py-0.5 text-[11px] text-[#E5E7EB] hover:bg-white/[0.14]">
              Show / Hide
            </span>
          </button>
        </div>

        {/* Workspace Folders (1-click browse & auto-save) */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#8B909A]">
              Workspace folders
            </span>
            <button
              type="button"
              onClick={handleAddFolder}
              className="inline-flex items-center gap-1 rounded-md bg-[#3B82F6] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#2563EB]"
            >
              <FolderPlus className="h-3 w-3" />
              Add folder
            </button>
          </div>

          <div className="mt-2 max-h-36 space-y-1 overflow-y-auto">
            {list.map((item) => (
              <div
                key={item}
                className="flex items-center justify-between rounded-lg bg-[#25272D] px-2.5 py-1.5"
              >
                <span className="truncate font-mono-code text-[11.5px] text-[#E5E7EB]">
                  {item}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveFolder(item)}
                  className="rounded p-1 text-[#606570] hover:text-red-400"
                  title="Remove"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
