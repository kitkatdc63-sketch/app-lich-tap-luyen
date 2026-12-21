import { createDefaultTemplates, DEFAULT_SETTINGS } from '../data/defaultTemplates';
import type {
  AppState,
  DailyMetric,
  UserSettings,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/workout';
import { supabase } from './supabase';

const STORAGE_KEY = 'irontrack_state_v1';

export function loadLocalState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        templates: createDefaultTemplates(),
        sessions: [],
        metrics: [],
        settings: { ...DEFAULT_SETTINGS },
        deletedSessionIds: [],
        deletedTemplateIds: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const hasLegacyDefaultTemplates =
      Array.isArray(parsed.templates) &&
      parsed.templates.length > 0 &&
      parsed.templates.every((t) =>
        t.id.startsWith('11111111-1111-4111-8111-11111111110')
      );

    const defaults = createDefaultTemplates();
    const defaultByName = new Map(
      defaults.flatMap((t) => t.exercises.map((ex) => [ex.name.trim().toLowerCase(), ex]))
    );

    const deletedTplIds = new Set(
      Array.isArray(parsed.deletedTemplateIds) ? parsed.deletedTemplateIds : []
    );

    let templatesToUse =
      Array.isArray(parsed.templates) &&
      parsed.templates.length > 0 &&
      !hasLegacyDefaultTemplates
        ? parsed.templates.map((tpl) => {
            const rawExercises = Array.isArray(tpl.exercises) ? tpl.exercises : [];
            const hasDbCurlIncline = rawExercises.some(
              (ex) => ex.name.trim().toLowerCase() === 'dumbbell curl (incline)'
            );
            const deduped = hasDbCurlIncline
              ? rawExercises.filter(
                  (ex) =>
                    ex.id !== 'ex-incline-db-curl' &&
                    ex.name.trim().toLowerCase() !==
                      'incline dumbbell curl (dumbbell)'
                )
              : rawExercises;
            const wasDeduped = deduped.length !== rawExercises.length;
            let wasMigrated = wasDeduped;
            const migratedExercises = deduped.map((ex) => {
              const ref = defaultByName.get(ex.name.trim().toLowerCase());
              if (!ref) return ex;
              const nextGuideImage =
                !ex.guideImage ||
                (ex.guideImage.endsWith('.svg') &&
                  ref.guideImage?.endsWith('.webp'))
                  ? ref.guideImage
                  : ex.guideImage;
              const nextMuscleWikiUrl = (
                ex.muscleWikiUrl || ref.muscleWikiUrl
              )?.replace(
                'https://musclewiki.com/fr-fr/',
                'https://musclewiki.com/en-us/'
              )
                ?.replace(
                  '/exercise/smith-machine-overhead-press',
                  '/exercise/smith-machine-seated-overhead-press'
                )
                .replace(
                  '/exercise/cable-kneeling-crunch',
                  '/exercise/cable-rope-kneeling-crunch'
                );
              const next: typeof ex = {
                ...ex,
                primaryMuscles:
                  ex.primaryMuscles && ex.primaryMuscles.length > 0
                    ? ex.primaryMuscles
                    : ref.primaryMuscles,
                secondaryMuscles:
                  ex.secondaryMuscles && ex.secondaryMuscles.length > 0
                    ? ex.secondaryMuscles
                    : ref.secondaryMuscles,
                guideImage: nextGuideImage,
                difficulty: ex.difficulty || ref.difficulty,
                mechanics: ex.mechanics || ref.mechanics,
                force: ex.force || ref.force,
                grip: ex.grip || ref.grip,
                steps: ex.steps && ex.steps.length > 0 ? ex.steps : ref.steps,
                breathingTempo: ex.breathingTempo || ref.breathingTempo,
                commonMistakes:
                  ex.commonMistakes && ex.commonMistakes.length > 0
                    ? ex.commonMistakes
                    : ref.commonMistakes,
                muscleWikiUrl: nextMuscleWikiUrl,
                setupBadges:
                  ex.setupBadges && ex.setupBadges.length > 0
                    ? ex.setupBadges
                    : ref.setupBadges,
                variants:
                  ex.variants && ex.variants.length > 0
                    ? ex.variants
                    : ref.variants,
                personalNotes: ex.personalNotes ?? ref.personalNotes,
                images:
                  ex.images && ex.images.length > 0 ? ex.images : ref.images,
              };
              if (
                next.primaryMuscles !== ex.primaryMuscles ||
                next.secondaryMuscles !== ex.secondaryMuscles ||
                next.guideImage !== ex.guideImage ||
                next.difficulty !== ex.difficulty ||
                next.mechanics !== ex.mechanics ||
                next.force !== ex.force ||
                next.grip !== ex.grip ||
                next.steps !== ex.steps ||
                next.breathingTempo !== ex.breathingTempo ||
                next.commonMistakes !== ex.commonMistakes ||
                next.muscleWikiUrl !== ex.muscleWikiUrl ||
                next.setupBadges !== ex.setupBadges ||
                next.variants !== ex.variants ||
                next.personalNotes !== ex.personalNotes ||
                next.images !== ex.images
              ) {
                wasMigrated = true;
              }
              return next;
            });
            const needsChanSubtitleUpgrade =
              tpl.id === '22222222-2222-4222-8222-222222222204' &&
              tpl.subtitle === 'Đùi trước - Đùi sau - Cẳng chân';
            const finalSubtitle = needsChanSubtitleUpgrade
              ? 'Đùi trước - Đùi sau - Mông - Cẳng chân'
              : tpl.subtitle;
            return {
              ...tpl,
              subtitle: finalSubtitle,
              updatedAt:
                wasMigrated || needsChanSubtitleUpgrade
                  ? new Date().toISOString()
                  : tpl.updatedAt,
              exercises: migratedExercises,
            };
          })
        : defaults;

    // Auto-append newly introduced default exercises & Core template for existing users
    if (
      Array.isArray(parsed.templates) &&
      parsed.templates.length > 0 &&
      !hasLegacyDefaultTemplates
    ) {
      const additionsByTplId = new Map<string, string[]>([
        ['22222222-2222-4222-8222-222222222202', ['ex-tbar-row-machine']],
        [
          '22222222-2222-4222-8222-222222222203',
          ['ex-overhead-press-smith', 'ex-rear-delt-fly'],
        ],
        ['22222222-2222-4222-8222-222222222204', ['ex-hip-abduction-machine']],
      ]);
      const defaultsByTplId = new Map(defaults.map((t) => [t.id, t]));
      templatesToUse = templatesToUse.map((tpl) => {
        const idsToAdd = additionsByTplId.get(tpl.id);
        const defTpl = defaultsByTplId.get(tpl.id);
        if (!idsToAdd || !defTpl) return tpl;
        const existingNames = new Set(
          tpl.exercises.map((e) => e.name.trim().toLowerCase())
        );
        const existingIds = new Set(tpl.exercises.map((e) => e.id));
        const missing = defTpl.exercises.filter(
          (e) =>
            idsToAdd.includes(e.id) &&
            !existingIds.has(e.id) &&
            !existingNames.has(e.name.trim().toLowerCase())
        );
        return missing.length > 0
          ? {
              ...tpl,
              updatedAt: new Date().toISOString(),
              exercises: [...tpl.exercises, ...missing],
            }
          : tpl;
      });
      const coreTplId = '22222222-2222-4222-8222-222222222205';
      const coreDefault = defaultsByTplId.get(coreTplId);
      if (
        coreDefault &&
        !deletedTplIds.has(coreTplId) &&
        !templatesToUse.some((t) => t.id === coreTplId)
      ) {
        templatesToUse = [...templatesToUse, coreDefault];
      }
    }

    return {
      templates: templatesToUse,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      metrics: Array.isArray(parsed.metrics) ? parsed.metrics : [],
      settings: parsed.settings
        ? { ...DEFAULT_SETTINGS, ...parsed.settings }
        : { ...DEFAULT_SETTINGS },
      deletedSessionIds: Array.isArray(parsed.deletedSessionIds)
        ? parsed.deletedSessionIds
        : [],
      deletedTemplateIds: Array.isArray(parsed.deletedTemplateIds)
        ? parsed.deletedTemplateIds
        : [],
    };
  } catch {
    return {
      templates: createDefaultTemplates(),
      sessions: [],
      metrics: [],
      settings: { ...DEFAULT_SETTINGS },
      deletedSessionIds: [],
      deletedTemplateIds: [],
    };
  }
}

export function saveLocalState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function mergeByUpdatedAt<T extends { id: string; updatedAt: string }>(
  localItems: T[],
  remoteItems: T[],
  deletedIds: Set<string>
): { merged: T[]; toPush: T[] } {
  const localMap = new Map(localItems.map((i) => [i.id, i]));
  const remoteMap = new Map(remoteItems.map((i) => [i.id, i]));
  const allIds = new Set([...localMap.keys(), ...remoteMap.keys()]);

  const merged: T[] = [];
  const toPush: T[] = [];

  for (const id of allIds) {
    if (deletedIds.has(id)) continue;
    const loc = localMap.get(id);
    const rem = remoteMap.get(id);
    if (loc && !rem) {
      merged.push(loc);
      toPush.push(loc);
    } else if (!loc && rem) {
      merged.push(rem);
    } else if (loc && rem) {
      if (loc.updatedAt > rem.updatedAt) {
        merged.push(loc);
        toPush.push(loc);
      } else {
        merged.push(rem);
      }
    }
  }

  return { merged, toPush };
}

export async function syncWithSupabase(
  userId: string,
  localState: AppState
): Promise<AppState> {
  // 1. Delete pending tombstones remotely first
  if (localState.deletedSessionIds.length > 0) {
    const { error } = await supabase
      .from('gym_workout_sessions')
      .delete()
      .in('id', localState.deletedSessionIds)
      .eq('user_id', userId);
    if (error) throw error;
  }
  if (localState.deletedTemplateIds.length > 0) {
    const { error } = await supabase
      .from('gym_templates')
      .delete()
      .in('id', localState.deletedTemplateIds)
      .eq('user_id', userId);
    if (error) throw error;
  }

  // 2. Fetch remote data in parallel
  const [tplRes, sesRes, metRes, setRes] = await Promise.all([
    supabase.from('gym_templates').select('*').eq('user_id', userId),
    supabase.from('gym_workout_sessions').select('*').eq('user_id', userId),
    supabase.from('gym_daily_metrics').select('*').eq('user_id', userId),
    supabase.from('gym_user_settings').select('*').eq('user_id', userId).maybeSingle(),
  ]);

  if (tplRes.error) throw tplRes.error;
  if (sesRes.error) throw sesRes.error;
  if (metRes.error) throw metRes.error;
  if (setRes.error) throw setRes.error;

  const remoteTemplates: WorkoutTemplate[] = (tplRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    subtitle: row.subtitle ?? '',
    sortOrder: row.sort_order ?? 0,
    exercises: row.exercises ?? [],
    updatedAt: row.updated_at,
  }));

  const remoteSessions: WorkoutSession[] = (sesRes.data ?? []).map((row) => ({
    id: row.id,
    templateId: row.template_id ?? '',
    templateName: row.template_name,
    workoutDate: row.workout_date,
    exercises: row.exercises ?? [],
    totalVolume: Number(row.total_volume ?? 0),
    notes: row.notes ?? '',
    updatedAt: row.updated_at,
  }));

  const remoteMetrics: DailyMetric[] = (metRes.data ?? []).map((row) => ({
    id: row.id,
    metricDate: row.metric_date,
    proteinG: Number(row.protein_g ?? 0),
    bodyWeightKg: row.body_weight_kg !== null ? Number(row.body_weight_kg) : null,
    notes: row.notes ?? '',
    updatedAt: row.updated_at,
  }));

  // Merge templates
  const deletedTplSet = new Set(localState.deletedTemplateIds);
  const { merged: mergedTemplates, toPush: templatesToPush } = mergeByUpdatedAt(
    localState.templates,
    remoteTemplates,
    deletedTplSet
  );
  mergedTemplates.sort((a, b) => a.sortOrder - b.sortOrder);

  // Merge sessions
  const deletedSesSet = new Set(localState.deletedSessionIds);
  const { merged: mergedSessions, toPush: sessionsToPush } = mergeByUpdatedAt(
    localState.sessions,
    remoteSessions,
    deletedSesSet
  );
  mergedSessions.sort((a, b) => b.workoutDate.localeCompare(a.workoutDate));

  // Merge metrics by metricDate
  const localMetricByDate = new Map(localState.metrics.map((m) => [m.metricDate, m]));
  const remoteMetricByDate = new Map(remoteMetrics.map((m) => [m.metricDate, m]));
  const allMetricDates = new Set([
    ...localMetricByDate.keys(),
    ...remoteMetricByDate.keys(),
  ]);
  const mergedMetrics: DailyMetric[] = [];
  const metricsToPush: DailyMetric[] = [];

  for (const dt of allMetricDates) {
    const loc = localMetricByDate.get(dt);
    const rem = remoteMetricByDate.get(dt);
    if (loc && !rem) {
      mergedMetrics.push(loc);
      metricsToPush.push(loc);
    } else if (!loc && rem) {
      mergedMetrics.push(rem);
    } else if (loc && rem) {
      if (loc.updatedAt > rem.updatedAt) {
        mergedMetrics.push({ ...loc, id: rem.id });
        metricsToPush.push({ ...loc, id: rem.id });
      } else {
        mergedMetrics.push(rem);
      }
    }
  }
  mergedMetrics.sort((a, b) => b.metricDate.localeCompare(a.metricDate));

  // Merge settings
  let mergedSettings: UserSettings = localState.settings;
  let shouldPushSettings = true;
  if (setRes.data) {
    const remSet: UserSettings = {
      bodyWeightKg: Number(setRes.data.body_weight_kg ?? 75),
      proteinMinG: Number(setRes.data.protein_min_g ?? 182),
      proteinMaxG: Number(setRes.data.protein_max_g ?? 219),
      proteinRatioMin: Number(setRes.data.protein_ratio_min ?? 2.4),
      proteinRatioMax: Number(setRes.data.protein_ratio_max ?? 3.0),
      autoRestTimer: Boolean(setRes.data.auto_rest_timer ?? true),
      defaultRestSeconds: Number(setRes.data.default_rest_seconds ?? 90),
      updatedAt: setRes.data.updated_at,
    };
    if (remSet.updatedAt >= localState.settings.updatedAt) {
      mergedSettings = remSet;
      shouldPushSettings = false;
    }
  }

  // 3. Push updates in parallel
  const pushOps: PromiseLike<{ error: { message: string } | null }>[] = [];

  if (templatesToPush.length > 0) {
    pushOps.push(
      supabase.from('gym_templates').upsert(
        templatesToPush.map((t) => ({
          id: t.id,
          user_id: userId,
          name: t.name,
          subtitle: t.subtitle,
          sort_order: t.sortOrder,
          exercises: t.exercises,
          updated_at: t.updatedAt,
        }))
      )
    );
  }

  if (sessionsToPush.length > 0) {
    pushOps.push(
      supabase.from('gym_workout_sessions').upsert(
        sessionsToPush.map((s) => ({
          id: s.id,
          user_id: userId,
          template_id: s.templateId || null,
          template_name: s.templateName,
          workout_date: s.workoutDate,
          exercises: s.exercises,
          total_volume: s.totalVolume,
          notes: s.notes,
          updated_at: s.updatedAt,
        }))
      )
    );
  }

  if (metricsToPush.length > 0) {
    pushOps.push(
      supabase.from('gym_daily_metrics').upsert(
        metricsToPush.map((m) => ({
          id: m.id,
          user_id: userId,
          metric_date: m.metricDate,
          protein_g: m.proteinG,
          body_weight_kg: m.bodyWeightKg,
          notes: m.notes,
          updated_at: m.updatedAt,
        })),
        { onConflict: 'user_id,metric_date' }
      )
    );
  }

  if (shouldPushSettings) {
    pushOps.push(
      supabase.from('gym_user_settings').upsert({
        user_id: userId,
        body_weight_kg: mergedSettings.bodyWeightKg,
        protein_min_g: mergedSettings.proteinMinG,
        protein_max_g: mergedSettings.proteinMaxG,
        protein_ratio_min: mergedSettings.proteinRatioMin,
        protein_ratio_max: mergedSettings.proteinRatioMax,
        auto_rest_timer: mergedSettings.autoRestTimer,
        default_rest_seconds: mergedSettings.defaultRestSeconds,
        updated_at:
          mergedSettings.updatedAt === new Date(0).toISOString()
            ? new Date().toISOString()
            : mergedSettings.updatedAt,
      })
    );
  }

  if (pushOps.length > 0) {
    const pushResults = await Promise.all(pushOps);
    for (const res of pushResults) {
      if (res?.error) throw new Error(res.error.message);
    }
  }

  const finalState: AppState = {
    templates: mergedTemplates,
    sessions: mergedSessions,
    metrics: mergedMetrics,
    settings: mergedSettings,
    deletedSessionIds: [],
    deletedTemplateIds: [],
  };

  saveLocalState(finalState);
  return finalState;
}
