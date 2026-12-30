import { useEffect, useMemo } from 'react';
import { Card, Chip, SectionTitle } from '@/components/ui';
import { isFastingDayRespected } from '@/lib/fasting';
import { totalWater } from '@/lib/hydration';
import { formatMl, formatWeight } from '@/lib/format';
import { dateFromKey, dateKey, formatDuration, formatShortDate, formatWeekday, shiftDateKey } from '@/lib/time';
import { useApp } from '@/state/AppStore';
import type { DayRecord, Settings } from '@/types';

interface DayStat {
  date: string;
  waterMl: number;
  waterRatio: number;
  movements: number;
  focusMinutes: number;
  fastingRespected: boolean;
  weightKg: number | null;
}

function buildStats(settings: Settings, history: DayRecord[], today: DayRecord): DayStat[] {
  const byDate = new Map<string, DayRecord>();
  for (const record of history) byDate.set(record.date, record);
  byDate.set(today.date, today);

  const stats: DayStat[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = shiftDateKey(dateKey(), -offset);
    const record = byDate.get(key);
    if (!record) {
      stats.push({ date: key, waterMl: 0, waterRatio: 0, movements: 0, focusMinutes: 0, fastingRespected: false, weightKg: null });
      continue;
    }
    const waterMl = totalWater(record.water);
    stats.push({
      date: key,
      waterMl,
      waterRatio: settings.waterGoalMl > 0 ? Math.min(1, waterMl / settings.waterGoalMl) : 0,
      movements: record.movements.length,
      focusMinutes: record.focusLog.reduce((sum, entry) => sum + entry.minutes, 0),
      fastingRespected: isFastingDayRespected(settings, record),
      weightKg: record.weightKg,
    });
  }
  return stats;
}

function BarChart({
  stats,
  valueOf,
  maxValue,
  format,
  colors,
  ariaLabel,
}: {
  stats: DayStat[];
  valueOf: (stat: DayStat) => number;
  maxValue: number;
  format: (value: number) => string;
  colors: [string, string];
  ariaLabel: string;
}) {
  const safeMax = Math.max(1, maxValue);
  return (
    <div>
      <ul className="flex h-40 items-end gap-2" role="img" aria-label={ariaLabel}>
        {stats.map((stat) => {
          const value = valueOf(stat);
          const height = Math.max(3, (value / safeMax) * 100);
          return (
            <li key={stat.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[0.66rem] tabular-nums text-plum-400 dark:text-blush-200/70">{value > 0 ? format(value) : '—'}</span>
              <span className="flex min-h-0 w-full flex-1 items-end">
                <span
                  data-bar
                  className="w-full rounded-t-lg transition-[height] duration-500"
                  style={{ height: `${height}%`, backgroundImage: `linear-gradient(to top, ${colors[0]}, ${colors[1]})` }}
                />
              </span>
              <span className="text-[0.66rem] text-plum-400 dark:text-blush-200/70">{formatWeekday(dateFromKey(stat.date))}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Stats() {
  const { settings, day, history, refreshHistory } = useApp();

  useEffect(() => {
    void refreshHistory();
    // Rafraîchi une fois à l'ouverture de la page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => buildStats(settings, history, day), [settings, history, day]);
  const days = stats.filter((stat) => stat.waterMl > 0 || stat.focusMinutes > 0 || stat.movements > 0);

  const averageWater = days.length ? Math.round(days.reduce((sum, stat) => sum + stat.waterMl, 0) / days.length) : 0;
  const totalFocus = stats.reduce((sum, stat) => sum + stat.focusMinutes, 0);
  const totalMovements = stats.reduce((sum, stat) => sum + stat.movements, 0);
  const respected = stats.filter((stat) => stat.fastingRespected).length;
  const weights = stats.filter((stat) => stat.weightKg !== null);

  const todayStat = stats[stats.length - 1];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Card>
        <SectionTitle eyebrow="Aujourd’hui" title="Résumé du jour" />
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { label: 'Eau', value: formatMl(todayStat?.waterMl ?? 0), hint: `objectif ${formatMl(settings.waterGoalMl)}` },
            { label: 'Concentration', value: formatDuration(todayStat?.focusMinutes ?? 0), hint: 'sessions terminées' },
            { label: 'Mouvements', value: String(todayStat?.movements ?? 0), hint: 'micro-pauses actives' },
            { label: 'Jeûne', value: todayStat?.fastingRespected ? 'Respecté' : 'En cours', hint: `${settings.eatingStart} – ${settings.eatingEnd}` },
          ].map((item) => (
            <div key={item.label} className="card-quiet">
              <p className="eyebrow">{item.label}</p>
              <p className="mt-1 font-display text-2xl text-plum-700 dark:text-cream-50">{item.value}</p>
              <p className="text-xs text-plum-400 dark:text-blush-200/70">{item.hint}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle
            eyebrow="Sept derniers jours"
            title="Hydratation"
            action={<Chip tone="blush">moyenne {formatMl(averageWater)}</Chip>}
          />
          <BarChart
            stats={stats}
            valueOf={(stat) => stat.waterMl}
            maxValue={Math.max(settings.waterGoalMl, ...stats.map((stat) => stat.waterMl))}
            format={(value) => `${Math.round(value / 100) / 10} L`}
            colors={['#C4B5E4', '#DA8F98']}
            ariaLabel="Eau bue par jour sur les sept derniers jours"
          />
        </Card>

        <Card>
          <SectionTitle
            eyebrow="Sept derniers jours"
            title="Concentration"
            action={<Chip tone="lavender">{formatDuration(totalFocus)} au total</Chip>}
          />
          <BarChart
            stats={stats}
            valueOf={(stat) => stat.focusMinutes}
            maxValue={Math.max(60, ...stats.map((stat) => stat.focusMinutes))}
            format={(value) => `${value} min`}
            colors={['#A793D2', '#8B75BC']}
            ariaLabel="Minutes de concentration par jour"
          />
        </Card>

        <Card>
          <SectionTitle
            eyebrow="Sept derniers jours"
            title="Mouvements"
            action={<Chip tone="sage">{totalMovements} au total</Chip>}
          />
          <BarChart
            stats={stats}
            valueOf={(stat) => stat.movements}
            maxValue={Math.max(4, ...stats.map((stat) => stat.movements))}
            format={(value) => String(value)}
            colors={['#B9D2C0', '#8FB79B']}
            ariaLabel="Nombre de micro-pauses actives par jour"
          />
        </Card>

        <Card>
          <SectionTitle eyebrow="Sept derniers jours" title="Jeûne" action={<Chip tone="peach">{respected} jours respectés</Chip>} />
          <ul className="mt-2 space-y-2">
            {stats.map((stat) => (
              <li key={stat.date} className="flex items-center gap-3 text-sm">
                <span className="w-24 text-plum-400 dark:text-blush-200/70">
                  {formatWeekday(dateFromKey(stat.date))} {formatShortDate(dateFromKey(stat.date))}
                </span>
                <span
                  className={`h-2.5 flex-1 rounded-full ${
                    stat.fastingRespected ? 'bg-gradient-to-r from-peach-200 to-blush-300' : 'bg-cream-200 dark:bg-plum-700'
                  }`}
                />
                <span className="w-24 text-right text-xs text-plum-400 dark:text-blush-200/70">
                  {stat.fastingRespected ? 'respecté' : 'incomplet'}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {settings.weightTracking && weights.length > 0 ? (
        <Card>
          <SectionTitle eyebrow="Suivi facultatif" title="Poids" />
          <ul className="flex flex-wrap gap-2">
            {weights.map((stat) => (
              <li key={stat.date} className="card-quiet text-center">
                <p className="text-xs text-plum-400 dark:text-blush-200/70">{formatShortDate(dateFromKey(stat.date))}</p>
                <p className="font-display text-lg text-plum-700 dark:text-cream-50">{formatWeight(stat.weightKg as number)}</p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
