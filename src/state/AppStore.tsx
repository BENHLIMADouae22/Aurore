import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { buildDemoDays, buildDemoTasks, buildTodayMeals } from '@/data/demo';
import { createId } from '@/lib/id';
import { createTimer, restoreTimer, syncIdleTimer } from '@/lib/focus';
import { enqueueMessage, type CompanionMessage } from '@/lib/companion';
import {
  addFocusEntry,
  addMovementEntry,
  addWaterEntry,
  applyEventStatus,
  carryOverFast,
  removeWaterEntry,
} from '@/lib/dayActions';
import { dateKey, shiftDateKey } from '@/lib/time';
import {
  clearAll,
  createEmptyDay,
  deleteTask as removeTaskFromDb,
  loadAllDays,
  loadDay,
  loadFlag,
  loadSettings,
  loadTasks,
  loadTimer,
  saveDay,
  saveFlag,
  saveSettings,
  saveTask,
  saveTimer,
} from '@/storage/repository';
import type {
  DateKey,
  DayRecord,
  EventStatus,
  Meal,
  Settings,
  Task,
  TimerState,
} from '@/types';

export interface Alert {
  id: string;
  title: string;
  body: string;
  eventId?: string;
  actionable: boolean;
  createdAt: number;
}

interface AppState {
  ready: boolean;
  settings: Settings;
  day: DayRecord;
  tasks: Task[];
  timer: TimerState;
  history: DayRecord[];
  alerts: Alert[];
  companionQueue: CompanionMessage[];
}

type Action =
  | { type: 'hydrate'; settings: Settings; day: DayRecord; tasks: Task[]; timer: TimerState; history: DayRecord[] }
  | { type: 'settings/patch'; patch: Partial<Settings> }
  | { type: 'day/set'; day: DayRecord }
  | { type: 'day/update'; update: (day: DayRecord, settings: Settings) => DayRecord }
  | { type: 'tasks/set'; tasks: Task[] }
  | { type: 'timer/set'; timer: TimerState }
  | { type: 'history/set'; history: DayRecord[] }
  | { type: 'alert/push'; alert: Alert }
  | { type: 'alert/dismiss'; id: string }
  | { type: 'companion/say'; message: CompanionMessage }
  | { type: 'companion/dismiss'; id: string }
  | { type: 'companion/clear' };

const initialState: AppState = {
  ready: false,
  settings: DEFAULT_SETTINGS,
  day: createEmptyDay(dateKey()),
  tasks: [],
  timer: createTimer(DEFAULT_SETTINGS, 'focus'),
  history: [],
  alerts: [],
  companionQueue: [],
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return {
        ...state,
        ready: true,
        settings: action.settings,
        day: action.day,
        tasks: action.tasks,
        timer: action.timer,
        history: action.history,
      };
    case 'settings/patch': {
      const settings = { ...state.settings, ...action.patch };
      const durationChanged = (['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes'] as const).some(
        (key) => settings[key] !== state.settings[key],
      );
      return { ...state, settings, timer: durationChanged ? syncIdleTimer(state.timer, settings) : state.timer };
    }
    case 'day/set':
      return { ...state, day: action.day };
    case 'day/update':
      return { ...state, day: action.update(state.day, state.settings) };
    case 'tasks/set':
      return { ...state, tasks: action.tasks };
    case 'timer/set':
      return { ...state, timer: action.timer };
    case 'history/set':
      return { ...state, history: action.history };
    case 'alert/push':
      return { ...state, alerts: [...state.alerts.filter((a) => a.id !== action.alert.id), action.alert].slice(-4) };
    case 'alert/dismiss':
      return { ...state, alerts: state.alerts.filter((alert) => alert.id !== action.id) };
    case 'companion/say':
      return { ...state, companionQueue: enqueueMessage(state.companionQueue, action.message) };
    case 'companion/dismiss':
      return { ...state, companionQueue: state.companionQueue.filter((message) => message.id !== action.id) };
    case 'companion/clear':
      return { ...state, companionQueue: [] };
    default:
      return state;
  }
}

export interface AppApi extends AppState {
  updateSettings: (patch: Partial<Settings>) => void;
  addWater: (ml: number) => void;
  removeWater: (id: string) => void;
  /** « Terminé » alimente aussi le suivi (eau, mouvement, concentration) ; « pending » annule. */
  setEventStatus: (eventId: string, status: EventStatus, snoozeMinutes?: number) => void;
  logMovement: (movementId: string, durationSeconds: number) => void;
  logFocusSession: (minutes: number, taskId: string | null, endedAt?: number) => void;
  addTask: (title: string, priority: Task['priority'], plannedSessions: number) => void;
  updateTask: (task: Task) => void;
  removeTask: (id: string) => void;
  setTimer: (timer: TimerState) => void;
  upsertMeal: (meal: Meal) => void;
  removeMeal: (id: string) => void;
  startFast: () => void;
  endFast: () => void;
  setWeight: (kg: number | null) => void;
  setNotes: (notes: string) => void;
  pushAlert: (alert: Omit<Alert, 'id' | 'createdAt'> & { id?: string }) => void;
  dismissAlert: (id: string) => void;
  say: (message: Omit<CompanionMessage, 'id'>) => void;
  dismissCompanion: (id: string) => void;
  clearCompanion: () => void;
  refreshHistory: () => Promise<void>;
  rolloverDay: () => Promise<void>;
  resetEverything: () => Promise<void>;
}

const AppContext = createContext<AppApi | null>(null);

const DEMO_FLAG = 'demoSeeded';

/** Journée prête à l'emploi : repas du jour préparés, jeûne de la veille poursuivi. */
async function openDay(date: DateKey, settings: Settings): Promise<DayRecord> {
  const [stored, previous] = await Promise.all([loadDay(date), loadDay(shiftDateKey(date, -1))]);
  const day = carryOverFast(stored, previous);
  return day.meals.length === 0 ? { ...day, meals: buildTodayMeals(settings) } : day;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const settings = await loadSettings();
      const today: DateKey = dateKey();
      const alreadySeeded = await loadFlag(DEMO_FLAG);

      if (!alreadySeeded) {
        const demoDays = buildDemoDays(settings);
        await Promise.all(demoDays.map((day) => saveDay(day)));
        await Promise.all(buildDemoTasks().map((task) => saveTask(task)));
        await saveFlag(DEMO_FLAG, true);
      }

      const [day, tasks, storedTimer, history] = await Promise.all([
        openDay(today, settings),
        loadTasks(),
        loadTimer(),
        loadAllDays(),
      ]);

      const timer = restoreTimer(storedTimer, settings, Date.now());

      if (cancelled) return;
      dispatch({ type: 'hydrate', settings, day, tasks, timer, history });
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!state.ready) return;
    void saveSettings(state.settings);
  }, [state.ready, state.settings]);

  useEffect(() => {
    if (!state.ready) return;
    void saveDay(state.day);
  }, [state.ready, state.day]);

  useEffect(() => {
    if (!state.ready) return;
    void saveTimer(state.timer);
  }, [state.ready, state.timer]);

  const api = useMemo<AppApi>(() => {
    const updateDay = (update: (day: DayRecord, settings: Settings) => DayRecord) => dispatch({ type: 'day/update', update });
    const patchDay = (patch: Partial<DayRecord>) => updateDay((day) => ({ ...day, ...patch }));

    return {
      ...state,
      updateSettings: (patch) => dispatch({ type: 'settings/patch', patch }),
      addWater: (ml) => updateDay((day, settings) => addWaterEntry(day, settings, ml, Date.now())),
      removeWater: (id) => updateDay((day) => removeWaterEntry(day, id, Date.now())),
      setEventStatus: (eventId, status, snoozeMinutes) =>
        updateDay((day, settings) => applyEventStatus(day, settings, eventId, status, Date.now(), snoozeMinutes)),
      logMovement: (movementId, durationSeconds) =>
        updateDay((day, settings) => addMovementEntry(day, settings, movementId, durationSeconds, Date.now())),
      logFocusSession: (minutes, taskId, endedAt = Date.now()) => {
        updateDay((day, settings) => addFocusEntry(day, settings, { minutes, taskId, endedAt }));
        if (taskId) {
          const task = state.tasks.find((item) => item.id === taskId);
          if (task) {
            const updated: Task = { ...task, doneSessions: task.doneSessions + 1 };
            void saveTask(updated);
            dispatch({ type: 'tasks/set', tasks: state.tasks.map((t) => (t.id === task.id ? updated : t)) });
          }
        }
      },
      addTask: (title, priority, plannedSessions) => {
        const task: Task = {
          id: createId('task'),
          title,
          priority,
          plannedSessions: Math.max(1, plannedSessions),
          doneSessions: 0,
          completed: false,
          createdAt: Date.now(),
        };
        void saveTask(task);
        dispatch({ type: 'tasks/set', tasks: [...state.tasks, task] });
      },
      updateTask: (task) => {
        void saveTask(task);
        dispatch({ type: 'tasks/set', tasks: state.tasks.map((item) => (item.id === task.id ? task : item)) });
      },
      removeTask: (id) => {
        void removeTaskFromDb(id);
        dispatch({ type: 'tasks/set', tasks: state.tasks.filter((item) => item.id !== id) });
      },
      setTimer: (timer) => dispatch({ type: 'timer/set', timer }),
      upsertMeal: (meal) =>
        updateDay((day) => ({
          ...day,
          meals: day.meals.some((item) => item.id === meal.id)
            ? day.meals.map((item) => (item.id === meal.id ? meal : item))
            : [...day.meals, meal],
        })),
      removeMeal: (id) => updateDay((day) => ({ ...day, meals: day.meals.filter((meal) => meal.id !== id) })),
      startFast: () => patchDay({ fastStartedAt: Date.now(), fastEndedAt: null }),
      endFast: () => patchDay({ fastEndedAt: Date.now() }),
      setWeight: (kg) => patchDay({ weightKg: kg }),
      setNotes: (notes) => patchDay({ notes }),
      pushAlert: (alert) =>
        dispatch({
          type: 'alert/push',
          alert: { ...alert, id: alert.id ?? createId('alert'), createdAt: Date.now() },
        }),
      dismissAlert: (id) => dispatch({ type: 'alert/dismiss', id }),
      say: (message) => dispatch({ type: 'companion/say', message: { ...message, id: createId('say') } }),
      dismissCompanion: (id) => dispatch({ type: 'companion/dismiss', id }),
      clearCompanion: () => dispatch({ type: 'companion/clear' }),
      refreshHistory: async () => {
        const history = await loadAllDays();
        dispatch({ type: 'history/set', history });
      },
      rolloverDay: async () => {
        const today = dateKey();
        if (today === state.day.date) return;
        const next = await openDay(today, state.settings);
        dispatch({ type: 'day/set', day: next });
        dispatch({ type: 'timer/set', timer: createTimer(state.settings, 'focus') });
        const history = await loadAllDays();
        dispatch({ type: 'history/set', history });
      },
      resetEverything: async () => {
        await clearAll();
        const settings = { ...DEFAULT_SETTINGS, onboarded: true };
        const day = { ...createEmptyDay(dateKey()), meals: buildTodayMeals(settings) };
        await saveSettings(settings);
        await saveDay(day);
        // Sans ce drapeau, les données de démonstration reviendraient au prochain lancement.
        await saveFlag(DEMO_FLAG, true);
        dispatch({
          type: 'hydrate',
          settings,
          day,
          tasks: [],
          timer: createTimer(settings, 'focus'),
          history: [day],
        });
      },
    };
  }, [state]);

  return <AppContext.Provider value={api}>{children}</AppContext.Provider>;
}

export function useApp(): AppApi {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp doit être utilisé dans <AppProvider>.');
  return context;
}

/** Recharge l'enregistrement du jour lorsque la date change (passage de minuit). */
export function useDayRollover(): void {
  const { ready, day, rolloverDay } = useApp();
  useEffect(() => {
    if (!ready) return;
    const interval = window.setInterval(() => {
      if (dateKey() !== day.date) void rolloverDay();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [ready, day.date, rolloverDay]);
}
