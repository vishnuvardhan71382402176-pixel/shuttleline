import React, { useState } from 'react';
import { SlidersHorizontal, MonitorPlay, Plus } from 'lucide-react';
import { BadmintonMatch, Discipline, MatchStatus } from '../types/badminton';
import { getCountryFlag, getSetWins } from '../utils/scoring';

interface MatchFeedSectionProps {
  matches: BadmintonMatch[];
  selectedMatchId: string;
  onSelectMatch: (matchId: string) => void;
  onOpenUmpireForMatch: (matchId: string) => void;
  onSelectPlayer: (playerId: string) => void;
  favoritePlayerIds: string[];
  isAdmin: boolean;
  onOpenCreateMatch: () => void;
}

const DISCIPLINES: ('All' | Discipline)[] = [
  'All',
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  'Mixed Doubles',
];

const STATUSES: ('ALL' | MatchStatus)[] = ['ALL', 'LIVE', 'COMPLETED', 'UPCOMING'];

export const MatchFeedSection: React.FC<MatchFeedSectionProps> = ({
  matches,
  selectedMatchId,
  onSelectMatch,
  onOpenUmpireForMatch,
  onSelectPlayer,
  favoritePlayerIds,
  isAdmin,
  onOpenCreateMatch,
}) => {
  const [disciplineFilter, setDisciplineFilter] = useState<'All' | Discipline>('All');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MatchStatus>('ALL');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const filteredMatches = matches.filter((m) => {
    const matchDisc = disciplineFilter === 'All' || m.discipline === disciplineFilter;
    const matchStat = statusFilter === 'ALL' || m.status === statusFilter;
    const matchFav =
      !favoritesOnly ||
      favoritePlayerIds.includes(m.sideA.playerId) ||
      favoritePlayerIds.includes(m.sideB.playerId);
    return matchDisc && matchStat && matchFav;
  });

  const formatStatusLabel = (status: 'ALL' | MatchStatus) => {
    if (status === 'ALL') return 'All';
    if (status === 'LIVE') return 'Live';
    if (status === 'COMPLETED') return 'Completed';
    return 'Upcoming';
  };

  return (
    <section id="live-courts" className="py-12 border-b border-[#E2E6E3] dark:border-[#1E3328]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
              🏸 Court Feed & Order of Play
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-white">
              Active Courts & Match Results
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Discipline Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg overflow-x-auto max-w-full">
              {DISCIPLINES.map((disc) => (
                <button
                  key={disc}
                  type="button"
                  onClick={() => setDisciplineFilter(disc)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    disciplineFilter === disc
                      ? 'bg-white dark:bg-[#0E1A14] text-[#0E1A14] dark:text-white shadow-xs'
                      : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
                  }`}
                >
                  {disc}
                </button>
              ))}
            </div>

            {/* Status Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg">
              {STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#0E1A14] dark:bg-[#0F7652] text-white'
                      : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
                  }`}
                >
                  {formatStatusLabel(st)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                favoritesOnly
                  ? 'border-[#0F7652] bg-[#0F7652] text-white'
                  : 'border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
              }`}
            >
              ⭐ Favorites
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenCreateMatch}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0E1A14] dark:bg-[#0F7652] hover:bg-[#1B2F25] dark:hover:bg-[#0B5D40] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Match</span>
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {filteredMatches.length === 0 ? (
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-10 text-center">
            <p className="font-display text-2xl font-bold text-[#0E1A14] dark:text-white">
              No matches match the current filters
            </p>
            <p className="text-sm text-[#5A6B62] dark:text-[#9EB0A6] mt-1 mb-4">
              Try clearing the discipline, status, or favorites filter to see all court schedules.
            </p>
            <button
              type="button"
              onClick={() => {
                setDisciplineFilter('All');
                setStatusFilter('ALL');
                setFavoritesOnly(false);
              }}
              className="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMatches.map((match) => {
              const isSelected = match.id === selectedMatchId;
              const { winsA, winsB } = getSetWins(match.sets);
              const isFinished = match.status === 'COMPLETED';

              return (
                <div
                  key={match.id}
                  className={`bg-white dark:bg-[#101C16] rounded-xl border p-5 transition-colors duration-150 flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'border-[#0F7652] ring-1 ring-[#0F7652]'
                      : 'border-[#E2E6E3] dark:border-[#1E3328] hover:border-[#BFC8C2] dark:hover:border-[#2F4F3E]'
                  }`}
                >
                  {/* Unboxed Metadata Header */}
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#5A6B62] dark:text-[#9EB0A6] font-medium truncate">
                      {match.court} · {match.discipline} · {match.round}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-semibold shrink-0 ${
                        match.status === 'LIVE'
                          ? 'text-[#0F7652] dark:text-[#4ADE80]'
                          : match.status === 'COMPLETED'
                          ? 'text-[#0E1A14] dark:text-white'
                          : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                      }`}
                    >
                      {match.status === 'LIVE'
                        ? `LIVE · ${match.elapsedMinutes}M`
                        : match.status === 'COMPLETED'
                        ? 'FINAL'
                        : match.scheduledTime}
                    </span>
                  </div>

                  {/* Players & Set Scores */}
                  <div className="divide-y divide-[#F0F2F1] dark:divide-[#1E3328]">
                    {/* Side A */}
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm shrink-0" aria-hidden="true">
                          {getCountryFlag(match.sideA.country)}
                        </span>
                        <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] w-7 shrink-0">
                          {match.sideA.country}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(match.sideA.playerId)}
                          className={`text-sm sm:text-base truncate text-left hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer ${
                            isFinished && winsA > winsB
                              ? 'font-bold text-[#0E1A14] dark:text-white'
                              : 'font-semibold text-[#0E1A14] dark:text-[#F1F5F3]'
                          }`}
                        >
                          {match.sideA.name}
                        </button>
                        {match.sideA.seed && (
                          <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">
                            [{match.sideA.seed}]
                          </span>
                        )}
                        {match.status === 'LIVE' && match.server === 'A' && (
                          <span className="text-[11px] font-medium text-[#0F7652] dark:text-[#4ADE80] shrink-0">
                            🏸 Serve
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 font-mono text-sm sm:text-base tabular-nums shrink-0">
                        {match.sets.map((s, i) => (
                          <span
                            key={i}
                            className={`w-6 text-right ${
                              s.a > s.b
                                ? 'font-bold text-[#0E1A14] dark:text-white'
                                : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                            }`}
                          >
                            {s.a}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Side B */}
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm shrink-0" aria-hidden="true">
                          {getCountryFlag(match.sideB.country)}
                        </span>
                        <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] w-7 shrink-0">
                          {match.sideB.country}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(match.sideB.playerId)}
                          className={`text-sm sm:text-base truncate text-left hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer ${
                            isFinished && winsB > winsA
                              ? 'font-bold text-[#0E1A14] dark:text-white'
                              : 'font-semibold text-[#0E1A14] dark:text-[#F1F5F3]'
                          }`}
                        >
                          {match.sideB.name}
                        </button>
                        {match.sideB.seed && (
                          <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">
                            [{match.sideB.seed}]
                          </span>
                        )}
                        {match.status === 'LIVE' && match.server === 'B' && (
                          <span className="text-[11px] font-medium text-[#0F7652] dark:text-[#4ADE80] shrink-0">
                            🏸 Serve
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 font-mono text-sm sm:text-base tabular-nums shrink-0">
                        {match.sets.map((s, i) => (
                          <span
                            key={i}
                            className={`w-6 text-right ${
                              s.b > s.a
                                ? 'font-bold text-[#0E1A14] dark:text-white'
                                : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                            }`}
                          >
                            {s.b}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-2 border-t border-[#F0F2F1] dark:border-[#1E3328] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] font-mono tabular-nums">
                      {match.fastestSmashKmh > 0
                        ? `⚡ Peak Smash ${match.fastestSmashKmh} km/h`
                        : '⏱️ Pre-match warmup'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectMatch(match.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <MonitorPlay className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" />
                        <span>{isSelected ? 'On Center Board' : 'Focus Board'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenUmpireForMatch(match.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Umpire</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
