import React, { useState } from 'react';
import { X, Trophy, Sparkles } from 'lucide-react';
import { BracketSlot, Discipline, Tournament } from '../types/badminton';

interface OrganizeTournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTournament: (tournament: Tournament) => void;
}

const DISCIPLINES: Discipline[] = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
];

const TIERS = [
  'Local Club Open',
  'District Championship',
  'State Ranking Series',
  'College / Corporate Cup',
];

const SAMPLE_PLAYERS_8 = [
  'Arjun Krishnan',
  'Siddharth Nair',
  'Karthik Subramanian',
  'Vikramaditya Rao',
  'Rohan Deshmukh',
  'Pranav Menon',
  'Harishankar Iyer',
  'Nikhil Gowda',
];

const SAMPLE_DOUBLES_8 = [
  'Arjun & Karthik',
  'Rohan & Vikram',
  'Pranav & Siddharth',
  'Harish & Nikhil',
  'Aditya & Varun',
  'Deepak & Surya',
  'Manoj & Kiran',
  'Tarun & Yash',
];

const SAMPLE_MIXED_8 = [
  'Rohan & Ananya',
  'Karthik & Meera',
  'Arjun & Divya',
  'Siddharth & Kavya',
  'Pranav & Sneha',
  'Vikram & Pooja',
  'Harish & Nithya',
  'Nikhil & Shruti',
];

export const OrganizeTournamentModal: React.FC<OrganizeTournamentModalProps> = ({
  isOpen,
  onClose,
  onCreateTournament,
}) => {
  const [name, setName] = useState('');
  const [city, setCity] = useState('Coimbatore, Tamil Nadu');
  const [venue, setVenue] = useState('Nehru Indoor Badminton Hall');
  const [tier, setTier] = useState(TIERS[0]);
  const [discipline, setDiscipline] = useState<Discipline>("Men's Singles");
  const [dates, setDates] = useState('Dec 19 – Dec 21, 2026');
  const [prizePurse, setPrizePurse] = useState('₹50,000');
  const [entryFee, setEntryFee] = useState('₹800');
  const [drawSize, setDrawSize] = useState<4 | 8>(8);
  const [participants, setParticipants] = useState<string[]>(SAMPLE_PLAYERS_8);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleDisciplineChange = (nextDisc: Discipline) => {
    setDiscipline(nextDisc);
    if (nextDisc === 'Mixed Doubles') {
      setParticipants(SAMPLE_MIXED_8);
    } else if (nextDisc.includes('Doubles')) {
      setParticipants(SAMPLE_DOUBLES_8);
    } else {
      setParticipants(SAMPLE_PLAYERS_8);
    }
  };

  const handleFillSample = () => {
    if (discipline === 'Mixed Doubles') setParticipants(SAMPLE_MIXED_8);
    else if (discipline.includes('Doubles')) setParticipants(SAMPLE_DOUBLES_8);
    else setParticipants(SAMPLE_PLAYERS_8);
    setErrorMsg('');
  };

  const handleParticipantChange = (index: number, value: string) => {
    setParticipants((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Please enter a tournament name.');
      return;
    }

    const activeList = participants.slice(0, drawSize).map((p) => p.trim());
    if (activeList.some((p) => !p)) {
      setErrorMsg(`Please enter all ${drawSize} participant names for the draw.`);
      return;
    }

    const idBase = `local-${Date.now()}`;
    const brackets: BracketSlot[] = [];

    if (drawSize === 8) {
      // 4 Quarterfinals, 2 Semifinals, 1 Final
      for (let i = 0; i < 4; i++) {
        brackets.push({
          id: `${idBase}-qf${i + 1}`,
          round: 'Quarterfinal',
          matchLabel: `QF ${i + 1} · Court ${(i % 4) + 1}`,
          status: 'UPCOMING',
          sideA: { name: activeList[i * 2], country: 'IND', seed: i * 2 + 1 },
          sideB: { name: activeList[i * 2 + 1], country: 'IND', seed: i * 2 + 2 },
        });
      }
      brackets.push(
        {
          id: `${idBase}-sf1`,
          round: 'Semifinal',
          matchLabel: 'SF 1 · Center Court',
          status: 'UPCOMING',
          sideA: { name: 'Winner QF 1', country: 'IND' },
          sideB: { name: 'Winner QF 2', country: 'IND' },
        },
        {
          id: `${idBase}-sf2`,
          round: 'Semifinal',
          matchLabel: 'SF 2 · Center Court',
          status: 'UPCOMING',
          sideA: { name: 'Winner QF 3', country: 'IND' },
          sideB: { name: 'Winner QF 4', country: 'IND' },
        },
        {
          id: `${idBase}-f1`,
          round: 'Final',
          matchLabel: 'Championship Final',
          status: 'UPCOMING',
          sideA: { name: 'Winner SF 1', country: 'IND' },
          sideB: { name: 'Winner SF 2', country: 'IND' },
        }
      );
    } else {
      // 4-team draw: 2 Semifinals + 1 Final
      brackets.push(
        {
          id: `${idBase}-sf1`,
          round: 'Semifinal',
          matchLabel: 'SF 1 · Court 1',
          status: 'UPCOMING',
          sideA: { name: activeList[0], country: 'IND', seed: 1 },
          sideB: { name: activeList[1], country: 'IND', seed: 4 },
        },
        {
          id: `${idBase}-sf2`,
          round: 'Semifinal',
          matchLabel: 'SF 2 · Court 2',
          status: 'UPCOMING',
          sideA: { name: activeList[2], country: 'IND', seed: 2 },
          sideB: { name: activeList[3], country: 'IND', seed: 3 },
        },
        {
          id: `${idBase}-f1`,
          round: 'Final',
          matchLabel: 'Championship Final',
          status: 'UPCOMING',
          sideA: { name: 'Winner SF 1', country: 'IND' },
          sideB: { name: 'Winner SF 2', country: 'IND' },
        }
      );
    }

    const totalMatches = drawSize === 8 ? 7 : 3;

    const newTournament: Tournament = {
      id: idBase,
      name: name.trim(),
      tier,
      city: city.trim() || 'India',
      venue: venue.trim() || 'Local Indoor Arena',
      dates: dates.trim() || 'Upcoming Weekend',
      prizePurseUsd: prizePurse.trim() || '₹25,000',
      entryFeeInr: entryFee.trim() || '₹500',
      surfaceColor: '#0F7652',
      totalMatches,
      completedMatches: 0,
      bracketDiscipline: discipline,
      isLocal: true,
      brackets,
      analytics: {
        totalRalliesLogged: 0,
        avgMatchMinutes: 38,
        threeSetMatches: 0,
        totalCompletedForRatio: 1,
        avgRallyShots: 13.4,
        shotBreakdown: {
          smashesPct: 38,
          netDropsPct: 26,
          drivesPct: 22,
          clearsAndErrorsPct: 14,
        },
      },
      longestRallies: [],
      upsetAlerts: [],
    };

    onCreateTournament(newTournament);
    setName('');
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="organize-tournament-title"
    >
      <div className="bg-white dark:bg-[#101C16] w-full max-w-2xl max-h-[92vh] rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
              🏆 Local & Club Organizer Studio
            </p>
            <h2
              id="organize-tournament-title"
              className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]"
            >
              Organize a Local Tournament
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tournament organizer"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ot-name" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Tournament Name
              </label>
              <input
                id="ot-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="e.g. Coimbatore District Open 2026"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>

            <div>
              <label htmlFor="ot-tier" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Event Category
              </label>
              <select
                id="ot-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                {TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ot-city" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                City & State
              </label>
              <input
                id="ot-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>
            <div>
              <label htmlFor="ot-venue" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Stadium / Club Hall
              </label>
              <input
                id="ot-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>
            <div>
              <label htmlFor="ot-dates" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Dates
              </label>
              <input
                id="ot-dates"
                type="text"
                value={dates}
                onChange={(e) => setDates(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="ot-disc" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Primary Draw Discipline
              </label>
              <select
                id="ot-disc"
                value={discipline}
                onChange={(e) => handleDisciplineChange(e.target.value as Discipline)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ot-prize" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Prize Pool (₹)
              </label>
              <input
                id="ot-prize"
                type="text"
                value={prizePurse}
                onChange={(e) => setPrizePurse(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm font-mono text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>
            <div>
              <label htmlFor="ot-fee" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Entry Fee (₹)
              </label>
              <input
                id="ot-fee"
                type="text"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm font-mono text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>
          </div>

          {/* Draw Size & Participants */}
          <div className="pt-2 border-t border-[#E2E6E3] dark:border-[#1E3328] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg">
                <button
                  type="button"
                  onClick={() => setDrawSize(4)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    drawSize === 4
                      ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-white shadow-xs'
                      : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }`}
                >
                  4-Entry Knockout
                </button>
                <button
                  type="button"
                  onClick={() => setDrawSize(8)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    drawSize === 8
                      ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-white shadow-xs'
                      : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }`}
                >
                  8-Entry Knockout
                </button>
              </div>

              <button
                type="button"
                onClick={handleFillSample}
                className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Load Sample Indian Players</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Array.from({ length: drawSize }).map((_, idx) => (
                <div key={idx}>
                  <label
                    htmlFor={`ot-player-${idx}`}
                    className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1"
                  >
                    Seed #{idx + 1} ({discipline.includes('Doubles') ? 'Pair' : 'Player'})
                  </label>
                  <input
                    id={`ot-player-${idx}`}
                    type="text"
                    value={participants[idx] ?? ''}
                    onChange={(e) => handleParticipantChange(idx, e.target.value)}
                    placeholder={`Enter player/pair #${idx + 1}`}
                    className="w-full min-h-[36px] px-3 py-1 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                  />
                </div>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
              {errorMsg}
            </p>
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
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create Tournament & Generate Draw</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
