export const PUMP_COUNT = 6;

/** One bottle/line hooked to a pump. Empty string = nothing loaded. */
export type Pump = {
  id: number; // 1..PUMP_COUNT
  ingredient: string;
};

/** Recipes reference ingredients by name, not pump number,
 *  so swapping bottles around never breaks a recipe. */
export type Part = {
  ingredient: string;
  ml: number;
};

export type Drink = {
  id: string;
  name: string;
  parts: Part[];
};

export type Settings = {
  /** Host (and optional port) of the Pi, e.g. "bartender.local:8000" or "192.168.1.50:8000". */
  host: string;
  /** Fake every request so the app can be used with no hardware. */
  demoMode: boolean;
};

/** What we send to the Pi: ml per pump. */
export type Pour = {
  pump: number;
  ml: number;
};

export type BartenderStatus = {
  ok: boolean;
  busy: boolean;
  pumps: number;
  version?: string;
};
