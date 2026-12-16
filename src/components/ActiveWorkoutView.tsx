import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  History,
  Image as ImageIcon,
  Info,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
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
  type FormTag,
  type LoggedExercise,
  type SetType,
  type WorkoutSession,
  type WorkoutSet,
  type WorkoutTemplate,
} from '../types/workout';

interface ActiveWorkoutViewProps {
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  editingSession: WorkoutSession | null;
  onCancelEdit: () => void;
  onSaveSession: (session: WorkoutSession) => void;
  onSetCompleted: () => void;
}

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

function buildInitialExercises(
  template: WorkoutTemplate,
  sessions: WorkoutSession[],
  workoutDate: string
): LoggedExercise[] {
  return template.exercises.map((ex) => {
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
  });
}

export function ActiveWorkoutView({
  templates,
  sessions,
  editingSession,
  onCancelEdit,
  onSaveSession,
  onSetCompleted,
}: ActiveWorkoutViewProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    editingSession?.templateId || templates[0]?.id || ''
  );
  const [workoutDate, setWorkoutDate] = useState<string>(
    editingSession?.workoutDate || getTodayISO()
  );
  const [loggedExercises, setLoggedExercises] = useState<LoggedExercise[]>([]);
  const [sessionNotes, setSessionNotes] = useState<string>(editingSession?.notes || '');
  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({});
  const [lightboxImg, setLightboxImg] = useState<{ src: string; title: string } | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? templates[0],
    [templates, selectedTemplateId]
  );

  // Initialize draft when template or editingSession changes
  useEffect(() => {
    if (editingSession) {
      setSelectedTemplateId(editingSession.templateId || templates[0]?.id || '');
      setWorkoutDate(editingSession.workoutDate);
      setLoggedExercises(editingSession.exercises);
      setSessionNotes(editingSession.notes);
      return;
    }
    if (activeTemplate) {
      setLoggedExercises(buildInitialExercises(activeTemplate, sessions, workoutDate));
      setSessionNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingSession?.id, activeTemplate?.id]);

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

  const handleSelectTemplate = (tpl: WorkoutTemplate) => {
    if (editingSession) onCancelEdit();
    setSelectedTemplateId(tpl.id);
    setLoggedExercises(buildInitialExercises(tpl, sessions, workoutDate));
    setSessionNotes('');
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
    if (!activeTemplate) return;
    const now = new Date().toISOString();

    // Auto-mark sets that have both weight/reps filled even if user forgot checkmark?
    // Keep explicit checkmark behavior, or calculate volume from completed sets.
    const session: WorkoutSession = {
      id: editingSession?.id || generateUuid(),
      templateId: activeTemplate.id,
      templateName: activeTemplate.name,
      workoutDate,
      exercises: loggedExercises,
      totalVolume,
      notes: sessionNotes.trim(),
      updatedAt: now,
    };

    onSaveSession(session);
    setSavedToast(
      editingSession
        ? 'Đã cập nhật buổi tập!'
        : `Đã lưu buổi ${activeTemplate.name} (${completedSetsCount} sets, ${totalVolume.toLocaleString('vi-VN')} kg)!`
    );
    setTimeout(() => setSavedToast(null), 3500);
    if (editingSession) {
      onCancelEdit();
    }
  };

  if (!activeTemplate) {
    return (
      <div className="p-6 text-center text-slate-400">
        Chưa có giáo án nào. Hãy tạo buổi tập trong mục Giáo án.
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-48 md:pb-28">
      {/* Header Controls: Template Pills + Date */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#121620] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-lime-400">
              {editingSession ? 'Đang sửa buổi tập' : 'Buổi tập hôm nay'}
            </p>
            <h2 className="text-lg font-bold text-white">
              {activeTemplate.name} —{' '}
              <span className="text-slate-300 font-medium">{activeTemplate.subtitle}</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {editingSession && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Hủy sửa
              </button>
            )}
            <label className="flex items-center gap-1.5 rounded-xl bg-[#1A2030] border border-slate-700/80 px-3 min-h-[40px] text-sm text-slate-200">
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

        {/* 5 Template Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {templates.map((tpl) => {
            const selected = tpl.id === activeTemplate.id;
            return (
            <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl)}
                className={`shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  selected
                    ? 'bg-lime-400 text-slate-950 border-lime-300 shadow-lg shadow-lime-400/20'
                    : 'bg-[#1A2030] text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                }`}
              >
                {tpl.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/80">
          <span className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Mẹo: Nên có 1 set khởi động ~4 reps trước mỗi bài chính
          </span>
          <span className="tabular-nums font-semibold text-slate-200">
            {completedSetsCount} sets • {totalVolume.toLocaleString('vi-VN')} kg
          </span>
        </div>
      </div>

      {/* Saved Toast */}
      {savedToast && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Exercise Cards */}
      <div className="space-y-4">
        {loggedExercises.map((ex, exIdx) => {
          const tplEx = activeTemplate.exercises.find(
            (item) => item.id === ex.exerciseTemplateId || item.name === ex.name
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
          const guideOpen = Boolean(expandedGuides[ex.exerciseTemplateId]);

          return (
            <section
              key={ex.exerciseTemplateId + '-' + exIdx}
              className="rounded-2xl border border-slate-800/90 bg-[#121620] p-3.5 sm:p-4 space-y-3"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-lime-400/15 text-lime-300 text-xs font-bold tabular-nums">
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

                {(tplEx?.personalNotes || (tplEx?.images && tplEx.images.length > 0)) && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGuides((prev) => ({
                        ...prev,
                        [ex.exerciseTemplateId]: !prev[ex.exerciseTemplateId],
                      }))
                    }
                    className={`shrink-0 min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      guideOpen
                        ? 'bg-lime-400/15 border-lime-400/40 text-lime-300'
                        : 'bg-[#1A2030] border-slate-700/80 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Kỹ thuật</span>
                    {tplEx?.images && tplEx.images.length > 0 && (
                      <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    {guideOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {/* Expanded Personal Technique Notes + Images from Excel */}
              {guideOpen && tplEx && (
                <div className="rounded-xl border border-slate-700/70 bg-[#171C29] p-3 space-y-2.5 text-xs sm:text-sm text-slate-200">
                  {tplEx.personalNotes && (
                    <p className="leading-relaxed">
                      <span className="font-semibold text-lime-300">Lưu ý cá nhân: </span>
                      {tplEx.personalNotes}
                    </p>
                  )}
                  {tplEx.images && tplEx.images.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-slate-400">
                        Ảnh minh họa tư thế (chạm để phóng to):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {tplEx.images.map((imgSrc, idx) => (
                          <button
                            key={imgSrc}
                            type="button"
                            onClick={() =>
                              setLightboxImg({
                                src: imgSrc,
                                title: `${ex.name} — Minh họa ${idx + 1}`,
                              })
                            }
                            className="rounded-xl overflow-hidden border border-slate-700 hover:border-lime-400 transition-colors cursor-pointer bg-black/30"
                          >
                            <img
                              src={imgSrc}
                              alt={`${ex.name} minh họa ${idx + 1}`}
                              className="h-24 w-auto object-cover"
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
                    <p className="text-slate-400 italic">Ghi chú: {ref.logged.note}</p>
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
          {editingSession ? <Save className="w-5 h-5" /> : <Dumbbell className="w-5 h-5" />}
          <span>
            {editingSession
              ? 'Cập nhật buổi tập'
              : `Lưu buổi ${activeTemplate.name} (${completedSetsCount} sets)`}
          </span>
        </button>
      </div>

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
