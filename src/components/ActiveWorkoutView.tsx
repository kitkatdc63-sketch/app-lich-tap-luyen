import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Dumbbell,
  Flame,
  FolderOpen,
  Plus,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  deriveSessionName,
  getUniqueExerciseCatalog,
} from '../lib/exerciseLibrary';
import {
  calculateSessionVolume,
  getDoubleProgressionSuggestion,
  getLatestExerciseReference,
  getTodayISO,
} from '../lib/progression';
import { generateUuid } from '../lib/syncEngine';
import type {
  ExerciseTemplate,
  FormTag,
  LoggedExercise,
  SetType,
  WorkoutSession,
  WorkoutSet,
  WorkoutTemplate,
} from '../types/workout';
import { ExercisePickerModal } from './ExercisePickerModal';
import { WeeklyRadarStrip } from './WeeklyRadarStrip';
import { ExerciseCard } from './workout/ExerciseCard';
import { ImageLightbox } from './workout/ImageLightbox';

interface ActiveWorkoutViewProps {
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  editingSession: WorkoutSession | null;
  onCancelEdit: () => void;
  onSaveSession: (session: WorkoutSession) => void;
  onSetCompleted: () => void;
}

interface ActiveDraft {
  workoutDate: string;
  sessionName: string;
  isCustomName: boolean;
  templateId: string;
  loggedExercises: LoggedExercise[];
  sessionNotes: string;
}

const DRAFT_STORAGE_KEY = 'kttrack_active_draft_v1';

function buildLoggedExerciseFromTemplate(
  ex: ExerciseTemplate,
  sessions: WorkoutSession[],
  workoutDate: string
): LoggedExercise {
  const ref = getLatestExerciseReference(sessions, ex.name, workoutDate);
  const refWorking = ref?.logged.sets.filter((s) => s.type === 'working') ?? [];
  const defaultWeight = refWorking[0]?.weight ?? '';

  const sets: WorkoutSet[] = Array.from({ length: Math.max(1, ex.sets) }, (_, idx) => ({
    id: generateUuid(),
    type: 'working',
    weight: refWorking[idx]?.weight ?? defaultWeight,
    reps: '',
    completed: false,
  }));

  return {
    instanceId: generateUuid(),
    exerciseTemplateId: ex.id,
    name: ex.name,
    muscleGroup: ex.muscleGroup,
    sets,
    formTag: null,
    note: '',
  };
}

function loadDraft(): ActiveDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveDraft>;
    if (!Array.isArray(parsed.loggedExercises)) return null;
    return {
      workoutDate: parsed.workoutDate || getTodayISO(),
      sessionName: parsed.sessionName || 'Buổi tập hôm nay',
      isCustomName: Boolean(parsed.isCustomName),
      templateId: parsed.templateId || '',
      loggedExercises: parsed.loggedExercises,
      sessionNotes: parsed.sessionNotes || '',
    };
  } catch {
    return null;
  }
}

export function ActiveWorkoutView({
  templates,
  sessions,
  editingSession,
  onCancelEdit,
  onSaveSession,
  onSetCompleted,
}: ActiveWorkoutViewProps) {
  const initialDraft = useMemo(() => (editingSession ? null : loadDraft()), [editingSession]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    editingSession?.templateId || initialDraft?.templateId || ''
  );
  const [sessionName, setSessionName] = useState<string>(
    editingSession?.templateName || initialDraft?.sessionName || 'Buổi tập hôm nay'
  );
  const [isCustomName, setIsCustomName] = useState<boolean>(
    Boolean(editingSession || initialDraft?.isCustomName)
  );
  const [workoutDate, setWorkoutDate] = useState<string>(
    editingSession?.workoutDate || initialDraft?.workoutDate || getTodayISO()
  );
  const [loggedExercises, setLoggedExercises] = useState<LoggedExercise[]>(
    editingSession?.exercises || initialDraft?.loggedExercises || []
  );
  const [sessionNotes, setSessionNotes] = useState<string>(
    editingSession?.notes || initialDraft?.sessionNotes || ''
  );

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerInitialCategory, setPickerInitialCategory] = useState<string>('Tất cả');
  const [showTemplatesDrawer, setShowTemplatesDrawer] = useState(false);
  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({});
  const [lightboxImg, setLightboxImg] = useState<{ src: string; title: string } | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const exerciseCatalog = useMemo(
    () => getUniqueExerciseCatalog(templates),
    [templates]
  );

  // Sync state when entering or exiting edit mode
  useEffect(() => {
    if (editingSession) {
      setSelectedTemplateId(editingSession.templateId || '');
      setSessionName(editingSession.templateName);
      setIsCustomName(true);
      setWorkoutDate(editingSession.workoutDate);
      setLoggedExercises(editingSession.exercises);
      setSessionNotes(editingSession.notes);
      setShowTemplatesDrawer(false);
    }
  }, [editingSession]);

  // Persist active draft when not editing a past session
  useEffect(() => {
    if (editingSession) return;
    try {
      const draft: ActiveDraft = {
        workoutDate,
        sessionName,
        isCustomName,
        templateId: selectedTemplateId,
        loggedExercises,
        sessionNotes,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    editingSession,
    workoutDate,
    sessionName,
    isCustomName,
    selectedTemplateId,
    loggedExercises,
    sessionNotes,
  ]);

  const totalVolume = useMemo(
    () => calculateSessionVolume(loggedExercises),
    [loggedExercises]
  );

  const completedSetsCount = useMemo(
    () =>
      loggedExercises.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
        0
      ),
    [loggedExercises]
  );

  const restoreDraftState = () => {
    const draft = loadDraft();
    setSelectedTemplateId(draft?.templateId || '');
    setSessionName(draft?.sessionName || 'Buổi tập hôm nay');
    setIsCustomName(Boolean(draft?.isCustomName));
    setWorkoutDate(draft?.workoutDate || getTodayISO());
    setLoggedExercises(draft?.loggedExercises || []);
    setSessionNotes(draft?.sessionNotes || '');
    setShowTemplatesDrawer(false);
  };

  const handleAddExercise = (exTpl: ExerciseTemplate) => {
    const newLogged = buildLoggedExerciseFromTemplate(exTpl, sessions, workoutDate);
    const next = [...loggedExercises, newLogged];
    setLoggedExercises(next);
    if (!isCustomName) {
      setSessionName(deriveSessionName(next));
    }
  };

  const handleRemoveExercise = (exIdx: number) => {
    const target = loggedExercises[exIdx];
    const next = loggedExercises.filter((_, idx) => idx !== exIdx);
    setLoggedExercises(next);
    if (target) {
      const removedKey = target.instanceId || target.sets[0]?.id || target.exerciseTemplateId;
      setExpandedGuides((prev) => {
        if (!prev[removedKey]) return prev;
        const copy = { ...prev };
        delete copy[removedKey];
        return copy;
      });
    }
    if (!isCustomName) {
      setSessionName(deriveSessionName(next));
    }
  };

  const handleSwapVariant = (exIdx: number, variantName: string) => {
    const targetTpl = exerciseCatalog.find(
      (item) => item.name.trim().toLowerCase() === variantName.trim().toLowerCase()
    );
    if (!targetTpl) return;
    const current = loggedExercises[exIdx];
    const hasEnteredData = Boolean(
      current &&
        (current.formTag ||
          (current.note && current.note.trim().length > 0) ||
          current.sets.some(
            (s) => s.completed || Number(s.weight) > 0 || Number(s.reps) > 0
          ))
    );
    if (
      hasEnteredData &&
      !window.confirm(
        `Bài này đã có dữ liệu hiệp tập hoặc ghi chú. Đổi sang "${targetTpl.name}" sẽ đặt lại các hiệp đã nhập. Tiếp tục?`
      )
    ) {
      return;
    }
    const swapped = buildLoggedExerciseFromTemplate(targetTpl, sessions, workoutDate);
    // Preserve stable instanceId & expanded guide state on swap
    swapped.instanceId = current?.instanceId || swapped.instanceId;
    const next = loggedExercises.map((item, idx) =>
      idx === exIdx ? swapped : item
    );
    setLoggedExercises(next);
    if (!isCustomName) {
      setSessionName(deriveSessionName(next));
    }
  };

  const handleLoadTemplate = (tpl: WorkoutTemplate) => {
    if (editingSession) onCancelEdit();
    const nextExercises = tpl.exercises.map((ex) =>
      buildLoggedExerciseFromTemplate(ex, sessions, workoutDate)
    );
    setSelectedTemplateId(tpl.id);
    setSessionName(tpl.name);
    setIsCustomName(true);
    setLoggedExercises(nextExercises);
    setSessionNotes('');
    setShowTemplatesDrawer(false);
  };

  const handleClearWorkout = () => {
    if (editingSession) {
      onCancelEdit();
      restoreDraftState();
      return;
    }
    setSelectedTemplateId('');
    setSessionName('Buổi tập hôm nay');
    setIsCustomName(false);
    setLoggedExercises([]);
    setSessionNotes('');
    setShowTemplatesDrawer(false);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  };

  const updateSet = (
    exIdx: number,
    setId: string,
    patch: Partial<WorkoutSet>,
    triggerTimerIfCompleted = false
  ) => {
    const existingSet = loggedExercises[exIdx]?.sets.find((s) => s.id === setId);
    const shouldTriggerTimer = Boolean(
      triggerTimerIfCompleted &&
        existingSet &&
        !existingSet.completed &&
        patch.completed
    );

    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        };
      })
    );

    if (shouldTriggerTimer) {
      onSetCompleted();
    }
  };

  const addSet = (exIdx: number, type: SetType = 'working') => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        const newSet: WorkoutSet = {
          id: generateUuid(),
          type,
          weight: lastSet?.weight ?? '',
          reps: '',
          completed: false,
        };
        return { ...ex, sets: [...ex.sets, newSet] };
      })
    );
  };

  const removeSet = (exIdx: number, setId: string) => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        if (ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
      })
    );
  };

  const setFormTag = (exIdx: number, tag: FormTag) => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx ? { ...ex, formTag: ex.formTag === tag ? null : tag } : ex
      )
    );
  };

  const setExerciseNote = (exIdx: number, note: string) => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) => (i === exIdx ? { ...ex, note } : ex))
    );
  };

  const handleSave = () => {
    if (loggedExercises.length === 0) return;
    const now = new Date().toISOString();
    const finalName = sessionName.trim() || deriveSessionName(loggedExercises);

    const session: WorkoutSession = {
      id: editingSession?.id || generateUuid(),
      templateId: selectedTemplateId,
      templateName: finalName,
      workoutDate,
      exercises: loggedExercises,
      totalVolume,
      notes: sessionNotes.trim(),
      updatedAt: now,
    };

    onSaveSession(session);
    setSavedToast(
      editingSession
        ? `Đã cập nhật buổi "${finalName}"!`
        : `Đã lưu buổi "${finalName}" (${completedSetsCount} sets, ${totalVolume.toLocaleString('vi-VN')} kg)!`
    );
    setTimeout(() => setSavedToast(null), 3500);

    if (editingSession) {
      onCancelEdit();
      restoreDraftState();
    } else {
      handleClearWorkout();
    }
  };

  return (
    <div className="space-y-4 pb-48 md:pb-28">
      {/* Clean Header: Session Name + Date + Picker CTA */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#121620] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex-1 min-w-[200px]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-lime-400">
              {editingSession ? 'Đang sửa buổi tập' : 'Buổi tập hôm nay'}
            </p>
            <input
              type="text"
              value={sessionName}
              onChange={(e) => {
                setSessionName(e.target.value);
                setIsCustomName(true);
              }}
              aria-label="Tên buổi tập"
              placeholder="Tên buổi tập (tự đặt theo nhóm cơ)..."
              className="w-full bg-transparent text-lg font-bold text-white focus:outline-none border-b border-transparent focus:border-lime-400/60 pb-0.5"
            />
          </div>

          <div className="flex items-center gap-2">
            {editingSession && (
              <button
                type="button"
                onClick={handleClearWorkout}
                className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Hủy sửa
              </button>
            )}
            <label className="flex items-center gap-1.5 rounded-xl bg-[#1A2030] border border-slate-700/80 px-3 min-h-[44px] text-sm text-slate-200">
              <Calendar className="w-4 h-4 text-lime-400 shrink-0" />
              <input
                type="date"
                value={workoutDate}
                onChange={(e) => setWorkoutDate(e.target.value)}
                className="bg-transparent text-sm text-slate-100 focus:outline-none tabular-nums"
              />
            </label>
          </div>
        </div>

        {/* Action Row: Primary Picker + Secondary Preset Loader */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPickerInitialCategory('Tất cả');
              setPickerOpen(true);
            }}
            className="flex-1 min-w-[200px] min-h-[44px] px-4 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-lime-400/15 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Chọn bài tập hôm nay</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTemplatesDrawer((v) => !v)}
            className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              showTemplatesDrawer
                ? 'bg-slate-700 border-slate-600 text-white'
                : 'bg-[#1A2030] border-slate-700/80 text-slate-300 hover:text-white'
            }`}
          >
            <FolderOpen className="w-4 h-4 text-sky-400" />
            <span>Nạp buổi mẫu</span>
          </button>

          {loggedExercises.length > 0 && !editingSession && (
            <button
              type="button"
              onClick={handleClearWorkout}
              aria-label="Xóa danh sách bài đang chọn"
              className="min-h-[44px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Làm mới</span>
            </button>
          )}
        </div>

        {/* Optional Collapsible Template Drawer (Hidden by default) */}
        {showTemplatesDrawer && (
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <p className="text-xs text-slate-400">
              Chọn nhanh 1 buổi mẫu từ giáo án để nạp toàn bộ bài tập của buổi đó:
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleLoadTemplate(tpl)}
                  className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-[#1A2030] hover:bg-lime-400/15 hover:border-lime-400/50 hover:text-lime-300 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer transition-colors"
                >
                  {tpl.name} ({tpl.exercises.length})
                </button>
              ))}
            </div>
          </div>
        )}

        {loggedExercises.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1 border-t border-slate-800/80">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Mẹo: Nên có 1 set khởi động ~4 reps trước mỗi bài chính
            </span>
            <span className="tabular-nums font-semibold text-slate-200">
              {loggedExercises.length} bài • {completedSetsCount} sets •{' '}
              {totalVolume.toLocaleString('vi-VN')} kg
            </span>
          </div>
        )}
      </div>

      {/* Saved Toast */}
      {savedToast && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Weekly Muscle Volume & Recovery Radar */}
      <WeeklyRadarStrip
        sessions={sessions}
        workoutDate={workoutDate}
        draftExercises={loggedExercises}
        excludeSessionId={editingSession?.id}
        hasSelectedExercises={loggedExercises.length > 0}
        onSelectCategory={(cat) => {
          setPickerInitialCategory(cat);
          setPickerOpen(true);
        }}
      />

      {/* Clean Empty State when user hasn't picked exercises yet */}
      {loggedExercises.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#121620]/70 p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-lime-400/10 border border-lime-400/25 text-lime-300 flex items-center justify-center mx-auto">
            <Dumbbell className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base font-bold text-white">
              Chưa chọn bài tập nào cho hôm nay
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Chỉ hiển thị đúng những bài bạn muốn tập hôm nay — không bị rối mắt bởi cả giáo án dài. Ví dụ: ghép{' '}
              <span className="text-slate-200 font-medium">
                Bench Press (Smith Machine)
              </span>{' '}
              + <span className="text-slate-200 font-medium">Lat Pulldown</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPickerInitialCategory('Tất cả');
              setPickerOpen(true);
            }}
            className="min-h-[48px] px-6 rounded-2xl bg-gradient-to-r from-lime-400 to-emerald-400 hover:from-lime-300 hover:to-emerald-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 shadow-lg shadow-lime-400/15 cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Chọn bài tập hôm nay</span>
          </button>
        </div>
      ) : (
        <>
          {/* Selected Exercise Cards */}
          <div className="space-y-4">
            {loggedExercises.map((ex, exIdx) => {
              const tplEx = exerciseCatalog.find(
                (item) =>
                  item.id === ex.exerciseTemplateId ||
                  item.name.trim().toLowerCase() === ex.name.trim().toLowerCase()
              );
              const ref = getLatestExerciseReference(
                sessions,
                ex.name,
                workoutDate,
                editingSession?.id
              );
              const coach = tplEx
                ? getDoubleProgressionSuggestion(
                    sessions,
                    tplEx,
                    workoutDate,
                    editingSession?.id
                  )
                : null;
              const guideKey =
                ex.instanceId || ex.sets[0]?.id || `${ex.exerciseTemplateId}-${exIdx}`;
              const guideOpen = Boolean(expandedGuides[guideKey]);

              return (
                <ExerciseCard
                  key={guideKey}
                  exercise={ex}
                  exerciseIndex={exIdx}
                  templateExercise={tplEx}
                  reference={ref}
                  coach={coach}
                  guideOpen={guideOpen}
                  onToggleGuide={() =>
                    setExpandedGuides((prev) => ({
                      ...prev,
                      [guideKey]: !prev[guideKey],
                    }))
                  }
                  onRemoveExercise={() => handleRemoveExercise(exIdx)}
                  onSwapVariant={(variantName) =>
                    handleSwapVariant(exIdx, variantName)
                  }
                  onUpdateSet={(setId, patch, triggerTimer) =>
                    updateSet(exIdx, setId, patch, triggerTimer)
                  }
                  onAddSet={(type) => addSet(exIdx, type)}
                  onRemoveSet={(setId) => removeSet(exIdx, setId)}
                  onSetFormTag={(tag) => setFormTag(exIdx, tag)}
                  onSetNote={(note) => setExerciseNote(exIdx, note)}
                  onOpenLightbox={setLightboxImg}
                />
              );
            })}
          </div>

          {/* Quick Add Another Exercise */}
          <button
            type="button"
            onClick={() => {
              setPickerInitialCategory('Tất cả');
              setPickerOpen(true);
            }}
            className="w-full min-h-[48px] rounded-2xl border border-dashed border-slate-700 hover:border-lime-400 text-sm font-semibold text-lime-300 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm bài tập khác</span>
          </button>

          {/* Session Notes & Save Button */}
          <div className="rounded-2xl border border-slate-800/90 bg-[#121620] p-4 space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Ghi chú chung của buổi tập
              </span>
              <textarea
                rows={2}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="Ví dụ: Tập ở phòng Royal, ngủ đủ giấc, sung sức..."
                className="w-full rounded-xl bg-[#0D111A] border border-slate-800 focus:border-lime-400 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-lime-400 to-emerald-400 hover:from-lime-300 hover:to-emerald-300 text-slate-950 font-bold text-base flex items-center justify-center gap-2 shadow-xl shadow-lime-400/20 cursor-pointer transition-all"
            >
              {editingSession ? (
                <Save className="w-5 h-5" />
              ) : (
                <Dumbbell className="w-5 h-5" />
              )}
              <span>
                {editingSession
                  ? 'Cập nhật buổi tập'
                  : `Lưu buổi "${sessionName.trim() || deriveSessionName(loggedExercises)}" (${completedSetsCount} sets)`}
              </span>
            </button>
          </div>
        </>
      )}

      {/* Exercise Picker Modal */}
      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        catalog={exerciseCatalog}
        selectedExerciseNames={loggedExercises.map((e) => e.name)}
        initialCategory={pickerInitialCategory}
        onAddExercise={handleAddExercise}
      />

      {/* Lightbox Modal for Posture Images */}
      <ImageLightbox image={lightboxImg} onClose={() => setLightboxImg(null)} />
    </div>
  );
}
