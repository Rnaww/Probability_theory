import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
  type ReactNode,
} from 'react';
import { orderedDeck } from '../analysis/sequenceAnalysis';
import type { AppState, CaseId } from './types';
export const STORAGE_KEY = 'rib-case052-v1';
export function initialState(): AppState {
  return {
    version: 1,
    introSeen: false,
    riffle: { deck: orderedDeck(), count: 0, batch: null },
    perfect: { deck: orderedDeck(), count: 0, history: [orderedDeck()], selected: 12 },
    seed: {
      bits: 32,
      visited: [32],
      input: '520052',
      deck: orderedDeck(),
      lastSeed: null,
      verifiedSeed: null,
    },
    evidence: { case001: null, case002: null, case003: null },
  };
}
const validDeck = (d: unknown): d is number[] =>
  Array.isArray(d) &&
  d.length === 52 &&
  new Set(d).size === 52 &&
  d.every((n) => Number.isInteger(n) && n >= 0 && n < 52);
function validRiffle(r: AppState['riffle']) {
  return (
    r &&
    validDeck(r.deck) &&
    Number.isInteger(r.count) &&
    r.count >= 0 &&
    r.count <= 12 &&
    (r.batch === null ||
      (Number.isInteger(r.batch.simulationCount) &&
        r.batch.simulationCount >= 100 &&
        r.batch.gsr.length === 13 &&
        [...r.batch.gsr, r.batch.baseline].every(
          (x) =>
            Number.isFinite(x.meanRising) &&
            Number.isFinite(x.meanAdjacency) &&
            x.histogram.length === 53 &&
            x.histogram.every((n) => Number.isInteger(n) && n >= 0) &&
            x.histogram.reduce((a, b) => a + b, 0) === r.batch!.simulationCount,
        )))
  );
}
function validPerfect(p: AppState['perfect']) {
  return (
    p &&
    validDeck(p.deck) &&
    Number.isInteger(p.count) &&
    p.count >= 0 &&
    p.history.length === p.count + 1 &&
    p.history.every(validDeck) &&
    Number.isInteger(p.selected) &&
    p.selected >= 0 &&
    p.selected < 52
  );
}
function validSeed(s: AppState['seed']) {
  return (
    s &&
    [8, 16, 32, 64, 128, 226, 256].includes(s.bits) &&
    Array.isArray(s.visited) &&
    s.visited.every((b) => [8, 16, 32, 64, 128, 226, 256].includes(b)) &&
    typeof s.input === 'string' &&
    validDeck(s.deck) &&
    [s.lastSeed, s.verifiedSeed].every(
      (n) => n === null || (Number.isInteger(n) && n >= 0 && n <= 4294967295),
    )
  );
}
export function restore(raw: string | null): AppState {
  if (!raw) return initialState();
  try {
    const s = JSON.parse(raw) as AppState;
    if (
      s.version !== 1 ||
      typeof s.introSeen !== 'boolean' ||
      !validRiffle(s.riffle) ||
      !validPerfect(s.perfect) ||
      !validSeed(s.seed) ||
      !s.evidence
    )
      return initialState();
    for (const id of ['case001', 'case002', 'case003'] as const) {
      if (!Object.hasOwn(s.evidence, id)) return initialState();
      const e = s.evidence[id];
      if (
        e &&
        (typeof e.capturedAt !== 'string' ||
          !{
            case001: () => validRiffle(e.data as AppState['riffle']),
            case002: () => validPerfect(e.data as AppState['perfect']),
            case003: () => validSeed(e.data as AppState['seed']),
          }[id]())
      )
        return initialState();
    }
    return s;
  } catch {
    return initialState();
  }
}
interface Store {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  capture: (id: CaseId) => void;
  storageAvailable: boolean;
}
const Context = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => {
    try {
      return restore(localStorage.getItem(STORAGE_KEY));
    } catch {
      return initialState();
    }
  });
  const [storageAvailable, setStorageAvailable] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      setStorageAvailable(false);
    }
  }, [state]);
  function capture(id: CaseId) {
    setState((s) => ({
      ...s,
      evidence: {
        ...s.evidence,
        [id]: {
          capturedAt: new Date().toISOString(),
          data: structuredClone(
            id === 'case001' ? s.riffle : id === 'case002' ? s.perfect : s.seed,
          ),
        },
      },
    }));
  }
  return (
    <Context.Provider value={{ state, setState, capture, storageAvailable }}>
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const c = useContext(Context);
  if (!c) throw new Error('Store unavailable');
  return c;
}
