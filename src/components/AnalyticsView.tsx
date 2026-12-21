import { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Award, TrendingUp } from 'lucide-react';
import {
  calculateExerciseVolume,
  estimate1RM,
  formatFullDate,
  formatShortDate,
  parseNum,
} from '../lib/progression';
import {
  FORM_TAGS,
  type FormTag,
  type WorkoutSession,
  type WorkoutTemplate,
} from '../types/workout';

interface AnalyticsViewProps {
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
}

type TimeRange = '1m' | '3m' | '6m' | 'all';

interface ChartPoint {
  sessionId: string;
  dateISO: string;
  label: string;
  maxWeight: number;
  heaviestReps: number;
  totalReps: number;
  est1RM: number;
  volume: number;
  formTag: FormTag | null;
  note: string;
}

export function AnalyticsView({ templates, sessions }: AnalyticsViewProps) {
  const exerciseNames = useMemo(() => {
    const set = new Set<string>();
    for (const t of templates) {
      for (const ex of t.exercises) set.add(ex.name);
    }
    for (const s of sessions) {
      for (const ex of s.exercises) set.add(ex.name);
    }
    return Array.from(set);
  }, [templates, sessions]);

  const [selectedExercise, setSelectedExercise] = useState<string>(
    exerciseNames[0] || ''
  );
  const [range, setRange] = useState<TimeRange>('3m');
  const [repsMode, setRepsMode] = useState<'heaviest' | 'total'>('heaviest');

  useEffect(() => {
    if (exerciseNames.length > 0 && !exerciseNames.includes(selectedExercise)) {
      setSelectedExercise(exerciseNames[0]);
    }
  }, [exerciseNames, selectedExercise]);

  const dataPoints = useMemo<ChartPoint[]>(() => {
    if (!selectedExercise) return [];
    const targetLower = selectedExercise.trim().toLowerCase();

    const now = new Date();
    const cutoff = new Date(now);
    if (range === '1m') cutoff.setMonth(cutoff.getMonth() - 1);
    else if (range === '3m') cutoff.setMonth(cutoff.getMonth() - 3);
    else if (range === '6m') cutoff.setMonth(cutoff.getMonth() - 6);
    const pad = (n: number) => String(n).padStart(2, '0');
    const cutoffISO =
      range === 'all'
        ? '0000-00-00'
        : `${cutoff.getFullYear()}-${pad(cutoff.getMonth() + 1)}-${pad(cutoff.getDate())}`;

    const sorted = [...sessions]
      .filter((s) => s.workoutDate >= cutoffISO)
      .sort((a, b) => a.workoutDate.localeCompare(b.workoutDate));

    const points: ChartPoint[] = [];

    for (const s of sorted) {
      const matches = s.exercises.filter(
        (ex) => ex.name.trim().toLowerCase() === targetLower
      );
      if (matches.length === 0) continue;

      const completed = matches.flatMap((m) =>
        m.sets.filter((st) => st.completed)
      );
      if (completed.length === 0) continue;

      let maxWeight = 0;
      let heaviestReps = 0;
      let totalReps = 0;
      let best1RM = 0;

      for (const st of completed) {
        const w = parseNum(st.weight);
        const r = parseNum(st.reps);
        totalReps += r;
        if (w > maxWeight || (w === maxWeight && r > heaviestReps)) {
          maxWeight = w;
          heaviestReps = r;
        }
        const rm = estimate1RM(w, r);
        if (rm > best1RM) best1RM = rm;
      }

      const lastFormTag =
        [...matches].reverse().find((m) => m.formTag)?.formTag ?? null;
      const combinedNote = matches
        .map((m) => m.note.trim())
        .filter(Boolean)
        .join(' | ');

      points.push({
        sessionId: s.id,
        dateISO: s.workoutDate,
        label: formatShortDate(s.workoutDate),
        maxWeight,
        heaviestReps,
        totalReps,
        est1RM: best1RM,
        volume: Math.round(calculateExerciseVolume(completed) * 10) / 10,
        formTag: lastFormTag,
        note: combinedNote,
      });
    }

    return points;
  }, [sessions, selectedExercise, range]);

  const summary = useMemo(() => {
    let prWeight = 0;
    let pr1RM = 0;
    let maxVolume = 0;
    for (const p of dataPoints) {
      if (p.maxWeight > prWeight) prWeight = p.maxWeight;
      if (p.est1RM > pr1RM) pr1RM = p.est1RM;
      if (p.volume > maxVolume) maxVolume = p.volume;
    }
    return {
      prWeight,
      pr1RM,
      maxVolume,
      count: dataPoints.length,
    };
  }, [dataPoints]);

  return (
    <div className="space-y-4 pb-48 md:pb-28">
      {/* Filter Header */}
      <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-lime-400" />
              <span>Biểu đồ tăng tiến</span>
            </h2>
            <p className="text-xs text-slate-400">
              Điểm chấm được tô màu theo Form Tag của từng buổi tập
            </p>
          </div>

          <div className="flex gap-1 rounded-xl bg-[#0D111A] p-1 border border-slate-800">
            {(
              [
                ['1m', '1T'],
                ['3m', '3T'],
                ['6m', '6T'],
                ['all', 'Tất cả'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRange(k)}
                className={`min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  range === k
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-[1fr_auto] gap-2">
          <select
            value={selectedExercise}
            onChange={(e) => setSelectedExercise(e.target.value)}
            className="min-h-[44px] w-full rounded-xl bg-[#0D111A] border border-slate-700 px-3 text-sm font-semibold text-white focus:border-lime-400 focus:outline-none"
          >
            {exerciseNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl bg-[#0D111A] p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setRepsMode('heaviest')}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                repsMode === 'heaviest'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400'
              }`}
            >
              Reps set nặng nhất
            </button>
            <button
              type="button"
              onClick={() => setRepsMode('total')}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                repsMode === 'total'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400'
              }`}
            >
              Tổng Reps
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Mức tạ cao nhất
          </p>
          <p className="text-xl font-bold text-lime-400 tabular-nums mt-0.5">
            {summary.prWeight} kg
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            1RM ước tính
          </p>
          <p className="text-xl font-bold text-emerald-400 tabular-nums mt-0.5">
            {summary.pr1RM} kg
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Volume tối đa
          </p>
          <p className="text-xl font-bold text-sky-400 tabular-nums mt-0.5">
            {summary.maxVolume.toLocaleString('vi-VN')} kg
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-3">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Số buổi ghi nhận
          </p>
          <p className="text-xl font-bold text-white tabular-nums mt-0.5">
            {summary.count}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-3">
        {dataPoints.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Activity className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400">
              Chưa có dữ liệu cho bài tập này trong khoảng thời gian đã chọn.
            </p>
          </div>
        ) : (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dataPoints} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#a3e635" fontSize={12} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#38bdf8"
                    fontSize={12}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload[0]) return null;
                      const pt = payload[0].payload as ChartPoint;
                      const tagMeta =
                        pt.formTag && FORM_TAGS[pt.formTag]
                          ? FORM_TAGS[pt.formTag]
                          : null;
                      return (
                        <div className="rounded-xl border border-slate-700 bg-[#0D111A]/95 p-3 text-xs space-y-1 shadow-xl">
                          <p className="font-bold text-white">
                            {formatFullDate(pt.dateISO)}
                          </p>
                          <p className="text-lime-300 tabular-nums">
                            Mức tạ cao nhất: <b>{pt.maxWeight} kg</b>
                          </p>
                          <p className="text-sky-300 tabular-nums">
                            Reps (nặng nhất / tổng): <b>{pt.heaviestReps}</b> /{' '}
                            <b>{pt.totalReps}</b>
                          </p>
                          <p className="text-emerald-300 tabular-nums">
                            1RM: <b>{pt.est1RM} kg</b> • Volume:{' '}
                            <b>{pt.volume.toLocaleString('vi-VN')} kg</b>
                          </p>
                          {tagMeta && (
                            <p className={tagMeta.textClass}>
                              {tagMeta.emoji} {tagMeta.label}
                            </p>
                          )}
                          {pt.note && (
                            <p className="text-slate-400 italic max-w-[220px]">
                              "{pt.note}"
                            </p>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="maxWeight"
                    name="Mức tạ cao nhất (kg)"
                    stroke="#a3e635"
                    strokeWidth={2.5}
                    dot={(props) => {
                      const { cx, cy, payload } = props as {
                        cx?: number;
                        cy?: number;
                        payload?: ChartPoint;
                      };
                      if (cx === undefined || cy === undefined || !payload) {
                        return <g />;
                      }
                      const fill =
                        payload.formTag && FORM_TAGS[payload.formTag]
                          ? FORM_TAGS[payload.formTag].color
                          : '#94a3b8';
                      return (
                        <circle
                          key={`dot-${payload.sessionId}-${payload.dateISO}`}
                          cx={cx}
                          cy={cy}
                          r={6}
                          fill={fill}
                          stroke="#090B10"
                          strokeWidth={2}
                        />
                      );
                    }}
                    activeDot={{ r: 8 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey={repsMode === 'heaviest' ? 'heaviestReps' : 'totalReps'}
                    name={repsMode === 'heaviest' ? 'Reps set nặng nhất' : 'Tổng Reps'}
                    stroke="#38bdf8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: '#38bdf8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Form Tag Legend */}
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
              {(Object.keys(FORM_TAGS) as FormTag[]).map((k) => (
                <span key={k} className="flex items-center gap-1">
                  <span>{FORM_TAGS[k].emoji}</span>
                  <span>{FORM_TAGS[k].shortLabel}</span>
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Form Tags & Notes Chronological List */}
      {dataPoints.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-2.5">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Nhật ký kỹ thuật theo thời gian</span>
          </h3>
          <div className="space-y-2">
            {[...dataPoints].reverse().map((pt) => {
              const meta =
                pt.formTag && FORM_TAGS[pt.formTag]
                  ? FORM_TAGS[pt.formTag]
                  : null;
              return (
                <div
                  key={`${pt.sessionId}-${pt.dateISO}`}
                  className="rounded-xl border border-slate-800 bg-[#0D111A] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-white tabular-nums">
                      {formatFullDate(pt.dateISO)} — {pt.maxWeight}kg ×{' '}
                      {pt.heaviestReps} reps{' '}
                      <span className="text-slate-400 font-normal">
                        (1RM ~ {pt.est1RM}kg)
                      </span>
                    </div>
                    {pt.note && (
                      <p className="text-slate-400 italic">Ghi chú: {pt.note}</p>
                    )}
                  </div>
                  {meta && (
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                    >
                      {meta.emoji} {meta.shortLabel}
                    </span>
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
