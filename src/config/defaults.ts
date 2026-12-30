import type { FocusProfile, FocusProfileId, Settings } from '@/types';

export const SETTINGS_VERSION = 1;

export const FOCUS_PROFILES: FocusProfile[] = [
  { id: 'p25_5', label: '25 / 5', focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, sessionsBeforeLongBreak: 4 },
  { id: 'p45_10', label: '45 / 10', focusMinutes: 45, shortBreakMinutes: 10, longBreakMinutes: 20, sessionsBeforeLongBreak: 3 },
  { id: 'p50_10', label: '50 / 10', focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20, sessionsBeforeLongBreak: 3 },
];

export function findProfile(id: FocusProfileId): FocusProfile | undefined {
  return FOCUS_PROFILES.find((p) => p.id === id);
}

export const DEFAULT_SETTINGS: Settings = {
  version: SETTINGS_VERSION,
  onboarded: false,
  language: 'fr',

  dayStart: '09:00',
  dayEnd: '15:30',
  lunchStart: '12:00',
  lunchEnd: '13:00',

  focusProfile: 'p50_10',
  focusMinutes: 50,
  shortBreakMinutes: 10,
  longBreakMinutes: 20,
  sessionsBeforeLongBreak: 3,

  waterGoalMl: 1500,
  glassSizeMl: 250,
  hydrationDuringLunch: false,

  movementIntervalMinutes: 60,
  movementDurationMinutes: 3,

  eatingStart: '12:00',
  eatingEnd: '20:00',
  lastMealReminderMinutes: 45,

  notifications: {
    focusStart: true,
    focusEnd: true,
    break: true,
    water: true,
    movement: true,
    lunch: true,
    eatingOpen: true,
    eatingClosing: true,
    dayEnd: true,
  },
  soundEnabled: true,
  volume: 0.6,
  vibration: true,

  theme: 'system',
  reduceMotion: false,
  weightTracking: false,
};

export const QUICK_WATER_AMOUNTS = [150, 250, 330, 500] as const;
export const GLASS_SIZES = [150, 200, 250, 330, 500, 750] as const;
