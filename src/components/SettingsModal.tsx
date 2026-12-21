import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { FORM_TAGS, type AppState, type FormTag } from '../types/workout';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncMessage: string | null;
  onSyncNow: () => void;
  appState: AppState;
  onImportState: (next: AppState) => void;
  onResetTemplates: () => void;
}

export function SettingsModal({
  open,
  onClose,
  user,
  syncStatus,
  syncMessage,
  onSyncNow,
  appState,
  onImportState,
  onResetTemplates,
}: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMsg, setAuthMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      setAuthMsg(null);
      dialog.close();
    }
  }, [open]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMsg(null);
    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setAuthMsg({ type: 'ok', text: 'Đăng nhập thành công! Đang đồng bộ...' });
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setAuthMsg({
          type: 'ok',
          text: 'Đăng ký thành công! Nếu Supabase yêu cầu xác nhận email, hãy kiểm tra hộp thư.',
        });
      }
      setPassword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi xác thực';
      setAuthMsg({ type: 'err', text: msg });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setAuthMsg(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kttrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppState>;
        if (!Array.isArray(parsed.templates) || !Array.isArray(parsed.sessions)) {
          throw new Error('File JSON không đúng định dạng KTtrack.');
        }
        const validTemplates = parsed.templates.every(
          (t) =>
            t &&
            typeof t === 'object' &&
            typeof t.id === 'string' &&
            typeof t.name === 'string' &&
            Array.isArray(t.exercises)
        );
        const validSessions = parsed.sessions.every(
          (s) =>
            s &&
            typeof s === 'object' &&
            typeof s.id === 'string' &&
            typeof s.templateName === 'string' &&
            Array.isArray(s.exercises)
        );
        if (!validTemplates || !validSessions) {
          throw new Error('Dữ liệu templates hoặc sessions trong file JSON bị lỗi cấu trúc.');
        }
        const sanitizedSessions = parsed.sessions.map((s) => ({
          ...s,
          exercises: s.exercises.map((ex) => ({
            ...ex,
            formTag:
              ex.formTag && ex.formTag in FORM_TAGS
                ? (ex.formTag as FormTag)
                : null,
          })),
        }));
        const normalized: AppState = {
          templates: parsed.templates,
          sessions: sanitizedSessions,
          metrics: Array.isArray(parsed.metrics) ? parsed.metrics : [],
          settings: {
            ...appState.settings,
            ...(parsed.settings && typeof parsed.settings === 'object'
              ? parsed.settings
              : {}),
          },
          deletedSessionIds: [],
          deletedTemplateIds: [],
        };
        onImportState(normalized);
        setAuthMsg({ type: 'ok', text: 'Đã nhập dữ liệu JSON thành công!' });
      } catch (err) {
        setAuthMsg({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không thể đọc file JSON.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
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
      className="m-auto w-[92vw] max-w-lg rounded-2xl border border-slate-800 bg-[#121620] text-slate-100 p-0 shadow-2xl"
    >
      <div className="p-4 sm:p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white">Cài đặt & Đồng bộ Cloud</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Supabase Cloud Sync */}
        <section className="space-y-3 rounded-xl border border-slate-800 bg-[#0D111A] p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {user ? (
                <Cloud className="w-5 h-5 text-emerald-400" />
              ) : (
                <CloudOff className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <h3 className="text-sm font-bold text-white">
                  Đồng bộ đám mây (Supabase)
                </h3>
                <p className="text-xs text-slate-400">
                  {user
                    ? `Đã đăng nhập: ${user.email}`
                    : 'Đăng nhập để đồng bộ giữa điện thoại & máy tính'}
                </p>
              </div>
            </div>
          </div>

          {user ? (
            <div className="space-y-2.5">
              {syncMessage && (
                <p className="text-xs text-slate-300 bg-slate-800/70 rounded-lg px-2.5 py-1.5">
                  {syncMessage}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={syncStatus === 'syncing'}
                  className="flex-1 min-h-[40px] rounded-xl bg-lime-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {syncStatus === 'syncing' ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-2.5">
              <div className="flex gap-1 rounded-lg bg-[#121620] p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 min-h-[44px] flex items-center justify-center rounded-md text-xs font-semibold cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-lime-400 text-slate-950'
                      : 'text-slate-400'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`flex-1 min-h-[44px] flex items-center justify-center rounded-md text-xs font-semibold cursor-pointer ${
                    authMode === 'signup'
                      ? 'bg-lime-400 text-slate-950'
                      : 'text-slate-400'
                  }`}
                >
                  Tạo tài khoản
                </button>
              </div>

              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email của bạn"
                className="w-full min-h-[40px] rounded-xl bg-[#121620] border border-slate-700 px-3 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                className="w-full min-h-[40px] rounded-xl bg-[#121620] border border-slate-700 px-3 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[42px] rounded-xl bg-lime-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {authMode === 'login' ? (
                  <LogIn className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>
                  {authLoading
                    ? 'Đang xử lý...'
                    : authMode === 'login'
                      ? 'Đăng nhập & Đồng bộ'
                      : 'Đăng ký tài khoản'}
                </span>
              </button>
            </form>
          )}

          {authMsg && (
            <p
              className={`text-xs rounded-lg px-2.5 py-2 ${
                authMsg.type === 'ok'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {authMsg.text}
            </p>
          )}
        </section>

        {/* Backup & Restore */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sao lưu & Khôi phục Offline (JSON)
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] rounded-xl bg-[#1A2030] hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-lime-400" />
              <span>Xuất JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[42px] rounded-xl bg-[#1A2030] hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-sky-400" />
              <span>Nhập JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Khôi phục danh sách 31 bài tập mặc định? (Lịch sử buổi tập đã lưu vẫn được giữ nguyên)'
                )
              ) {
                onResetTemplates();
              }
            }}
            className="w-full min-h-[40px] rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục danh sách 31 bài tập mặc định</span>
          </button>
        </section>
      </div>
    </dialog>
  );
}
