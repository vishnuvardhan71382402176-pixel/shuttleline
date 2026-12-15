import React, { useState } from 'react';
import { X, RotateCcw, Undo2, Plus, ArrowLeftRight } from 'lucide-react';
import { BadmintonMatch, OfficiatingEvent } from '../types/badminton';
import { getCountryFlag, getServiceBoxSide, getSetWins } from '../utils/scoring';

interface UmpirePadDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  match: BadmintonMatch;
  canUndo: boolean;
  onAwardPoint: (side: 'A' | 'B', shotType: string) => void;
  onUndo: () => void;
  onResetMatch: () => void;
  onSwitchServer: () => void;
  onIncrementShuttle: () => void;
  onRecordChallenge: (side: 'A' | 'B', won: boolean) => void;
  onLogOfficiatingEvent: (type: OfficiatingEvent['type'], side?: 'A' | 'B') => void;
}

const SHOT_OPTIONS = [
  'Steep Down-the-Line Smash',
  'Tight Net Hairpin',
  'Cross-Court Drop',
  'Flat Mid-Court Drive',
  'Opponent Out / Net Fault',
];

export const UmpirePadDrawer: React.FC<UmpirePadDrawerProps> = ({
  isOpen,
  onClose,
  match,
  canUndo,
  onAwardPoint,
  onUndo,
  onResetMatch,
  onSwitchServer,
  onIncrementShuttle,
  onRecordChallenge,
  onLogOfficiatingEvent,
}) => {
  const [selectedShot, setSelectedShot] = useState<string>(SHOT_OPTIONS[0]);
  const [callTargetSide, setCallTargetSide] = useState<'A' | 'B'>('A');

  if (!isOpen) return null;

  const currentSet = match.sets[match.currentSetIndex] ?? { a: 0, b: 0 };
  const { winsA, winsB } = getSetWins(match.sets);
  const serverScore = match.server === 'A' ? currentSet.a : currentSet.b;
  const serviceBox = getServiceBoxSide(serverScore);

  const isInterval =
    (currentSet.a === 11 || currentSet.b === 11) &&
    currentSet.a <= 11 &&
    currentSet.b <= 11;
  const isDeuce =
    currentSet.a >= 20 &&
    currentSet.b >= 20 &&
    currentSet.a < 29 &&
    currentSet.b < 29;
  const isCapPoint = currentSet.a === 29 || currentSet.b === 29;
  const isGamePointA = currentSet.a >= 20 && currentSet.a > currentSet.b;
  const isGamePointB = currentSet.b >= 20 && currentSet.b > currentSet.a;

  const challengesA = match.challengesA ?? 2;
  const challengesB = match.challengesB ?? 2;
  const shuttlesUsed = match.shuttlesUsed ?? 6;
  const umpireName = match.umpireName ?? 'S. Raghavan (BAI)';
  const serviceJudgeName = match.serviceJudgeName ?? 'P. Deshmukh (BAI)';
  const officiatingLogs = match.officiatingLogs ?? [];

  const getRuleBannerText = () => {
    if (match.status === 'COMPLETED') {
      const winnerName = winsA > winsB ? match.sideA.name : match.sideB.name;
      return `🏆 Match Complete · Winner: ${winnerName} (${winsA}–${winsB} sets)`;
    }
    if (isCapPoint) return '⚡ 30-Point Sudden Death Cap · Next point wins the set';
    if (isDeuce) return '🔥 Setting / Deuce · Win by 2 clear points (max 30)';
    if (isGamePointA) return `🎯 Set Point for ${match.sideA.shortName}`;
    if (isGamePointB) return `🎯 Set Point for ${match.sideB.shortName}`;
    if (isInterval) return '⏱️ 11-Point Mid-Game Interval (60s coaching break)';
    return `🏸 Set ${match.currentSetIndex + 1} · Best of 3 sets to 21 points`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="umpire-pad-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] h-full border-l border-[#E2E6E3] dark:border-[#1E3328] flex flex-col justify-between overflow-y-auto">
        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E6E3] dark:border-[#1E3328]">
            <div>
              <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
                🏸 {match.court} · {match.discipline} · {match.round}
              </p>
              <h2
                id="umpire-pad-title"
                className="font-display text-2xl font-bold text-[#0E1A14] dark:text-white mt-0.5"
              >
                BAI Umpire Scorepad
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close umpire scorepad"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white hover:bg-[#F7F8F7] dark:hover:bg-[#182920] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Officials & Equipment Telemetry Strip */}
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg p-3">
              <p className="text-[#5A6B62] dark:text-[#9EB0A6]">Chair Umpire</p>
              <p className="font-semibold text-[#0E1A14] dark:text-white truncate mt-0.5">
                {umpireName}
              </p>
            </div>
            <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg p-3">
              <p className="text-[#5A6B62] dark:text-[#9EB0A6]">Service Judge</p>
              <p className="font-semibold text-[#0E1A14] dark:text-white truncate mt-0.5">
                {serviceJudgeName}
              </p>
            </div>
            <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg p-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[#5A6B62] dark:text-[#9EB0A6]">Shuttles</p>
                <p className="font-mono font-bold tabular-nums text-[#0E1A14] dark:text-white mt-0.5">
                  🏸 {shuttlesUsed}
                </p>
              </div>
              <button
                type="button"
                onClick={onIncrementShuttle}
                title="Dispense new shuttlecock"
                className="min-h-[30px] px-2 py-1 rounded bg-[#0F7652] hover:bg-[#0B5D40] text-white font-mono text-[11px] font-semibold cursor-pointer"
              >
                +1
              </button>
            </div>
          </div>

          {/* BWF Rule State & Server Control */}
          <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#0E1A14] dark:text-white">
                {getRuleBannerText()}
              </p>
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-1">
                Server: {match.server === 'A' ? match.sideA.shortName : match.sideB.shortName} ·{' '}
                {serviceBox === 'RIGHT' ? 'Right (Even) Box' : 'Left (Odd) Box'} ·{' '}
                <span className="font-mono">{match.elapsedMinutes}m elapsed</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onSwitchServer}
              className="min-h-[32px] px-2.5 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-[11px] font-semibold text-[#0E1A14] dark:text-white flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3 h-3 text-[#0F7652]" />
              <span>Swap Server</span>
            </button>
          </div>

          {/* Current Set Score Display */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#0E1A14] dark:bg-[#09110D] border border-[#1E3328] text-white rounded-xl p-4 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-[#9EB0A6]">
                  {getCountryFlag(match.sideA.country)} {match.sideA.country} · Sets: {winsA}
                </p>
                <p className="font-display text-xl font-bold truncate mt-0.5">
                  {match.sideA.shortName}
                </p>
              </div>
              <div className="my-3 font-mono text-5xl font-bold tabular-nums">
                {currentSet.a}
              </div>
              <button
                type="button"
                disabled={match.status === 'COMPLETED'}
                onClick={() => onAwardPoint('A', selectedShot)}
                className="min-h-[44px] w-full px-3 py-2.5 rounded-lg bg-[#0F7652] hover:bg-[#138D63] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Point {match.sideA.country}</span>
              </button>
            </div>

            <div className="bg-[#0E1A14] dark:bg-[#09110D] border border-[#1E3328] text-white rounded-xl p-4 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-[#9EB0A6]">
                  {getCountryFlag(match.sideB.country)} {match.sideB.country} · Sets: {winsB}
                </p>
                <p className="font-display text-xl font-bold truncate mt-0.5">
                  {match.sideB.shortName}
                </p>
              </div>
              <div className="my-3 font-mono text-5xl font-bold tabular-nums">
                {currentSet.b}
              </div>
              <button
                type="button"
                disabled={match.status === 'COMPLETED'}
                onClick={() => onAwardPoint('B', selectedShot)}
                className="min-h-[44px] w-full px-3 py-2.5 rounded-lg bg-[#0F7652] hover:bg-[#138D63] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Point {match.sideB.country}</span>
              </button>
            </div>
          </div>

          {/* Shot Classification Selector */}
          <div>
            <label
              htmlFor="umpire-shot-type"
              className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1.5"
            >
              Winning Shot Classification
            </label>
            <select
              id="umpire-shot-type"
              value={selectedShot}
              onChange={(e) => setSelectedShot(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 text-sm bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-[#0E1A14] dark:text-[#F1F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]"
            >
              {SHOT_OPTIONS.map((shot) => (
                <option key={shot} value={shot}>
                  {shot}
                </option>
              ))}
            </select>
          </div>

          {/* Hawk-Eye / Line-Call Challenge Tracker */}
          <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0E1A14] dark:text-white">
                📹 Instant Review Challenges
              </span>
              <span className="text-[#5A6B62] dark:text-[#9EB0A6]">
                2 per set (retained if won)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Side A Challenges */}
              <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold truncate">{match.sideA.shortName}</span>
                  <span className="font-mono font-bold text-[#0F7652] dark:text-[#4ADE80]">
                    {challengesA}/2 left
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={challengesA === 0}
                    onClick={() => onRecordChallenge('A', true)}
                    className="min-h-[32px] px-2 py-1 rounded bg-[#0F7652]/15 text-[#0F7652] dark:text-[#4ADE80] hover:bg-[#0F7652]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer"
                  >
                    ✓ Won
                  </button>
                  <button
                    type="button"
                    disabled={challengesA === 0}
                    onClick={() => onRecordChallenge('A', false)}
                    className="min-h-[32px] px-2 py-1 rounded bg-[#B91C1C]/15 text-[#B91C1C] dark:text-[#F87171] hover:bg-[#B91C1C]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer"
                  >
                    ✕ Lost
                  </button>
                </div>
              </div>

              {/* Side B Challenges */}
              <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold truncate">{match.sideB.shortName}</span>
                  <span className="font-mono font-bold text-[#0F7652] dark:text-[#4ADE80]">
                    {challengesB}/2 left
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={challengesB === 0}
                    onClick={() => onRecordChallenge('B', true)}
                    className="min-h-[32px] px-2 py-1 rounded bg-[#0F7652]/15 text-[#0F7652] dark:text-[#4ADE80] hover:bg-[#0F7652]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer"
                  >
                    ✓ Won
                  </button>
                  <button
                    type="button"
                    disabled={challengesB === 0}
                    onClick={() => onRecordChallenge('B', false)}
                    className="min-h-[32px] px-2 py-1 rounded bg-[#B91C1C]/15 text-[#B91C1C] dark:text-[#F87171] hover:bg-[#B91C1C]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer"
                  >
                    ✕ Lost
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Misconduct, Let & Interval Calls */}
          <div className="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0E1A14] dark:text-white">
                ⚖️ Official Calls & Misconduct
              </span>
              <div className="flex items-center gap-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] p-0.5 rounded-md text-[11px]">
                <button
                  type="button"
                  onClick={() => setCallTargetSide('A')}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    callTargetSide === 'A'
                      ? 'bg-[#0F7652] text-white'
                      : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }`}
                >
                  {match.sideA.country}
                </button>
                <button
                  type="button"
                  onClick={() => setCallTargetSide('B')}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    callTargetSide === 'B'
                      ? 'bg-[#0F7652] text-white'
                      : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }`}
                >
                  {match.sideB.country}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onLogOfficiatingEvent('YELLOW_CARD', callTargetSide)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#D97706] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer"
              >
                🟨 Yellow Warning
              </button>
              <button
                type="button"
                onClick={() => onLogOfficiatingEvent('RED_CARD', callTargetSide)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#B91C1C] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer"
              >
                🟥 Red Fault (+1 Pt)
              </button>
              <button
                type="button"
                onClick={() => onLogOfficiatingEvent('LET')}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer"
              >
                🔄 Call Let / Replay
              </button>
              <button
                type="button"
                onClick={() => onLogOfficiatingEvent('INTERVAL')}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer"
              >
                ⏱️ Medical / Towel
              </button>
            </div>
          </div>

          {/* Set Breakdown Table */}
          <div>
            <p className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-2">
              Set-by-Set Progression
            </p>
            <div className="border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F7F8F7] dark:bg-[#16261E] text-xs text-[#5A6B62] dark:text-[#9EB0A6] border-b border-[#E2E6E3] dark:border-[#1E3328]">
                  <tr>
                    <th className="text-left font-medium px-3 py-2">Player</th>
                    <th className="text-right font-mono font-medium px-3 py-2">Set 1</th>
                    <th className="text-right font-mono font-medium px-3 py-2">Set 2</th>
                    <th className="text-right font-mono font-medium px-3 py-2">Set 3</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6E3] dark:divide-[#1E3328] font-mono tabular-nums">
                  <tr>
                    <td className="px-3 py-2.5 font-sans font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                      {match.sideA.shortName}
                    </td>
                    <td className="px-3 py-2.5 text-right">{match.sets[0]?.a ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right">{match.sets[1]?.a ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right">{match.sets[2]?.a ?? '-'}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-sans font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                      {match.sideB.shortName}
                    </td>
                    <td className="px-3 py-2.5 text-right">{match.sets[0]?.b ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right">{match.sets[1]?.b ?? '-'}</td>
                    <td className="px-3 py-2.5 text-right">{match.sets[2]?.b ?? '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Officiating Log */}
          <div>
            <p className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-2">
              Umpire Event Log
            </p>
            {officiatingLogs.length === 0 ? (
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg px-3 py-2.5">
                No warnings, lets, or challenges logged in this set.
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                {officiatingLogs.map((evt) => (
                  <li
                    key={evt.id}
                    className="flex items-center justify-between gap-2 text-xs bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg px-3 py-2"
                  >
                    <span className="text-[#0E1A14] dark:text-[#F1F5F3] truncate">
                      {evt.label}
                    </span>
                    <span className="font-mono text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">
                      {evt.timestamp}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-[#E2E6E3] dark:border-[#1E3328] bg-[#F7F8F7] dark:bg-[#0D1712] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#16261E] hover:bg-[#F1F3F2] dark:hover:bg-[#1E3328] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo Point</span>
          </button>

          <button
            type="button"
            onClick={onResetMatch}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#16261E] hover:bg-[#F1F3F2] dark:hover:bg-[#1E3328] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Match</span>
          </button>
        </div>
      </div>
    </div>
  );
};
