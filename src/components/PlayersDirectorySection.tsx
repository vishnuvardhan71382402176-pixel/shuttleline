import React, { useState } from 'react';
import { Search, ArrowUpRight } from 'lucide-react';
import { Discipline, PlayerProfile } from '../types/badminton';
import { getCountryFlag } from '../utils/scoring';

interface PlayersDirectorySectionProps {
  players: PlayerProfile[];
  onSelectPlayer: (playerId: string) => void;
  favoritePlayerIds: string[];
  onToggleFavorite: (playerId: string) => void;
}

const DISCIPLINES: ('All' | Discipline)[] = [
  'All',
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  'Mixed Doubles',
];

type SortField = 'rank' | 'wins' | 'smash';

export const PlayersDirectorySection: React.FC<PlayersDirectorySectionProps> = ({
  players,
  onSelectPlayer,
  favoritePlayerIds,
  onToggleFavorite,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState<'All' | Discipline>('All');
  const [sortBy, setSortBy] = useState<SortField>('rank');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredPlayers = players
    .filter((p) => {
      const matchesDisc = disciplineFilter === 'All' || p.discipline === disciplineFilter;
      const matchesFav = !favoritesOnly || favoritePlayerIds.includes(p.id);
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.countryName.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q);
      return matchesDisc && matchesFav && matchesQuery;
    })
    .sort((a, b) => {
      if (sortBy === 'wins') return b.careerWins - a.careerWins;
      if (sortBy === 'smash') return b.peakSmashKmh - a.peakSmashKmh;
      return a.worldRank - b.worldRank;
    });

  const getInitials = (name: string) =>
    name
      .split(/[\s&]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

  return (
    <section id="players" className="py-12">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
              🇮🇳 All-India Ranking & Athlete Profiles
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-[#F1F5F3]">
              Indian Tournament Players
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#5A6B62] dark:text-[#9EB0A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search player or state"
                aria-label="Search player or state"
                className="min-h-[40px] pl-9 pr-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652] w-56"
              />
            </div>

            {/* Sort Select */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              aria-label="Sort players"
              className="min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]"
            >
              <option value="rank">Sort: India Rank</option>
              <option value="wins">Sort: Career Wins</option>
              <option value="smash">Sort: Peak Smash</option>
            </select>
          </div>
        </div>

        {/* Discipline Filter Tabs + Favorites Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#101C16] border border-transparent dark:border-[#1E3328] rounded-lg w-fit max-w-full overflow-x-auto">
            {DISCIPLINES.map((disc) => (
              <button
                key={disc}
                type="button"
                onClick={() => setDisciplineFilter(disc)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  disciplineFilter === disc
                    ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                    : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
                }`}
              >
                {disc}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              favoritesOnly
                ? 'border-[#0F7652] bg-[#0F7652] text-white'
                : 'border-[#E2E6E3] dark:border-[#1E3328] bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
            }`}
          >
            ⭐ Favorites Only ({favoritePlayerIds.length})
          </button>
        </div>

        {filteredPlayers.length === 0 ? (
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-10 text-center">
            <p className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
              No matching players found
            </p>
            <p className="text-sm text-[#5A6B62] dark:text-[#9EB0A6] mt-1 mb-4">
              Clear your search term or switch discipline tabs to view all ranked athletes.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDisciplineFilter('All');
                setFavoritesOnly(false);
              }}
              className="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Show All Players
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredPlayers.map((player) => {
              const winRate = Math.round(
                (player.careerWins / (player.careerWins + player.careerLosses)) * 100
              );
              const showPortrait = player.portraitUrl && !failedImages[player.id];
              const isFavorite = favoritePlayerIds.includes(player.id);

              return (
                <div
                  key={player.id}
                  className="group bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] hover:border-[#0F7652] dark:hover:border-[#4ADE80]/60 rounded-xl overflow-hidden transition-colors duration-150 flex flex-col relative"
                >
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(player.id)}
                    aria-label={isFavorite ? `Unfavorite ${player.name}` : `Favorite ${player.name}`}
                    className="absolute top-3 right-3 z-10 min-h-[36px] min-w-[36px] px-2 rounded-lg bg-white/95 dark:bg-[#101C16]/90 border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-sm text-[#0E1A14] dark:text-[#F1F5F3] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                  >
                    {isFavorite ? '⭐' : '☆'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectPlayer(player.id)}
                    className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]"
                  >
                    {/* Visual Portrait or Typographic Jersey Crest */}
                    <div className="aspect-square w-full bg-[#ECEFED] dark:bg-[#16261E] relative overflow-hidden">
                      {showPortrait ? (
                        <img
                          src={player.portraitUrl}
                          alt={`${player.name} tournament portrait`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [player.id]: true }))
                          }
                          className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex flex-col items-center justify-center p-6 text-white relative"
                          style={{
                            background: `linear-gradient(135deg, ${player.jerseyAccent} 0%, #0E1A14 100%)`,
                          }}
                        >
                          <span className="font-mono text-xs tracking-widest text-white/75 mb-2">
                            {getCountryFlag(player.country)} {player.country} · RANK #{player.worldRank}
                          </span>
                          <span className="font-display text-6xl font-bold tracking-tight">
                            {getInitials(player.name)}
                          </span>
                          <span className="text-xs text-white/80 mt-2">
                            {player.discipline}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                      <div>
                        <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                          {getCountryFlag(player.country)} India #{player.worldRank} · {player.countryName} · {player.discipline}
                        </p>
                        <h3 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mt-0.5 group-hover:text-[#0F7652] dark:group-hover:text-[#4ADE80] transition-colors">
                          {player.name}
                        </h3>
                      </div>

                      <div className="pt-3 border-t border-[#F0F2F1] dark:border-[#1E3328] grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-[#5A6B62] dark:text-[#9EB0A6] block">Win %</span>
                          <span className="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                            {winRate}%
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5A6B62] dark:text-[#9EB0A6] block">🏆 Titles</span>
                          <span className="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                            {player.careerTitles}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5A6B62] dark:text-[#9EB0A6] block">⚡ Peak</span>
                          <span className="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                            {player.peakSmashKmh} km/h
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80]">
                        <span>Open Athlete Profile</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
