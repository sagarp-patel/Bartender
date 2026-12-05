import type { Drink, Pour, Pump } from './types';

/** Largest single drink we allow, as a guard against typos like 1500 ml. */
export const MAX_DRINK_ML = 400;

export const normalize = (s: string) => s.trim().toLowerCase();

export const totalMl = (drink: Drink) => drink.parts.reduce((sum, p) => sum + p.ml, 0);

export type Resolution =
  | { ok: true; pours: Pour[] }
  | { ok: false; missing: string[] };

/** Map a recipe onto whatever is loaded on the pumps right now. */
export function resolveDrink(drink: Drink, pumps: Pump[]): Resolution {
  const byIngredient = new Map<string, number>();
  for (const pump of pumps) {
    const key = normalize(pump.ingredient);
    if (key && !byIngredient.has(key)) byIngredient.set(key, pump.id);
  }

  const totals = new Map<number, number>();
  const missing: string[] = [];
  for (const part of drink.parts) {
    const pumpId = byIngredient.get(normalize(part.ingredient));
    if (pumpId === undefined) {
      missing.push(part.ingredient);
      continue;
    }
    totals.set(pumpId, (totals.get(pumpId) ?? 0) + part.ml);
  }

  if (missing.length > 0) return { ok: false, missing };
  const pours = [...totals.entries()]
    .map(([pump, ml]) => ({ pump, ml }))
    .sort((a, b) => a.pump - b.pump);
  return { ok: true, pours };
}

export function validateDrink(drink: Drink): string | null {
  if (!drink.name.trim()) return 'Give the drink a name.';
  if (drink.parts.length === 0) return 'Add at least one ingredient.';
  for (const part of drink.parts) {
    if (!part.ingredient.trim()) return 'Every ingredient needs a name.';
    if (!Number.isFinite(part.ml) || part.ml <= 0) return `Enter an amount for ${part.ingredient}.`;
  }
  if (totalMl(drink) > MAX_DRINK_ML) return `That's over ${MAX_DRINK_ML} ml total. Check the amounts.`;
  return null;
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
