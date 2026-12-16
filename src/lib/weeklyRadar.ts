import type { LoggedExercise, WorkoutSession } from '../types/workout';
import { getMuscleCategory } from './exerciseLibrary';

export interface MuscleRadarItem {
  category: string;
  shortLabel: string;
  weeklySets: number;
  targetSets: number;
  daysSinceLast: number | null;
  status: 'done' | 'active' | 'due';
}

const RADAR_CONFIG: Array<{
  category: string;
  shortLabel: string;
  targetSets: number;
}> = [
  { category: 'Ngực', shortLabel: 'Ngực', targetSets: 12 },
  { category: 'Lưng / Xô', shortLabel: 'Lưng', targetSets: 12 },
  { category: 'Vai', shortLabel: 'Vai', targetSets: 10 },
  { category: 'Tay trước', shortLabel: 'Tay trước', targetSets: 8 },
  { category: 'Tay sau', shortLabel: 'Tay sau', targetSets: 8 },
  { category: 'Chân / Mông', shortLabel: 'Chân', targetSets: 12 },
  { category: 'Bụng / Core', shortLabel: 'Bụng', targetSets: 6 },
];

function parseLocalISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

function toLocalISO(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekRangeISO(referenceDateISO: string): {
  startISO: string;
  endISO: string;
} {
  const ref = parseLocalISO(referenceDateISO);
  const day = ref.getDay(); // 0=Sun, 1=Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + diffToMon);
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6
  );
  return {
    startISO: toLocalISO(monday),
    endISO: toLocalISO(sunday),
  };
}

function diffDaysLocal(earlierISO: string, laterISO: string): number {
  const a = parseLocalISO(earlierISO).getTime();
  const b = parseLocalISO(laterISO).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function getWeeklyMuscleRadar(
  sessions: WorkoutSession[],
  referenceDateISO: string,
  draftExercises: LoggedExercise[] = [],
  excludeSessionId?: string
): MuscleRadarItem[] {
  const { startISO, endISO } = getWeekRangeISO(referenceDateISO);

  const weeklySetsByCat = new Map<string, number>();
  const latestDateByCat = new Map<string, string>();

  const accumulateExercises = (
    exercises: LoggedExercise[],
    dateISO: string,
    inThisWeek: boolean
  ) => {
    for (const ex of exercises) {
      const cat = getMuscleCategory(ex.muscleGroup);
      const completedWorking = ex.sets.filter(
        (s) => s.completed && s.type === 'working'
      ).length;

      if (completedWorking === 0) continue;

      if (inThisWeek) {
        weeklySetsByCat.set(cat, (weeklySetsByCat.get(cat) ?? 0) + completedWorking);
      }

      if (dateISO <= referenceDateISO) {
        const prev = latestDateByCat.get(cat);
        if (!prev || dateISO > prev) {
          latestDateByCat.set(cat, dateISO);
        }
      }
    }
  };

  for (const s of sessions) {
    if (s.id === excludeSessionId) continue;
    const inWeek = s.workoutDate >= startISO && s.workoutDate <= endISO;
    accumulateExercises(s.exercises, s.workoutDate, inWeek);
  }

  // Include live draft sets checked off today
  if (draftExercises.length > 0) {
    const draftInWeek = referenceDateISO >= startISO && referenceDateISO <= endISO;
    accumulateExercises(draftExercises, referenceDateISO, draftInWeek);
  }

  return RADAR_CONFIG.map((cfg) => {
    const weeklySets = weeklySetsByCat.get(cfg.category) ?? 0;
    const latestISO = latestDateByCat.get(cfg.category) ?? null;
    const daysSinceLast = latestISO ? diffDaysLocal(latestISO, referenceDateISO) : null;

    let status: MuscleRadarItem['status'] = 'active';
    if (weeklySets >= cfg.targetSets) {
      status = 'done';
    } else if (weeklySets === 0 || (daysSinceLast !== null && daysSinceLast >= 5)) {
      status = 'due';
    }

    return {
      category: cfg.category,
      shortLabel: cfg.shortLabel,
      weeklySets,
      targetSets: cfg.targetSets,
      daysSinceLast,
      status,
    };
  });
}
