/** Heure locale au format "HH:MM" (24 h). */
export type TimeString = string;
/** Date locale au format "YYYY-MM-DD". */
export type DateKey = string;

export type ThemeMode = 'light' | 'dark' | 'system';
export type Language = 'fr';
export type Priority = 'high' | 'medium' | 'low';

export type FocusProfileId = 'p25_5' | 'p45_10' | 'p50_10' | 'custom';

export interface FocusProfile {
  id: FocusProfileId;
  label: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
}

export type NotificationKind =
  | 'focusStart'
  | 'focusEnd'
  | 'break'
  | 'water'
  | 'movement'
  | 'lunch'
  | 'eatingOpen'
  | 'eatingClosing'
  | 'dayEnd';

export interface Settings {
  version: number;
  onboarded: boolean;
  language: Language;

  dayStart: TimeString;
  dayEnd: TimeString;
  lunchStart: TimeString;
  lunchEnd: TimeString;

  focusProfile: FocusProfileId;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  /** La pause démarre seule à la fin d'une session. */
  autoStartBreaks: boolean;
  /** La session suivante démarre seule à la fin d'une pause. */
  autoStartFocus: boolean;

  waterGoalMl: number;
  glassSizeMl: number;
  hydrationDuringLunch: boolean;

  movementIntervalMinutes: number;
  movementDurationMinutes: number;

  eatingStart: TimeString;
  eatingEnd: TimeString;
  lastMealReminderMinutes: number;

  notifications: Record<NotificationKind, boolean>;
  soundEnabled: boolean;
  volume: number;
  vibration: boolean;

  /** Personnage 3D qui annonce les rappels en bas de l'écran. */
  companionEnabled: boolean;
  /** Le personnage lit ses messages à voix haute. */
  companionVoice: boolean;

  theme: ThemeMode;
  reduceMotion: boolean;
  weightTracking: boolean;
}

export type EventStatus = 'pending' | 'done' | 'skipped' | 'snoozed';

export interface EventState {
  status: EventStatus;
  /** Décalage cumulé en minutes appliqué par les reports. */
  snoozeMinutes: number;
  updatedAt: number;
}

export interface WaterEntry {
  id: string;
  ml: number;
  at: number;
  slotId?: string;
}

export interface MovementEntry {
  id: string;
  movementId: string;
  at: number;
  durationSeconds: number;
  /** Rappel du planning validé par ce mouvement. */
  eventId?: string;
}

export interface FocusLogEntry {
  id: string;
  startedAt: number;
  endedAt: number;
  minutes: number;
  taskId: string | null;
  /** Bloc du planning couvert par la session. */
  eventId?: string;
  /** Bloc coché à la main, sans minuteur. */
  manual?: boolean;
}

export type MealSlot = 'lunch' | 'snack' | 'dinner';

export interface Meal {
  id: string;
  slot: MealSlot;
  name: string;
  time: TimeString;
  foods: string[];
  portion: string;
  notes: string;
  eaten: boolean;
}

export interface DayRecord {
  date: DateKey;
  water: WaterEntry[];
  movements: MovementEntry[];
  focusLog: FocusLogEntry[];
  meals: Meal[];
  events: Record<string, EventState>;
  fastStartedAt: number | null;
  fastEndedAt: number | null;
  weightKg: number | null;
  notes: string;
}

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  plannedSessions: number;
  doneSessions: number;
  completed: boolean;
  createdAt: number;
}

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  /** Horodatage du dernier démarrage/reprise. */
  startedAt: number | null;
  /** Temps déjà écoulé avant la dernière mise en pause. */
  elapsedBeforePauseMs: number;
  durationMs: number;
  completedSessions: number;
  taskId: string | null;
  date: DateKey;
}

export interface MovementStep {
  text: string;
}

export interface MovementDefinition {
  id: string;
  name: string;
  family: 'circulation' | 'étirement' | 'renforcement' | 'posture';
  durationSeconds: number;
  repetitions?: string;
  steps: string[];
  safety: string;
  alt: string;
}
