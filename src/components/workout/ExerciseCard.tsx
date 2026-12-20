import {
  ChevronDown,
  ChevronUp,
  History,
  Image as ImageIcon,
  Info,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatShortDate,
  type getDoubleProgressionSuggestion,
  type getLatestExerciseReference,
  parseNum,
} from '../../lib/progression';
import {
  FORM_TAGS,
  type ExerciseTemplate,
  type FormTag,
  type LoggedExercise,
  type SetType,
  type WorkoutSet,
} from '../../types/workout';
import { SetRow } from './SetRow';

interface ExerciseCardProps {
  exercise: LoggedExercise;
  exerciseIndex: number;
  templateExercise: ExerciseTemplate | undefined;
  reference: ReturnType<typeof getLatestExerciseReference>;
  coach: ReturnType<typeof getDoubleProgressionSuggestion> | null;
  guideOpen: boolean;
  onToggleGuide: () => void;
  onRemoveExercise: () => void;
  onUpdateSet: (
    setId: string,
    patch: Partial<WorkoutSet>,
    triggerTimerIfCompleted?: boolean
  ) => void;
  onAddSet: (type: SetType) => void;
  onRemoveSet: (setId: string) => void;
  onSetFormTag: (tag: FormTag) => void;
  onSetNote: (note: string) => void;
  onOpenLightbox: (img: { src: string; title: string }) => void;
}

export function ExerciseCard({
  exercise: ex,
  exerciseIndex: exIdx,
  templateExercise: tplEx,
  reference: ref,
  coach,
  guideOpen,
  onToggleGuide,
  onRemoveExercise,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
  onSetFormTag,
  onSetNote,
  onOpenLightbox,
}: ExerciseCardProps) {
  const hasGuideInfo = Boolean(
    tplEx?.guideImage ||
      (tplEx?.primaryMuscles && tplEx.primaryMuscles.length > 0) ||
      tplEx?.personalNotes ||
      (tplEx?.images && tplEx.images.length > 0)
  );

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#121620] p-3.5 sm:p-4 space-y-3">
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
          {hasGuideInfo && (
            <button
              type="button"
              onClick={onToggleGuide}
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
            onClick={onRemoveExercise}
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
                      onOpenLightbox({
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
                      onOpenLightbox({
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

        {ex.sets.map((st, sIdx) => (
          <SetRow
            key={st.id}
            set={st}
            index={sIdx}
            canDelete={ex.sets.length > 1}
            onUpdate={(patch, triggerTimer) =>
              onUpdateSet(st.id, patch, triggerTimer)
            }
            onRemove={() => onRemoveSet(st.id)}
          />
        ))}

        {/* Add Set Actions */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => onAddSet('working')}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#1A2030] hover:bg-slate-700 border border-slate-700/80 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-lime-400" />
            <span>Thêm Set chính</span>
          </button>
          <button
            type="button"
            onClick={() => onAddSet('warmup')}
            className="min-h-[44px] px-3.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-xs font-semibold text-sky-300 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Set KĐ</span>
          </button>
          <button
            type="button"
            onClick={() => onAddSet('drop')}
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
                onClick={() => onSetFormTag(tagKey)}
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
        onChange={(e) => onSetNote(e.target.value)}
        placeholder="Ghi chú kỹ thuật buổi hôm nay (vd: cảm nhận cơ ngực tốt, hạ chậm 3s)..."
        className="w-full min-h-[44px] rounded-xl bg-[#0D111A] border border-slate-800 focus:border-lime-400 px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
      />
    </section>
  );
}
