import type { DayRecord, Settings, Task } from '@/types';
import { createEmptyDay } from '@/storage/repository';
import { dateKey, parseTime, shiftDateKey, timestampAt, dateFromKey } from '@/lib/time';
import { buildWaterSlots } from '@/lib/hydration';
import { MOVEMENTS } from './movements';

/** Générateur pseudo-aléatoire déterministe : l'historique de démonstration est stable. */
function seeded(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const MEAL_TEMPLATES: Array<{ name: string; foods: string[]; portion: string }> = [
  { name: 'Bol de quinoa et légumes rôtis', foods: ['Quinoa', 'Courgette', 'Poivron', 'Feta'], portion: '1 bol' },
  { name: 'Poulet citron et haricots verts', foods: ['Poulet', 'Haricots verts', 'Huile d’olive'], portion: '1 assiette' },
  { name: 'Soupe de lentilles corail', foods: ['Lentilles corail', 'Carotte', 'Cumin'], portion: '1 grand bol' },
  { name: 'Saumon, patate douce, épinards', foods: ['Saumon', 'Patate douce', 'Épinards'], portion: '1 assiette' },
  { name: 'Omelette aux champignons et salade', foods: ['Œufs', 'Champignons', 'Roquette'], portion: '2 œufs' },
];

/** Six journées passées, cohérentes avec les réglages, pour que les statistiques aient du sens. */
export function buildDemoDays(settings: Settings, today = new Date()): DayRecord[] {
  const random = seeded(20260824);
  const slots = buildWaterSlots(settings);
  const days: DayRecord[] = [];

  for (let offset = 6; offset >= 1; offset -= 1) {
    const key = shiftDateKey(dateKey(today), -offset);
    const date = dateFromKey(key);
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const day = createEmptyDay(key);
    const completion = 0.62 + random() * 0.38;

    slots.forEach((slot, index) => {
      if (index / slots.length > completion) return;
      day.water.push({
        id: `demo-water-${key}-${index}`,
        ml: slot.volumeMl,
        at: timestampAt(date, `${String(Math.floor(slot.minutes / 60)).padStart(2, '0')}:${String(slot.minutes % 60).padStart(2, '0')}`),
        slotId: slot.id,
      });
    });

    const movementCount = 2 + Math.floor(random() * 4);
    for (let i = 0; i < movementCount; i += 1) {
      const movement = MOVEMENTS[Math.floor(random() * MOVEMENTS.length)] ?? MOVEMENTS[0];
      day.movements.push({
        id: `demo-move-${key}-${i}`,
        movementId: movement.id,
        at: timestampAt(date, '09:50') + i * 55 * 60_000,
        durationSeconds: movement.durationSeconds,
      });
    }

    const sessions = 3 + Math.floor(random() * 3);
    for (let i = 0; i < sessions; i += 1) {
      const startedAt = timestampAt(date, settings.dayStart) + i * 60 * 60_000;
      day.focusLog.push({
        id: `demo-focus-${key}-${i}`,
        startedAt,
        endedAt: startedAt + settings.focusMinutes * 60_000,
        minutes: settings.focusMinutes,
        taskId: null,
      });
    }

    const lunchTemplate = MEAL_TEMPLATES[Math.floor(random() * MEAL_TEMPLATES.length)] ?? MEAL_TEMPLATES[0];
    const dinnerTemplate = MEAL_TEMPLATES[Math.floor(random() * MEAL_TEMPLATES.length)] ?? MEAL_TEMPLATES[1];
    day.meals = [
      { id: `demo-meal-${key}-1`, slot: 'lunch', name: lunchTemplate.name, time: '12:30', foods: lunchTemplate.foods, portion: lunchTemplate.portion, notes: '', eaten: true },
      { id: `demo-meal-${key}-2`, slot: 'snack', name: 'Yaourt nature et amandes', time: '16:30', foods: ['Yaourt', 'Amandes'], portion: '1 pot', notes: '', eaten: random() > 0.4 },
      { id: `demo-meal-${key}-3`, slot: 'dinner', name: dinnerTemplate.name, time: random() > 0.25 ? '19:15' : '20:30', foods: dinnerTemplate.foods, portion: dinnerTemplate.portion, notes: '', eaten: true },
    ];

    day.fastStartedAt = null;
    day.fastEndedAt = null;
    day.weightKg = Number((66.4 - (6 - offset) * 0.12 + (random() - 0.5) * 0.3).toFixed(1));
    days.push(day);
  }

  return days;
}

export function buildDemoTasks(now = Date.now()): Task[] {
  return [
    { id: 'demo-task-1', title: 'Relire le dossier client et annoter les points bloquants', priority: 'high', plannedSessions: 2, doneSessions: 0, completed: false, createdAt: now - 3 * 86_400_000 },
    { id: 'demo-task-2', title: 'Préparer la réunion d’équipe de jeudi', priority: 'medium', plannedSessions: 1, doneSessions: 0, completed: false, createdAt: now - 2 * 86_400_000 },
    { id: 'demo-task-3', title: 'Trier la boîte mail et archiver les fils clos', priority: 'low', plannedSessions: 1, doneSessions: 1, completed: true, createdAt: now - 86_400_000 },
  ];
}

/** Repas prévus pour aujourd'hui, alignés sur la fenêtre alimentaire réglée. */
export function buildTodayMeals(settings: Settings): DayRecord['meals'] {
  const eatingStart = parseTime(settings.eatingStart);
  const eatingEnd = parseTime(settings.eatingEnd);
  const format = (minutes: number) =>
    `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return [
    { id: 'meal-today-lunch', slot: 'lunch', name: 'Déjeuner', time: format(eatingStart + 30), foods: [], portion: '', notes: '', eaten: false },
    { id: 'meal-today-snack', slot: 'snack', name: 'Collation', time: format(eatingStart + 270), foods: [], portion: '', notes: '', eaten: false },
    { id: 'meal-today-dinner', slot: 'dinner', name: 'Dîner', time: format(eatingEnd - 60), foods: [], portion: '', notes: '', eaten: false },
  ];
}
