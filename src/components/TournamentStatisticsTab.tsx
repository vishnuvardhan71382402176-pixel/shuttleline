import React from 'react';
import { AlertTriangle, TrendingUp, Timer, Zap } from 'lucide-react';
import { BadmintonMatch, Tournament, UpsetAlert } from '../types/badminton';
import { getCountryFlag, getSetWins } from '../utils/scoring';

interface TournamentStatisticsTabProps {
  tournament: Tournament;
  matches: BadmintonMatch[];
  onSelectPlayer: (playerId: string) => void;
  onFocusCourtMatch?: (matchId: string) => void;
}

export const TournamentStatisticsTab: React.FC<TournamentStatisticsTabProps> = ({
  tournament,
  matches,
  onSelectPlayer,
  onFocusCourtMatch,
}) => {
  const tournamentMatches = matches.filter((m) => m.tournamentId === tournament.id);

  // Combine tournament baseline with live logged rallies for real-time updates
  const liveLoggedRalliesCount = tournamentMatches.reduce(
    (sum, m) => sum + m.rallies.length,
    0
  );
  const totalRallies = tournament.analytics.totalRalliesLogged + liveLoggedRalliesCount;

  const threeSetPct = Math.round(
    (tournament.analytics.threeSetMatches / tournament.analytics.totalCompletedForRatio) * 100
  );

  // Compute live peak smash across tournament matches or baseline
  const peakSmashMatch = tournamentMatches.reduce<BadmintonMatch | null>(
    (best, m) => {
      if (!best || m.fastestSmashKmh > best.fastestSmashKmh) return m;
      return best;
    },
    null
  );

  const topSmashSpeed =
    peakSmashMatch && peakSmashMatch.fastestSmashKmh > 0
      ? peakSmashMatch.fastestSmashKmh
      : tournament.id === 'senior-nationals-hyderabad-2026'
      ? 446
      : 372;

  const topSmashSource =
    peakSmashMatch && peakSmashMatch.fastestSmashKmh > 0
      ? `${peakSmashMatch.sideA.shortName} · ${peakSmashMatch.court}`
      : tournament.id === 'senior-nationals-hyderabad-2026'
      ? 'Satwik & Chirag · Final'
      : 'Priya Sindhu · Semifinal';

  // Detect dynamic live upset watches from active matches (seedB > seedA and B winning/leading)
  const dynamicLiveUpsets: UpsetAlert[] = [];
  for (const m of tournamentMatches) {
    if (m.status === 'UPCOMING') continue;
    const seedA = m.sideA.seed ?? 99;
    const seedB = m.sideB.seed ?? 99;
    const { winsA, winsB } = getSetWins(m.sets);
    const currentSet = m.sets[m.currentSetIndex] ?? { a: 0, b: 0 };
    const scoreline = m.sets.map((s) => `${s.a}-${s.b}`).join(', ');

    if (seedB > seedA && (winsB > winsA || (winsB === winsA && currentSet.b >= currentSet.a && currentSet.b > 10))) {
      const alreadyListed = tournament.upsetAlerts.some(
        (u) => u.court === m.court && u.underdog.name === m.sideB.name
      );
      if (!alreadyListed) {
        dynamicLiveUpsets.push({
          id: `dyn-${m.id}`,
          discipline: m.discipline,
          round: m.round,
          court: m.court,
          status: m.status === 'COMPLETED' ? 'CONFIRMED' : 'LIVE_WATCH',
          underdog: {
            name: m.sideB.name,
            country: m.sideB.country,
            seed: m.sideB.seed,
            playerId: m.sideB.playerId,
          },
          favorite: {
            name: m.sideA.name,
            country: m.sideA.country,
            seed: seedA,
            playerId: m.sideA.playerId,
          },
          seedDifferential: seedB - seedA,
          scoreline,
          summary: `${m.sideB.name} (${seedB < 99 ? `#${seedB}` : 'Unseeded'}) is outplaying #${seedA} ${m.sideA.name} on ${m.court}.`,
        });
      }
    }
  }

  const allUpsets = [...dynamicLiveUpsets, ...tournament.upsetAlerts];

  const shotMixRows = [
    {
      label: 'Smash Winners',
      pct: tournament.analytics.shotBreakdown.smashesPct,
      barColor: 'bg-[#0F7652]',
    },
    {
      label: 'Net Drops & Hairpins',
      pct: tournament.analytics.shotBreakdown.netDropsPct,
      barColor: 'bg-[#0E1A14] dark:bg-[#4ADE80]',
    },
    {
      label: 'Flat Mid-Court Drives',
      pct: tournament.analytics.shotBreakdown.drivesPct,
      barColor: 'bg-[#4A5951] dark:bg-[#7A9185]',
    },
    {
      label: 'Deep Clears & Unforced Errors',
      pct: tournament.analytics.shotBreakdown.clearsAndErrorsPct,
      barColor: 'bg-[#9EB0A6] dark:bg-[#3A5245]',
    },
  ];

  return (
    <div id="statistics" className="space-y-8">
      {/* 4-Column Tournament Analytics Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">🏸 Total Rallies Tracked</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            {totalRallies.toLocaleString()}
          </p>
          <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5 font-mono tabular-nums">
            Avg {tournament.analytics.avgRallyShots} shots / rally
          </p>
        </div>

        <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">⏱️ Avg Match Duration</p>
            <Timer className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            {tournament.analytics.avgMatchMinutes} min
          </p>
          <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">Regulation 21-pt sets</p>
        </div>

        <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">⚡ Fastest Recorded Smash</p>
            <Zap className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            {topSmashSpeed} km/h
          </p>
          <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5 truncate">{topSmashSource}</p>
        </div>

        <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">🔥 Deciding 3-Set Matches</p>
            <TrendingUp className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            {threeSetPct}%
          </p>
          <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5 font-mono tabular-nums">
            {tournament.analytics.threeSetMatches} of {tournament.analytics.totalCompletedForRatio} matches
          </p>
        </div>
      </div>

      {/* Analytics Row: Winning Shot Distribution + Court Pace Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Shot Distribution */}
        <div className="lg:col-span-5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
              Point Termination Profile
            </p>
            <h4 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mb-4">
              Winning Stroke Distribution
            </h4>

            <div className="space-y-4">
              {shotMixRows.map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">{row.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                      {row.pct}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#EAECEB] dark:bg-[#16261E] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.barColor}`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-5 pt-3 border-t border-[#F0F2F1] dark:border-[#1E3328]">
            Aggregated across {tournament.completedMatches} completed matches and live court rally logs.
          </p>
        </div>

        {/* Court Pace & Telemetry Table */}
        <div className="lg:col-span-7 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl overflow-hidden flex flex-col justify-between">
          <div className="p-5 pb-3">
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
              Arena Velocity & Endurance
            </p>
            <h4 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
              Court-by-Court Telemetry
            </h4>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead className="bg-[#F7F8F7] dark:bg-[#16261E] text-xs text-[#5A6B62] dark:text-[#9EB0A6] border-y border-[#E2E6E3] dark:border-[#1E3328]">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Court / Match</th>
                  <th className="text-right font-mono font-medium px-4 py-2.5">Duration</th>
                  <th className="text-right font-mono font-medium px-4 py-2.5">Longest Rally</th>
                  <th className="text-right font-mono font-medium px-5 py-2.5">Peak Smash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
                {(tournamentMatches.length > 0 ? tournamentMatches : matches.slice(0, 4))
                  .slice(0, 4)
                  .map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => onFocusCourtMatch?.(m.id)}
                      className="hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                          {m.court} · {m.sideA.shortName} vs {m.sideB.shortName}
                        </p>
                        <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                          {m.discipline} · {m.status === 'LIVE' ? 'Live' : m.status === 'COMPLETED' ? 'Final' : m.scheduledTime}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                        {m.elapsedMinutes > 0 ? `${m.elapsedMinutes}m` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                        {m.longestRallyShots > 0 ? `${m.longestRallyShots} shots` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                        {m.fastestSmashKmh > 0 ? `${m.fastestSmashKmh} km/h` : '—'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Longest Rallies + Upset Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Longest Rallies Leaderboard */}
        <div className="lg:col-span-6 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-0.5">
                🏅 Endurance Benchmarks
              </p>
              <h4 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                Longest Rallies
              </h4>
            </div>
            <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
              Top {tournament.longestRallies.length} Exchanges
            </span>
          </div>

          <div className="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
            {tournament.longestRallies.map((rally, index) => {
              const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `0${index + 1}.`;
              return (
              <div key={rally.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                    <span className="font-mono font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
                      {medal}
                    </span>
                    <span>
                      {rally.discipline} · {rally.round} · {rally.court}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
                    {getCountryFlag(rally.playerA.country)}{' '}
                    {rally.playerA.playerId ? (
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(rally.playerA.playerId!)}
                        className="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer"
                      >
                        {rally.playerA.name}
                      </button>
                    ) : (
                      rally.playerA.name
                    )}{' '}
                    <span className="font-normal text-[#5A6B62] dark:text-[#9EB0A6]">vs</span>{' '}
                    {getCountryFlag(rally.playerB.country)}{' '}
                    {rally.playerB.playerId ? (
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(rally.playerB.playerId!)}
                        className="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer"
                      >
                        {rally.playerB.name}
                      </button>
                    ) : (
                      rally.playerB.name
                    )}
                  </p>

                  <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">
                    Won by <strong className="text-[#0E1A14] dark:text-[#F1F5F3]">{rally.winnerName}</strong> via {rally.winningShot} ({rally.setScoreAtPoint})
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono text-lg font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                    {rally.shots} shots
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#5A6B62] dark:text-[#9EB0A6]">
                    {rally.durationSec}s
                  </p>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {/* Upset Alerts */}
        <div className="lg:col-span-6 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs font-medium text-[#B45309] dark:text-[#FBBF24] mb-0.5">
                🚨 Seed Differential Monitor
              </p>
              <h4 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                Upset Alerts
              </h4>
            </div>
            <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
              {allUpsets.length} Active / Confirmed
            </span>
          </div>

          {allUpsets.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#5A6B62] dark:text-[#9EB0A6]">
              Top seeds held serve across all completed rounds in this tournament.
            </div>
          ) : (
            <div className="space-y-3">
              {allUpsets.map((alert) => {
                const isConfirmed = alert.status === 'CONFIRMED';
                return (
                  <div
                    key={alert.id}
                    className="border border-[#E2E6E3] dark:border-[#1E3328] bg-[#F7F8F7]/60 dark:bg-[#16261E] rounded-xl p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono font-semibold ${
                          isConfirmed ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#B45309] dark:text-[#FBBF24]'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {isConfirmed ? '🚨 UPSET CONFIRMED' : '⚡ UPSET WATCH · LIVE'}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[#5A6B62] dark:text-[#9EB0A6]">
                        +{alert.seedDifferential} Seed Diff · {alert.court}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                        {getCountryFlag(alert.underdog.country)}{' '}
                        {alert.underdog.playerId ? (
                          <button
                            type="button"
                            onClick={() => onSelectPlayer(alert.underdog.playerId!)}
                            className="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer"
                          >
                            {alert.underdog.seed ? `[${alert.underdog.seed}] ` : ''}
                            {alert.underdog.name}
                          </button>
                        ) : (
                          <>
                            {alert.underdog.seed ? `[${alert.underdog.seed}] ` : ''}
                            {alert.underdog.name}
                          </>
                        )}{' '}
                        <span className="font-normal text-[#5A6B62] dark:text-[#9EB0A6]">over</span>{' '}
                        {getCountryFlag(alert.favorite.country)}{' '}
                        {alert.favorite.playerId ? (
                          <button
                            type="button"
                            onClick={() => onSelectPlayer(alert.favorite.playerId!)}
                            className="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer"
                          >
                            [{alert.favorite.seed}] {alert.favorite.name}
                          </button>
                        ) : (
                          <>
                            [{alert.favorite.seed}] {alert.favorite.name}
                          </>
                        )}
                      </p>

                      <span className="font-mono text-xs font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                        {alert.scoreline}
                      </span>
                    </div>

                    <p className="text-xs text-[#4A5951] dark:text-[#C5D2CB] leading-relaxed">
                      {alert.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
