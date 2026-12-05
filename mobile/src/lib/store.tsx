import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { newId } from './recipes';
import { PUMP_COUNT, type Drink, type Pump, type Settings } from './types';

const STORAGE_KEY = 'smart-bartender/v1';

type State = {
  pumps: Pump[];
  drinks: Drink[];
  settings: Settings;
};

/** First-run example setup so the app isn't empty. Edit or delete freely. */
const initialState: State = {
  pumps: ['Vodka', 'Tequila', 'Rum', 'Triple Sec', 'Lime Juice', 'Cranberry Juice'].map((ingredient, i) => ({
    id: i + 1,
    ingredient,
  })),
  drinks: [
    {
      id: newId(),
      name: 'Margarita',
      parts: [
        { ingredient: 'Tequila', ml: 50 },
        { ingredient: 'Triple Sec', ml: 25 },
        { ingredient: 'Lime Juice', ml: 25 },
      ],
    },
    {
      id: newId(),
      name: 'Cosmopolitan',
      parts: [
        { ingredient: 'Vodka', ml: 40 },
        { ingredient: 'Triple Sec', ml: 15 },
        { ingredient: 'Cranberry Juice', ml: 30 },
        { ingredient: 'Lime Juice', ml: 15 },
      ],
    },
    {
      id: newId(),
      name: 'Vodka Cranberry',
      parts: [
        { ingredient: 'Vodka', ml: 45 },
        { ingredient: 'Cranberry Juice', ml: 120 },
      ],
    },
  ],
  settings: { host: 'bartender.local:8000', demoMode: true },
};

type Store = State & {
  ready: boolean;
  saveDrink: (drink: Drink) => void;
  deleteDrink: (id: string) => void;
  setPumpIngredient: (pumpId: number, ingredient: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
};

const StoreContext = createContext<Store | null>(null);

function sanitize(raw: unknown): State {
  const s = (raw ?? {}) as Partial<State>;
  const pumps = Array.from({ length: PUMP_COUNT }, (_, i) => ({
    id: i + 1,
    ingredient: s.pumps?.find((p) => p.id === i + 1)?.ingredient ?? '',
  }));
  return {
    pumps,
    drinks: Array.isArray(s.drinks) ? s.drinks : [],
    settings: { ...initialState.settings, ...s.settings },
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => {
        if (json) setState(sanitize(JSON.parse(json)));
      })
      .catch(() => {
        // Corrupt or unreadable storage: keep defaults rather than crash.
      })
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const saveDrink = useCallback((drink: Drink) => {
    setState((s) => {
      const exists = s.drinks.some((d) => d.id === drink.id);
      return { ...s, drinks: exists ? s.drinks.map((d) => (d.id === drink.id ? drink : d)) : [...s.drinks, drink] };
    });
  }, []);

  const deleteDrink = useCallback((id: string) => {
    setState((s) => ({ ...s, drinks: s.drinks.filter((d) => d.id !== id) }));
  }, []);

  const setPumpIngredient = useCallback((pumpId: number, ingredient: string) => {
    setState((s) => ({ ...s, pumps: s.pumps.map((p) => (p.id === pumpId ? { ...p, ingredient } : p)) }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const value = useMemo(
    () => ({ ...state, ready, saveDrink, deleteDrink, setPumpIngredient, updateSettings }),
    [state, ready, saveDrink, deleteDrink, setPumpIngredient, updateSettings],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
