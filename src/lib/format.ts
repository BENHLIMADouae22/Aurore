/** Formatages courts réutilisés dans l'interface. */
export function formatMl(ml: number): string {
  if (ml >= 1000) return `${(ml / 1000).toFixed(ml % 1000 === 0 ? 1 : 2).replace('.', ',')} L`;
  return `${Math.round(ml)} ml`;
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)} %`;
}

export function formatWeight(kg: number): string {
  return `${kg.toFixed(1).replace('.', ',')} kg`;
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count > 1 ? plural : singular}`;
}
