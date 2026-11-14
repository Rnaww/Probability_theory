import type { BatchResult } from '../analysis/shuffleStatistics';
export interface RiffleState {
  deck: number[];
  count: number;
  batch: BatchResult | null;
}
export interface PerfectState {
  deck: number[];
  count: number;
  history: number[][];
  selected: number;
}
export interface SeedState {
  bits: number;
  visited: number[];
  input: string;
  deck: number[];
  lastSeed: number | null;
  verifiedSeed: number | null;
}
export interface Evidence<T> {
  capturedAt: string;
  data: T;
}
export interface AppState {
  version: 1;
  introSeen: boolean;
  riffle: RiffleState;
  perfect: PerfectState;
  seed: SeedState;
  evidence: {
    case001: Evidence<RiffleState> | null;
    case002: Evidence<PerfectState> | null;
    case003: Evidence<SeedState> | null;
  };
}
export type CaseId = 'case001' | 'case002' | 'case003';
