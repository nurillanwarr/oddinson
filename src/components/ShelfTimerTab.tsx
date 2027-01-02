import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";

export type TimerMode = "pomodoro" | "timer" | "stopwatch";

export interface TimerViewProps {
  mode: TimerMode;
  running: boolean;
  secondsLeft: number;
  totalSeconds: number;
  elapsedSeconds: number;
  pomoPresetMin: number;
  pomoRound: number;
  isBreak: boolean;
  customMinutes: number;
  onChangeMode: (mode: TimerMode) => void;
  onSelectPomoPreset: (min: number) => void;
  onChangeCustomMinutes: (min: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSkip: () => void;
}

export function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function ShelfTimerTab({
  mode,
  running,
  secondsLeft,
  totalSeconds,
  elapsedSeconds,
  pomoPresetMin,
  pomoRound,
  isBreak,
  customMinutes,
  onChangeMode,
  onSelectPomoPreset,
  onChangeCustomMinutes,
  onToggleRun,
  onReset,
  onSkip,
}: TimerViewProps) {
  const display =
    mode === "stopwatch" ? formatClock(elapsedSeconds) : formatClock(secondsLeft);

  const progress =
    mode === "stopwatch"
      ? (elapsedSeconds % 60) / 60
      : totalSeconds > 0
      ? 1 - secondsLeft / totalSeconds
      : 0;

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  const statusLabel =
    mode === "pomodoro"
      ? isBreak
        ? "BREAK"
        : "FOCUS"
      : mode === "timer"
      ? "TIMER"
      : "STOPWATCH";

  return (
    <div className="flex h-full flex-col justify-between p-5">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#8B949E]">
          {running
            ? "Sisa waktu tampil otomatis di atas kepala Thor ⚡"
            : "Pilih mode fokus untuk mulai bekerja"}
        </span>
        <div className="flex items-center gap-1 rounded-lg border border-[#333842] bg-[#252526] p-0.5">
          {(["pomodoro", "timer", "stopwatch"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMode(m)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                mode === m
                  ? "bg-[#2D3139] text-sky-300 ring-1 ring-sky-400/30"
                  : "text-[#8B949E] hover:text-[#ECEFF4]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Main Ring + Controls */}
      <div className="my-auto flex items-center justify-center gap-10">
        {/* Circular Progress Ring */}
        <div className="relative flex h-40 w-40 items-center justify-center">
          <svg className="h-40 w-40 -rotate-90" viewBox="0 0 150 150">
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke="#2D3139"
              strokeWidth="6"
            />
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={isBreak ? "#22C55E" : "#38BDF8"}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="font-mono-code text-3xl font-bold tracking-tight text-[#ECEFF4]">
              {display}
            </span>
            <span
              className={`mt-1 font-mono-code text-[10px] font-semibold tracking-widest ${
                isBreak ? "text-emerald-400" : "text-sky-400"
              }`}
            >
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-col gap-3.5">
          {mode === "pomodoro" && (
            <>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-[#94A0B4]">
                  Round {pomoRound} of 4
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((r) => (
                    <span
                      key={r}
                      className={`h-1.5 w-4 rounded-full transition ${
                        r <= pomoRound ? "bg-sky-400" : "bg-[#2D3139]"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {[15, 25, 50].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onSelectPomoPreset(min)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      pomoPresetMin === min && !isBreak
                        ? "bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/50"
                        : "bg-[#252526] text-[#94A0B4] ring-1 ring-[#333842] hover:text-[#ECEFF4]"
                    }`}
                  >
                    {min} min
                  </button>
                ))}
              </div>
            </>
          )}

          {mode === "timer" && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#94A0B4]">Durasi (menit):</span>
              <input
                type="number"
                min={1}
                max={180}
                value={customMinutes}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                  onChangeCustomMinutes(val);
                }}
                onKeyDown={(e) => e.stopPropagation()}
                className="w-20 rounded-md border border-[#333842] bg-[#252526] px-2.5 py-1 font-mono-code text-xs text-[#ECEFF4] outline-none focus:border-sky-400"
              />
            </div>
          )}

          {mode === "stopwatch" && (
            <p className="text-xs text-[#8B949E]">
              Hitung waktu kerja secara bebas — otomatis tampil di atas Thor.
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleRun}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-[#181A1F] transition hover:bg-sky-300"
            >
              {running ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#333842] bg-[#252526] px-3 py-2 text-xs font-medium text-[#ECEFF4] transition hover:bg-[#2D3139]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>

            {mode === "pomodoro" && (
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#333842] bg-[#252526] px-3 py-2 text-xs font-medium text-[#94A0B4] transition hover:text-[#ECEFF4]"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Skip
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="text-center font-mono-code text-[10px] text-[#5F6B80]">
        Tip: Tutup Shelf (Esc / Alt+Q) — Thor akan menjaga hitungan mundur di atas taskbar.
      </div>
    </div>
  );
}
