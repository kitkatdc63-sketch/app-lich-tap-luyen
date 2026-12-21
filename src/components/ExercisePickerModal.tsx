import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Plus,
  Search,
  Wind,
  X,
} from 'lucide-react';
import {
  getMuscleCategory,
  MUSCLE_CATEGORIES,
} from '../lib/exerciseLibrary';
import { generateUuid } from '../lib/syncEngine';
import type { ExerciseTemplate } from '../types/workout';

interface ExercisePickerModalProps {
  open: boolean;
  onClose: () => void;
  catalog: ExerciseTemplate[];
  selectedExerciseNames: string[];
  initialCategory?: string;
  onAddExercise: (exercise: ExerciseTemplate) => void;
}

export function ExercisePickerModal({
  open,
  onClose,
  catalog,
  selectedExerciseNames,
  initialCategory = 'Tất cả',
  onAddExercise,
}: ExercisePickerModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('Tất cả');
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState('Ngực');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setCategory(initialCategory || 'Tất cả');
      setSearch('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      setExpandedId(null);
      dialog.close();
    }
  }, [open, initialCategory]);

  const countsByName = useMemo(() => {
    const map = new Map<string, number>();
    for (const name of selectedExerciseNames) {
      const k = name.trim().toLowerCase();
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  }, [selectedExerciseNames]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((ex) => {
      const matchesCat =
        category === 'Tất cả' || getMuscleCategory(ex.muscleGroup) === category;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q)
      );
    });
  }, [catalog, category, search]);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onAddExercise({
      id: generateUuid(),
      name: trimmed,
      muscleGroup: customMuscle.trim() || 'Khác',
      sets: 3,
      targetReps: '8–12',
      minReps: 8,
      maxReps: 12,
      defaultNote: '',
    });
    setCustomName('');
    setShowQuickCreate(false);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[94vw] max-w-xl max-h-[86vh] rounded-2xl border border-slate-800 bg-[#121620] text-slate-100 p-0 shadow-2xl overflow-hidden"
    >
      <div className="flex flex-col max-h-[86vh]">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-bold text-white">
              Chọn bài tập hôm nay
            </h2>
            <p className="text-xs text-slate-400">
              Chạm + Thêm vào những bài bạn muốn tập (có thể chọn trùng bài)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng danh sách bài tập"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="p-3.5 border-b border-slate-800/80 space-y-2.5 shrink-0 bg-[#0E121B]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm bài tập hoặc nhóm cơ (vd: Lat Pulldown, Vai)..."
              className="w-full min-h-[44px] rounded-xl bg-[#121620] border border-slate-700/80 focus:border-lime-400 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {MUSCLE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 min-h-[44px] px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-lime-400 text-slate-950 border-lime-300'
                      : 'bg-[#121620] text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Exercise Catalog List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400 space-y-2">
              <p>Không tìm thấy bài tập phù hợp.</p>
              <button
                type="button"
                onClick={() => {
                  setCustomName(search);
                  setShowQuickCreate(true);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-lime-300 text-xs font-semibold cursor-pointer"
              >
                + Tạo nhanh bài "{search || 'mới'}"
              </button>
            </div>
          ) : (
            filtered.map((ex) => {
              const count = countsByName.get(ex.name.trim().toLowerCase()) ?? 0;
              const itemKey = `${ex.id}-${ex.name}`;
              const isExpanded = expandedId === itemKey;
              return (
                <div
                  key={itemKey}
                  className={`rounded-xl border p-3 space-y-2.5 transition-colors ${
                    count > 0
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-[#0D111A] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {ex.guideImage && (
                        <img
                          src={ex.guideImage}
                          alt={ex.name}
                          loading="lazy"
                          className="w-14 h-14 rounded-xl object-cover border border-slate-800 bg-[#0E121B] shrink-0"
                        />
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-white leading-snug">
                            {ex.name}
                          </span>
                          {ex.images && ex.images.length > 0 && (
                            <ImageIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          {count > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold tabular-nums">
                              Đã chọn ×{count}
                            </span>
                          )}
                        </div>
                        {ex.primaryMuscles && ex.primaryMuscles.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {ex.primaryMuscles.map((m) => (
                              <span
                                key={m}
                                className="px-1.5 py-0.5 rounded-md bg-lime-400/10 border border-lime-400/25 text-lime-300 text-[10px] font-semibold leading-tight"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="text-xs text-slate-400">
                          <span className="text-slate-300 font-medium">{ex.muscleGroup}</span>
                          {' • '}
                          <span className="tabular-nums">
                            {ex.sets} × {ex.targetReps}
                          </span>
                          {ex.defaultNote ? ` • ${ex.defaultNote}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) => (prev === itemKey ? null : itemKey))
                        }
                        aria-label={`Xem thông tin ${ex.name}`}
                        aria-expanded={isExpanded}
                        title="Xem chi tiết bài tập"
                        className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                          isExpanded
                            ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                            : 'bg-[#121620] border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600'
                        }`}
                      >
                        <Info className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddExercise(ex)}
                        className="min-h-[44px] px-3.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>Thêm</span>
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="rounded-xl border border-slate-700/70 bg-[#141926] p-3 space-y-2.5 text-xs text-slate-200">
                      {(ex.guideImage || (ex.images && ex.images.length > 0)) && (
                        <div className="flex flex-wrap gap-2">
                          {ex.guideImage && (
                            <img
                              src={ex.guideImage}
                              alt={`${ex.name} minh họa`}
                              className="h-28 w-28 rounded-xl object-cover border border-lime-400/35 bg-[#0E121B]"
                            />
                          )}
                          {ex.images?.map((imgSrc, idx) => (
                            <img
                              key={imgSrc}
                              src={imgSrc}
                              alt={`${ex.name} tham khảo ${idx + 1}`}
                              className="h-28 w-auto rounded-xl object-cover border border-slate-700 bg-black/30"
                            />
                          ))}
                        </div>
                      )}

                      {ex.personalNotes && (
                        <div className="rounded-lg border border-lime-400/30 bg-lime-400/10 p-2.5 leading-relaxed">
                          <span className="font-bold text-lime-300">
                            Lưu ý cá nhân:{' '}
                          </span>
                          <span className="text-slate-100">{ex.personalNotes}</span>
                        </div>
                      )}

                      {ex.secondaryMuscles && ex.secondaryMuscles.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[11px] font-semibold text-slate-400 mr-1">
                            Cơ phụ:
                          </span>
                          {ex.secondaryMuscles.map((m) => (
                            <span
                              key={m}
                              className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-[11px]"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      )}

                      {(ex.difficulty ||
                        ex.mechanics ||
                        ex.force ||
                        ex.grip ||
                        (ex.setupBadges && ex.setupBadges.length > 0)) && (
                        <div className="flex flex-wrap gap-1.5">
                          {ex.difficulty && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
                              Độ khó: <strong className="text-white">{ex.difficulty}</strong>
                            </span>
                          )}
                          {ex.mechanics && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
                              Cơ chế: <strong className="text-white">{ex.mechanics}</strong>
                            </span>
                          )}
                          {ex.force && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
                              Lực: <strong className="text-white">{ex.force}</strong>
                            </span>
                          )}
                          {ex.grip && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
                              Kiểu cầm: <strong className="text-white">{ex.grip}</strong>
                            </span>
                          )}
                          {ex.setupBadges?.map((badge) => (
                            <span
                              key={badge}
                              className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      )}

                      {ex.steps && ex.steps.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Các bước thực hiện
                          </p>
                          <ol className="space-y-1">
                            {ex.steps.map((step, idx) => (
                              <li key={idx} className="flex items-start gap-2 leading-relaxed">
                                <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-lime-400/15 text-lime-300 text-[10px] font-bold shrink-0 mt-0.5 tabular-nums">
                                  {idx + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {ex.breathingTempo && (
                        <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-[11px] text-sky-200 flex items-start gap-1.5">
                          <Wind className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-sky-300">Nhịp thở & Tempo:</strong>{' '}
                            {ex.breathingTempo}
                          </span>
                        </div>
                      )}

                      {ex.commonMistakes && ex.commonMistakes.length > 0 && (
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 space-y-1 text-[11px] text-amber-100">
                          <p className="font-bold text-amber-300 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>Lỗi sai cần tránh</span>
                          </p>
                          <ul className="list-disc list-inside space-y-0.5 text-amber-100/90">
                            {ex.commonMistakes.map((mistake, idx) => (
                              <li key={idx}>{mistake}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {ex.muscleWikiUrl && (
                        <a
                          href={ex.muscleWikiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-lime-400/60 text-xs font-semibold text-lime-300 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>Xem video 2 góc độ trên MuscleWiki</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Quick Create Custom Exercise */}
          <div className="pt-2">
            {showQuickCreate ? (
              <form
                onSubmit={handleQuickCreate}
                className="rounded-xl border border-slate-700 bg-[#0D111A] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-lime-300">
                    Tạo bài tập nhanh ngoài danh sách
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowQuickCreate(false)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
                <div className="grid sm:grid-cols-[1fr_140px] gap-2">
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Tên bài tập..."
                    className="min-h-[44px] rounded-xl bg-[#121620] border border-slate-700 px-3 text-sm text-white focus:border-lime-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={customMuscle}
                    onChange={(e) => setCustomMuscle(e.target.value)}
                    placeholder="Nhóm cơ"
                    className="min-h-[44px] rounded-xl bg-[#121620] border border-slate-700 px-3 text-sm text-white focus:border-lime-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-lime-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Thêm vào buổi hôm nay
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowQuickCreate(true)}
                className="w-full min-h-[44px] rounded-xl border border-dashed border-slate-700 hover:border-lime-400 text-xs font-semibold text-slate-300 hover:text-lime-300 cursor-pointer"
              >
                + Tạo bài tập nhanh ngoài danh sách
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-slate-800 bg-[#0E121B] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Xong ({selectedExerciseNames.length} bài đã chọn)
          </button>
        </div>
      </div>
    </dialog>
  );
}
