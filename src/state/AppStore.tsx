import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { buildDemoDays, buildDemoTasks, buildTodayMeals } from '@/data/demo';
import { createId } from '@/lib/id';
import { createTimer, restoreTimer } from '@/lib/focus';
import { dateKey } from '@/lib/time';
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
  EventState,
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
}

type Action =
  | { type: 'hydrate'; settings: Settings; day: DayRecord; tasks: Task[]; timer: TimerState; history: DayRecord[] }
  | { type: 'settings/patch'; patch: Partial<Settings> }
  | { type: 'day/set'; day: DayRecord }
  | { type: 'day/patch'; patch: Partial<DayRecord> }
  | { type: 'event/status'; eventId: string; status: EventStatus; snoozeMinutes?: number }
  | { type: 'tasks/set'; tasks: Task[] }
  | { type: 'timer/set'; timer: TimerState }
  | { type: 'history/set'; history: DayRecord[] }
  | { type: 'alert/push'; alert: Alert }
  | { type: 'alert/dismiss'; id: string };

const initialState: AppState = {
  ready: false,
  settings: DEFAULT_SETTINGS,
  day: createEmptyDay(dateKey()),
  tasks: [],
  timer: createTimer(DEFAULT_SETTINGS, 'focus'),
  history: [],
  alerts: [],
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
    case 'settings/patch':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'day/set':
      return { ...state, day: action.day };
    case 'day/patch':
      return { ...state, day: { ...state.day, ...action.patch } };
    case 'event/status': {
      const previous: EventState | undefined = state.day.events[action.eventId];
      const next: EventState = {
        status: action.status,
        snoozeMinutes: (previous?.snoozeMinutes ?? 0) + (action.snoozeMinutes ?? 0),
        updatedAt: Date.now(),
      };
      return { ...state, day: { ...state.day, events: { ...state.day.events, [action.eventId]: next } } };
    }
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
    default:
      return state;
  }
}

export interface AppApi extends AppState {
  updateSettings: (patch: Partial<Settings>) => void;
  addWater: (ml: number, slotId?: string) => void;
  removeWater: (id: string) => void;
  setEventStatus: (eventId: string, status: EventStatus, snoozeMinutes?: number) => void;
  logMovement: (movementId: string, durationSeconds: number) => void;
  logFocusSession: (minutes: number, taskId: string | null) => void;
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
  refreshHistory: () => Promise<void>;
  rolloverDay: () => Promise<void>;
  resetEverything: () => Promise<void>;
}

const AppContext = createContext<AppApi | null>(null);

const DEMO_FLAG = 'demoSeeded';

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const readyRef = useRef(false);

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

      const [storedDay, tasks, storedTimer, history] = await Promise.all([
        loadDay(today),
        loadTasks(),
        loadTimer(),
        loadAllDays(),
      ]);

      const day = storedDay.meals.length === 0 ? { ...storedDay, meals: buildTodayMeals(settings) } : storedDay;
      const timer = restoreTimer(storedTimer, settings, Date.now());

      if (cancelled) return;
      readyRef.current = true;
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
    const patchDay = (patch: Partial<DayRecord>) => dispatch({ type: 'day/patch', patch });

    return {
      ...state,
      updateSettings: (patch) => dispatch({ type: 'settings/patch', patch }),
      addWater: (ml, slotId) =>
        dispatch({
          type: 'day/patch',
          patch: { water: [...state.day.water, { id: createId('water'), ml, at: Date.now(), slotId }] },
        }),
      removeWater: (id) => patchDay({ water: state.day.water.filter((entry) => entry.id !== id) }),
      setEventStatus: (eventId, status, snoozeMinutes) =>
        dispatch({ type: 'event/status', eventId, status, snoozeMinutes }),
      logMovement: (movementId, durationSeconds) =>
        patchDay({
          movements: [...state.day.movements, { id: createId('move'), movementId, at: Date.now(), durationSeconds }],
        }),
      logFocusSession: (minutes, taskId) => {
        const endedAt = Date.now();
        patchDay({
          focusLog: [
            ...state.day.focusLog,
            { id: createId('focus'), startedAt: endedAt - minutes * 60_000, endedAt, minutes, taskId },
          ],
        });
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
      upsertMeal: (meal) => {
        const exists = state.day.meals.some((item) => item.id === meal.id);
        patchDay({
          meals: exists ? state.day.meals.map((item) => (item.id === meal.id ? meal : item)) : [...state.day.meals, meal],
        });
      },
      removeMeal: (id) => patchDay({ meals: state.day.meals.filter((meal) => meal.id !== id) }),
      startFast: () => patchDay({ fastStartedAt: Date.now(), fastEndedAt: null }),
      endFast: () => patchDay({ fastEndedAt: Date.now(), fastStartedAt: null }),
      setWeight: (kg) => patchDay({ weightKg: kg }),
      setNotes: (notes) => patchDay({ notes }),
      pushAlert: (alert) =>
        dispatch({
          type: 'alert/push',
          alert: { ...alert, id: alert.id ?? createId('alert'), createdAt: Date.now() },
        }),
      dismissAlert: (id) => dispatch({ type: 'alert/dismiss', id }),
      refreshHistory: async () => {
        const history = await loadAllDays();
        dispatch({ type: 'history/set', history });
      },
      rolloverDay: async () => {
        const today = dateKey();
        if (today === state.day.date) return;
        const stored = await loadDay(today);
        const next = stored.meals.length === 0 ? { ...stored, meals: buildTodayMeals(state.settings) } : stored;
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
