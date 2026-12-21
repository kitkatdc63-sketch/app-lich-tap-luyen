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
import { Beef, Calendar, Scale } from 'lucide-react';
import { formatShortDate, getTodayISO, parseNum } from '../lib/progression';
import { generateUuid } from '../lib/syncEngine';
import type { DailyMetric, UserSettings } from '../types/workout';

interface NutritionViewProps {
  metrics: DailyMetric[];
  settings: UserSettings;
  onUpsertMetric: (metric: DailyMetric) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

export function NutritionView({
  metrics,
  settings,
  onUpsertMetric,
  onUpdateSettings,
}: NutritionViewProps) {
  const [dateISO, setDateISO] = useState<string>(getTodayISO());
  const [customProtein, setCustomProtein] = useState<string>('');

  const currentMetric = useMemo<DailyMetric>(() => {
    const found = metrics.find((m) => m.metricDate === dateISO);
    if (found) return found;
    return {
      id: generateUuid(),
      metricDate: dateISO,
      proteinG: 0,
      bodyWeightKg: settings.bodyWeightKg,
      notes: '',
      updatedAt: new Date().toISOString(),
    };
  }, [metrics, dateISO, settings.bodyWeightKg]);

  const [weightInput, setWeightInput] = useState<string>(
    currentMetric.bodyWeightKg !== null ? String(currentMetric.bodyWeightKg) : ''
  );

  useEffect(() => {
    setWeightInput(
      currentMetric.bodyWeightKg !== null
        ? String(currentMetric.bodyWeightKg)
        : String(settings.bodyWeightKg)
    );
  }, [dateISO, currentMetric.bodyWeightKg, settings.bodyWeightKg]);

  // Sync weightInput when switching dates
  const handleDateChange = (nextDate: string) => {
    setDateISO(nextDate);
    const found = metrics.find((m) => m.metricDate === nextDate);
    setWeightInput(
      found && found.bodyWeightKg !== null
        ? String(found.bodyWeightKg)
        : String(settings.bodyWeightKg)
    );
  };

  const addProtein = (delta: number) => {
    const nextProtein = Math.max(0, Math.round((currentMetric.proteinG + delta) * 10) / 10);
    onUpsertMetric({
      ...currentMetric,
      proteinG: nextProtein,
      updatedAt: new Date().toISOString(),
    });
  };

  const saveBodyWeight = () => {
    const w = parseNum(weightInput);
    if (w <= 0) return;
    const now = new Date().toISOString();
    onUpsertMetric({
      ...currentMetric,
      bodyWeightKg: w,
      updatedAt: now,
    });
    const newMin = Math.round(w * settings.proteinRatioMin);
    const newMax = Math.round(w * settings.proteinRatioMax);
    onUpdateSettings({
      bodyWeightKg: w,
      proteinMinG: newMin,
      proteinMaxG: newMax,
    });
  };

  const pct = Math.min(
    100,
    Math.round((currentMetric.proteinG / Math.max(1, settings.proteinMaxG)) * 100)
  );
  const inTargetZone =
    currentMetric.proteinG >= settings.proteinMinG &&
    currentMetric.proteinG <= settings.proteinMaxG;
  const aboveMin = currentMetric.proteinG >= settings.proteinMinG;

  const chartData = useMemo(
    () =>
      [...metrics]
        .sort((a, b) => a.metricDate.localeCompare(b.metricDate))
        .slice(-14)
        .map((m) => ({
          label: formatShortDate(m.metricDate),
          protein: m.proteinG,
          weight: m.bodyWeightKg,
        })),
    [metrics]
  );

  return (
    <div className="space-y-4 pb-48 md:pb-28">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">Dinh dưỡng & Cân nặng</h2>
          <p className="text-xs text-slate-400">
            Mục tiêu từ giáo án: {settings.proteinRatioMin.toFixed(1)}g –{' '}
            {settings.proteinRatioMax.toFixed(1)}g/kg/ngày
          </p>
        </div>
        <label className="flex items-center gap-1.5 rounded-xl bg-[#1A2030] border border-slate-700 px-3 min-h-[40px] text-sm text-slate-200">
          <Calendar className="w-4 h-4 text-lime-400" />
          <input
            type="date"
            value={dateISO}
            onChange={(e) => handleDateChange(e.target.value)}
            className="bg-transparent text-sm text-white focus:outline-none tabular-nums"
          />
        </label>
      </div>

      {/* Protein Tracker */}
      <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-lime-400/15 text-lime-300 flex items-center justify-center">
              <Beef className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Lượng Protein hôm nay</h3>
              <p className="text-xs text-slate-400 tabular-nums">
                Mục tiêu: {settings.proteinMinG}g – {settings.proteinMaxG}g
              </p>
            </div>
          </div>

          <div className="text-right">
            <span
              className={`text-2xl font-extrabold tabular-nums ${
                aboveMin ? 'text-emerald-400' : 'text-white'
              }`}
            >
              {currentMetric.proteinG}g
            </span>
            {inTargetZone && (
              <p className="text-[11px] font-semibold text-emerald-400">
                Đạt vùng tối ưu!
              </p>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="h-3 w-full rounded-full bg-[#0D111A] border border-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                aboveMin
                  ? 'bg-gradient-to-r from-lime-400 to-emerald-400'
                  : 'bg-gradient-to-r from-amber-400 to-lime-400'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
            <span>0g</span>
            <span>Tối thiểu: {settings.proteinMinG}g</span>
            <span>Trần: {settings.proteinMaxG}g</span>
          </div>
        </div>

        {/* Quick Add Buttons */}
        <div className="grid grid-cols-5 gap-2">
          {[-10, 10, 25, 30, 50].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => addProtein(val)}
              className={`min-h-[42px] rounded-xl border text-xs font-bold tabular-nums cursor-pointer ${
                val < 0
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
                  : 'bg-[#1A2030] border-slate-700 text-lime-300 hover:bg-lime-400/15 hover:border-lime-400/50'
              }`}
            >
              {val > 0 ? `+${val}g` : `${val}g`}
            </button>
          ))}
        </div>

        {/* Custom Protein Add */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = parseNum(customProtein);
            if (val !== 0) {
              addProtein(val);
              setCustomProtein('');
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            inputMode="decimal"
            value={customProtein}
            onChange={(e) => setCustomProtein(e.target.value)}
            placeholder="Nhập số gram protein muốn cộng thêm..."
            className="flex-1 min-h-[42px] rounded-xl bg-[#0D111A] border border-slate-800 px-3 text-sm text-white focus:border-lime-400 focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[42px] px-4 rounded-xl bg-lime-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Cộng
          </button>
        </form>
      </div>

      {/* Body Weight Card */}
      <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Cân nặng cơ thể</h3>
            <p className="text-xs text-slate-400">
              Cập nhật cân nặng sẽ tự tính lại mục tiêu Protein ({settings.proteinRatioMin.toFixed(1)}–{settings.proteinRatioMax.toFixed(1)}g/kg)
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            inputMode="decimal"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="Ví dụ: 75"
            className="flex-1 min-h-[44px] rounded-xl bg-[#0D111A] border border-slate-800 px-3 text-base font-bold text-white tabular-nums focus:border-sky-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={saveBodyWeight}
            className="min-h-[44px] px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Lưu kg
          </button>
        </div>
      </div>

      {/* Trend Chart */}
      {chartData.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-2">
          <h3 className="text-sm font-bold text-white">Xu hướng 14 ngày gần nhất</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis yAxisId="left" stroke="#a3e635" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#38bdf8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D111A',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="protein"
                  name="Protein (g)"
                  stroke="#a3e635"
                  strokeWidth={2}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="weight"
                  name="Cân nặng (kg)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
