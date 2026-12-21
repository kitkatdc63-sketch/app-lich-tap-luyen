import { useMemo, useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { formatShortDate } from '../lib/progression';
import { getWeeklyRadarSummary } from '../lib/weeklyRadar';
import type { LoggedExercise, WorkoutSession } from '../types/workout';

interface WeeklyRadarStripProps {
  sessions: WorkoutSession[];
  workoutDate: string;
  draftExercises: LoggedExercise[];
  excludeSessionId?: string;
  hasSelectedExercises: boolean;
  onSelectCategory: (category: string) => void;
}

function formatRecoveryLabel(days: number | null): string {
  if (days === null) return 'Chưa tập';
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Hôm qua';
  return `${days} ngày trước`;
}

export function WeeklyRadarStrip({
  sessions,
  workoutDate,
  draftExercises,
  excludeSessionId,
  hasSelectedExercises,
  onSelectCategory,
}: WeeklyRadarStripProps) {
  const [expanded, setExpanded] = useState<boolean>(!hasSelectedExercises);

  const summary = useMemo(
    () =>
      getWeeklyRadarSummary(
        sessions,
        workoutDate,
        draftExercises,
        excludeSessionId
      ),
    [sessions, workoutDate, draftExercises, excludeSessionId]
  );

  const {
    startISO,
    endISO,
    items,
    totalWeeklySets,
    totalWeeklyExercises,
    totalWeeklySessions,
  } = summary;

  return (
    <section className="rounded-2xl border border-slate-800/80 bg-[#121620] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-lime-400/15 text-lime-300 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h2 className="text-xs sm:text-sm font-bold text-white truncate">
                Radar tuần này (T2 {formatShortDate(startISO)} – CN {formatShortDate(endISO)})
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-lime-300 text-[11px] font-bold tabular-nums shrink-0">
                {totalWeeklySessions} buổi • {totalWeeklyExercises} bài • {totalWeeklySets} sets
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Chạm vào nhóm cơ để chọn nhanh bài còn thiếu
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? 'Thu gọn Radar tuần' : 'Mở rộng Radar tuần'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1A2030] border border-slate-800 text-slate-300 hover:text-white cursor-pointer shrink-0"
        >
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
          {items.map((item) => {
            const pct = Math.min(
              100,
              Math.round((item.weeklySets / Math.max(1, item.targetSets)) * 100)
            );
            const cardStyle =
              item.status === 'done'
                ? 'bg-emerald-500/10 border-emerald-500/40 hover:border-emerald-400'
                : item.status === 'due'
                  ? 'bg-amber-500/10 border-amber-500/30 hover:border-amber-400'
                  : 'bg-[#0D111A] border-slate-800 hover:border-lime-400/50';

            const barColor =
              item.status === 'done'
                ? 'bg-emerald-400'
                : item.status === 'due'
                  ? 'bg-amber-400'
                  : 'bg-lime-400';

            const countColor =
              item.status === 'done'
                ? 'text-emerald-300'
                : item.status === 'due'
                  ? 'text-amber-300'
                  : 'text-lime-300';

            return (
              <button
                key={item.category}
                type="button"
                onClick={() => onSelectCategory(item.category)}
                className={`min-h-[44px] rounded-xl border p-2.5 text-left space-y-1.5 transition-colors cursor-pointer ${cardStyle}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-white truncate">
                    {item.shortLabel}
                  </span>
                  <span className={`text-xs font-bold tabular-nums ${countColor}`}>
                    {item.weeklySets}/{item.targetSets}
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="text-[10px] text-slate-400 truncate">
                  {item.weeklyExercises > 0 ? `${item.weeklyExercises} bài • ` : ''}
                  {formatRecoveryLabel(item.daysSinceLast)}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
