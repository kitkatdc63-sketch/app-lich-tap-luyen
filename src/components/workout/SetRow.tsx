import { Check, Trash2 } from 'lucide-react';
import type { SetType, WorkoutSet } from '../../types/workout';

export const SET_TYPE_META: Record<
  SetType,
  { label: string; short: string; className: string }
> = {
  working: {
    label: 'Set chính',
    short: 'Chính',
    className: 'bg-slate-800 border-slate-700 text-slate-200',
  },
  warmup: {
    label: 'Khởi động',
    short: 'KĐ',
    className: 'bg-sky-500/15 border-sky-500/40 text-sky-300',
  },
  drop: {
    label: 'Drop set',
    short: 'Drop',
    className: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
  },
};

export function cycleSetType(current: SetType): SetType {
  if (current === 'working') return 'warmup';
  if (current === 'warmup') return 'drop';
  return 'working';
}

interface SetRowProps {
  set: WorkoutSet;
  index: number;
  canDelete: boolean;
  onUpdate: (patch: Partial<WorkoutSet>, triggerTimerIfCompleted?: boolean) => void;
  onRemove: () => void;
}

export function SetRow({
  set,
  index,
  canDelete,
  onUpdate,
  onRemove,
}: SetRowProps) {
  const typeMeta = SET_TYPE_META[set.type];

  return (
    <div
      className={`grid grid-cols-[34px_64px_1fr_1fr_44px_44px] gap-1.5 items-center rounded-xl p-1 transition-colors ${
        set.completed ? 'bg-emerald-500/10' : 'bg-[#171C29]/60'
      }`}
    >
      <span className="text-center text-sm font-bold tabular-nums text-slate-300">
        {index + 1}
      </span>

      <button
        type="button"
        onClick={() => onUpdate({ type: cycleSetType(set.type) })}
        title="Chạm để đổi loại Set (Chính / Khởi động / Drop)"
        className={`min-h-[44px] px-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${typeMeta.className}`}
      >
        {typeMeta.short}
      </button>

      <input
        type="text"
        inputMode="decimal"
        placeholder="kg"
        value={set.weight}
        onChange={(e) => onUpdate({ weight: e.target.value })}
        className="min-h-[44px] w-full rounded-xl bg-[#0D111A] border border-slate-700/80 focus:border-lime-400 px-2.5 text-center text-base font-semibold text-white tabular-nums focus:outline-none"
      />

      <input
        type="text"
        inputMode="numeric"
        placeholder="reps"
        value={set.reps}
        onChange={(e) => onUpdate({ reps: e.target.value })}
        className="min-h-[44px] w-full rounded-xl bg-[#0D111A] border border-slate-700/80 focus:border-lime-400 px-2.5 text-center text-base font-semibold text-white tabular-nums focus:outline-none"
      />

      <button
        type="button"
        onClick={() => onUpdate({ completed: !set.completed }, true)}
        aria-label="Hoàn thành set"
        className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
          set.completed
            ? 'bg-lime-400 border-lime-300 text-slate-950 shadow-md shadow-lime-400/25'
            : 'bg-[#0D111A] border-slate-700 text-slate-400 hover:border-slate-500'
        }`}
      >
        <Check className="w-5 h-5 stroke-[2.5]" />
      </button>

      <button
        type="button"
        onClick={onRemove}
        disabled={!canDelete}
        aria-label="Xóa set"
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
