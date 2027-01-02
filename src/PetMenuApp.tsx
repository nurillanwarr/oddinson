import { useCallback, useEffect, useState } from "react";
import {
  Command,
  EyeOff,
  Gauge,
  Inbox,
  LogOut,
  Palette,
  Pause,
  Play,
  Power,
} from "lucide-react";
import { api, events } from "./lib/tauri";
import type { PetPrefs, ThorSkin } from "./types/oddinson";

const SKINS: Array<{ id: ThorSkin; label: string }> = [
  { id: "classic", label: "Classic" },
  { id: "stormbreaker", label: "Infinity War" },
  { id: "awakened", label: "Awakened ⚡" },
];

function skinLabel(id: string): string {
  return SKINS.find((s) => s.id === id)?.label ?? "Classic";
}

function nextSkin(current: string): ThorSkin {
  const idx = SKINS.findIndex((s) => s.id === current);
  return SKINS[(idx + 1) % SKINS.length].id;
}

export function PetMenuApp() {
  const [shelfCount, setShelfCount] = useState(0);
  const [autostart, setAutostart] = useState(false);
  const [prefs, setPrefs] = useState<PetPrefs>({
    paused: false,
    skin: "classic",
    low_animation: false,
  });

  const refresh = useCallback(async () => {
    try {
      const [items, auto, p] = await Promise.all([
        api.getShelfItems(),
        api.getAutostartEnabled(),
        api.getPetPrefs(),
      ]);
      setShelfCount(items.length);
      setAutostart(auto);
      setPrefs(p);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refresh();

    const unlisteners: Array<() => void> = [];
    events.onPetMenuOpened(() => refresh()).then((u) => unlisteners.push(u));
    events
      .onShelfUpdated((items) => setShelfCount(items.length))
      .then((u) => unlisteners.push(u));
    events.onPetPrefsUpdated((p) => setPrefs(p)).then((u) => unlisteners.push(u));

    const onBlur = () => api.hidePetMenu();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") api.hidePetMenu();
    };
    window.addEventListener("blur", onBlur);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("keydown", onKeyDown);
      unlisteners.forEach((u) => u());
    };
  }, [refresh]);

  const patchPrefs = async (next: PetPrefs) => {
    setPrefs(next);
    await api.updatePetPrefs({
      paused: next.paused,
      skin: next.skin,
      lowAnimation: next.low_animation,
    });
  };

  return (
    <div className="animate-shelf-in flex h-screen w-screen flex-col justify-between rounded-xl border border-white/10 bg-[#1B1D22]/96 p-1.5 text-[12.5px] text-[#E6E9EF] shadow-2xl backdrop-blur-md">
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => api.openShelfAbovePet()}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-white/7"
        >
          <span className="inline-flex items-center gap-2.5">
            <Inbox className="h-3.5 w-3.5 text-[#9AA4B2]" />
            <span>Open tray</span>
          </span>
          <span className="font-mono-code text-[11px] text-[#7D8796]">
            {shelfCount} {shelfCount === 1 ? "item" : "items"}
          </span>
        </button>

        <button
          type="button"
          onClick={async () => {
            await api.hidePetMenu();
            await api.toggleMainWindow();
          }}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-white/7"
        >
          <span className="inline-flex items-center gap-2.5">
            <Command className="h-3.5 w-3.5 text-[#9AA4B2]" />
            <span>Command Palette</span>
          </span>
          <span className="font-mono-code text-[10px] text-[#7D8796]">
            Alt+Space
          </span>
        </button>

        <button
          type="button"
          onClick={() => patchPrefs({ ...prefs, paused: !prefs.paused })}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-white/7"
        >
          <span className="inline-flex items-center gap-2.5">
            {prefs.paused ? (
              <Play className="h-3.5 w-3.5 text-sky-400" />
            ) : (
              <Pause className="h-3.5 w-3.5 text-[#9AA4B2]" />
            )}
            <span>{prefs.paused ? "Resume Thor" : "Pause Thor"}</span>
          </span>
        </button>
      </div>

      <div className="my-1 border-t border-white/8" />

      <div className="space-y-0.5">
        <button
          type="button"
          onClick={async () => {
            await api.hidePetMenu();
            await api.togglePetWindow();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-white/7"
        >
          <EyeOff className="h-3.5 w-3.5 text-[#9AA4B2]" />
          <span>Hide Thor</span>
        </button>

        <button
          type="button"
          onClick={() => patchPrefs({ ...prefs, skin: nextSkin(prefs.skin) })}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-white/7"
        >
          <span className="inline-flex items-center gap-2.5">
            <Palette className="h-3.5 w-3.5 text-[#9AA4B2]" />
            <span>Thor skin</span>
          </span>
          <span className="text-[11px] font-medium text-sky-300">
            {skinLabel(prefs.skin)}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            patchPrefs({ ...prefs, low_animation: !prefs.low_animation })
          }
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-white/7"
        >
          <span className="inline-flex items-center gap-2.5">
            <Gauge className="h-3.5 w-3.5 text-[#9AA4B2]" />
            <span>Low animation</span>
          </span>
          <span
            className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
              prefs.low_animation ? "bg-sky-400" : "bg-white/15"
            }`}
          >
            <span
              className={`h-3 w-3 rounded-full bg-white shadow transition-transform ${
                prefs.low_animation ? "translate-x-3.5" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={async () => {
            const next = await api.setAutostartEnabled(!autostart);
            setAutostart(next);
          }}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-white/7"
        >
          <span className="inline-flex items-center gap-2.5">
            <Power className="h-3.5 w-3.5 text-[#9AA4B2]" />
            <span>Start with Windows</span>
          </span>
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
      </div>

      <div className="my-1 border-t border-white/8" />

      <button
        type="button"
        onClick={() => api.quitApp()}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[#E6E9EF] transition hover:bg-red-500/15 hover:text-red-300"
      >
        <LogOut className="h-3.5 w-3.5 text-[#9AA4B2]" />
        <span>Quit</span>
      </button>
    </div>
  );
}

export default PetMenuApp;
