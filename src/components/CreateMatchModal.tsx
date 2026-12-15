import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BadmintonMatch, Discipline, PlayerProfile, PlayerRegistration } from '../types/badminton';
import { getCountryFlag } from '../utils/scoring';

interface CreateMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentId: string;
  players: PlayerProfile[];
  registrations: PlayerRegistration[];
  prefillRegistration?: PlayerRegistration | null;
  authToken?: string;
  onCreateMatch: (match: BadmintonMatch, scheduledRegistrationIds?: string[]) => void;
}

const DISCIPLINES: Discipline[] = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  "Mixed Doubles",
];

const COURTS = ['Court 1', 'Court 2', 'Court 3', 'Court 4', 'Court 5', 'Court 6'];
const ROUNDS = ['Quarterfinal', 'Semifinal', 'Final', 'Round of 16'];

export const CreateMatchModal: React.FC<CreateMatchModalProps> = ({
  isOpen,
  onClose,
  tournamentId,
  players,
  registrations,
  prefillRegistration,
  authToken,
  onCreateMatch,
}) => {
  const [court, setCourt] = useState('Court 5');
  const [discipline, setDiscipline] = useState<Discipline>("Men's Singles");
  const [round, setRound] = useState('Quarterfinal');
  const [entryMode, setEntryMode] = useState<'custom' | 'roster'>('roster');

  // Roster dropdown IDs (supports both `players` IDs and `reg:<id>`)
  const [playerAId, setPlayerAId] = useState(players[0]?.id ?? 'lakshya-varma');
  const [playerBId, setPlayerBId] = useState(players[1]?.id ?? 'prannoy-menon');

  // Custom player names (Singles uses A1 & B1; Doubles & Mixed Doubles use A1, A2, B1, B2)
  const [sideAPlayer1, setSideAPlayer1] = useState('');
  const [sideAPlayer2, setSideAPlayer2] = useState('');
  const [sideBPlayer1, setSideBPlayer1] = useState('');
  const [sideBPlayer2, setSideBPlayer2] = useState('');
  const [sideAState, setSideAState] = useState('Telangana, India');
  const [sideBState, setSideBState] = useState('Karnataka, India');

  const [startImmediately, setStartImmediately] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen && prefillRegistration) {
      setDiscipline(prefillRegistration.discipline);
      setEntryMode('roster');
      setPlayerAId(`reg:${prefillRegistration.id}`);
      if (registrations.length > 1) {
        const otherReg = registrations.find((r) => r.id !== prefillRegistration.id);
        if (otherReg) {
          setPlayerBId(`reg:${otherReg.id}`);
        }
      }
      setErrorMsg('');
    }
  }, [isOpen, prefillRegistration, registrations]);

  if (!isOpen) return null;

  const isDoublesFormat =
    discipline === "Men's Doubles" ||
    discipline === "Women's Doubles" ||
    discipline === 'Mixed Doubles';

  const isMixed = discipline === 'Mixed Doubles';

  const toShortName = (name: string) => {
    if (name.includes('&')) return name.replace(' & ', ' / ');
    const parts = name.trim().split(/\s+/);
    if (parts.length < 2) return name.trim();
    return `${parts[0][0]}. ${parts.slice(1).join(' ')}`;
  };

  const toPairShort = (p1: string, p2: string) => {
    const last1 = p1.trim().split(/\s+/).pop() || p1.trim();
    const last2 = p2.trim().split(/\s+/).pop() || p2.trim();
    return `${last1} / ${last2}`;
  };

  const resolveParticipantById = (selectedId: string, fallbackIdx: number): BadmintonMatch['sideA'] => {
    if (selectedId.startsWith('reg:')) {
      const regId = selectedId.slice(4);
      const reg = registrations.find((r) => r.id === regId);
      if (reg) {
        const fullName = reg.partnerName
          ? `${reg.playerName} & ${reg.partnerName}`
          : reg.playerName;
        return {
          playerId: `reg-${reg.id}`,
          name: fullName,
          shortName: reg.partnerName
            ? toPairShort(reg.playerName, reg.partnerName)
            : toShortName(reg.playerName),
          country: 'IND',
          countryName: reg.cityState,
          partnerName: reg.partnerName,
        };
      }
    }
    const p = players.find((pl) => pl.id === selectedId) ?? players[fallbackIdx] ?? players[0];
    return {
      playerId: p.id,
      name: p.name,
      shortName: toShortName(p.name),
      country: p.country,
      countryName: p.countryName,
      seed: p.worldRank <= 8 ? p.worldRank : undefined,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let sideAName = '';
    let sideAShort = '';
    let sideBName = '';
    let sideBShort = '';
    let sideAObj: BadmintonMatch['sideA'];
    let sideBObj: BadmintonMatch['sideB'];
    const scheduledRegIds: string[] = [];

    if (entryMode === 'roster') {
      if (playerAId === playerBId) {
        setErrorMsg('Please select two different players or pairings.');
        return;
      }
      sideAObj = resolveParticipantById(playerAId, 0);
      sideBObj = resolveParticipantById(playerBId, 1);
      if (playerAId.startsWith('reg:')) scheduledRegIds.push(playerAId.slice(4));
      if (playerBId.startsWith('reg:')) scheduledRegIds.push(playerBId.slice(4));
    } else {
      if (!sideAPlayer1.trim() || !sideBPlayer1.trim()) {
        setErrorMsg('Enter player names for both Side A and Side B.');
        return;
      }
      if (isDoublesFormat && (!sideAPlayer2.trim() || !sideBPlayer2.trim())) {
        setErrorMsg(
          `Enter both partner names on each team for ${discipline}.`
        );
        return;
      }

      if (isDoublesFormat) {
        sideAName = `${sideAPlayer1.trim()} & ${sideAPlayer2.trim()}`;
        sideAShort = toPairShort(sideAPlayer1, sideAPlayer2);
        sideBName = `${sideBPlayer1.trim()} & ${sideBPlayer2.trim()}`;
        sideBShort = toPairShort(sideBPlayer1, sideBPlayer2);
      } else {
        sideAName = sideAPlayer1.trim();
        sideAShort = toShortName(sideAPlayer1);
        sideBName = sideBPlayer1.trim();
        sideBShort = toShortName(sideBPlayer1);
      }

      sideAObj = {
        playerId: `custom-a-${Date.now()}`,
        name: sideAName,
        shortName: sideAShort,
        country: 'IND',
        countryName: sideAState,
        partnerName: isDoublesFormat ? sideAPlayer2.trim() : undefined,
      };
      sideBObj = {
        playerId: `custom-b-${Date.now()}`,
        name: sideBName,
        shortName: sideBShort,
        country: 'IND',
        countryName: sideBState,
        partnerName: isDoublesFormat ? sideBPlayer2.trim() : undefined,
      };
    }

    if (!authToken) {
      setErrorMsg('Admin sign-in is required to add matches.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/matches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          sideA: sideAObj,
          sideB: sideBObj,
          discipline,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Admin authorization failed.');
        return;
      }
    } catch {
      setErrorMsg('Unable to reach server to authorize match creation.');
      return;
    } finally {
      setSubmitting(false);
    }

    const newMatch: BadmintonMatch = {
      id: `match-custom-${Date.now()}`,
      tournamentId,
      court,
      discipline,
      round,
      status: startImmediately ? 'LIVE' : 'UPCOMING',
      scheduledTime: startImmediately ? 'LIVE NOW' : '19:45 IST',
      elapsedMinutes: startImmediately ? 1 : 0,
      sideA: sideAObj,
      sideB: sideBObj,
      sets: [{ a: 0, b: 0 }],
      currentSetIndex: 0,
      server: 'A',
      fastestSmashKmh: 0,
      longestRallyShots: 0,
      rallies: [],
    };

    setErrorMsg('');
    setSideAPlayer1('');
    setSideAPlayer2('');
    setSideBPlayer1('');
    setSideBPlayer2('');
    onCreateMatch(newMatch, scheduledRegIds);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-match-title"
    >
      <div className="bg-white dark:bg-[#101C16] w-full max-w-xl rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">🏸 Order of Play</p>
            <h2
              id="create-match-title"
              className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]"
            >
              Schedule or Start Court Match
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create match modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cm-court" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Court
              </label>
              <select
                id="cm-court"
                value={court}
                onChange={(e) => setCourt(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                {COURTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cm-discipline" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Discipline
              </label>
              <select
                id="cm-discipline"
                value={discipline}
                onChange={(e) => {
                  setDiscipline(e.target.value as Discipline);
                  setErrorMsg('');
                }}
                className="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cm-round" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Round
              </label>
              <select
                id="cm-round"
                value={round}
                onChange={(e) => setRound(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                {ROUNDS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Player Entry Mode Switch */}
          <div className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => {
                setEntryMode('roster');
                setErrorMsg('');
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                entryMode === 'roster'
                  ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                  : 'text-[#4A5951] dark:text-[#9EB0A6]'
              }`}
            >
              🇮🇳 All Players & Registered
            </button>
            <button
              type="button"
              onClick={() => {
                setEntryMode('custom');
                setErrorMsg('');
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                entryMode === 'custom'
                  ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                  : 'text-[#4A5951] dark:text-[#9EB0A6]'
              }`}
            >
              ✍️ Type Custom Names
            </button>
          </div>

          {entryMode === 'custom' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Side A */}
              <div className="p-3.5 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F7652] dark:text-[#4ADE80]">
                    Side A {isDoublesFormat ? 'Pair' : 'Player'}
                  </span>
                  <select
                    aria-label="Side A Indian State"
                    value={sideAState}
                    onChange={(e) => setSideAState(e.target.value)}
                    className="px-2 py-0.5 rounded border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                  >
                    <option value="Telangana, India">🇮🇳 Telangana</option>
                    <option value="Karnataka, India">🇮🇳 Karnataka</option>
                    <option value="Tamil Nadu, India">🇮🇳 Tamil Nadu</option>
                    <option value="Maharashtra, India">🇮🇳 Maharashtra</option>
                    <option value="Delhi, India">🇮🇳 Delhi</option>
                    <option value="Kerala, India">🇮🇳 Kerala</option>
                    <option value="Haryana, India">🇮🇳 Haryana</option>
                    <option value="Andhra Pradesh, India">🇮🇳 Andhra Pradesh</option>
                    <option value="Uttar Pradesh, India">🇮🇳 Uttar Pradesh</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cm-a-p1" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                    {isMixed ? "Men's Player Name" : isDoublesFormat ? 'Player 1 Name' : 'Player Name'}
                  </label>
                  <input
                    id="cm-a-p1"
                    type="text"
                    value={sideAPlayer1}
                    onChange={(e) => {
                      setSideAPlayer1(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="e.g. Rohan Sharma"
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                  />
                </div>

                {isDoublesFormat && (
                  <div>
                    <label htmlFor="cm-a-p2" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                      {isMixed ? "Women's Partner Name" : 'Player 2 Partner Name'}
                    </label>
                    <input
                      id="cm-a-p2"
                      type="text"
                      value={sideAPlayer2}
                      onChange={(e) => {
                        setSideAPlayer2(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="e.g. Ananya Nair"
                      className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                    />
                  </div>
                )}
              </div>

              {/* Side B */}
              <div className="p-3.5 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                    Side B {isDoublesFormat ? 'Pair' : 'Player'}
                  </span>
                  <select
                    aria-label="Side B Indian State"
                    value={sideBState}
                    onChange={(e) => setSideBState(e.target.value)}
                    className="px-2 py-0.5 rounded border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                  >
                    <option value="Karnataka, India">🇮🇳 Karnataka</option>
                    <option value="Telangana, India">🇮🇳 Telangana</option>
                    <option value="Tamil Nadu, India">🇮🇳 Tamil Nadu</option>
                    <option value="Maharashtra, India">🇮🇳 Maharashtra</option>
                    <option value="Delhi, India">🇮🇳 Delhi</option>
                    <option value="Kerala, India">🇮🇳 Kerala</option>
                    <option value="Haryana, India">🇮🇳 Haryana</option>
                    <option value="Andhra Pradesh, India">🇮🇳 Andhra Pradesh</option>
                    <option value="Uttar Pradesh, India">🇮🇳 Uttar Pradesh</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cm-b-p1" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                    {isMixed ? "Men's Player Name" : isDoublesFormat ? 'Player 1 Name' : 'Player Name'}
                  </label>
                  <input
                    id="cm-b-p1"
                    type="text"
                    value={sideBPlayer1}
                    onChange={(e) => {
                      setSideBPlayer1(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="e.g. Karthik Verma"
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                  />
                </div>

                {isDoublesFormat && (
                  <div>
                    <label htmlFor="cm-b-p2" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                      {isMixed ? "Women's Partner Name" : 'Player 2 Partner Name'}
                    </label>
                    <input
                      id="cm-b-p2"
                      type="text"
                      value={sideBPlayer2}
                      onChange={(e) => {
                        setSideBPlayer2(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="e.g. Meera Iyer"
                      className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cm-player-a" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                  Side A Player / Pair
                </label>
                <select
                  id="cm-player-a"
                  value={playerAId}
                  onChange={(e) => {
                    setPlayerAId(e.target.value);
                    setErrorMsg('');
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                >
                  {registrations.length > 0 && (
                    <optgroup label="Registered Players (Entries)">
                      {registrations.map((reg) => (
                        <option key={reg.id} value={`reg:${reg.id}`}>
                          📝 {reg.partnerName ? `${reg.playerName} & ${reg.partnerName}` : reg.playerName} · {reg.discipline} ({reg.tournamentName})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="All-India Official Roster">
                    {players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {getCountryFlag(p.country)} {p.name} (#{p.worldRank})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label htmlFor="cm-player-b" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                  Side B Player / Pair
                </label>
                <select
                  id="cm-player-b"
                  value={playerBId}
                  onChange={(e) => {
                    setPlayerBId(e.target.value);
                    setErrorMsg('');
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                >
                  {registrations.length > 0 && (
                    <optgroup label="Registered Players (Entries)">
                      {registrations.map((reg) => (
                        <option key={reg.id} value={`reg:${reg.id}`}>
                          📝 {reg.partnerName ? `${reg.playerName} & ${reg.partnerName}` : reg.playerName} · {reg.discipline} ({reg.tournamentName})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="All-India Official Roster">
                    {players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {getCountryFlag(p.country)} {p.name} (#{p.worldRank})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-sm text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={startImmediately}
              onChange={(e) => setStartImmediately(e.target.checked)}
              className="w-4 h-4 accent-[#0F7652] rounded"
            />
            <span>Start match immediately as LIVE & focus on Center Board</span>
          </label>

          {errorMsg && (
            <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
          )}

          <div className="pt-3 border-t border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {submitting ? 'Scheduling...' : startImmediately ? '🏸 Start Live Match' : 'Schedule Match'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
