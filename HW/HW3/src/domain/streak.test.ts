import { describe, expect, it } from 'vitest';
import {
  applyMatchToClubStanding,
  calculateConsecutiveLosingStreak,
  calculateLongestLosingStreak,
  computeRelegationMetrics,
  deriveOutcome,
  type MatchResult,
  type StandingRow,
} from './streak';

function makeMatch(
  matchday: number,
  goalsFor: number,
  goalsAgainst: number,
): MatchResult {
  return {
    id: `m-${matchday}`,
    matchday,
    opponent: `Opponent ${matchday}`,
    venue: matchday % 2 === 0 ? 'Away' : 'Home',
    goalsFor,
    goalsAgainst,
    outcome: deriveOutcome(goalsFor, goalsAgainst),
    playedAt: `2026-12-${String(Math.min(28, matchday)).padStart(2, '0')}T15:00:00.000Z`,
  };
}

const SAMPLE_TABLE: StandingRow[] = [
  { clubId: 'c16', clubName: 'Harbor City FC', played: 18, won: 5, drawn: 5, lost: 8, goalDifference: -6, points: 20, form: ['W', 'L', 'D', 'L', 'W'] },
  { clubId: 'c17', clubName: 'Westbridge Utd', played: 18, won: 4, drawn: 6, lost: 8, goalDifference: -9, points: 18, form: ['D', 'L', 'W', 'L', 'D'] },
  { clubId: 'c18', clubName: 'Northvale Rovers', played: 18, won: 4, drawn: 4, lost: 10, goalDifference: -13, points: 16, form: ['L', 'L', 'D', 'W', 'L'] },
  { clubId: 'mandan', clubName: 'Man Dan FC', played: 18, won: 3, drawn: 3, lost: 12, goalDifference: -19, points: 12, form: ['L', 'L', 'L', 'L', 'L'] },
  { clubId: 'c20', clubName: 'Eastport Athletic', played: 18, won: 2, drawn: 4, lost: 12, goalDifference: -22, points: 10, form: ['L', 'D', 'L', 'L', 'L'] },
];

describe('Man Dan FC Streak-Edge & Relegation Regression Suite', () => {
  it('returns 0 consecutive losing streak on empty match history', () => {
    expect(calculateConsecutiveLosingStreak([])).toBe(0);
    expect(calculateLongestLosingStreak([])).toBe(0);
  });

  it('returns 0 when the latest match is a win or draw after a losing streak', () => {
    const withDrawBreak = [makeMatch(1, 0, 2), makeMatch(2, 1, 3), makeMatch(3, 1, 1)];
    const withWinBreak = [makeMatch(1, 0, 2), makeMatch(2, 1, 3), makeMatch(3, 2, 0)];

    expect(calculateConsecutiveLosingStreak(withDrawBreak)).toBe(0);
    expect(calculateConsecutiveLosingStreak(withWinBreak)).toBe(0);
    expect(calculateLongestLosingStreak(withWinBreak)).toBe(2);
  });

  it('handles unsorted matchdays accurately when counting trailing consecutive losses', () => {
    const unsorted = [
      makeMatch(5, 0, 3),
      makeMatch(2, 2, 1),
      makeMatch(4, 1, 2),
      makeMatch(3, 0, 1),
      makeMatch(1, 1, 1),
    ];
    expect(calculateConsecutiveLosingStreak(unsorted)).toBe(3);
  });

  it('counts single-loss streak accurately and increments on another defeat', () => {
    const oneLoss = [makeMatch(1, 2, 0), makeMatch(2, 0, 1)];
    expect(calculateConsecutiveLosingStreak(oneLoss)).toBe(1);

    const twoLosses = [...oneLoss, makeMatch(3, 1, 4)];
    expect(calculateConsecutiveLosingStreak(twoLosses)).toBe(2);
  });

  it('computes 2nd-from-bottom relegation delta accurately and updates standings on win', () => {
    const initial = computeRelegationMetrics(SAMPLE_TABLE, 'mandan', 3);
    expect(initial.isSecondFromBottom).toBe(true);
    expect(initial.isInRelegationZone).toBe(true);
    expect(initial.pointsToSafety).toBe(6); // Westbridge Utd (18) - Man Dan FC (12)
    expect(initial.pointsAboveBottom).toBe(2); // Man Dan FC (12) - Eastport Athletic (10)

    const afterWin = applyMatchToClubStanding(
      SAMPLE_TABLE,
      'mandan',
      makeMatch(19, 3, 0),
    );
    const nextMetrics = computeRelegationMetrics(afterWin, 'mandan', 3);
    expect(nextMetrics.pointsToSafety).toBe(3);
    expect(nextMetrics.pointsAboveBottom).toBe(5);
  });
});
