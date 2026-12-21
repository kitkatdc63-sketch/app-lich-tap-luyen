import type {
  ExerciseTemplate,
  LoggedExercise,
  WorkoutTemplate,
} from '../types/workout';

export const MUSCLE_CATEGORIES = [
  'Tất cả',
  'Ngực',
  'Lưng / Xô',
  'Vai',
  'Tay trước',
  'Tay sau',
  'Chân / Mông',
  'Bụng / Core',
  'Khác',
] as const;

export function getMuscleCategory(muscleGroup: string): string {
  const lower = muscleGroup.toLowerCase();
  if (lower.includes('ngực') || lower.includes('chest') || lower.includes('pec')) {
    return 'Ngực';
  }
  if (
    lower.includes('lưng') ||
    lower.includes('xô') ||
    lower.includes('lat') ||
    lower.includes('back') ||
    lower.includes('row') ||
    lower.includes('pull') ||
    lower.includes('toàn thân sau')
  ) {
    return 'Lưng / Xô';
  }
  if (lower.includes('vai') || lower.includes('shoulder') || lower.includes('delt')) {
    return 'Vai';
  }
  if (lower.includes('tay trước') || lower.includes('bicep')) {
    return 'Tay trước';
  }
  if (lower.includes('tay sau') || lower.includes('tricep')) {
    return 'Tay sau';
  }
  if (
    lower.includes('đùi') ||
    lower.includes('chân') ||
    lower.includes('mông') ||
    lower.includes('bắp chuối') ||
    lower.includes('leg') ||
    lower.includes('quad') ||
    lower.includes('hamstring') ||
    lower.includes('glute') ||
    lower.includes('calf')
  ) {
    return 'Chân / Mông';
  }
  if (
    lower.includes('bụng') ||
    lower.includes('core') ||
    /\babs?\b/.test(lower)
  ) {
    return 'Bụng / Core';
  }
  return 'Khác';
}

function shortCategoryLabel(cat: string): string {
  if (cat === 'Lưng / Xô') return 'Lưng';
  if (cat === 'Chân / Mông') return 'Chân';
  if (cat === 'Bụng / Core') return 'Bụng';
  return cat;
}

export function deriveSessionName(exercises: LoggedExercise[]): string {
  if (exercises.length === 0) return 'Buổi tập hôm nay';
  const uniqueLabels: string[] = [];
  for (const ex of exercises) {
    const cat = shortCategoryLabel(getMuscleCategory(ex.muscleGroup));
    if (cat !== 'Khác' && !uniqueLabels.includes(cat)) {
      uniqueLabels.push(cat);
    }
  }
  if (uniqueLabels.length === 0) return 'Buổi tập tự do';
  if (uniqueLabels.length <= 3) return uniqueLabels.join(' + ');
  return `${uniqueLabels.slice(0, 3).join(' + ')} + ...`;
}

export function getUniqueExerciseCatalog(
  templates: WorkoutTemplate[]
): ExerciseTemplate[] {
  const map = new Map<string, ExerciseTemplate>();

  for (const tpl of templates) {
    for (const ex of tpl.exercises) {
      const key = ex.name.trim().toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...ex });
      } else {
        // Merge richest notes, muscle details, and images if duplicate appears across templates
        map.set(key, {
          ...existing,
          primaryMuscles:
            existing.primaryMuscles && existing.primaryMuscles.length > 0
              ? existing.primaryMuscles
              : ex.primaryMuscles,
          secondaryMuscles:
            existing.secondaryMuscles && existing.secondaryMuscles.length > 0
              ? existing.secondaryMuscles
              : ex.secondaryMuscles,
          guideImage: existing.guideImage || ex.guideImage,
          personalNotes: existing.personalNotes || ex.personalNotes,
          defaultNote: existing.defaultNote || ex.defaultNote,
          images:
            existing.images && existing.images.length > 0
              ? existing.images
              : ex.images,
        });
      }
    }
  }

  return Array.from(map.values());
}
