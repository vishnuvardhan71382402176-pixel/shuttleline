import React from 'react';
import { Calendar, MapPin, Play, Plus, Trophy } from 'lucide-react';
import { BadmintonMatch, BracketSlot, Tournament } from '../types/badminton';
import { getCountryFlag } from '../utils/scoring';
import { TournamentStatisticsTab } from './TournamentStatisticsTab';

interface TournamentsAndBracketSectionProps {
  tournaments: Tournament[];
  matches: BadmintonMatch[];
  selectedTournamentId: string;
  onSelectTournament: (id: string) => void;
  activeTab: 'bracket' | 'statistics';
  onChangeTab: (tab: 'bracket' | 'statistics') => void;
  onSelectPlayer: (playerId: string) => void;
  onFocusCourtMatch: (matchId: string) => void;
  isAdmin: boolean;
  onOpenOrganizeTournament: () => void;
  onLaunchBracketMatch: (tournament: Tournament, slot: BracketSlot) => void;
  onAdvanceBracketWinner: (tournamentId: string, slotId: string, winner: 'A' | 'B') => void;
}

export const TournamentsAndBracketSection: React.FC<TournamentsAndBracketSectionProps> = ({
  tournaments,
  matches,
  selectedTournamentId,
  onSelectTournament,
  activeTab,
  onChangeTab,
  onSelectPlayer,
  onFocusCourtMatch,
  isAdmin,
  onOpenOrganizeTournament,
  onLaunchBracketMatch,
  onAdvanceBracketWinner,
}) => {
  const activeTournament =
    tournaments.find((t) => t.id === selectedTournamentId) ?? tournaments[0];

  const quarterfinals = activeTournament.brackets.filter(
    (b) => b.round === 'Quarterfinal'
  );
  const semifinals = activeTournament.brackets.filter(
    (b) => b.round === 'Semifinal'
  );
  const finals = activeTournament.brackets.filter((b) => b.round === 'Final');

  const isSlotReadyForAction = (slot: BracketSlot) => {
    const unknownA =
      slot.sideA.country === 'TBD' || slot.sideA.name.startsWith('Winner ');
    const unknownB =
      slot.sideB.country === 'TBD' || slot.sideB.name.startsWith('Winner ');
    return !unknownA && !unknownB && slot.status !== 'COMPLETED';
  };

  const renderBracketCard = (slot: BracketSlot) => {
    const canManage = isSlotReadyForAction(slot);

    return (
      <div
        key={slot.id}
        className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#5A6B62] dark:text-[#9EB0A6]">{slot.matchLabel}</span>
          <span
            className={`font-mono font-semibold ${
              slot.status === 'LIVE'
                ? 'text-[#0F7652] dark:text-[#4ADE80]'
                : slot.status === 'COMPLETED'
                ? 'text-[#0E1A14] dark:text-white'
                : 'text-[#5A6B62] dark:text-[#9EB0A6]'
            }`}
          >
            {slot.status === 'LIVE'
              ? 'LIVE'
              : slot.status === 'COMPLETED'
              ? 'FINAL'
              : 'UPCOMING'}
          </span>
        </div>

        <div className="divide-y divide-[#F0F2F1] dark:divide-[#1E3328]">
          {[slot.sideA, slot.sideB].map((side, idx) => (
            <div key={idx} className="py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs shrink-0" aria-hidden="true">
                  {getCountryFlag(side.country)}
                </span>
                <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] w-7 shrink-0">
                  {side.country}
                </span>
                {side.playerId ? (
                  <button
                    type="button"
                    onClick={() => onSelectPlayer(side.playerId!)}
                    className={`text-sm truncate text-left hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer ${
                      side.won ? 'font-bold text-[#0E1A14] dark:text-white' : 'font-medium text-[#0E1A14] dark:text-[#F1F5F3]'
                    }`}
                  >
                    {side.name}
                  </button>
                ) : (
                  <span
                    className={`text-sm truncate ${
                      side.won ? 'font-bold text-[#0E1A14] dark:text-white' : 'font-medium text-[#4A5951] dark:text-[#9EB0A6]'
                    }`}
                  >
                    {side.name}
                  </span>
                )}
                {side.seed && (
                  <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">
                    [{side.seed}]
                  </span>
                )}
              </div>
              {side.score && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    side.won ? 'font-bold text-[#0F7652] dark:text-[#4ADE80]' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }`}
                >
                  {side.score}
                </span>
              )}
            </div>
          ))}
        </div>

        {isAdmin && canManage && (
          <div className="pt-2 border-t border-[#F0F2F1] dark:border-[#1E3328] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onLaunchBracketMatch(activeTournament, slot)}
              className="min-h-[32px] px-2.5 py-1 rounded-md bg-[#0F7652] hover:bg-[#0B5D40] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              <span>Start on Live Court</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onAdvanceBracketWinner(activeTournament.id, slot.id, 'A')}
                title={`Advance ${slot.sideA.name}`}
                className="min-h-[32px] px-2 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[11px] font-semibold text-[#0E1A14] dark:text-[#F1F5F3] transition-colors cursor-pointer whitespace-nowrap"
              >
                Win A
              </button>
              <button
                type="button"
                onClick={() => onAdvanceBracketWinner(activeTournament.id, slot.id, 'B')}
                title={`Advance ${slot.sideB.name}`}
                className="min-h-[32px] px-2 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[11px] font-semibold text-[#0E1A14] dark:text-[#F1F5F3] transition-colors cursor-pointer whitespace-nowrap"
              >
                Win B
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section id="tournaments" className="py-12 border-b border-[#E2E6E3] dark:border-[#1E3328]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Tournament Selector & Organize CTA */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
              🇮🇳 All-India Badminton Calendar & Local Organizer
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-white">
              Tournaments & Elimination Draw
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg">
              {tournaments.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTournament(t.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    t.id === activeTournament.id
                      ? 'bg-white dark:bg-[#0E1A14] text-[#0E1A14] dark:text-white shadow-xs'
                      : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
                  }`}
                >
                  {t.isLocal ? '🏟️ ' : ''}
                  {t.name.replace(' Super 750', '').replace(' 300', '')}
                </button>
              ))}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenOrganizeTournament}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Organize Local Tournament</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Tournament Summary Row + View Tab Switcher */}
        <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
              {activeTournament.tier} · {activeTournament.bracketDiscipline} Draw
              {activeTournament.isLocal ? ' · Local Organizer Draw' : ''}
            </p>
            <h3 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-white mt-0.5">
              {activeTournament.name}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-5 text-xs text-[#4A5951] dark:text-[#9EB0A6]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                <span>{activeTournament.venue}, {activeTournament.city}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                <span>{activeTournament.dates}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#0E1A14] dark:text-white">
                <Trophy className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                <span>{activeTournament.prizePurseUsd}</span>
              </span>
              {activeTournament.entryFeeInr && (
                <span className="font-mono font-medium text-[#0F7652] dark:text-[#4ADE80]">
                  Entry: {activeTournament.entryFeeInr}
                </span>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Tournament views"
            className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg w-fit shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bracket'}
              onClick={() => onChangeTab('bracket')}
              className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'bracket'
                  ? 'bg-[#0E1A14] text-white'
                  : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
              }`}
            >
              Draw & Bracket
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'statistics'}
              onClick={() => onChangeTab('statistics')}
              className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'statistics'
                  ? 'bg-[#0F7652] text-white'
                  : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
              }`}
            >
              Tournament Statistics
            </button>
          </div>
        </div>

        {activeTab === 'bracket' ? (
          /* Elimination Bracket (2-Stage for 4-entry local draws, 3-Stage for 8-entry draws) */
          <div id="bracket" className="overflow-x-auto pb-2">
            {quarterfinals.length > 0 ? (
              <div className="min-w-[820px] grid grid-cols-3 gap-6 items-center">
                {/* Quarterfinals */}
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[#5A6B62] dark:text-[#9EB0A6] pb-1 border-b border-[#E2E6E3] dark:border-[#1E3328]">
                    01. Quarterfinals
                  </p>
                  <div className="space-y-3">
                    {quarterfinals.map(renderBracketCard)}
                  </div>
                </div>

                {/* Semifinals */}
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[#5A6B62] dark:text-[#9EB0A6] pb-1 border-b border-[#E2E6E3] dark:border-[#1E3328]">
                    02. Semifinals
                  </p>
                  <div className="space-y-12">
                    {semifinals.map(renderBracketCard)}
                  </div>
                </div>

                {/* Championship Final */}
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] pb-1 border-b border-[#0F7652]/30">
                    🏆 03. Championship Final
                  </p>
                  <div>{finals.map(renderBracketCard)}</div>
                </div>
              </div>
            ) : (
              <div className="min-w-[560px] grid grid-cols-2 gap-6 items-center">
                {/* Semifinals */}
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[#5A6B62] dark:text-[#9EB0A6] pb-1 border-b border-[#E2E6E3] dark:border-[#1E3328]">
                    01. Semifinals
                  </p>
                  <div className="space-y-6">
                    {semifinals.map(renderBracketCard)}
                  </div>
                </div>

                {/* Championship Final */}
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] pb-1 border-b border-[#0F7652]/30">
                    🏆 02. Championship Final
                  </p>
                  <div>{finals.map(renderBracketCard)}</div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <TournamentStatisticsTab
            tournament={activeTournament}
            matches={matches}
            onSelectPlayer={onSelectPlayer}
            onFocusCourtMatch={onFocusCourtMatch}
          />
        )}
      </div>
    </section>
  );
};
