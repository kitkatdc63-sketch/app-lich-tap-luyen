import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react';

interface RestTimerBarProps {
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  autoStart: boolean;
  onStartPreset: (seconds: number) => void;
  onAdjust: (delta: number) => void;
  onTogglePause: () => void;
  onStop: () => void;
  onToggleAutoStart: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RestTimerBar({
  remainingSeconds,
  totalSeconds,
  isRunning,
  autoStart,
  onStartPreset,
  onAdjust,
  onTogglePause,
  onStop,
  onToggleAutoStart,
}: RestTimerBarProps) {
  const active = isRunning || remainingSeconds > 0;
  const pct = totalSeconds > 0 ? Math.min(100, Math.round((remainingSeconds / totalSeconds) * 100)) : 0;

  return (
    <div className="fixed bottom-[72px] md:bottom-4 left-0 right-0 z-30 px-3 pointer-events-none">
      <div className="max-w-3xl mx-auto pointer-events-auto rounded-2xl border border-slate-800/90 bg-[#121620]/95 backdrop-blur-md shadow-2xl shadow-black/60 overflow-hidden">
        {active && (
          <div className="h-1 w-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-lime-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isRunning
                  ? 'bg-lime-400/20 text-lime-300 animate-pulse'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight tabular-nums text-white">
                  {active ? formatClock(remainingSeconds) : 'Nghỉ'}
                </span>
                <button
                  type="button"
                  onClick={onToggleAutoStart}
                  title="Tự động đếm ngược khi tích hoàn thành set"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center -my-2.5 cursor-pointer"
                >
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                      autoStart
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-400'
                    }`}
                  >
                    Auto: {autoStart ? 'Bật' : 'Tắt'}
                  </span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                {active ? 'Đang đếm giờ nghỉ giữa set' : 'Chọn nhanh thời gian nghỉ'}
              </p>
            </div>
          </div>

          {active ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAdjust(-15)}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => onAdjust(15)}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={isRunning ? 'Tạm dừng' : 'Tiếp tục'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-lime-400/20 hover:bg-lime-400/30 text-lime-300 cursor-pointer"
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onStartPreset(totalSeconds || 90)}
                aria-label="Đặt lại"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onStop}
                aria-label="Dừng đồng hồ"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              {[60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onStartPreset(sec)}
                  className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-slate-800/90 hover:bg-lime-400/20 hover:text-lime-300 border border-slate-700/70 text-xs font-semibold text-slate-200 transition-colors cursor-pointer tabular-nums"
                >
                  {sec}s
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
