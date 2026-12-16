import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Beef,
  ClipboardList,
  Cloud,
  CloudOff,
  Dumbbell,
  History,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { AnalyticsView } from './components/AnalyticsView';
import { HistoryView } from './components/HistoryView';
import { NutritionView } from './components/NutritionView';
import { RestTimerBar } from './components/RestTimerBar';
import { SettingsModal } from './components/SettingsModal';
import { TemplateEditorView } from './components/TemplateEditorView';
import { createDefaultTemplates } from './data/defaultTemplates';
import { playTimerBeep } from './lib/sound';
import { supabase } from './lib/supabase';
import {
  loadLocalState,
  saveLocalState,
  syncWithSupabase,
} from './lib/syncEngine';
import type {
  AppState,
  DailyMetric,
  UserSettings,
  WorkoutSession,
  WorkoutTemplate,
} from './types/workout';

type TabKey = 'workout' | 'history' | 'analytics' | 'nutrition' | 'templates';

const TABS: Array<{ key: TabKey; label: string; icon: typeof Dumbbell }> = [
  { key: 'workout', label: 'Tập luyện', icon: Dumbbell },
  { key: 'history', label: 'Lịch sử', icon: History },
  { key: 'analytics', label: 'Biểu đồ', icon: TrendingUp },
  { key: 'nutrition', label: 'Protein', icon: Beef },
  { key: 'templates', label: 'Giáo án', icon: ClipboardList },
];

export function App() {
  const [appState, setAppState] = useState<AppState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<TabKey>('workout');
  const [editingSession, setEditingSession] = useState<WorkoutSession | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Supabase Auth & Sync State
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'error'
  >('idle');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Rest Timer State
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [timerTotal, setTimerTotal] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Save to localStorage whenever appState changes
  useEffect(() => {
    saveLocalState(appState);
  }, [appState]);

  const runSync = useCallback(
    async (targetUser: User | null, stateToSync: AppState) => {
      if (!targetUser || !navigator.onLine) return;
      setSyncStatus('syncing');
      try {
        const merged = await syncWithSupabase(targetUser.id, stateToSync);
        setAppState(merged);
        setSyncStatus('synced');
        setSyncMessage(
          `Đồng bộ lúc ${new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          })}`
        );
      } catch (err) {
        setSyncStatus('error');
        setSyncMessage(
          err instanceof Error ? `Lỗi đồng bộ: ${err.message}` : 'Lỗi đồng bộ'
        );
      }
    },
    []
  );

  // Listen to Supabase Auth state
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) {
        void runSync(u, loadLocalState());
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        void runSync(u, loadLocalState());
      } else {
        setSyncStatus('idle');
        setSyncMessage(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [runSync]);

  // Auto-sync when coming back online
  useEffect(() => {
    const onOnline = () => {
      if (user) void runSync(user, appState);
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [user, appState, runSync]);

  // Rest Timer Countdown Interval
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          playTimerBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const startTimer = (seconds: number) => {
    setTimerTotal(seconds);
    setTimerRemaining(seconds);
    setTimerRunning(true);
  };

  const adjustTimer = (delta: number) => {
    setTimerRemaining((prev) => {
      const next = Math.max(0, prev + delta);
      if (next <= 0) {
        setTimerRunning(false);
      }
      return next;
    });
    setTimerTotal((prev) => Math.max(15, prev + delta));
  };

  const handleSetCompleted = () => {
    if (appState.settings.autoRestTimer) {
      startTimer(appState.settings.defaultRestSeconds || 90);
    }
  };

  const updateStateAndSync = (updater: (prev: AppState) => AppState) => {
    setAppState((prev) => {
      const next = updater(prev);
      if (user && navigator.onLine) {
        void runSync(user, next);
      }
      return next;
    });
  };

  const handleSaveSession = (session: WorkoutSession) => {
    updateStateAndSync((prev) => {
      const exists = prev.sessions.some((s) => s.id === session.id);
      const nextSessions = exists
        ? prev.sessions.map((s) => (s.id === session.id ? session : s))
        : [session, ...prev.sessions];
      return { ...prev, sessions: nextSessions };
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    updateStateAndSync((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
      deletedSessionIds: [...prev.deletedSessionIds, sessionId],
    }));
  };

  const handleSaveTemplates = (
    templates: WorkoutTemplate[],
    deletedTemplateId?: string
  ) => {
    updateStateAndSync((prev) => ({
      ...prev,
      templates,
      deletedTemplateIds: deletedTemplateId
        ? [...prev.deletedTemplateIds, deletedTemplateId]
        : prev.deletedTemplateIds,
    }));
  };

  const handleUpsertMetric = (metric: DailyMetric) => {
    updateStateAndSync((prev) => {
      const exists = prev.metrics.some((m) => m.metricDate === metric.metricDate);
      const nextMetrics = exists
        ? prev.metrics.map((m) => (m.metricDate === metric.metricDate ? metric : m))
        : [metric, ...prev.metrics];
      return { ...prev, metrics: nextMetrics };
    });
  };

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    updateStateAndSync((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#090B10]/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-lime-400 to-emerald-500 text-slate-950 flex items-center justify-center font-black shadow-md shadow-lime-400/20">
              <Dumbbell className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white leading-none">
                KT<span className="text-lime-400">track</span>
              </h1>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                Lịch tập cá nhân • Double Progression Coach
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-lime-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Sync & Settings Button */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Cài đặt và đồng bộ"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#121620] hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {user ? (
              <Cloud
                className={`w-4 h-4 ${
                  syncStatus === 'error'
                    ? 'text-rose-400'
                    : syncStatus === 'syncing'
                      ? 'text-amber-400 animate-pulse'
                      : 'text-emerald-400'
                }`}
              />
            ) : (
              <CloudOff className="w-4 h-4 text-slate-400" />
            )}
            <Settings className="w-4 h-4 text-slate-300" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 pt-4">
        {activeTab === 'workout' && (
          <ActiveWorkoutView
            templates={appState.templates}
            sessions={appState.sessions}
            editingSession={editingSession}
            onCancelEdit={() => setEditingSession(null)}
            onSaveSession={handleSaveSession}
            onSetCompleted={handleSetCompleted}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            sessions={appState.sessions}
            onEditSession={(ses) => {
              setEditingSession(ses);
              setActiveTab('workout');
            }}
            onDeleteSession={handleDeleteSession}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            templates={appState.templates}
            sessions={appState.sessions}
          />
        )}

        {activeTab === 'nutrition' && (
          <NutritionView
            metrics={appState.metrics}
            settings={appState.settings}
            onUpsertMetric={handleUpsertMetric}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'templates' && (
          <TemplateEditorView
            templates={appState.templates}
            onSaveTemplates={handleSaveTemplates}
          />
        )}
      </main>

      {/* Floating Rest Timer Bar */}
      <RestTimerBar
        remainingSeconds={timerRemaining}
        totalSeconds={timerTotal}
        isRunning={timerRunning}
        autoStart={appState.settings.autoRestTimer}
        onStartPreset={startTimer}
        onAdjust={adjustTimer}
        onTogglePause={() => setTimerRunning((r) => !r)}
        onStop={() => {
          setTimerRunning(false);
          setTimerRemaining(0);
        }}
        onToggleAutoStart={() =>
          handleUpdateSettings({ autoRestTimer: !appState.settings.autoRestTimer })
        }
      />

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800/90 bg-[#090B10]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-[62px]">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                  active ? 'text-lime-400' : 'text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Settings & Cloud Sync Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        syncStatus={syncStatus}
        syncMessage={syncMessage}
        onSyncNow={() => void runSync(user, appState)}
        appState={appState}
        onImportState={(imported) =>
          updateStateAndSync(() => ({
            ...imported,
            deletedSessionIds: [],
            deletedTemplateIds: [],
          }))
        }
        onResetTemplates={() =>
          updateStateAndSync((prev) => ({
            ...prev,
            templates: createDefaultTemplates(),
          }))
        }
      />
    </div>
  );
}

export default App;
