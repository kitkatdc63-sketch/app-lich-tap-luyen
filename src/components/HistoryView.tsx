import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Edit3,
  List,
  Trash2,
} from 'lucide-react';
import { formatFullDate, parseNum } from '../lib/progression';
import { FORM_TAGS, type WorkoutSession } from '../types/workout';

interface HistoryViewProps {
  sessions: WorkoutSession[];
  onEditSession: (session: WorkoutSession) => void;
  onDeleteSession: (sessionId: string) => void;
}

export function HistoryView({
  sessions,
  onEditSession,
  onDeleteSession,
}: HistoryViewProps) {
  const [mode, setMode] = useState<'timeline' | 'calendar'>('timeline');
  const [selectedId, setSelectedId] = useState<string | null>(sessions[0]?.id ?? null);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort((a, b) => {
        if (a.workoutDate !== b.workoutDate) return b.workoutDate.localeCompare(a.workoutDate);
        return b.updatedAt.localeCompare(a.updatedAt);
      }),
    [sessions]
  );

  const selectedSession = useMemo(
    () => sortedSessions.find((s) => s.id === selectedId) ?? sortedSessions[0] ?? null,
    [sortedSessions, selectedId]
  );

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const s of sortedSessions) {
      const arr = map.get(s.workoutDate) ?? [];
      arr.push(s);
      map.set(s.workoutDate, arr);
    }
    return map;
  }, [sortedSessions]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun
    const offset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1; // Mon start
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ dateISO: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < offset; i++) cells.push({ dateISO: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(month + 1).padStart(2, '0');
      const day = String(d).padStart(2, '0');
      cells.push({ dateISO: `${year}-${m}-${day}`, dayNum: d });
    }
    return cells;
  }, [currentMonth]);

  if (sortedSessions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#121620] p-8 text-center space-y-2">
        <Dumbbell className="w-10 h-10 text-slate-600 mx-auto" />
        <h3 className="text-base font-bold text-white">Chưa có lịch sử tập luyện</h3>
        <p className="text-sm text-slate-400">
          Hãy hoàn thành và lưu buổi tập đầu tiên ở tab Tập luyện để bắt đầu theo dõi tiến trình.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-48 md:pb-28">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#121620] p-3">
        <div>
          <h2 className="text-base font-bold text-white">Lịch sử tập luyện</h2>
          <p className="text-xs text-slate-400">
            Tổng cộng {sortedSessions.length} buổi đã lưu
          </p>
        </div>
        <div className="flex rounded-xl bg-[#0D111A] p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setMode('timeline')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              mode === 'timeline'
                ? 'bg-lime-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Danh sách</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('calendar')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              mode === 'calendar'
                ? 'bg-lime-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Lịch tháng</span>
          </button>
        </div>
      </div>

      {/* Calendar View */}
      {mode === 'calendar' && (
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setCurrentMonth(
                  (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
                )
              }
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-white">
              Tháng {currentMonth.getMonth() + 1} / {currentMonth.getFullYear()}
            </span>
            <button
              type="button"
              onClick={() =>
                setCurrentMonth(
                  (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
                )
              }
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell.dateISO || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-12" />;
              }
              const daySessions = sessionsByDate.get(cell.dateISO) ?? [];
              const hasWorkout = daySessions.length > 0;
              const isSelected =
                selectedSession && selectedSession.workoutDate === cell.dateISO;

              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  disabled={!hasWorkout}
                  onClick={() => {
                    if (daySessions[0]) setSelectedId(daySessions[0].id);
                  }}
                  className={`h-12 rounded-xl border flex flex-col items-center justify-center text-xs transition-all ${
                    hasWorkout
                      ? isSelected
                        ? 'bg-lime-400 text-slate-950 border-lime-300 font-bold cursor-pointer'
                        : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 font-semibold hover:bg-emerald-500/25 cursor-pointer'
                      : 'bg-[#0D111A]/60 border-slate-800/60 text-slate-500'
                  }`}
                >
                  <span className="tabular-nums">{cell.dayNum}</span>
                  {hasWorkout && (
                    <span className="text-[9px] truncate max-w-full px-1">
                      {daySessions[0].templateName}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedSession &&
            (sessionsByDate.get(selectedSession.workoutDate)?.length ?? 0) > 1 && (
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                <p className="text-[11px] font-medium text-slate-400">
                  Có {sessionsByDate.get(selectedSession.workoutDate)!.length} buổi tập trong ngày này:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sessionsByDate
                    .get(selectedSession.workoutDate)!
                    .map((ses, i) => {
                      const active = selectedSession.id === ses.id;
                      return (
                        <button
                          key={ses.id}
                          type="button"
                          onClick={() => setSelectedId(ses.id)}
                          className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                            active
                              ? 'bg-lime-400 text-slate-950 border-lime-300'
                              : 'bg-[#0D111A] border-slate-700 text-slate-300 hover:text-white'
                          }`}
                        >
                          Buổi {i + 1}: {ses.templateName}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
        </div>
      )}

      {/* Timeline List */}
      {mode === 'timeline' && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sortedSessions.map((s) => {
            const active = selectedSession?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`shrink-0 rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-lime-400/15 border-lime-400/60 text-white'
                    : 'bg-[#121620] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-lime-400">{s.templateName}</div>
                <div className="text-sm font-semibold tabular-nums">
                  {formatFullDate(s.workoutDate)}
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {s.totalVolume.toLocaleString('vi-VN')} kg
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Session Detail */}
      {selectedSession && (
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-lime-400">
                {selectedSession.templateName}
              </span>
              <h3 className="text-lg font-bold text-white tabular-nums">
                Ngày {formatFullDate(selectedSession.workoutDate)}
              </h3>
              <p className="text-xs text-slate-400 tabular-nums">
                Tổng Volume: {selectedSession.totalVolume.toLocaleString('vi-VN')} kg
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEditSession(selectedSession)}
                className="min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-lime-400" />
                <span>Sửa</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Xóa buổi tập ${selectedSession.templateName} ngày ${formatFullDate(selectedSession.workoutDate)}?`
                    )
                  ) {
                    onDeleteSession(selectedSession.id);
                  }
                }}
                className="min-h-[40px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </div>
          </div>

          {selectedSession.notes && (
            <p className="text-sm text-slate-300 bg-[#0D111A] rounded-xl p-3 border border-slate-800">
              {selectedSession.notes}
            </p>
          )}

          <div className="space-y-3">
            {selectedSession.exercises.map((ex, i) => {
              const completedSets = ex.sets.filter((st) => st.completed);
              if (completedSets.length === 0 && !ex.note && !ex.formTag) return null;

              return (
                <div
                  key={ex.exerciseTemplateId + '-' + i}
                  className="rounded-xl border border-slate-800/80 bg-[#0D111A] p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-white">
                      {ex.name}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({ex.muscleGroup})
                      </span>
                    </div>
                    {ex.formTag && FORM_TAGS[ex.formTag] && (
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${FORM_TAGS[ex.formTag].bgClass} ${FORM_TAGS[ex.formTag].borderClass} ${FORM_TAGS[ex.formTag].textClass}`}
                      >
                        {FORM_TAGS[ex.formTag].emoji} {FORM_TAGS[ex.formTag].shortLabel}
                      </span>
                    )}
                  </div>

                  {completedSets.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {completedSets.map((st, sIdx) => (
                        <span
                          key={st.id}
                          className={`px-2 py-1 rounded-lg text-xs tabular-nums border ${
                            st.type === 'warmup'
                              ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                              : st.type === 'drop'
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                                : 'bg-slate-800/80 border-slate-700 text-slate-200'
                          }`}
                        >
                          #{sIdx + 1}
                          {st.type === 'warmup'
                            ? ' (KĐ)'
                            : st.type === 'drop'
                              ? ' (Drop)'
                              : ''}
                          : {parseNum(st.weight)}kg × {parseNum(st.reps)}
                        </span>
                      ))}
                    </div>
                  )}

                  {ex.note && (
                    <p className="text-xs text-slate-400 italic">Ghi chú: {ex.note}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
