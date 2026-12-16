import type {
  ExerciseTemplate,
  FormTag,
  LoggedExercise,
  WorkoutSession,
  WorkoutSet,
} from '../types/workout';

export function parseNum(val: string | number | undefined | null): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (!val) return 0;
  const normalized = String(val).trim().replace(',', '.');
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function calculateExerciseVolume(sets: WorkoutSet[]): number {
  return sets.reduce((acc, s) => {
    if (!s.completed) return acc;
    const w = parseNum(s.weight);
    const r = parseNum(s.reps);
    return acc + w * r;
  }, 0);
}

export function calculateSessionVolume(exercises: LoggedExercise[]): number {
  const total = exercises.reduce((acc, ex) => acc + calculateExerciseVolume(ex.sets), 0);
  return Math.round(total * 10) / 10;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function formatFullDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function daysBetween(earlierISO: string, laterISO: string): number {
  const a = new Date(`${earlierISO}T00:00:00`).getTime();
  const b = new Date(`${laterISO}T00:00:00`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export interface ExerciseHistoryReference {
  workoutDate: string;
  within7Days: boolean;
  logged: LoggedExercise;
}

export function getLatestExerciseReference(
  sessions: WorkoutSession[],
  exerciseName: string,
  currentDate: string,
  excludeSessionId?: string
): ExerciseHistoryReference | null {
  const normalizedTarget = exerciseName.trim().toLowerCase();
  const candidates = sessions
    .filter((s) => s.id !== excludeSessionId && s.workoutDate <= currentDate)
    .sort((a, b) => {
      if (a.workoutDate !== b.workoutDate) return b.workoutDate.localeCompare(a.workoutDate);
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  for (const session of candidates) {
    const match = session.exercises.find(
      (ex) =>
        ex.name.trim().toLowerCase() === normalizedTarget &&
        ex.sets.some((st) => st.completed && (parseNum(st.weight) > 0 || parseNum(st.reps) > 0))
    );
    if (match) {
      const diff = daysBetween(session.workoutDate, currentDate);
      return {
        workoutDate: session.workoutDate,
        within7Days: diff >= 0 && diff <= 7,
        logged: match,
      };
    }
  }
  return null;
}

export interface ProgressionSuggestion {
  shouldIncrease: boolean;
  message: string;
  minReps: number;
  maxReps: number;
}

export function getDoubleProgressionSuggestion(
  sessions: WorkoutSession[],
  template: ExerciseTemplate,
  currentDate: string,
  excludeSessionId?: string
): ProgressionSuggestion | null {
  if (!template.maxReps || !template.minReps) return null;

  const ref = getLatestExerciseReference(sessions, template.name, currentDate, excludeSessionId);
  if (!ref) return null;

  const workingSets = ref.logged.sets.filter((s) => s.completed && s.type === 'working');
  if (workingSets.length === 0) return null;

  const allHitCeiling = workingSets.every((s) => parseNum(s.reps) >= template.maxReps!);
  const goodTechnique: FormTag | null = ref.logged.formTag;
  const techOk = goodTechnique === 'good' || goodTechnique === 'tempo';

  if (allHitCeiling && techOk) {
    const prefix = ref.within7Days
      ? 'Tuần trước'
      : `Lần gần nhất (${formatShortDate(ref.workoutDate)})`;
    return {
      shouldIncrease: true,
      minReps: template.minReps,
      maxReps: template.maxReps,
      message: `${prefix} đã chạm trần ${template.maxReps} reps với kỹ thuật tốt! Hôm nay hãy thử tăng +1.25kg hoặc +2.5kg và tập lại từ ${template.minReps} reps.`,
    };
  }

  return null;
}

export function parseTargetRepsRange(targetReps: string): {
  minReps: number | null;
  maxReps: number | null;
} {
  const nums = targetReps.match(/\d+/g);
  if (!nums || nums.length === 0) return { minReps: null, maxReps: null };
  if (nums.length === 1) {
    const n = Number.parseInt(nums[0], 10);
    return { minReps: n, maxReps: n };
  }
  return {
    minReps: Number.parseInt(nums[0], 10),
    maxReps: Number.parseInt(nums[1], 10),
  };
}
