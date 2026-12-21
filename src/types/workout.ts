export type SetType = 'warmup' | 'working' | 'drop';

export type FormTag = 'good' | 'tempo' | 'cheating' | 'overload';

export interface FormTagMeta {
  id: FormTag;
  label: string;
  shortLabel: string;
  emoji: string;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export interface WorkoutSet {
  id: string;
  type: SetType;
  weight: string;
  reps: string;
  completed: boolean;
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  muscleGroup: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  guideImage?: string;
  difficulty?: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  mechanics?: 'Đa khớp' | 'Cô lập';
  force?: 'Đẩy' | 'Kéo' | 'Tĩnh';
  grip?: string;
  steps?: string[];
  breathingTempo?: string;
  commonMistakes?: string[];
  muscleWikiUrl?: string;
  setupBadges?: string[];
  variants?: string[];
  sets: number;
  targetReps: string;
  minReps: number | null;
  maxReps: number | null;
  defaultNote: string;
  personalNotes?: string;
  images?: string[];
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  subtitle: string;
  sortOrder: number;
  exercises: ExerciseTemplate[];
  updatedAt: string;
}

export interface LoggedExercise {
  instanceId?: string;
  exerciseTemplateId: string;
  name: string;
  muscleGroup: string;
  sets: WorkoutSet[];
  formTag: FormTag | null;
  note: string;
}

export interface WorkoutSession {
  id: string;
  templateId: string;
  templateName: string;
  workoutDate: string; // YYYY-MM-DD
  exercises: LoggedExercise[];
  totalVolume: number;
  notes: string;
  updatedAt: string;
}

export interface DailyMetric {
  id: string;
  metricDate: string; // YYYY-MM-DD
  proteinG: number;
  bodyWeightKg: number | null;
  notes: string;
  updatedAt: string;
}

export interface UserSettings {
  bodyWeightKg: number;
  proteinMinG: number;
  proteinMaxG: number;
  proteinRatioMin: number;
  proteinRatioMax: number;
  autoRestTimer: boolean;
  defaultRestSeconds: number;
  updatedAt: string;
}

export interface AppState {
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  metrics: DailyMetric[];
  settings: UserSettings;
  deletedSessionIds: string[];
  deletedTemplateIds: string[];
}

export const FORM_TAGS: Record<FormTag, FormTagMeta> = {
  good: {
    id: 'good',
    label: 'Form chuẩn / Cảm nhận tốt',
    shortLabel: 'Form chuẩn',
    emoji: '🟢',
    color: '#22c55e',
    bgClass: 'bg-emerald-500/15',
    borderClass: 'border-emerald-500/40',
    textClass: 'text-emerald-300',
  },
  tempo: {
    id: 'tempo',
    label: 'Đúng Tempo (Hạ chậm 2-3s)',
    shortLabel: 'Đúng Tempo',
    emoji: '🟡',
    color: '#eab308',
    bgClass: 'bg-amber-500/15',
    borderClass: 'border-amber-500/40',
    textClass: 'text-amber-300',
  },
  cheating: {
    id: 'cheating',
    label: 'Hơi ăn gian / Lắc người',
    shortLabel: 'Hơi ăn gian',
    emoji: '🟠',
    color: '#f97316',
    bgClass: 'bg-orange-500/15',
    borderClass: 'border-orange-500/40',
    textClass: 'text-orange-300',
  },
  overload: {
    id: 'overload',
    label: 'Quá tải / Cần giữ nguyên tạ',
    shortLabel: 'Quá tải',
    emoji: '🔴',
    color: '#ef4444',
    bgClass: 'bg-rose-500/15',
    borderClass: 'border-rose-500/40',
    textClass: 'text-rose-300',
  },
};
