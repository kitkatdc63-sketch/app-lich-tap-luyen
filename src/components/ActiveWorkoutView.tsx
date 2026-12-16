import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  FolderOpen,
  History,
  Image as ImageIcon,
  Info,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  deriveSessionName,
  getUniqueExerciseCatalog,
} from '../lib/exerciseLibrary';
import {
  calculateSessionVolume,
  formatShortDate,
  getDoubleProgressionSuggestion,
  getLatestExerciseReference,
  getTodayISO,
  parseNum,
} from '../lib/progression';
import { generateUuid } from '../lib/syncEngine';
import {
  FORM_TAGS,
  type ExerciseTemplate,
  type FormTag,
  type LoggedExercise,
  type SetType,
  type WorkoutSession,
  type WorkoutSet,
  type WorkoutTemplate,
} from '../types/workout';
import { ExercisePickerModal } from './ExercisePickerModal';
import { WeeklyRadarStrip } from './WeeklyRadarStrip';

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

const SET_TYPE_META: Record<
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

function cycleSetType(current: SetType): SetType {
  if (current === 'working') return 'warmup';
  if (current === 'warmup') return 'drop';
  return 'working';
}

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

  useEffect(() => {
    if (!lightboxImg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImg(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImg]);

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

  const handleAddExercise = (exTpl: ExerciseTemplate) => {
    const newLogged = buildLoggedExerciseFromTemplate(exTpl, sessions, workoutDate);
    setLoggedExercises((prev) => {
      const next = [...prev, newLogged];
      if (!isCustomName) {
        setSessionName(deriveSessionName(next));
      }
      return next;
    });
  };

  const handleRemoveExercise = (exIdx: number) => {
    setLoggedExercises((prev) => {
      const next = prev.filter((_, idx) => idx !== exIdx);
      if (!isCustomName) {
        setSessionName(deriveSessionName(next));
      }
      return next;
    });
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
    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => {
            if (s.id !== setId) return s;
            const next = { ...s, ...patch };
            if (triggerTimerIfCompleted && !s.completed && next.completed) {
              onSetCompleted();
            }
            return next;
          }),
        };
      })
    );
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
              const guideKey = `${ex.exerciseTemplateId}-${exIdx}`;
              const guideOpen = Boolean(expandedGuides[guideKey]);

              return (
                <section
                  key={guideKey}
                  className="rounded-2xl border border-slate-800/90 bg-[#121620] p-3.5 sm:p-4 space-y-3"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-lime-400/15 text-lime-300 text-xs font-bold tabular-nums shrink-0">
                          {exIdx + 1}
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                          {ex.name}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
                          {ex.muscleGroup}
                        </span>
                        {tplEx && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 font-medium tabular-nums">
                            Mục tiêu: {tplEx.sets} × {tplEx.targetReps}
                          </span>
                        )}
                        {tplEx?.defaultNote && (
                          <span className="text-slate-400">• {tplEx.defaultNote}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(tplEx?.guideImage ||
                        (tplEx?.primaryMuscles && tplEx.primaryMuscles.length > 0) ||
                        tplEx?.personalNotes ||
                        (tplEx?.images && tplEx.images.length > 0)) && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGuides((prev) => ({
                              ...prev,
                              [guideKey]: !prev[guideKey],
                            }))
                          }
                          className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                            guideOpen
                              ? 'bg-lime-400/15 border-lime-400/40 text-lime-300'
                              : 'bg-[#1A2030] border-slate-700/80 text-slate-300 hover:text-white'
                          }`}
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>Kỹ thuật</span>
                          {(tplEx?.guideImage ||
                            (tplEx?.images && tplEx.images.length > 0)) && (
                            <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                          )}
                          {guideOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoveExercise(exIdx)}
                        aria-label={`Bỏ bài ${ex.name}`}
                        title="Bỏ bài tập này khỏi buổi hôm nay"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Anatomy, Personal Technique Notes + Images */}
                  {guideOpen && tplEx && (
                    <div className="rounded-xl border border-slate-700/70 bg-[#171C29] p-3.5 space-y-3 text-xs sm:text-sm text-slate-200">
                      {/* Primary & Secondary Muscles */}
                      {((tplEx.primaryMuscles && tplEx.primaryMuscles.length > 0) ||
                        (tplEx.secondaryMuscles && tplEx.secondaryMuscles.length > 0)) && (
                        <div className="space-y-2">
                          {tplEx.primaryMuscles && tplEx.primaryMuscles.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-lime-400 mr-1">
                                Cơ chính:
                              </span>
                              {tplEx.primaryMuscles.map((m) => (
                                <span
                                  key={m}
                                  className="px-2 py-0.5 rounded-lg bg-lime-400/15 border border-lime-400/35 text-lime-300 text-xs font-semibold"
                                >
                                  {m}
                                </span>
                              ))}
                            </div>
                          )}
                          {tplEx.secondaryMuscles && tplEx.secondaryMuscles.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                                Cơ phụ:
                              </span>
                              {tplEx.secondaryMuscles.map((m) => (
                                <span
                                  key={m}
                                  className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs"
                                >
                                  {m}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {tplEx.personalNotes && (
                        <p className="leading-relaxed">
                          <span className="font-semibold text-lime-300">
                            Lưu ý cá nhân:{' '}
                          </span>
                          {tplEx.personalNotes}
                        </p>
                      )}

                      {(tplEx.guideImage || (tplEx.images && tplEx.images.length > 0)) && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-medium text-slate-400">
                            Ảnh minh họa cách tập (chạm để phóng to):
                          </p>
                          <div className="flex flex-wrap gap-2.5">
                            {tplEx.guideImage && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxImg({
                                    src: tplEx.guideImage!,
                                    title: `${ex.name} — Minh họa cơ & tư thế`,
                                  })
                                }
                                className="rounded-xl overflow-hidden border border-lime-400/40 hover:border-lime-300 transition-colors cursor-pointer bg-[#0E121B]"
                              >
                                <img
                                  src={tplEx.guideImage}
                                  alt={`${ex.name} minh họa giải phẫu`}
                                  className="h-28 w-28 object-cover"
                                />
                              </button>
                            )}
                            {tplEx.images?.map((imgSrc, idx) => (
                              <button
                                key={imgSrc}
                                type="button"
                                onClick={() =>
                                  setLightboxImg({
                                    src: imgSrc,
                                    title: `${ex.name} — Ảnh tham khảo ${idx + 1}`,
                                  })
                                }
                                className="rounded-xl overflow-hidden border border-slate-700 hover:border-lime-400 transition-colors cursor-pointer bg-black/30"
                              >
                                <img
                                  src={imgSrc}
                                  alt={`${ex.name} minh họa ${idx + 1}`}
                                  className="h-28 w-auto object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 7-Day History Reference */}
                  {ref && (
                    <div className="rounded-xl border border-slate-800 bg-[#0E121B] px-3 py-2 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-sky-400" />
                          {ref.within7Days ? 'Tuần trước' : 'Lần gần nhất'} (
                          {formatShortDate(ref.workoutDate)}):
                        </span>
                        {ref.logged.formTag && (
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${FORM_TAGS[ref.logged.formTag].bgClass} ${FORM_TAGS[ref.logged.formTag].borderClass} ${FORM_TAGS[ref.logged.formTag].textClass}`}
                          >
                            {FORM_TAGS[ref.logged.formTag].emoji}{' '}
                            {FORM_TAGS[ref.logged.formTag].shortLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-300 tabular-nums">
                        {ref.logged.sets
                          .filter((s) => s.completed)
                          .map((s, idx) => {
                            const prefix =
                              s.type === 'warmup'
                                ? '[KĐ] '
                                : s.type === 'drop'
                                  ? '[Drop] '
                                  : '';
                            return `Set ${idx + 1}: ${prefix}${parseNum(s.weight)}kg×${parseNum(s.reps)}`;
                          })
                          .join(' | ')}
                      </p>
                      {ref.logged.note && (
                        <p className="text-slate-400 italic">
                          Ghi chú: {ref.logged.note}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Double Progression Coach Banner */}
                  {coach?.shouldIncrease && (
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2.5 text-xs sm:text-sm text-emerald-200 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{coach.message}</span>
                    </div>
                  )}

                  {/* Sets Input Rows */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-[34px_64px_1fr_1fr_44px_44px] gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <span>Set</span>
                      <span>Loại</span>
                      <span>Tạ (kg)</span>
                      <span>Reps</span>
                      <span className="text-center">Xong</span>
                      <span />
                    </div>

                    {ex.sets.map((st, sIdx) => {
                      const typeMeta = SET_TYPE_META[st.type];
                      return (
                        <div
                          key={st.id}
                          className={`grid grid-cols-[34px_64px_1fr_1fr_44px_44px] gap-1.5 items-center rounded-xl p-1 transition-colors ${
                            st.completed ? 'bg-emerald-500/10' : 'bg-[#171C29]/60'
                          }`}
                        >
                          <span className="text-center text-sm font-bold tabular-nums text-slate-300">
                            {sIdx + 1}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              updateSet(exIdx, st.id, { type: cycleSetType(st.type) })
                            }
                            title="Chạm để đổi loại Set (Chính / Khởi động / Drop)"
                            className={`min-h-[44px] px-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${typeMeta.className}`}
                          >
                            {typeMeta.short}
                          </button>

                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="kg"
                            value={st.weight}
                            onChange={(e) =>
                              updateSet(exIdx, st.id, { weight: e.target.value })
                            }
                            className="min-h-[44px] w-full rounded-xl bg-[#0D111A] border border-slate-700/80 focus:border-lime-400 px-2.5 text-center text-base font-semibold text-white tabular-nums focus:outline-none"
                          />

                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="reps"
                            value={st.reps}
                            onChange={(e) =>
                              updateSet(exIdx, st.id, { reps: e.target.value })
                            }
                            className="min-h-[44px] w-full rounded-xl bg-[#0D111A] border border-slate-700/80 focus:border-lime-400 px-2.5 text-center text-base font-semibold text-white tabular-nums focus:outline-none"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              updateSet(exIdx, st.id, { completed: !st.completed }, true)
                            }
                            aria-label="Hoàn thành set"
                            className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                              st.completed
                                ? 'bg-lime-400 border-lime-300 text-slate-950 shadow-md shadow-lime-400/25'
                                : 'bg-[#0D111A] border-slate-700 text-slate-400 hover:border-slate-500'
                            }`}
                          >
                            <Check className="w-5 h-5 stroke-[2.5]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeSet(exIdx, st.id)}
                            disabled={ex.sets.length <= 1}
                            aria-label="Xóa set"
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}

                    {/* Add Set Actions */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => addSet(exIdx, 'working')}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[#1A2030] hover:bg-slate-700 border border-slate-700/80 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-lime-400" />
                        <span>Thêm Set chính</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addSet(exIdx, 'warmup')}
                        className="min-h-[44px] px-3.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-xs font-semibold text-sky-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Set KĐ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addSet(exIdx, 'drop')}
                        className="min-h-[44px] px-3.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-semibold text-amber-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Drop Set</span>
                      </button>
                    </div>
                  </div>

                  {/* 1-Tap Form Tags */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                    <p className="text-xs font-medium text-slate-400">
                      Đánh giá kỹ thuật hôm nay (1 chạm):
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(Object.keys(FORM_TAGS) as FormTag[]).map((tagKey) => {
                        const meta = FORM_TAGS[tagKey];
                        const active = ex.formTag === tagKey;
                        return (
                          <button
                            key={tagKey}
                            type="button"
                            onClick={() => setFormTag(exIdx, tagKey)}
                            className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold text-left flex items-center gap-1.5 transition-all cursor-pointer ${
                              active
                                ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass} ring-1 ring-inset ring-white/20`
                                : 'bg-[#0E121B] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            <span className="text-sm">{meta.emoji}</span>
                            <span className="leading-tight">{meta.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Technique Note Input */}
                  <input
                    type="text"
                    value={ex.note}
                    onChange={(e) => setExerciseNote(exIdx, e.target.value)}
                    placeholder="Ghi chú kỹ thuật buổi hôm nay (vd: cảm nhận cơ ngực tốt, hạ chậm 3s)..."
                    className="w-full min-h-[44px] rounded-xl bg-[#0D111A] border border-slate-800 focus:border-lime-400 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                </section>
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
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <div
            className="max-w-2xl w-full rounded-2xl bg-[#121620] border border-slate-700 p-3 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <p className="text-sm font-semibold text-white">{lightboxImg.title}</p>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                aria-label="Đóng ảnh minh họa"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxImg.src}
              alt={lightboxImg.title}
              className="w-full max-h-[75vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
