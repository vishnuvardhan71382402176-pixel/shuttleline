import React, { useState } from 'react';
import { Play, Pause, SlidersHorizontal, ArrowUpRight, Activity, Zap, KeyRound, LogOut } from 'lucide-react';
import { ARENA_ACTION_IMAGE } from '../data/tournamentData';
import { AuthSession, BadmintonMatch, Tournament } from '../types/badminton';
import { getCountryFlag, getMatchStreak, getServiceBoxSide, getSetWins } from '../utils/scoring';
import { CourtDiagramSvg } from './CourtDiagramSvg';

interface LiveScoreboardHeroProps {
  tournament: Tournament;
  matches: BadmintonMatch[];
  selectedMatchId: string;
  onSelectMatch: (matchId: string) => void;
  autoStream: boolean;
  onToggleAutoStream: () => void;
  onOpenUmpire: () => void;
  onSelectPlayer: (playerId: string) => void;
  matchReactions: Record<string, Record<string, number>>;
  onReactToMatch: (matchId: string, reactionKey: string) => void;
  matchVotes: Record<string, { a: number; b: number; userVote?: 'A' | 'B' }>;
  onVoteMatchWinner: (matchId: string, side: 'A' | 'B') => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  session: AuthSession | null;
  onOpenManageUmpire: () => void;
  onSignOut: () => void;
  onOpenUmpireForMatch: (matchId: string) => void;
}

const ShuttleServeIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    className="text-[#BEF264] shrink-0"
    aria-label="Serving"
  >
    <path
      d="M5 19C7.5 21.5 11.5 21.5 13 20L19 9L15 5L4 11C2.5 12.5 2.5 16.5 5 19Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M12 12L17 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="6.5" cy="17.5" r="2" fill="currentColor" />
  </svg>
);

export const LiveScoreboardHero: React.FC<LiveScoreboardHeroProps> = ({
  tournament,
  matches,
  selectedMatchId,
  onSelectMatch,
  autoStream,
  onToggleAutoStream,
  onOpenUmpire,
  onSelectPlayer,
  matchReactions,
  onReactToMatch,
  matchVotes,
  onVoteMatchWinner,
  isDarkMode,
  onToggleDarkMode,
  session,
  onOpenManageUmpire,
  onSignOut,
  onOpenUmpireForMatch,
}) => {
  const [rightPanelMode, setRightPanelMode] = useState<'arena' | 'court'>('court');
  const [heroViewMode, setHeroViewMode] = useState<'center' | 'wall'>('center');
  const [imgError, setImgError] = useState(false);

  const featuredMatches = matches.slice(0, 4);
  const liveMatches = matches.filter((m) => m.status === 'LIVE');
  const activeMatch =
    matches.find((m) => m.id === selectedMatchId) ?? featuredMatches[0];

  const currentSet = activeMatch.sets[activeMatch.currentSetIndex] ?? { a: 0, b: 0 };
  const { winsA, winsB } = getSetWins(activeMatch.sets);
  const serverScore = activeMatch.server === 'A' ? currentSet.a : currentSet.b;
  const serviceBox = getServiceBoxSide(serverScore);
  const streak = getMatchStreak(activeMatch);

  const fastestMatch = matches.reduce(
    (best, m) => (m.fastestSmashKmh > best.fastestSmashKmh ? m : best),
    matches[0]
  );

  const liveCount = liveMatches.length;

  const reactions = matchReactions[activeMatch.id] ?? {
    rally: 18,
    smash: 24,
    net: 11,
    save: 9,
  };
  const voteData = matchVotes[activeMatch.id] ?? { a: 62, b: 38 };
  const totalVotes = voteData.a + voteData.b;
  const pctA = Math.round((voteData.a / Math.max(1, totalVotes)) * 100);
  const pctB = 100 - pctA;

  return (
    <section id="top" className="pt-6 sm:pt-8 pb-10 border-b border-[#E2E6E3] dark:border-[#1E3328]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Tournament Intro + View & Theme Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1.5">
              🇮🇳 {tournament.tier} · {tournament.city} · {tournament.dates}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#0E1A14] dark:text-white leading-[1.05] text-balance max-w-2xl">
              {tournament.name}
            </h1>
          </div>
          <div className="flex flex-col items-start lg:items-end gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#101C16] border border-transparent dark:border-[#1E3328] rounded-lg">
                <button
                  type="button"
                  onClick={() => setHeroViewMode('center')}
                  className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    heroViewMode === 'center'
                      ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                      : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
                  }`}
                >
                  📺 Center Board
                </button>
                <button
                  type="button"
                  onClick={() => setHeroViewMode('wall')}
                  className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    heroViewMode === 'wall'
                      ? 'bg-[#0F7652] text-white shadow-xs'
                      : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
                  }`}
                >
                  🏟️ Multi-Court Wall ({liveCount})
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
              </button>

              {session && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] px-2">
                    {session.role === 'ADMIN'
                      ? `🛡️ Admin: ${session.userId}`
                      : session.assignedCourt && session.assignedCourt !== 'ALL'
                      ? `⚖️ ${session.assignedCourt} Umpire: ${session.userId}`
                      : `⚖️ Umpire: ${session.userId}`}
                  </span>
                  {session.role === 'ADMIN' && (
                    <>
                      <a
                        href="#admin-console"
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Admin Section</span>
                      </a>
                      <button
                        type="button"
                        onClick={onOpenManageUmpire}
                        className="min-h-[36px] px-3 py-1 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" />
                        <span>IDs & Passwords</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#B91C1C] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
            <p className="text-sm text-[#4A5951] dark:text-[#9EB0A6] max-w-md leading-relaxed lg:text-right">
              Real-time court scoreboards, multi-angle court radar, local elimination draws, and verified athlete telemetry from {tournament.venue}.
            </p>
          </div>
        </div>

        {heroViewMode === 'wall' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0E1A14] text-white rounded-xl border border-[#1E3328] px-5 py-3.5">
              <div>
                <p className="text-xs font-medium text-[#BEF264]">
                  🏟️ All-Courts Broadcast Wall · {liveCount} Active Matches
                </p>
                <p className="text-xs text-[#9EB0A6]">
                  Monitor every court simultaneously or click Focus Board to inspect rally trajectories and shot maps.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleAutoStream}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {autoStream ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoStream ? 'Pause Live Stream' : 'Resume Live Stream'}</span>
              </button>
            </div>

            {liveMatches.length === 0 ? (
              <div className="bg-[#0E1A14] text-white rounded-xl border border-[#1E3328] p-10 text-center">
                <p className="font-display text-2xl font-bold">No live matches currently on court</p>
                <p className="text-xs text-[#9EB0A6] mt-1 mb-4">
                  Start an upcoming match or organize a local tournament bracket below to go live.
                </p>
                <button
                  type="button"
                  onClick={() => setHeroViewMode('center')}
                  className="min-h-[38px] px-4 py-2 rounded-lg bg-[#0F7652] text-xs font-semibold text-white cursor-pointer"
                >
                  Return to Center Board
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {liveMatches.map((m) => {
                  const mSet = m.sets[m.currentSetIndex] ?? { a: 0, b: 0 };
                  const mWins = getSetWins(m.sets);
                  const latest = m.rallies[0];
                  const isFocused = m.id === activeMatch.id;

                  return (
                    <div
                      key={m.id}
                      className={`bg-[#0E1A14] text-white rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                        isFocused ? 'border-[#BEF264]' : 'border-[#1E3328]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#BEF264]">
                          {m.court} · {m.discipline} · {m.round}
                        </span>
                        <span className="font-mono tabular-nums text-[#9EB0A6]">
                          SET {m.currentSetIndex + 1} · {m.elapsedMinutes}M · Sets {mWins.winsA}-{mWins.winsB}
                        </span>
                      </div>

                      <div className="divide-y divide-white/10">
                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="text-sm">{getCountryFlag(m.sideA.country)}</span>
                            <button
                              type="button"
                              onClick={() => onSelectPlayer(m.sideA.playerId)}
                              className="font-display text-xl font-bold truncate hover:text-[#BEF264] text-left cursor-pointer"
                            >
                              {m.sideA.name}
                            </button>
                            {m.server === 'A' && (
                              <span className="text-xs text-[#BEF264] shrink-0">🏸</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                            <span className="text-xs text-[#9EB0A6]">
                              {m.sets.map((s) => s.a).join(' · ')}
                            </span>
                            <span className="text-3xl font-bold w-10 text-right">{mSet.a}</span>
                          </div>
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="text-sm">{getCountryFlag(m.sideB.country)}</span>
                            <button
                              type="button"
                              onClick={() => onSelectPlayer(m.sideB.playerId)}
                              className="font-display text-xl font-bold truncate hover:text-[#BEF264] text-left cursor-pointer"
                            >
                              {m.sideB.name}
                            </button>
                            {m.server === 'B' && (
                              <span className="text-xs text-[#BEF264] shrink-0">🏸</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                            <span className="text-xs text-[#9EB0A6]">
                              {m.sets.map((s) => s.b).join(' · ')}
                            </span>
                            <span className="text-3xl font-bold w-10 text-right">{mSet.b}</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#9EB0A6] truncate max-w-[230px]">
                          {latest
                            ? `Last: ${latest.shotType}${latest.speedKmh ? ` (${latest.speedKmh} km/h)` : ''}`
                            : `Peak Smash: ${m.fastestSmashKmh} km/h`}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectMatch(m.id);
                              setHeroViewMode('center');
                            }}
                            className="min-h-[34px] px-3 py-1 rounded-md border border-white/20 hover:border-[#BEF264] text-xs font-semibold text-white cursor-pointer"
                          >
                            Focus Board
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenUmpireForMatch(m.id)}
                            className="min-h-[34px] px-3 py-1 rounded-md bg-[#0F7652] hover:bg-[#138D63] text-xs font-semibold text-white cursor-pointer"
                          >
                            Score Pad
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
        /* 2-Column Asymmetric Hero Split (items-stretch for exact equal height) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Live Broadcast Scoreboard */}
          <div className="lg:col-span-7 bg-[#0E1A14] text-white rounded-xl border border-[#1E3328] flex flex-col justify-between overflow-hidden">
            <div>
              {/* Court Switcher Header */}
              <div className="px-5 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                  {featuredMatches.map((m) => {
                    const isSelected = m.id === activeMatch.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectMatch(m.id)}
                        className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF264] ${
                          isSelected
                            ? 'bg-[#0F7652] text-white'
                            : 'text-[#B8C7BE] hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {m.court}
                      </button>
                    );
                  })}
                </div>

                <div className="text-xs font-mono tabular-nums text-[#BEF264] tracking-wide">
                  {activeMatch.status === 'LIVE'
                    ? `LIVE · SET ${activeMatch.currentSetIndex + 1} · ${activeMatch.elapsedMinutes}M`
                    : activeMatch.status === 'COMPLETED'
                    ? `FINAL · ${activeMatch.elapsedMinutes}M`
                    : `SCHEDULED · ${activeMatch.scheduledTime}`}
                </div>
              </div>

              {/* Match Metadata Line */}
              <div className="px-5 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9EB0A6]">
                <span>
                  {activeMatch.discipline} · {activeMatch.round} · Best of 3 (21 pts)
                </span>
                <span className="font-mono tabular-nums">
                  Sets {winsA}–{winsB}
                </span>
              </div>

              {/* Scoreboard Table */}
              <div className="px-5 py-3 divide-y divide-white/10">
                {/* Side A Row */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 mb-1">
                      <span className="text-base shrink-0" aria-hidden="true">
                        {getCountryFlag(activeMatch.sideA.country)}
                      </span>
                      <span className="font-mono text-xs text-[#9EB0A6] w-8 shrink-0">
                        {activeMatch.sideA.country}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(activeMatch.sideA.playerId)}
                        className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white hover:text-[#BEF264] transition-colors truncate text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
                      >
                        {activeMatch.sideA.name}
                      </button>
                      {activeMatch.sideA.seed && (
                        <span className="font-mono text-xs text-[#9EB0A6] shrink-0">
                          [{activeMatch.sideA.seed}]
                        </span>
                      )}
                    </div>
                    <div className="pl-14 flex items-center gap-2 text-xs text-[#9EB0A6] h-5">
                      {activeMatch.status === 'LIVE' && activeMatch.server === 'A' ? (
                        <>
                          <ShuttleServeIcon />
                          <span className="text-[#BEF264] font-medium">
                            🏸 Serving ({serviceBox === 'RIGHT' ? 'Right' : 'Left'} Box)
                          </span>
                        </>
                      ) : (
                        <span>{activeMatch.sideA.countryName}</span>
                      )}
                    </div>
                  </div>

                  {/* Completed Sets + Current Set Score */}
                  <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                    <div className="hidden sm:flex items-center gap-3 font-mono text-sm tabular-nums text-[#9EB0A6]">
                      {activeMatch.sets.map((s, idx) => (
                        <span
                          key={idx}
                          className={
                            idx === activeMatch.currentSetIndex
                              ? 'text-white font-semibold'
                              : ''
                          }
                        >
                          {s.a}
                        </span>
                      ))}
                    </div>
                    <div className="w-16 sm:w-20 text-right font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight text-white">
                      {currentSet.a}
                    </div>
                  </div>
                </div>

                {/* Side B Row */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 mb-1">
                      <span className="text-base shrink-0" aria-hidden="true">
                        {getCountryFlag(activeMatch.sideB.country)}
                      </span>
                      <span className="font-mono text-xs text-[#9EB0A6] w-8 shrink-0">
                        {activeMatch.sideB.country}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(activeMatch.sideB.playerId)}
                        className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white hover:text-[#BEF264] transition-colors truncate text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
                      >
                        {activeMatch.sideB.name}
                      </button>
                      {activeMatch.sideB.seed && (
                        <span className="font-mono text-xs text-[#9EB0A6] shrink-0">
                          [{activeMatch.sideB.seed}]
                        </span>
                      )}
                    </div>
                    <div className="pl-14 flex items-center gap-2 text-xs text-[#9EB0A6] h-5">
                      {activeMatch.status === 'LIVE' && activeMatch.server === 'B' ? (
                        <>
                          <ShuttleServeIcon />
                          <span className="text-[#BEF264] font-medium">
                            🏸 Serving ({serviceBox === 'RIGHT' ? 'Right' : 'Left'} Box)
                          </span>
                        </>
                      ) : (
                        <span>{activeMatch.sideB.countryName}</span>
                      )}
                    </div>
                  </div>

                  {/* Completed Sets + Current Set Score */}
                  <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                    <div className="hidden sm:flex items-center gap-3 font-mono text-sm tabular-nums text-[#9EB0A6]">
                      {activeMatch.sets.map((s, idx) => (
                        <span
                          key={idx}
                          className={
                            idx === activeMatch.currentSetIndex
                              ? 'text-white font-semibold'
                              : ''
                          }
                        >
                          {s.b}
                        </span>
                      ))}
                    </div>
                    <div className="w-16 sm:w-20 text-right font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight text-white">
                      {currentSet.b}
                    </div>
                  </div>
                </div>
              </div>

              {/* Rally Momentum Strip */}
              {activeMatch.rallies.length > 0 && (
                <div className="px-5 py-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[#9EB0A6]">Momentum:</span>
                    <div className="flex items-center gap-1">
                      {activeMatch.rallies
                        .slice(0, 6)
                        .reverse()
                        .map((r) => (
                          <span
                            key={r.id}
                            title={`${r.winnerSide === 'A' ? activeMatch.sideA.shortName : activeMatch.sideB.shortName} · ${r.shotType}`}
                            className={`w-5 h-5 rounded text-[10px] font-mono font-bold flex items-center justify-center ${
                              r.winnerSide === 'A'
                                ? 'bg-[#0F7652] text-white'
                                : 'bg-white/15 text-[#BEF264]'
                            }`}
                          >
                            {r.winnerSide}
                          </span>
                        ))}
                    </div>
                  </div>
                  {streak.side && streak.count >= 2 && (
                    <span className="font-mono text-xs text-[#BEF264]">
                      🔥 {streak.count}-pt run ·{' '}
                      {streak.side === 'A'
                        ? activeMatch.sideA.shortName
                        : activeMatch.sideB.shortName}
                    </span>
                  )}
                </div>
              )}

              {/* Play-by-Play Rally Log */}
              <div className="px-5 py-3 bg-white/[0.03] border-t border-white/10">
                <div className="flex items-center justify-between text-xs text-[#9EB0A6] mb-2">
                  <span className="font-medium text-white/90">Latest Rallies</span>
                  <span className="font-mono tabular-nums">
                    Peak Smash: {activeMatch.fastestSmashKmh || 0} km/h
                  </span>
                </div>
                {activeMatch.rallies.length === 0 ? (
                  <p className="text-xs text-[#9EB0A6] py-2">
                    Match has not started. Use the Umpire Pad or start the live feed to score points.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {activeMatch.rallies.slice(0, 3).map((rally) => {
                      const scorer =
                        rally.winnerSide === 'A'
                          ? activeMatch.sideA.shortName
                          : activeMatch.sideB.shortName;
                      return (
                        <li
                          key={rally.id}
                          className="flex items-center justify-between gap-3 text-xs text-[#C8D3CD]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono tabular-nums text-[#9EB0A6] shrink-0">
                              S{rally.setNumber} {rally.scoreA}-{rally.scoreB}
                            </span>
                            <span className="font-semibold text-white shrink-0">
                              {scorer}
                            </span>
                            <span className="truncate text-[#9EB0A6]">
                              · {rally.shotType}
                              {rally.speedKmh ? ` (${rally.speedKmh} km/h)` : ''}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-[#9EB0A6] shrink-0">
                            {rally.timestamp}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Bottom Interactive Controls */}
            <div className="px-5 py-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#09120D]">
              <button
                type="button"
                onClick={onToggleAutoStream}
                className="min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors duration-150 bg-white/10 hover:bg-white/15 text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF264]"
              >
                {autoStream ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoStream ? 'Pause Live Rally Feed' : 'Resume Live Rally Feed'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenUmpire}
                className="min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors duration-150 bg-[#0F7652] hover:bg-[#138D63] text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF264]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Score on Umpire Pad</span>
              </button>
            </div>
          </div>

          {/* Right Column: Tactical Court Diagram / Arena Action Switcher */}
          <div className="lg:col-span-5 rounded-xl border border-[#E2E6E3] dark:border-[#1E3328] bg-[#0E1A14] overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 bg-[#09120D] border-b border-white/10 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#C8D3CD]">
                {rightPanelMode === 'court' ? 'Live Service & Shot Map' : 'Arena Photography'}
              </span>
              <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-md">
                <button
                  type="button"
                  onClick={() => setRightPanelMode('court')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    rightPanelMode === 'court'
                      ? 'bg-[#0F7652] text-white'
                      : 'text-[#9EB0A6] hover:text-white'
                  }`}
                >
                  Court Map
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelMode('arena')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    rightPanelMode === 'arena'
                      ? 'bg-[#0F7652] text-white'
                      : 'text-[#9EB0A6] hover:text-white'
                  }`}
                >
                  Arena View
                </button>
              </div>
            </div>

            <div className="flex-1 relative min-h-[340px]">
              {rightPanelMode === 'court' ? (
                <CourtDiagramSvg match={activeMatch} />
              ) : (
                <div className="relative w-full h-full min-h-[340px]">
                  {!imgError ? (
                    <img
                      src={ARENA_ACTION_IMAGE}
                      alt="Badminton championship doubles action on an emerald tournament court"
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover lg:absolute lg:inset-0"
                    />
                  ) : (
                    <div className="w-full h-full min-h-[340px] bg-gradient-to-br from-[#0F7652] to-[#0E1A14] flex items-center justify-center p-6 text-center">
                      <p className="text-sm font-medium text-white/80">
                        {tournament.venue} · Center Court Feed
                      </p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-5">
                    <p className="text-xs font-medium text-[#BEF264] mb-1">
                      {tournament.venue} · {activeMatch.court}
                    </p>
                    <p className="font-display text-2xl font-bold text-white leading-tight">
                      {activeMatch.sideA.shortName} vs {activeMatch.sideB.shortName}
                    </p>
                    <p className="text-xs text-white/80 mt-1">
                      Longest rally {activeMatch.longestRallyShots} shots · Peak smash {activeMatch.fastestSmashKmh} km/h
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        )}

        {/* Crowd Reactions & Match Predictor Strip */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Crowd Reactions */}
          <div className="lg:col-span-7 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
              📣 Arena Crowd Pulse · {activeMatch.court}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'rally', emoji: '👏', label: 'Great Rally' },
                { key: 'smash', emoji: '🔥', label: 'Smash' },
                { key: 'net', emoji: '🎯', label: 'Net Magic' },
                { key: 'save', emoji: '⚡', label: 'Clutch Save' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onReactToMatch(activeMatch.id, item.key)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  <span>{item.label}</span>
                  <span className="font-mono tabular-nums text-[#0F7652] dark:text-[#4ADE80] font-semibold">
                    {reactions[item.key] ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Matchup Fan Predictor */}
          <div className="lg:col-span-5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 flex flex-col justify-center gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
                🗳️ Fan Winner Poll
              </span>
              <span className="font-mono tabular-nums text-[#5A6B62] dark:text-[#9EB0A6]">
                {totalVotes} votes
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onVoteMatchWinner(activeMatch.id, 'A')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  voteData.userVote === 'A'
                    ? 'border-[#0F7652] bg-[#0F7652] text-white'
                    : 'border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
                }`}
              >
                <span className="truncate">
                  {getCountryFlag(activeMatch.sideA.country)} {activeMatch.sideA.shortName}
                </span>
                <span className="font-mono tabular-nums shrink-0">{pctA}%</span>
              </button>
              <button
                type="button"
                onClick={() => onVoteMatchWinner(activeMatch.id, 'B')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  voteData.userVote === 'B'
                    ? 'border-[#0F7652] bg-[#0F7652] text-white'
                    : 'border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
                }`}
              >
                <span className="truncate">
                  {getCountryFlag(activeMatch.sideB.country)} {activeMatch.sideB.shortName}
                </span>
                <span className="font-mono tabular-nums shrink-0">{pctB}%</span>
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Tournament KPI Strip */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">🏸 Active Courts</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">
              {liveCount} Live
            </p>
            <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">Streaming court feeds</p>
          </div>
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">📋 Order of Play</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">
              {tournament.completedMatches}/{tournament.totalMatches}
            </p>
            <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">Matches completed</p>
          </div>
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">⚡ Fastest Smash</p>
              <Zap className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">
              {fastestMatch.fastestSmashKmh} km/h
            </p>
            <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5 truncate">
              {fastestMatch.sideA.shortName} · {fastestMatch.court}
            </p>
          </div>
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">🏆 Total Prize Purse</p>
              <Activity className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">
              {tournament.prizePurseUsd}
            </p>
            <a
              href="#bracket"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] hover:underline mt-0.5"
            >
              <span>View championship draw</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
