import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import {
  currentMonitor,
  getCurrentWindow,
  PhysicalPosition,
} from "@tauri-apps/api/window";
import { api, events } from "./lib/tauri";
import { extractDroppedImageUrl } from "./lib/dropUrl";
import type { PetPrefs, ThorSkin } from "./types/oddinson";

type PetMood =
  | "walk"
  | "idle"
  | "spin"
  | "thunder"
  | "lifted"
  | "falling"
  | "land"
  | "charge"
  | "caught";

const THUNDER_LINES = ["thunder", "mjolnir"];
const LIFT_LINES = ["easy there", "holding on"];
const LAND_LINES = ["landed"];

function pickRandom(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}

function PixelThorSvg({
  mood,
  frame,
  facingLeft,
  skin,
}: {
  mood: PetMood;
  frame: number;
  facingLeft: boolean;
  skin: ThorSkin | string;
}) {
  const isInfinityWar = skin === "stormbreaker";
  const isAwakened = skin === "awakened";
  const usesStormbreaker = isInfinityWar || isAwakened;

  const isElectrified =
    isAwakened ||
    mood === "charge" ||
    mood === "caught" ||
    mood === "thunder" ||
    mood === "land" ||
    mood === "falling";

  const isWalking = mood === "walk";
  const hoverOffset = isAwakened
    ? frame % 2 === 0
      ? -2
      : -3
    : isWalking && (frame === 1 || frame === 3)
    ? -1
    : 0;
  const crouchY = mood === "land" ? 2 : 0;
  const bodyY = hoverOffset + crouchY;

  const capeShift =
    mood === "falling" || isAwakened
      ? -2
      : isWalking
      ? frame % 2 === 0
        ? -1
        : 0
      : mood === "lifted"
      ? 1
      : 0;

  const armorBase = isInfinityWar || isAwakened ? "#181A20" : "#252526";
  const discColor = isElectrified ? "#38BDF8" : "#CBD5E1";

  return (
    <svg
      viewBox="0 0 26 26"
      width="82"
      height="82"
      shapeRendering="crispEdges"
      style={{
        transform: facingLeft ? "scaleX(-1)" : "scaleX(1)",
        filter: isElectrified
          ? "drop-shadow(0 0 9px rgba(56, 189, 248, 0.9))"
          : "drop-shadow(0 4px 6px rgba(0, 0, 0, 0.55))",
      }}
    >
      {/* Awakened Hover Shadow / Electric Ring below feet */}
      {isAwakened && (
        <g>
          <rect x="8" y="23" width="10" height="1" fill="#38BDF8" opacity="0.7" />
          <rect
            x={frame % 2 === 0 ? "6" : "7"}
            y="22"
            width="2"
            height="1"
            fill="#FACC15"
          />
          <rect
            x={frame % 2 === 0 ? "18" : "17"}
            y="22"
            width="2"
            height="1"
            fill="#38BDF8"
          />
        </g>
      )}

      {/* Hero Landing Shockwave & Twin Lightning */}
      {mood === "land" && (
        <g>
          <rect x="2" y="22" width="4" height="1" fill="#38BDF8" />
          <rect x="20" y="22" width="4" height="1" fill="#38BDF8" />
          <rect x="5" y="21" width="3" height="1" fill="#FACC15" />
          <rect x="18" y="21" width="3" height="1" fill="#FACC15" />
          <rect x="3" y="13" width="2" height="2" fill="#38BDF8" />
          <rect x="5" y="15" width="2" height="2" fill="#7DD3FC" />
          <rect x="4" y="17" width="2" height="2" fill="#FACC15" />
          <rect x="21" y="12" width="2" height="2" fill="#FACC15" />
          <rect x="19" y="14" width="2" height="2" fill="#38BDF8" />
          <rect x="20" y="16" width="2" height="2" fill="#7DD3FC" />
        </g>
      )}

      {/* Overhead / Aura Lightning (Charge / Caught / Falling / Thunder / Awakened) */}
      {(mood === "charge" ||
        mood === "caught" ||
        mood === "falling" ||
        mood === "thunder" ||
        isAwakened) && (
        <g>
          {(mood === "thunder" || mood === "caught") && (
            <g>
              <rect
                x={frame % 2 === 0 ? "17" : "18"}
                y="0"
                width="2"
                height="2"
                fill="#F8FAFC"
              />
              <rect
                x={frame % 2 === 0 ? "16" : "17"}
                y="2"
                width="2"
                height="2"
                fill="#38BDF8"
              />
              <rect x="18" y="0" width="1" height="3" fill="#FACC15" />
              <rect
                x={frame % 2 === 0 ? "1" : "2"}
                y={frame % 2 === 0 ? "9" : "11"}
                width="2"
                height="2"
                fill="#38BDF8"
              />
              <rect
                x={frame % 2 === 0 ? "23" : "22"}
                y={frame % 2 === 0 ? "10" : "12"}
                width="2"
                height="2"
                fill="#F8FAFC"
              />
            </g>
          )}
          <rect x="2" y="3" width="2" height="2" fill="#38BDF8" />
          <rect x="4" y="5" width="2" height="2" fill="#7DD3FC" />
          <rect
            x="22"
            y={frame % 2 === 0 ? "2" : "3"}
            width="2"
            height="2"
            fill="#FACC15"
          />
          <rect x="20" y="4" width="2" height="2" fill="#38BDF8" />
        </g>
      )}

      {/* Main Character Group */}
      <g transform={`translate(1, ${1 + bodyY})`}>
        {/* Crimson Cape */}
        {mood === "falling" ? (
          <g>
            <rect x="4" y="5" width="3" height="7" fill="#B91C1C" />
            <rect x="3" y="3" width="2" height="5" fill="#DC2626" />
          </g>
        ) : (
          <g transform={`translate(${capeShift}, 0)`}>
            <rect x="5" y="11" width="3" height="8" fill="#B91C1C" />
            <rect
              x="4"
              y={isWalking && frame === 2 ? 13 : 14}
              width="2"
              height="5"
              fill="#991B1B"
            />
          </g>
        )}

        {/* Head: Classic Winged Helmet vs Infinity War Short Hair */}
        {usesStormbreaker ? (
          <g>
            {/* Short golden-brown hair (Infinity War / Awakened) */}
            <rect x="8" y="4" width="7" height="3" fill="#CA8A04" />
            <rect x="9" y="3" width="5" height="1" fill="#EAB308" />
            <rect x="8" y="6" width="1" height="2" fill="#A16207" />
            <rect x="14" y="6" width="1" height="2" fill="#A16207" />
          </g>
        ) : (
          <g>
            {/* Classic Winged Silver Helmet */}
            <rect x="6" y="4" width="2" height="3" fill="#E2E8F0" />
            <rect x="5" y="3" width="1" height="2" fill="#F8FAFC" />
            <rect x="15" y="4" width="2" height="3" fill="#E2E8F0" />
            <rect x="17" y="3" width="1" height="2" fill="#F8FAFC" />
            <rect x="8" y="4" width="7" height="3" fill="#94A3B8" />
            <rect x="9" y="3" width="5" height="1" fill="#CBD5E1" />
            {/* Long blonde side hair */}
            <rect x="7" y="7" width="2" height="4" fill="#FACC15" />
            <rect x="14" y="7" width="2" height="3" fill="#EAB308" />
          </g>
        )}

        {/* Face */}
        <rect x="9" y="7" width="5" height="4" fill="#FDBA74" />
        {/* Eyes */}
        <rect
          x="10"
          y="8"
          width="1"
          height={mood === "lifted" ? 2 : 1}
          fill={isAwakened ? "#F8FAFC" : isElectrified ? "#38BDF8" : "#0F172A"}
        />
        <rect
          x="13"
          y="8"
          width="1"
          height={mood === "lifted" ? 2 : 1}
          fill={isAwakened ? "#F8FAFC" : isElectrified ? "#38BDF8" : "#0F172A"}
        />
        {/* Beard (fuller in Infinity War) */}
        <rect
          x="9"
          y="10"
          width="5"
          height="1"
          fill={usesStormbreaker ? "#A16207" : "#EAB308"}
        />

        {/* Armor + 6 Discs */}
        <rect x="8" y="11" width="7" height="6" fill={armorBase} />
        <rect x="9" y="12" width="1" height="1" fill={discColor} />
        <rect x="13" y="12" width="1" height="1" fill={discColor} />
        <rect x="9" y="14" width="1" height="1" fill={discColor} />
        <rect x="13" y="14" width="1" height="1" fill={discColor} />
        {/* Belt */}
        <rect x="8" y="16" width="7" height="1" fill="#38BDF8" />
        <rect x="11" y="16" width="1" height="1" fill="#FACC15" />

        {/* Weapon: Stormbreaker Axe OR Classic Mjölnir */}
        {usesStormbreaker ? (
          mood === "charge" ||
          mood === "caught" ||
          mood === "falling" ||
          mood === "thunder" ? (
            <g>
              {/* Raised Stormbreaker */}
              <rect x="15" y="9" width="2" height="4" fill="#334155" />
              {/* Groot wooden handle */}
              <rect x="16" y="4" width="1" height="8" fill="#92400E" />
              {/* Axe blade + hammer back */}
              <rect x="14" y="2" width="3" height="3" fill="#94A3B8" />
              <rect x="17" y="1" width="4" height="5" fill="#CBD5E1" />
              <rect x="20" y="1" width="1" height="5" fill="#38BDF8" />
            </g>
          ) : mood === "land" ? (
            <g>
              <rect x="15" y="13" width="2" height="4" fill="#334155" />
              <rect x="16" y="14" width="1" height="6" fill="#92400E" />
              <rect x="14" y="18" width="6" height="3" fill="#CBD5E1" />
              <rect x="19" y="18" width="1" height="3" fill="#38BDF8" />
            </g>
          ) : (
            <g
              transform={
                isWalking
                  ? `translate(${frame === 0 ? 1 : frame === 2 ? -1 : 0}, 0)`
                  : undefined
              }
            >
              {/* Stormbreaker carried in hand */}
              <rect x="15" y="12" width="2" height="4" fill="#334155" />
              {/* Long Groot handle */}
              <rect x="17" y="9" width="1" height="10" fill="#92400E" />
              {/* Uru Axe Head + Glowing Edge */}
              <rect x="15" y="8" width="2" height="3" fill="#94A3B8" />
              <rect x="18" y="7" width="4" height="5" fill="#CBD5E1" />
              <rect x="21" y="7" width="1" height="5" fill="#38BDF8" />
              {(isAwakened || (isWalking && frame === 3)) && (
                <rect x="22" y="9" width="1" height="2" fill="#FACC15" />
              )}
            </g>
          )
        ) : mood === "charge" ||
          mood === "caught" ||
          mood === "falling" ||
          mood === "thunder" ? (
          <g>
            <rect x="15" y="9" width="2" height="4" fill="#334155" />
            <rect x="16" y="6" width="1" height="4" fill="#92400E" />
            <rect x="14" y="2" width="6" height="4" fill="#94A3B8" />
            <rect x="15" y="2" width="4" height="1" fill="#E2E8F0" />
            <rect x="16" y="3" width="2" height="2" fill="#38BDF8" />
          </g>
        ) : mood === "land" ? (
          <g>
            <rect x="15" y="13" width="2" height="4" fill="#334155" />
            <rect x="16" y="16" width="1" height="3" fill="#92400E" />
            <rect x="14" y="18" width="6" height="3" fill="#94A3B8" />
            <rect x="15" y="18" width="4" height="1" fill="#E2E8F0" />
            <rect x="16" y="19" width="2" height="1" fill="#38BDF8" />
          </g>
        ) : mood === "spin" ? (
          <g>
            <rect x="15" y="12" width="2" height="3" fill="#334155" />
            <rect
              x="17"
              y="10"
              width="5"
              height="5"
              fill="none"
              stroke={frame % 2 === 0 ? "#38BDF8" : "#94A3B8"}
              strokeWidth="1.5"
            />
            <rect
              x={frame % 2 === 0 ? 18 : 19}
              y={frame % 2 === 0 ? 11 : 12}
              width="2"
              height="2"
              fill="#FACC15"
            />
          </g>
        ) : (
          <g
            transform={
              isWalking
                ? `translate(${frame === 0 ? 1 : frame === 2 ? -1 : 0}, 0)`
                : undefined
            }
          >
            <rect x="15" y="12" width="2" height="4" fill="#334155" />
            <rect x="16" y="14" width="3" height="1" fill="#92400E" />
            <rect x="18" y="12" width="4" height="5" fill="#94A3B8" />
            <rect x="19" y="12" width="2" height="1" fill="#E2E8F0" />
            <rect x="19" y="14" width="2" height="1" fill="#38BDF8" />
            {isWalking && frame === 3 && (
              <rect x="22" y="13" width="1" height="1" fill="#FACC15" />
            )}
          </g>
        )}

        {/* Legs / Boots (hover-tucked in Awakened flying mode) */}
        {isAwakened ? (
          <g>
            <rect x="8" y="17" width="2" height="3" fill="#1E293B" />
            <rect x="12" y="17" width="2" height="4" fill="#1E293B" />
            <rect x="8" y="19" width="2" height="1" fill="#38BDF8" />
            <rect x="12" y="20" width="2" height="1" fill="#38BDF8" />
          </g>
        ) : mood === "lifted" ? (
          frame % 2 === 0 ? (
            <g>
              <rect x="8" y="17" width="2" height="4" fill="#1E293B" />
              <rect x="7" y="20" width="2" height="2" fill="#475569" />
              <rect x="13" y="17" width="2" height="3" fill="#1E293B" />
              <rect x="14" y="19" width="2" height="2" fill="#475569" />
            </g>
          ) : (
            <g>
              <rect x="9" y="17" width="2" height="3" fill="#1E293B" />
              <rect x="8" y="19" width="2" height="2" fill="#475569" />
              <rect x="12" y="17" width="2" height="4" fill="#1E293B" />
              <rect x="13" y="20" width="2" height="2" fill="#475569" />
            </g>
          )
        ) : mood === "land" ? (
          <g>
            <rect x="7" y="17" width="2" height="3" fill="#1E293B" />
            <rect x="6" y="19" width="3" height="1" fill="#475569" />
            <rect x="13" y="17" width="2" height="3" fill="#1E293B" />
            <rect x="13" y="19" width="3" height="1" fill="#475569" />
          </g>
        ) : isWalking && frame === 0 ? (
          <g>
            <rect x="7" y="17" width="2" height="4" fill="#1E293B" />
            <rect x="6" y="20" width="3" height="1" fill="#475569" />
            <rect x="13" y="17" width="2" height="3" fill="#1E293B" />
            <rect x="13" y="19" width="3" height="1" fill="#475569" />
          </g>
        ) : isWalking && frame === 2 ? (
          <g>
            <rect x="8" y="17" width="2" height="3" fill="#1E293B" />
            <rect x="7" y="19" width="3" height="1" fill="#475569" />
            <rect x="13" y="17" width="2" height="4" fill="#1E293B" />
            <rect x="13" y="20" width="3" height="1" fill="#475569" />
          </g>
        ) : (
          <g>
            <rect x="9" y="17" width="2" height="4" fill="#1E293B" />
            <rect x="12" y="17" width="2" height="4" fill="#1E293B" />
            <rect x="9" y="20" width="2" height="1" fill="#475569" />
            <rect x="12" y="20" width="2" height="1" fill="#475569" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function PetApp() {
  const [mood, setMood] = useState<PetMood>("walk");
  const [frame, setFrame] = useState(0);
  const [facingLeft, setFacingLeft] = useState(true);
  const [shelfCount, setShelfCount] = useState(0);
  const [bubble, setBubble] = useState<string | null>(null);
  const [bubbleKey, setBubbleKey] = useState(0);
  const [timerBadge, setTimerBadge] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<PetPrefs>({
    paused: false,
    skin: "classic",
    low_animation: false,
  });

  const moodRef = useRef<PetMood>("walk");
  moodRef.current = mood;
  const prefsRef = useRef<PetPrefs>(prefs);
  prefsRef.current = prefs;

  const isHoveredRef = useRef(false);
  const isFileDraggingRef = useRef(false);
  const isShelfOpenRef = useRef(false);

  const boundsRef = useRef({
    scale: 1,
    minX: 12,
    maxX: 1200,
    floorY: 600,
    x: 1000,
    y: 600,
    dir: -1,
  });

  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startScreenX: 0,
    startScreenY: 0,
    startWinX: 0,
    startWinY: 0,
  });

  const bubbleTimerRef = useRef<number | null>(null);
  const showBubble = useCallback((text: string, duration = 2000) => {
    setBubble(text);
    setBubbleKey((k) => k + 1);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubble(null);
    }, duration);
  }, []);

  const startGravityDrop = useCallback(() => {
    setMood("falling");
    let vy = 2 * boundsRef.current.scale;
    const gravity = 3.4 * boundsRef.current.scale;

    const fallTimer = window.setInterval(async () => {
      const b = boundsRef.current;
      vy += gravity;
      b.y += vy;

      if (b.y >= b.floorY) {
        b.y = b.floorY;
        window.clearInterval(fallTimer);
        try {
          await getCurrentWindow().setPosition(
            new PhysicalPosition(Math.round(b.x), Math.round(b.y))
          );
        } catch {
          // ignore
        }
        setMood("land");
        showBubble(pickRandom(LAND_LINES), 2000);
        window.setTimeout(() => {
          if (moodRef.current === "land") {
            setMood(prefsRef.current.paused ? "idle" : "walk");
          }
        }, 720);
        return;
      }

      try {
        await getCurrentWindow().setPosition(
          new PhysicalPosition(Math.round(b.x), Math.round(b.y))
        );
      } catch {
        // ignore
      }
    }, 28);
  }, [showBubble]);

  useEffect(() => {
    api
      .getShelfItems()
      .then((items) => setShelfCount(items.length))
      .catch(() => {});
    api
      .getPetPrefs()
      .then((p) => {
        setPrefs(p);
        if (p.paused) setMood("idle");
      })
      .catch(() => {});

    const unlisteners: Array<() => void> = [];

    events
      .onShelfUpdated((items) => setShelfCount(items.length))
      .then((u) => unlisteners.push(u));

    events
      .onShelfVisibility((isOpen) => {
        isShelfOpenRef.current = isOpen;
        if (isOpen) {
          setMood("idle");
        } else if (!prefsRef.current.paused) {
          setMood("walk");
        }
      })
      .then((u) => unlisteners.push(u));

    events
      .onPetPrefsUpdated((p) => {
        setPrefs(p);
        setMood(p.paused || isShelfOpenRef.current ? "idle" : "walk");
      })
      .then((u) => unlisteners.push(u));

    events
      .onServerStatus(({ running }) => {
        if (running) showBubble("server up", 2000);
      })
      .then((u) => unlisteners.push(u));

    events
      .onWatcherActivity((items) => {
        if (items.length > 0) showBubble("file added", 2000);
      })
      .then((u) => unlisteners.push(u));

    events
      .onTimerStatus((status) => {
        if (status.finished) {
          setTimerBadge(null);
          setMood("thunder");
          showBubble("focus done", 2800);
          window.setTimeout(() => {
            if (moodRef.current === "thunder") {
              setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
            }
          }, 1400);
        } else if (status.running) {
          setTimerBadge(status.display);
        } else {
          setTimerBadge(null);
        }
      })
      .then((u) => unlisteners.push(u));

    getCurrentWebview()
      .onDragDropEvent(async (event) => {
        if (event.payload.type === "over" || event.payload.type === "enter") {
          isFileDraggingRef.current = true;
          setMood("charge");
          showBubble("drop", 4000);
        } else if (event.payload.type === "leave") {
          isFileDraggingRef.current = false;
          setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
          setBubble(null);
        } else if (event.payload.type === "drop") {
          isFileDraggingRef.current = false;
          const paths = event.payload.paths;
          if (paths.length > 0) {
            try {
              const updated = await api.addShelfFiles(paths);
              setShelfCount(updated.length);
              setMood("caught");
              showBubble(`got it +${paths.length}`, 2000);
              window.setTimeout(() => {
                setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
              }, 1000);
            } catch {
              setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
            }
          }
        }
      })
      .then((u) => unlisteners.push(u));

    const onWindowBlur = () => {
      isHoveredRef.current = false;
      isFileDraggingRef.current = false;
      if (!prefsRef.current.paused && moodRef.current === "idle") {
        setMood("walk");
      }
    };
    window.addEventListener("blur", onWindowBlur);

    return () => {
      window.removeEventListener("blur", onWindowBlur);
      unlisteners.forEach((u) => u());
    };
  }, [showBubble]);

  // Patrol walking & 4-frame animation loop
  useEffect(() => {
    let cancelled = false;
    let idleTicks = 0;

    const initPosition = async () => {
      const win = getCurrentWindow();
      const mon = await currentMonitor();
      if (mon && !cancelled) {
        const scale = mon.scaleFactor;
        const petPx = Math.round(124 * scale);
        const taskbarPx = Math.round(48 * scale);
        const originX = mon.position.x;
        const originY = mon.position.y;
        const screenW = mon.size.width;
        const screenH = mon.size.height;

        const maxX = Math.max(
          originX,
          originX + screenW - petPx - Math.round(12 * scale)
        );
        const minX = originX + Math.round(12 * scale);
        const floorY = Math.max(originY, originY + screenH - petPx - taskbarPx);
        const startX = maxX - Math.round(40 * scale);

        boundsRef.current = {
          scale,
          minX,
          maxX,
          floorY,
          x: startX,
          y: floorY,
          dir: -1,
        };
        setFacingLeft(true);
        await win.setPosition(new PhysicalPosition(startX, floorY));
      }
    };

    initPosition();

    const frameTimer = window.setInterval(
      () => {
        if (!prefsRef.current.low_animation || moodRef.current === "walk") {
          setFrame((f) => (f + 1) % 4);
        }
      },
      prefs.low_animation ? 340 : 195
    );

    const keepTopTimer = window.setInterval(() => {
      if (!cancelled) {
        getCurrentWindow().setAlwaysOnTop(true).catch(() => {});
      }
    }, 8000);

    const moveTimer = window.setInterval(async () => {
      if (
        cancelled ||
        prefsRef.current.paused ||
        isShelfOpenRef.current ||
        isHoveredRef.current ||
        isFileDraggingRef.current ||
        dragRef.current.active
      ) {
        return;
      }

      const m = moodRef.current;
      if (
        m === "lifted" ||
        m === "falling" ||
        m === "land" ||
        m === "charge" ||
        m === "caught"
      ) {
        return;
      }

      if (idleTicks > 0) {
        idleTicks -= 1;
        if (idleTicks === 0) {
          if (Math.random() < 0.3) {
            boundsRef.current.dir *= -1;
            setFacingLeft(boundsRef.current.dir < 0);
          }
          setMood("walk");
        }
        return;
      }

      // Self-heal: if somehow stuck in idle/spin/thunder with idleTicks == 0, resume walking
      if (m !== "walk") {
        setMood("walk");
      }

      // Calm idle pauses only (no unprompted thunder bursts or random chat spam)
      if (!prefsRef.current.low_animation) {
        const roll = Math.random();
        if (roll < 0.012) {
          idleTicks = 22;
          setMood("idle");
          return;
        }
      }

      const b = boundsRef.current;
      const step = prefsRef.current.low_animation ? 2 : 3;
      b.x += b.dir * Math.round(step * b.scale);
      if (b.x <= b.minX) {
        b.x = b.minX;
        b.dir = 1;
      } else if (b.x >= b.maxX) {
        b.x = b.maxX;
        b.dir = -1;
      }
      setFacingLeft(b.dir < 0);

      try {
        await getCurrentWindow().setPosition(
          new PhysicalPosition(Math.round(b.x), Math.round(b.y))
        );
      } catch {
        // ignore
      }
    }, prefs.low_animation ? 120 : 85);

    return () => {
      cancelled = true;
      window.clearInterval(frameTimer);
      window.clearInterval(keepTopTimer);
      window.clearInterval(moveTimer);
    };
  }, [showBubble, prefs.low_animation]);

  const handlePointerDown = async (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);

    try {
      const pos = await getCurrentWindow().outerPosition();
      boundsRef.current.x = pos.x;
      boundsRef.current.y = pos.y;
    } catch {
      // ignore
    }

    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startScreenX: e.screenX,
      startScreenY: e.screenY,
      startWinX: boundsRef.current.x,
      startWinY: boundsRef.current.y,
    };
  };

  const handlePointerMove = async (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;

    const dxCss = e.screenX - d.startScreenX;
    const dyCss = e.screenY - d.startScreenY;

    if (!d.moved && Math.hypot(dxCss, dyCss) > 5) {
      d.moved = true;
      setMood("lifted");
      showBubble(pickRandom(LIFT_LINES), 2500);
    }

    if (d.moved) {
      const scale = boundsRef.current.scale;
      const nextX = d.startWinX + dxCss * scale;
      const nextY = d.startWinY + dyCss * scale;
      boundsRef.current.x = nextX;
      boundsRef.current.y = nextY;
      if (dxCss < -2) {
        setFacingLeft(true);
        boundsRef.current.dir = -1;
      } else if (dxCss > 2) {
        setFacingLeft(false);
        boundsRef.current.dir = 1;
      }

      try {
        await getCurrentWindow().setPosition(
          new PhysicalPosition(Math.round(nextX), Math.round(nextY))
        );
      } catch {
        // ignore
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasDrag = d.moved;
    d.active = false;
    d.moved = false;

    if (!wasDrag) {
      isHoveredRef.current = false;
      if (!prefsRef.current.paused && moodRef.current === "idle") {
        setMood("walk");
      }
      api.openShelfAbovePet();
    } else {
      const b = boundsRef.current;
      b.x = Math.max(b.minX, Math.min(b.maxX, b.x));
      if (b.y < b.floorY - 8) {
        startGravityDrop();
      } else {
        b.y = b.floorY;
        setMood("land");
        showBubble(pickRandom(LAND_LINES), 1800);
        window.setTimeout(() => {
          if (moodRef.current === "land") {
            setMood(prefsRef.current.paused ? "idle" : "walk");
          }
        }, 650);
      }
    }
  };

  return (
    <div
      className="relative flex h-screen w-screen flex-col items-center justify-end pb-1"
      onMouseEnter={() => {
        isHoveredRef.current = true;
        if (moodRef.current === "walk") setMood("idle");
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        if (moodRef.current === "idle" && !prefsRef.current.paused) {
          setMood("walk");
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setMood("thunder");
        showBubble(pickRandom(THUNDER_LINES), 2200);
        window.setTimeout(() => {
          if (moodRef.current === "thunder") {
            setMood(prefsRef.current.paused ? "idle" : "walk");
          }
        }, 1600);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        isFileDraggingRef.current = true;
        setMood("charge");
        showBubble("drop", 4000);
      }}
      onDragLeave={() => {
        isFileDraggingRef.current = false;
        setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
        setBubble(null);
      }}
      onDrop={async (e) => {
        e.preventDefault();
        isFileDraggingRef.current = false;
        const url = extractDroppedImageUrl(e.dataTransfer);
        if (!url) {
          setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
          return;
        }
        setMood("charge");
        showBubble("saving...", 4000);
        try {
          const updated = await api.addShelfImageUrl(url);
          setShelfCount(updated.length);
          setMood("caught");
          showBubble("got it", 2000);
          window.setTimeout(() => {
            setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
          }, 1000);
        } catch {
          setMood(prefsRef.current.paused || isShelfOpenRef.current ? "idle" : "walk");
          showBubble("failed", 1800);
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        isHoveredRef.current = false;
        api.openPetMenu();
      }}
      title="Left-click: Tray · Right-click: Menu · Drag: Lift Thor"
    >
      {bubble ? (
        <div
          key={bubbleKey}
          className="animate-bubble-pop mb-0.5 max-w-[116px] truncate rounded-md border border-white/10 bg-[#1C1D21]/95 px-2 py-0.5 text-center font-mono-code text-[9.5px] font-medium text-[#E5E7EB] shadow-md"
        >
          {bubble}
        </div>
      ) : timerBadge ? (
        <div className="mb-0.5 rounded-full border border-white/10 bg-[#1C1D21]/95 px-2 py-0.5 font-mono-code text-[10px] font-medium text-[#E5E7EB] shadow-md">
          {timerBadge}
        </div>
      ) : null}

      <div
        className={`relative transition-transform ${
          mood === "lifted"
            ? "cursor-grabbing scale-105"
            : "cursor-grab hover:scale-105"
        }`}
      >
        <PixelThorSvg
          mood={mood}
          frame={frame}
          facingLeft={facingLeft}
          skin={prefs.skin}
        />

        {shelfCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#1C1D21] bg-[#3B82F6] px-1 font-mono-code text-[9.5px] font-semibold text-white shadow">
            {shelfCount}
          </span>
        )}
      </div>
    </div>
  );
}

export default PetApp;
