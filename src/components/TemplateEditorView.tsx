import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { parseTargetRepsRange } from '../lib/progression';
import { generateUuid } from '../lib/syncEngine';
import type { ExerciseTemplate, WorkoutTemplate } from '../types/workout';

interface TemplateEditorViewProps {
  templates: WorkoutTemplate[];
  onSaveTemplates: (templates: WorkoutTemplate[], deletedTemplateId?: string) => void;
}

export function TemplateEditorView({
  templates,
  onSaveTemplates,
}: TemplateEditorViewProps) {
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? '');
  const [newDayName, setNewDayName] = useState('');
  const [editingExId, setEditingExId] = useState<string | null>(null);

  const activeTemplate =
    templates.find((t) => t.id === selectedId) ?? templates[0] ?? null;

  const updateActiveTemplate = (patch: Partial<WorkoutTemplate>) => {
    if (!activeTemplate) return;
    const now = new Date().toISOString();
    const updated = templates.map((t) =>
      t.id === activeTemplate.id ? { ...t, ...patch, updatedAt: now } : t
    );
    onSaveTemplates(updated);
  };

  const handleAddTemplate = () => {
    const name = newDayName.trim();
    if (!name) return;
    const newTpl: WorkoutTemplate = {
      id: generateUuid(),
      name: name.toUpperCase(),
      subtitle: 'Buổi tập tùy chỉnh',
      sortOrder: templates.length,
      exercises: [],
      updatedAt: new Date().toISOString(),
    };
    onSaveTemplates([...templates, newTpl]);
    setSelectedId(newTpl.id);
    setNewDayName('');
  };

  const handleDeleteTemplate = (tpl: WorkoutTemplate) => {
    if (templates.length <= 1) {
      window.alert('Cần giữ lại ít nhất 1 buổi tập trong giáo án.');
      return;
    }
    if (!window.confirm(`Xóa buổi tập "${tpl.name}"?`)) return;
    const remaining = templates
      .filter((t) => t.id !== tpl.id)
      .map((t, idx) => ({ ...t, sortOrder: idx }));
    onSaveTemplates(remaining, tpl.id);
    setSelectedId(remaining[0]?.id ?? '');
  };

  const handleAddExercise = () => {
    if (!activeTemplate) return;
    const newEx: ExerciseTemplate = {
      id: generateUuid(),
      name: 'Bài tập mới',
      muscleGroup: 'Nhóm cơ',
      sets: 3,
      targetReps: '8–12',
      minReps: 8,
      maxReps: 12,
      defaultNote: '',
      personalNotes: '',
    };
    updateActiveTemplate({
      exercises: [...activeTemplate.exercises, newEx],
    });
    setEditingExId(newEx.id);
  };

  const handleUpdateExercise = (exId: string, patch: Partial<ExerciseTemplate>) => {
    if (!activeTemplate) return;
    const nextExercises = activeTemplate.exercises.map((ex) => {
      if (ex.id !== exId) return ex;
      const merged = { ...ex, ...patch };
      if (patch.targetReps !== undefined) {
        const range = parseTargetRepsRange(patch.targetReps);
        merged.minReps = range.minReps;
        merged.maxReps = range.maxReps;
      }
      return merged;
    });
    updateActiveTemplate({ exercises: nextExercises });
  };

  const handleMoveExercise = (idx: number, dir: -1 | 1) => {
    if (!activeTemplate) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= activeTemplate.exercises.length) return;
    const copy = [...activeTemplate.exercises];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    updateActiveTemplate({ exercises: copy });
  };

  const handleDeleteExercise = (exId: string) => {
    if (!activeTemplate) return;
    updateActiveTemplate({
      exercises: activeTemplate.exercises.filter((e) => e.id !== exId),
    });
  };

  return (
    <div className="space-y-4 pb-48 md:pb-28">
      {/* Header & Add Template */}
      <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-white">Chỉnh sửa giáo án</h2>
          <p className="text-xs text-slate-400">
            Thêm/sửa buổi tập, thay đổi thứ tự bài, Sets, Target Reps & Ghi chú kỹ thuật
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newDayName}
            onChange={(e) => setNewDayName(e.target.value)}
            placeholder="Tên buổi mới (vd: ARMS, FULL BODY)..."
            className="flex-1 min-h-[42px] rounded-xl bg-[#0D111A] border border-slate-800 px-3 text-sm text-white focus:border-lime-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddTemplate}
            className="min-h-[42px] px-4 rounded-xl bg-lime-400 text-slate-950 font-bold text-sm flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm buổi</span>
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedId(t.id);
                setEditingExId(null);
              }}
              className={`shrink-0 min-h-[40px] px-3.5 rounded-xl border text-xs font-bold cursor-pointer ${
                activeTemplate?.id === t.id
                  ? 'bg-lime-400 text-slate-950 border-lime-300'
                  : 'bg-[#1A2030] text-slate-300 border-slate-800'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* Active Template Editor */}
      {activeTemplate && (
        <div className="rounded-2xl border border-slate-800 bg-[#121620] p-4 space-y-4">
          <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold uppercase text-slate-400">
                Tên buổi tập
              </span>
              <input
                type="text"
                value={activeTemplate.name}
                onChange={(e) => updateActiveTemplate({ name: e.target.value })}
                className="w-full min-h-[42px] rounded-xl bg-[#0D111A] border border-slate-800 px-3 text-sm font-bold text-white focus:border-lime-400 focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold uppercase text-slate-400">
                Nhóm cơ / Mô tả
              </span>
              <input
                type="text"
                value={activeTemplate.subtitle}
                onChange={(e) => updateActiveTemplate({ subtitle: e.target.value })}
                className="w-full min-h-[42px] rounded-xl bg-[#0D111A] border border-slate-800 px-3 text-sm text-slate-200 focus:border-lime-400 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => handleDeleteTemplate(activeTemplate)}
              className="min-h-[42px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Xóa buổi</span>
            </button>
          </div>

          {/* Exercises List */}
          <div className="space-y-2.5">
            {activeTemplate.exercises.map((ex, idx) => {
              const isEditing = editingExId === ex.id;
              return (
                <div
                  key={ex.id}
                  className="rounded-xl border border-slate-800 bg-[#0D111A] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-white">
                        {idx + 1}. {ex.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {ex.muscleGroup} • {ex.sets} sets × {ex.targetReps} reps
                        {ex.defaultNote ? ` • ${ex.defaultNote}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveExercise(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Chuyển lên"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveExercise(idx, 1)}
                        disabled={idx === activeTemplate.exercises.length - 1}
                        aria-label="Chuyển xuống"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingExId(isEditing ? null : ex.id)}
                        aria-label="Sửa bài tập"
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer ${
                          isEditing
                            ? 'bg-lime-400 text-slate-950'
                            : 'bg-slate-800 text-lime-300'
                        }`}
                      >
                        {isEditing ? (
                          <X className="w-4 h-4" />
                        ) : (
                          <Edit3 className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExercise(ex.id)}
                        aria-label="Xóa bài tập"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-rose-500/15 text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
                      <label className="space-y-1">
                        <span className="text-[11px] text-slate-400">Tên bài tập</span>
                        <input
                          type="text"
                          value={ex.name}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, { name: e.target.value })
                          }
                          className="w-full min-h-[38px] rounded-lg bg-[#121620] border border-slate-700 px-2.5 text-sm text-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-slate-400">Nhóm cơ</span>
                        <input
                          type="text"
                          value={ex.muscleGroup}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, { muscleGroup: e.target.value })
                          }
                          className="w-full min-h-[38px] rounded-lg bg-[#121620] border border-slate-700 px-2.5 text-sm text-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-slate-400">Số Sets</span>
                        <input
                          type="number"
                          min={1}
                          max={15}
                          value={ex.sets}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, {
                              sets: Math.min(15, Math.max(1, Number(e.target.value) || 1)),
                            })
                          }
                          className="w-full min-h-[38px] rounded-lg bg-[#121620] border border-slate-700 px-2.5 text-sm text-white"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-slate-400">
                          Mục tiêu Reps (vd: 8–12)
                        </span>
                        <input
                          type="text"
                          value={ex.targetReps}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, { targetReps: e.target.value })
                          }
                          className="w-full min-h-[38px] rounded-lg bg-[#121620] border border-slate-700 px-2.5 text-sm text-white"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="text-[11px] text-slate-400">
                          Ghi chú kỹ thuật mặc định
                        </span>
                        <input
                          type="text"
                          value={ex.defaultNote}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, { defaultNote: e.target.value })
                          }
                          className="w-full min-h-[38px] rounded-lg bg-[#121620] border border-slate-700 px-2.5 text-sm text-white"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="text-[11px] text-slate-400">
                          Lưu ý cá nhân chi tiết
                        </span>
                        <textarea
                          rows={2}
                          value={ex.personalNotes ?? ''}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, {
                              personalNotes: e.target.value,
                            })
                          }
                          className="w-full rounded-lg bg-[#121620] border border-slate-700 p-2.5 text-xs text-white"
                        />
                      </label>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingExId(null)}
                          className="min-h-[36px] px-4 rounded-lg bg-lime-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Xong</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddExercise}
            className="w-full min-h-[44px] rounded-xl border border-dashed border-slate-700 hover:border-lime-400 text-sm font-semibold text-lime-300 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm bài tập vào buổi {activeTemplate.name}</span>
          </button>
        </div>
      )}
    </div>
  );
}
