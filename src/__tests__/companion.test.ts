import { describe, expect, it } from 'vitest';
import { enqueueMessage, greetingFor, pickLine, type CompanionMessage } from '@/lib/companion';
import type { NotificationKind } from '@/types';

const message = (id: string, kind: NotificationKind, eventId?: string): CompanionMessage => ({ id, kind, mood: 'idle', title: '', text: '', eventId });

describe('compagnon', () => {
  it('remplace un message du même type', () => {
    expect(enqueueMessage([message('a', 'water')], message('b', 'water')).map((m) => m.id)).toEqual(['b']);
  });

  it('fusionne fin de session et pause sans perdre l’action proposée', () => {
    const queue = enqueueMessage([message('a', 'break', 'movement-1')], message('b', 'focusEnd'));
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ id: 'b', eventId: 'movement-1' });
  });

  it('garde au plus trois messages, les plus récents', () => {
    const kinds: NotificationKind[] = ['water', 'movement', 'lunch', 'dayEnd'];
    const queue = kinds.reduce<CompanionMessage[]>((all, kind) => enqueueMessage(all, message(kind, kind)), []);
    expect(queue.map((m) => m.kind)).toEqual(['movement', 'lunch', 'dayEnd']);
  });

  it('varie ses répliques et ses salutations', () => {
    expect(pickLine('break', 0)).not.toBe(pickLine('break', 1));
    expect(greetingFor(9)).toMatch(/Bonjour/);
    expect(greetingFor(20)).toBe('Bonsoir');
  });
});
