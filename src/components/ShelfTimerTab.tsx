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

  const radius = 58;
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
    <div className="flex h-full flex-col justify-between px-5 py-4">
      <div className="flex justify-end">
        <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.05] p-0.5">
          {(["pomodoro", "timer", "stopwatch"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMode(m)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                mode === m
                  ? "bg-white/[0.12] text-[#E5E7EB]"
                  : "text-[#8B909A] hover:text-[#E5E7EB]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="my-auto flex items-center justify-center gap-9">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg className="h-36 w-36 -rotate-90" viewBox="0 0 136 136">
            <circle
              cx="68"
              cy="68"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="5"
            />
            <circle
              cx="68"
              cy="68"
              r={radius}
              fill="none"
              stroke={isBreak ? "#22C55E" : "#3B82F6"}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="font-mono-code text-[28px] font-semibold tracking-tight text-[#E5E7EB]">
              {display}
            </span>
            <span
              className={`mt-0.5 text-[10px] font-medium tracking-widest ${
                isBreak ? "text-emerald-400" : "text-[#3B82F6]"
              }`}
            >
              {statusLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {mode === "pomodoro" && (
            <>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-[#8B909A]">
                  Round {pomoRound} of 4
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((r) => (
                    <span
                      key={r}
                      className={`h-1.5 w-3.5 rounded-full transition ${
                        r <= pomoRound ? "bg-[#3B82F6]" : "bg-white/10"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {[15, 25, 50].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onSelectPomoPreset(min)}
                    className={`rounded-full px-3 py-1 text-[11.5px] font-medium transition ${
                      pomoPresetMin === min && !isBreak
                        ? "bg-[#3B82F6]/20 text-[#93C5FD]"
                        : "bg-white/[0.06] text-[#8B909A] hover:text-[#E5E7EB]"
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
              <span className="text-xs text-[#8B909A]">Minutes</span>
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
                className="w-18 rounded-md bg-white/[0.07] px-2.5 py-1 font-mono-code text-xs text-[#E5E7EB] outline-none"
              />
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleRun}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#3B82F6] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[#2563EB]"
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
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs text-[#E5E7EB] transition hover:bg-white/[0.12]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>

            {mode === "pomodoro" && (
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs text-[#8B909A] transition hover:text-[#E5E7EB]"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Skip
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
