import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  CLUB_ID,
  INITIAL_FAN_REACTIONS,
  INITIAL_MATCHES,
  INITIAL_STANDINGS,
} from './data/clubData';
import {
  FanReactionSchema,
  applyMatchToClubStanding,
  calculateConsecutiveLosingStreak,
  calculateLongestLosingStreak,
  computeRelegationMetrics,
  deriveOutcome,
  type FanReaction,
  type MatchOutcome,
  type MatchResult,
  type StandingRow,
} from './domain/streak';
import {
  subscribeWebVitals,
  trackCoreWebVital,
  type CoreWebVitalSample,
  type WebVitalName,
} from './lib/observability';

const OUTCOME_LABEL: Record<MatchOutcome, string> = {
  W: 'Win',
  D: 'Draw',
  L: 'Loss',
};

export default function App() {
  const [matches, setMatches] = useState<MatchResult[]>([...INITIAL_MATCHES]);
  const [standings, setStandings] = useState<StandingRow[]>([...INITIAL_STANDINGS]);
  const [reactions, setReactions] = useState<FanReaction[]>([...INITIAL_FAN_REACTIONS]);
  const [liveStatus, setLiveStatus] = useState('');

  // Match logger fields
  const opponentId = useId();
  const venueId = useId();
  const gfId = useId();
  const gaId = useId();
  const [opponent, setOpponent] = useState('Bayview Rovers');
  const [venue, setVenue] = useState<'Home' | 'Away'>('Home');
  const [goalsFor, setGoalsFor] = useState('0');
  const [goalsAgainst, setGoalsAgainst] = useState('2');
  const [matchError, setMatchError] = useState<string | null>(null);

  // Fan reaction form fields
  const fanNameId = useId();
  const fanSectionId = useId();
  const fanSentimentId = useId();
  const fanMessageId = useId();
  const [fanName, setFanName] = useState('');
  const [fanSection, setFanSection] = useState<FanReaction['section']>('North Stand');
  const [fanSentiment, setFanSentiment] = useState<FanReaction['sentiment']>('Constructive');
  const [fanMessage, setFanMessage] = useState('');
  const [fanError, setFanError] = useState<string | null>(null);

  // Sentry RUM Core Web Vitals state (LCP/INP in ms, CLS strictly dimensionless)
  const [vitals, setVitals] = useState<Record<WebVitalName, CoreWebVitalSample>>(() => ({
    LCP: trackCoreWebVital({ name: 'LCP', value: 1180 }),
    INP: trackCoreWebVital({ name: 'INP', value: 62 }),
    CLS: trackCoreWebVital({ name: 'CLS', value: 0.01 }),
  }));

  useEffect(() => {
    subscribeWebVitals((sample) => {
      setVitals((prev) => ({ ...prev, [sample.name]: sample }));
    });
  }, []);

  const losingStreak = useMemo(
    () => calculateConsecutiveLosingStreak(matches),
    [matches],
  );
  const longestStreak = useMemo(
    () => calculateLongestLosingStreak(matches),
    [matches],
  );
  const relegation = useMemo(
    () => computeRelegationMetrics(standings, CLUB_ID, 3),
    [standings],
  );

  function recordMatch(nextGoalsFor: number, nextGoalsAgainst: number, nextOpponent: string, nextVenue: 'Home' | 'Away') {
    const nextMatchday =
      matches.reduce((max, item) => Math.max(max, item.matchday), 0) + 1;
    const outcome = deriveOutcome(nextGoalsFor, nextGoalsAgainst);
    const created: MatchResult = {
      id: `md-${nextMatchday}-${crypto.randomUUID().slice(0, 6)}`,
      matchday: nextMatchday,
      opponent: nextOpponent,
      venue: nextVenue,
      goalsFor: nextGoalsFor,
      goalsAgainst: nextGoalsAgainst,
      outcome,
      playedAt: new Date().toISOString(),
    };

    const nextMatches = [...matches, created];
    setMatches(nextMatches);
    setStandings((prev) => applyMatchToClubStanding(prev, CLUB_ID, created));
    const nextStreak = calculateConsecutiveLosingStreak(nextMatches);
    setLiveStatus(
      `Matchday ${nextMatchday} logged (${OUTCOME_LABEL[outcome]} ${nextGoalsFor}-${nextGoalsAgainst} vs ${nextOpponent}). Active losing streak is now ${nextStreak}.`,
    );
  }

  function handleMatchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMatchError(null);
    const parsedFor = Number(goalsFor);
    const parsedAgainst = Number(goalsAgainst);
    if (!opponent.trim()) {
      setMatchError('Opponent club name is required.');
      return;
    }
    if (
      !Number.isInteger(parsedFor) ||
      !Number.isInteger(parsedAgainst) ||
      parsedFor < 0 ||
      parsedAgainst < 0 ||
      parsedFor > 20 ||
      parsedAgainst > 20
    ) {
      setMatchError('Goals must be whole numbers between 0 and 20.');
      return;
    }
    recordMatch(parsedFor, parsedAgainst, opponent.trim(), venue);
  }

  function handleReactionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFanError(null);
    const candidate = {
      id: `fan-${crypto.randomUUID().slice(0, 8)}`,
      supporterName: fanName,
      section: fanSection,
      sentiment: fanSentiment,
      message: fanMessage,
      createdAt: new Date().toISOString(),
    };
    const parsed = FanReactionSchema.safeParse(candidate);
    if (!parsed.success) {
      setFanError(parsed.error.issues[0]?.message ?? 'Invalid fan reaction.');
      return;
    }
    setReactions((prev) => [parsed.data, ...prev]);
    setFanName('');
    setFanMessage('');
    setLiveStatus(`Posted fan reaction from ${parsed.data.supporterName}.`);
  }

  const orderedMatches = [...matches].sort((a, b) => b.matchday - a.matchday);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="top-bar">
        <div>
          <span className="eyebrow">UIT S3T LAB 06 · HOMEWORK 3 · CI/CD &amp; SENTRY RUM</span>
          <h1>Man Dan FC Crisis &amp; Relegation Streak Tracker</h1>
          <p className="subtitle">
            Derived consecutive losing-streak engine, 2nd-from-bottom relegation table delta, fan reaction stories, and Sentry Core Web Vitals observability.
          </p>
        </div>

        <div className="quick-actions" role="group" aria-label="Matchday simulation shortcuts">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => recordMatch(0, 2, 'Matchday Rival FC', 'Away')}
          >
            Simulate Loss (0-2)
          </button>
          <button
            type="button"
            className="btn btn-success"
            onClick={() => recordMatch(2, 0, 'Matchday Rival FC', 'Home')}
          >
            Simulate Win (2-0)
          </button>
        </div>
      </header>

      <main id="main-content" className="main-stack">
        <section className="kpi-grid" aria-label="Club crisis metrics">
          <article className="kpi-card kpi-card--danger">
            <span className="kpi-label">CONSECUTIVE LOSING STREAK</span>
            <p className="kpi-value" data-testid="losing-streak-value">
              {losingStreak}
            </p>
            <p className="kpi-sub">
              {losingStreak === 0
                ? 'Streak broken — club earned points in the latest match'
                : `Season peak: ${longestStreak} consecutive defeats`}
            </p>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">RELEGATION POSITION</span>
            <p className="kpi-value" data-testid="relegation-rank">
              {relegation.isSecondFromBottom ? '19th (2nd Bottom)' : `${15 + relegation.rank}th`}
            </p>
            <p className="kpi-sub">
              {relegation.isInRelegationZone ? 'Inside relegation zone' : 'Above relegation line'}
            </p>
          </article>

          <article className="kpi-card">
            <span className="kpi-label">POINTS TO SAFETY (17TH)</span>
            <p className="kpi-value" data-testid="points-to-safety">
              -{relegation.pointsToSafety} pts
            </p>
            <p className="kpi-sub">
              Chasing {relegation.safetyClubName} · +{relegation.pointsAboveBottom} pts over bottom
            </p>
          </article>

          <article className="kpi-card kpi-card--telemetry">
            <span className="kpi-label">SENTRY RUM CORE WEB VITALS</span>
            <dl className="vitals-list">
              <div>
                <dt>LCP</dt>
                <dd>{Math.round(vitals.LCP.value)} ms ({vitals.LCP.rating})</dd>
              </div>
              <div>
                <dt>INP</dt>
                <dd>{Math.round(vitals.INP.value)} ms ({vitals.INP.rating})</dd>
              </div>
              <div>
                <dt>CLS</dt>
                <dd>{vitals.CLS.value.toFixed(2)} (unitless · {vitals.CLS.rating})</dd>
              </div>
            </dl>
          </article>
        </section>

        <p className="live-banner" role="status" aria-live="polite">
          {liveStatus || 'Ready for matchday updates. All streak metrics are derived purely from match history.'}
        </p>

        <section className="panel" aria-labelledby="standings-heading">
          <div className="section-heading-row">
            <div>
              <h2 id="standings-heading">Bottom-Five Relegation Standings</h2>
              <p className="muted-note">
                Outcome pills pair explicit text labels (W / D / L) with accessible descriptions (WCAG 1.4.1).
              </p>
            </div>
          </div>

          <div className="table-scroll">
            <table className="standings-table">
              <thead>
                <tr>
                  <th scope="col">Pos</th>
                  <th scope="col">Club</th>
                  <th scope="col">P</th>
                  <th scope="col">W</th>
                  <th scope="col">D</th>
                  <th scope="col">L</th>
                  <th scope="col">GD</th>
                  <th scope="col">Pts</th>
                  <th scope="col">Last 5</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((row, index) => {
                  const leaguePos = 16 + index;
                  const isTarget = row.clubId === CLUB_ID;
                  return (
                    <tr
                      key={row.clubId}
                      className={isTarget ? 'standings-row--highlight' : undefined}
                    >
                      <td>{leaguePos}</td>
                      <td>
                        <strong>{row.clubName}</strong>
                        {isTarget && (
                          <span className="badge badge-danger">
                            {relegation.isSecondFromBottom ? '2nd Bottom' : 'Tracked'}
                          </span>
                        )}
                      </td>
                      <td>{row.played}</td>
                      <td>{row.won}</td>
                      <td>{row.drawn}</td>
                      <td>{row.lost}</td>
                      <td>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td>
                      <td><strong>{row.points}</strong></td>
                      <td>
                        <div className="form-strip" aria-label={`Recent form for ${row.clubName}`}>
                          {row.form.map((code, idx) => (
                            <span
                              key={`${row.clubId}-${idx}`}
                              className={`form-pill form-pill--${code.toLowerCase()}`}
                              title={OUTCOME_LABEL[code]}
                            >
                              {code}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="two-col">
          <section className="panel" aria-labelledby="logger-heading">
            <h2 id="logger-heading">Log Official Matchday Result</h2>
            <p className="muted-note">
              Appends a match result, recalculates streak edges, and updates table rank atomically.
            </p>

            <form onSubmit={handleMatchSubmit} className="stack-form" noValidate>
              <div className="field-group">
                <label htmlFor={opponentId}>Opponent club</label>
                <input
                  id={opponentId}
                  type="text"
                  value={opponent}
                  onChange={(e) => setOpponent(e.target.value)}
                  required
                />
              </div>

              <div className="field-row">
                <div className="field-group">
                  <label htmlFor={venueId}>Venue</label>
                  <select
                    id={venueId}
                    value={venue}
                    onChange={(e) => setVenue(e.target.value as 'Home' | 'Away')}
                  >
                    <option value="Home">Home</option>
                    <option value="Away">Away</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor={gfId}>Man Dan Goals</label>
                  <input
                    id={gfId}
                    type="number"
                    min={0}
                    max={20}
                    value={goalsFor}
                    onChange={(e) => setGoalsFor(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor={gaId}>Opponent Goals</label>
                  <input
                    id={gaId}
                    type="number"
                    min={0}
                    max={20}
                    value={goalsAgainst}
                    onChange={(e) => setGoalsAgainst(e.target.value)}
                  />
                </div>
              </div>

              {matchError && (
                <p className="alert-error" role="alert">
                  {matchError}
                </p>
              )}

              <button type="submit" className="btn btn-primary">
                Record Match Result
              </button>
            </form>

            <h3 className="sub-heading">Recent Match History</h3>
            <ul className="match-list">
              {orderedMatches.slice(0, 6).map((item) => (
                <li key={item.id} className="match-item">
                  <span>
                    MD {item.matchday} · vs {item.opponent} ({item.venue})
                  </span>
                  <span className={`form-pill form-pill--${item.outcome.toLowerCase()}`}>
                    {OUTCOME_LABEL[item.outcome]} {item.goalsFor}-{item.goalsAgainst}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel" aria-labelledby="fans-heading">
            <h2 id="fans-heading">Post-Match Fan Reaction Stories</h2>
            <p className="muted-note">
              Validated with Zod v4; new supporter reactions announce cleanly via polite aria-live status.
            </p>

            <form onSubmit={handleReactionSubmit} className="stack-form" noValidate>
              <div className="field-row">
                <div className="field-group">
                  <label htmlFor={fanNameId}>Supporter name</label>
                  <input
                    id={fanNameId}
                    type="text"
                    value={fanName}
                    onChange={(e) => setFanName(e.target.value)}
                    placeholder="e.g. Tuan Anh"
                  />
                </div>

                <div className="field-group">
                  <label htmlFor={fanSectionId}>Stand / Desk</label>
                  <select
                    id={fanSectionId}
                    value={fanSection}
                    onChange={(e) =>
                      setFanSection(e.target.value as FanReaction['section'])
                    }
                  >
                    <option value="North Stand">North Stand</option>
                    <option value="Away End">Away End</option>
                    <option value="Tactics Desk">Tactics Desk</option>
                    <option value="Matchday Watch">Matchday Watch</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor={fanSentimentId}>Tone</label>
                  <select
                    id={fanSentimentId}
                    value={fanSentiment}
                    onChange={(e) =>
                      setFanSentiment(e.target.value as FanReaction['sentiment'])
                    }
                  >
                    <option value="Alarm">Alarm</option>
                    <option value="Constructive">Constructive</option>
                    <option value="Hopeful">Hopeful</option>
                  </select>
                </div>
              </div>

              <div className="field-group">
                <label htmlFor={fanMessageId}>Post-match reaction</label>
                <textarea
                  id={fanMessageId}
                  rows={2}
                  value={fanMessage}
                  onChange={(e) => setFanMessage(e.target.value)}
                  placeholder="Share matchday tactical takeaway..."
                />
              </div>

              {fanError && (
                <p className="alert-error" role="alert">
                  {fanError}
                </p>
              )}

              <button type="submit" className="btn btn-primary">
                Post Fan Reaction
              </button>
            </form>

            <ul className="reaction-list">
              {reactions.map((item) => (
                <li key={item.id} className="reaction-card">
                  <div className="reaction-header">
                    <strong>{item.supporterName}</strong>
                    <span className="badge badge-subtle">
                      {item.section} · {item.sentiment}
                    </span>
                  </div>
                  <p>{item.message}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
