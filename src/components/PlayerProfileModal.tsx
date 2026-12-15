import React, { useState } from 'react';
import { X, ArrowLeftRight } from 'lucide-react';
import { PlayerProfile } from '../types/badminton';
import { getCountryFlag } from '../utils/scoring';

interface PlayerProfileModalProps {
  player: PlayerProfile | null;
  allPlayers: PlayerProfile[];
  onClose: () => void;
  onSwitchPlayer: (playerId: string) => void;
  isFavorite: boolean;
  onToggleFavorite: (playerId: string) => void;
}

const SKILL_LABELS: { key: keyof PlayerProfile['skills']; label: string }[] = [
  { key: 'smashPower', label: 'Smash Power' },
  { key: 'netControl', label: 'Net Control' },
  { key: 'defensiveReach', label: 'Defensive Reach' },
  { key: 'footworkSpeed', label: 'Footwork Speed' },
  { key: 'deception', label: 'Shot Deception' },
];

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  player,
  allPlayers,
  onClose,
  onSwitchPlayer,
  isFavorite,
  onToggleFavorite,
}) => {
  const [compareId, setCompareId] = useState<string>('');
  const [imgError, setImgError] = useState(false);

  if (!player) return null;

  const comparablePlayers = allPlayers.filter((p) => p.id !== player.id);
  const comparePlayer = comparablePlayers.find((p) => p.id === compareId) ?? null;

  const winRate = Math.round(
    (player.careerWins / (player.careerWins + player.careerLosses)) * 100
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-modal-name"
    >
      <div className="bg-white dark:bg-[#101C16] w-full max-w-3xl max-h-[90vh] rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden flex flex-col">
        {/* Top Close Strip */}
        <div className="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
            {getCountryFlag(player.country)} BAI India Ranking #{player.worldRank} · {player.discipline} · {player.countryName}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(player.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-[#0F7652] bg-[#0F7652] text-white'
                  : 'border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
              }`}
            >
              {isFavorite ? '⭐ Following' : '☆ Follow Player'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close player profile"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-8">
          {/* Bio Header */}
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl overflow-hidden bg-[#ECEFED] dark:bg-[#16261E] shrink-0 border border-[#E2E6E3] dark:border-[#1E3328]">
              {player.portraitUrl && !imgError ? (
                <img
                  src={player.portraitUrl}
                  alt={player.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div
                  className="w-full h-full flex flex-col items-center justify-center text-white"
                  style={{
                    background: `linear-gradient(135deg, ${player.jerseyAccent} 0%, #0E1A14 100%)`,
                  }}
                >
                  <span className="font-mono text-xs text-white/75">{player.country}</span>
                  <span className="font-display text-4xl font-bold">#{player.worldRank}</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2
                  id="player-modal-name"
                  className="font-display text-3xl sm:text-4xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]"
                >
                  {player.name}
                </h2>
                <span className="font-mono text-sm font-semibold text-[#0F7652] dark:text-[#4ADE80]">
                  {player.country}
                </span>
              </div>
              <p className="text-sm text-[#4A5951] dark:text-[#C5D2CB] leading-relaxed mt-2">
                {player.bio}
              </p>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                <span>
                  Age: <strong className="text-[#0E1A14] dark:text-[#F1F5F3] font-mono">{player.age}</strong>
                </span>
                <span>
                  Height: <strong className="text-[#0E1A14] dark:text-[#F1F5F3] font-mono">{player.heightCm} cm</strong>
                </span>
                <span>
                  Hand: <strong className="text-[#0E1A14] dark:text-[#F1F5F3]">{player.playingHand}</strong>
                </span>
                <span>
                  Racket: <strong className="text-[#0E1A14] dark:text-[#F1F5F3]">{player.racketModel} ({player.stringTensionLbs} lbs)</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 4-Column Key Career Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">🏸 Career Record</p>
              <p className="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
                {player.careerWins}–{player.careerLosses}
              </p>
              <p className="text-xs font-mono text-[#0F7652] dark:text-[#4ADE80]">{winRate}% Win Rate</p>
            </div>
            <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">🏆 Tour Titles</p>
              <p className="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
                {player.careerTitles}
              </p>
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">{player.seasonTitles} this season</p>
            </div>
            <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">⚡ Peak Smash</p>
              <p className="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
                {player.peakSmashKmh} km/h
              </p>
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">Avg {player.avgSmashKmh} km/h</p>
            </div>
            <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">📈 Ranking Points</p>
              <p className="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
                {player.rankingPoints.toLocaleString()}
              </p>
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">BAI Verified</p>
            </div>
          </div>

          {/* Head-to-Head Comparison Selector + Technical Attribute Bars */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h3 className="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                Technical Court Profile
              </h3>
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#5A6B62] dark:text-[#9EB0A6]" aria-hidden="true" />
                <select
                  value={compareId}
                  onChange={(e) => setCompareId(e.target.value)}
                  aria-label="Compare with another player"
                  className="min-h-[36px] px-3 py-1 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]"
                >
                  <option value="">Compare against player...</option>
                  {comparablePlayers.map((other) => (
                    <option key={other.id} value={other.id}>
                      {other.name} ({other.country} · #{other.worldRank})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {SKILL_LABELS.map(({ key, label }) => {
                const val = player.skills[key];
                const otherVal = comparePlayer?.skills[key];
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">{label}</span>
                      <div className="font-mono tabular-nums flex items-center gap-3">
                        <span className="font-semibold text-[#0F7652] dark:text-[#4ADE80]">{val}/100</span>
                        {otherVal !== undefined && comparePlayer && (
                          <span className="text-[#5A6B62] dark:text-[#9EB0A6]">
                            vs {comparePlayer.name.split(' ')[0]}: {otherVal}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="h-2 bg-[#EAECEB] dark:bg-[#16261E] rounded-full overflow-hidden relative">
                      <div
                        className="h-full bg-[#0F7652] rounded-full transition-all duration-200"
                        style={{ width: `${val}%` }}
                      />
                      {otherVal !== undefined && (
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-[#0E1A14] dark:bg-white"
                          style={{ left: `${otherVal}%` }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Tournament Match History */}
          <div>
            <h3 className="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mb-3">
              Recent Tournament Results
            </h3>
            <div className="border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F7F8F7] dark:bg-[#16261E] text-xs text-[#5A6B62] dark:text-[#9EB0A6] border-b border-[#E2E6E3] dark:border-[#1E3328]">
                  <tr>
                    <th className="text-left font-medium px-4 py-2.5">Tournament</th>
                    <th className="text-left font-medium px-4 py-2.5">Opponent</th>
                    <th className="text-right font-mono font-medium px-4 py-2.5">Score</th>
                    <th className="text-right font-medium px-4 py-2.5">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
                  {player.recentMatches.map((rm, idx) => (
                    <tr key={idx} className="hover:bg-[#F7F8F7]/60 dark:hover:bg-[#16261E]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">{rm.tournament}</p>
                        <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                          {rm.round} · {rm.date}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[#0E1A14] dark:text-[#F1F5F3]">
                        {rm.opponent}{' '}
                        <span className="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                          ({rm.opponentCountry})
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                        {rm.score}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-xs">
                        <span
                          className={
                            rm.result === 'W'
                              ? 'text-[#0F7652] dark:text-[#4ADE80]'
                              : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          }
                        >
                          {rm.result === 'W' ? 'WIN' : 'LOSS'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Jump to Other Ranked Athletes */}
          <div className="pt-2 border-t border-[#E2E6E3] dark:border-[#1E3328] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">Switch player profile:</span>
            <div className="flex flex-wrap gap-2">
              {comparablePlayers.slice(0, 4).map((other) => (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => {
                    setCompareId('');
                    setImgError(false);
                    onSwitchPlayer(other.id);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] transition-colors cursor-pointer"
                >
                  {other.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
