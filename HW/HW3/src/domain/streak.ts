import { z } from 'zod';

export const MatchOutcomeSchema = z.enum(['W', 'D', 'L']);
export type MatchOutcome = z.infer<typeof MatchOutcomeSchema>;

export const MatchResultSchema = z.object({
  id: z.string().min(1),
  matchday: z.number().int().positive(),
  opponent: z.string().trim().min(1).max(80),
  venue: z.enum(['Home', 'Away']),
  goalsFor: z.number().int().min(0).max(20),
  goalsAgainst: z.number().int().min(0).max(20),
  outcome: MatchOutcomeSchema,
  playedAt: z.iso.datetime(),
});

export type MatchResult = z.infer<typeof MatchResultSchema>;

export const StandingRowSchema = z.object({
  clubId: z.string().min(1),
  clubName: z.string().min(1),
  played: z.number().int().min(0),
  won: z.number().int().min(0),
  drawn: z.number().int().min(0),
  lost: z.number().int().min(0),
  goalDifference: z.number().int(),
  points: z.number().int().min(0),
  form: z.array(MatchOutcomeSchema).max(5),
});

export type StandingRow = z.infer<typeof StandingRowSchema>;

export const FanReactionSchema = z.object({
  id: z.string().min(1),
  supporterName: z.string().trim().min(2, 'Supporter name must be at least 2 characters.').max(40),
  section: z.enum(['North Stand', 'Away End', 'Tactics Desk', 'Matchday Watch']),
  sentiment: z.enum(['Alarm', 'Constructive', 'Hopeful']),
  message: z.string().trim().min(5, 'Reaction message must be at least 5 characters.').max(280),
  createdAt: z.iso.datetime(),
});

export type FanReaction = z.infer<typeof FanReactionSchema>;

export function deriveOutcome(goalsFor: number, goalsAgainst: number): MatchOutcome {
  if (goalsFor > goalsAgainst) return 'W';
  if (goalsFor < goalsAgainst) return 'L';
  return 'D';
}

/**
 * Pure calculation of the current active consecutive losing streak from chronological
 * match results (ordered oldest -> newest or unsorted by matchday).
 */
export function calculateConsecutiveLosingStreak(matches: readonly MatchResult[]): number {
  if (matches.length === 0) {
    return 0;
  }
  const ordered = [...matches].sort((a, b) => a.matchday - b.matchday);
  let streak = 0;
  for (let i = ordered.length - 1; i >= 0; i -= 1) {
    if (ordered[i]?.outcome === 'L') {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function calculateLongestLosingStreak(matches: readonly MatchResult[]): number {
  if (matches.length === 0) {
    return 0;
  }
  const ordered = [...matches].sort((a, b) => a.matchday - b.matchday);
  let best = 0;
  let current = 0;
  for (const match of ordered) {
    if (match.outcome === 'L') {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 0;
    }
  }
  return best;
}

export interface RelegationMetrics {
  rank: number;
  totalClubs: number;
  isSecondFromBottom: boolean;
  isInRelegationZone: boolean;
  pointsToSafety: number;
  pointsAboveBottom: number;
  safetyClubName: string;
  bottomClubName: string;
}

export function sortStandings(rows: readonly StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    return a.clubName.localeCompare(b.clubName);
  });
}

export function applyMatchToClubStanding(
  rows: readonly StandingRow[],
  clubId: string,
  match: MatchResult,
): StandingRow[] {
  const updated = rows.map((row) => {
    if (row.clubId !== clubId) {
      return row;
    }
    const ptsDelta = match.outcome === 'W' ? 3 : match.outcome === 'D' ? 1 : 0;
    const gdDelta = match.goalsFor - match.goalsAgainst;
    const nextForm = [...row.form, match.outcome].slice(-5);
    return {
      ...row,
      played: row.played + 1,
      won: row.won + (match.outcome === 'W' ? 1 : 0),
      drawn: row.drawn + (match.outcome === 'D' ? 1 : 0),
      lost: row.lost + (match.outcome === 'L' ? 1 : 0),
      goalDifference: row.goalDifference + gdDelta,
      points: row.points + ptsDelta,
      form: nextForm,
    };
  });
  return sortStandings(updated);
}

/**
 * Computes relegation delta metrics for the target club relative to the last safe
 * spot (index = length - 4, e.g. 17th in a 20-team league, or index 1 in a 5-team slice)
 * and the bottom-placed club (last index).
 */
export function computeRelegationMetrics(
  rows: readonly StandingRow[],
  clubId: string,
  relegationSlots = 3,
): RelegationMetrics {
  const sorted = sortStandings(rows);
  const index = sorted.findIndex((r) => r.clubId === clubId);
  if (index === -1 || sorted.length === 0) {
    return {
      rank: 0,
      totalClubs: sorted.length,
      isSecondFromBottom: false,
      isInRelegationZone: false,
      pointsToSafety: 0,
      pointsAboveBottom: 0,
      safetyClubName: 'N/A',
      bottomClubName: 'N/A',
    };
  }

  const club = sorted[index]!;
  const safeIndex = Math.max(0, sorted.length - relegationSlots - 1);
  const safetyClub = sorted[safeIndex]!;
  const bottomClub = sorted[sorted.length - 1]!;

  const rank = index + 1;
  const isSecondFromBottom = sorted.length >= 2 && index === sorted.length - 2;
  const isInRelegationZone = index >= sorted.length - relegationSlots;

  return {
    rank,
    totalClubs: sorted.length,
    isSecondFromBottom,
    isInRelegationZone,
    pointsToSafety: Math.max(0, safetyClub.points - club.points),
    pointsAboveBottom: club.points - bottomClub.points,
    safetyClubName: safetyClub.clubName,
    bottomClubName: bottomClub.clubName,
  };
}
