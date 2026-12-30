import { useEffect, useState } from 'react';
import { isValidTime } from '@/lib/time';
import { TextInput } from './index';

/**
 * Champs qui ne transmettent que des valeurs valides. La saisie en cours reste
 * locale : on peut vider le champ ou taper « 2000 » chiffre par chiffre sans
 * envoyer 0, 2 ou 20 au reste de l'application.
 */
export function NumberInput({
  value,
  min,
  max,
  step,
  id,
  className,
  onValue,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  id?: string;
  className?: string;
  onValue: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  return (
    <TextInput
      id={id}
      className={className}
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
        const next = Number(event.target.value);
        if (event.target.value !== '' && next >= min && next <= max) onValue(next);
      }}
      onBlur={() => {
        const next = draft === '' || !Number.isFinite(Number(draft)) ? value : Math.min(max, Math.max(min, Number(draft)));
        setDraft(String(next));
        if (next !== value) onValue(next);
      }}
    />
  );
}

export function TimeInput({ value, id, onValue }: { value: string; id?: string; onValue: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  return (
    <TextInput
      id={id}
      type="time"
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
        if (isValidTime(event.target.value)) onValue(event.target.value);
      }}
      onBlur={() => setDraft(value)}
    />
  );
}
