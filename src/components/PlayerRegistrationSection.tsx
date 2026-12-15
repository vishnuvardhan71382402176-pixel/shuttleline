import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, QrCode, Trophy, UserPlus } from 'lucide-react';
import { Discipline, PlayerRegistration, Tournament } from '../types/badminton';
import { formatInr, getTournamentEntryFeeInr } from '../data/courtRentalData';
import { UpiQrPaymentBox } from './UpiQrPaymentBox';

interface PlayerRegistrationSectionProps {
  tournaments: Tournament[];
  selectedTournamentId: string;
  onSubmittedRegistration: (registration: PlayerRegistration) => void;
}

const DISCIPLINES: Discipline[] = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
];

const CATEGORIES = [
  'Open Senior',
  'Under-19 Junior',
  'Veterans 35+',
  'Club / Corporate',
];

const SKILL_LEVELS = ['Club', 'District', 'State Ranked', 'National'];

export const PlayerRegistrationSection: React.FC<PlayerRegistrationSectionProps> = ({
  tournaments,
  selectedTournamentId,
  onSubmittedRegistration,
}) => {
  const [tournamentId, setTournamentId] = useState(selectedTournamentId || tournaments[0]?.id || '');
  const [playerName, setPlayerName] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>("Men's Singles");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [cityState, setCityState] = useState('');
  const [contact, setContact] = useState('');
  const [skillLevel, setSkillLevel] = useState(SKILL_LEVELS[1]);
  const [notes, setNotes] = useState('');

  const [paymentStep, setPaymentStep] = useState(false);
  const [paymentRef, setPaymentRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedReceipt, setSubmittedReceipt] = useState<PlayerRegistration | null>(null);

  useEffect(() => {
    if (selectedTournamentId && tournaments.some((t) => t.id === selectedTournamentId)) {
      setTournamentId(selectedTournamentId);
      setPaymentStep(false);
    }
  }, [selectedTournamentId, tournaments]);

  const activeTournament =
    tournaments.find((t) => t.id === tournamentId) ?? tournaments[0];

  const isDoubles =
    discipline === "Men's Doubles" ||
    discipline === "Women's Doubles" ||
    discipline === 'Mixed Doubles';

  const entryFeeInr = getTournamentEntryFeeInr(activeTournament, discipline);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!activeTournament) {
      setErrorMsg('Please select a tournament to register for.');
      return;
    }
    if (playerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (isDoubles && partnerName.trim().length < 2) {
      setErrorMsg('Please enter your partner name for doubles or mixed doubles.');
      return;
    }
    if (cityState.trim().length < 2) {
      setErrorMsg('Please enter your city and state.');
      return;
    }
    if (contact.trim().length < 6) {
      setErrorMsg('Please enter a valid mobile number or email.');
      return;
    }

    if (!paymentStep) {
      setPaymentStep(true);
      return;
    }

    if (paymentRef.trim().length < 6) {
      setErrorMsg('Please scan the UPI QR code and enter a valid 6+ character UTR / Transaction ID.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tournamentId: activeTournament.id,
          tournamentName: activeTournament.name,
          playerName: playerName.trim(),
          partnerName: isDoubles ? partnerName.trim() : '',
          discipline,
          category,
          cityState: cityState.trim(),
          contact: contact.trim(),
          skillLevel,
          notes: notes.trim(),
          entryFeeInr,
          paymentRef: paymentRef.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit tournament registration.');
        return;
      }

      const created = data.registration as PlayerRegistration;
      setSubmittedReceipt(created);
      onSubmittedRegistration(created);
      setPlayerName('');
      setPartnerName('');
      setCityState('');
      setContact('');
      setNotes('');
      setPaymentRef('');
      setPaymentStep(false);
    } catch {
      setErrorMsg('Unable to submit registration right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="register" className="py-12 border-b border-[#E2E6E3] dark:border-[#1E3328]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
            🏆 Official Tournament Player Entry & UPI QR Fee Checkout
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-white">
            Tournament Registration
          </h2>
          <p className="text-sm text-[#4A5951] dark:text-[#9EB0A6] mt-1 max-w-2xl">
            Register to compete in an official or local Indian badminton tournament. Enter player details, pay the entry fee via UPI QR, and submit your UTR reference for Admin scheduling.
          </p>
        </div>

        <div className="max-w-2xl">
          <div className="w-full bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-6">
            {submittedReceipt ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#0F7652] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#0F7652] dark:text-[#4ADE80]">
                      TOURNAMENT ENTRY · {submittedReceipt.code}
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-white mt-0.5">
                      Tournament Registration & UPI Paid
                    </h3>
                    <p className="text-xs text-[#4A5951] dark:text-[#9EB0A6] mt-1">
                      Your entry for {submittedReceipt.tournamentName} has been sent to the Tournament Admin.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-1.5 text-xs">
                  <p className="font-semibold text-[#0F7652] dark:text-[#4ADE80]">
                    🏆 {submittedReceipt.tournamentName}
                  </p>
                  <p className="text-[#0E1A14] dark:text-[#F1F5F3] font-semibold">
                    {submittedReceipt.partnerName
                      ? `${submittedReceipt.playerName} & ${submittedReceipt.partnerName}`
                      : submittedReceipt.playerName}
                  </p>
                  <p className="text-[#4A5951] dark:text-[#9EB0A6]">
                    {submittedReceipt.discipline} · {submittedReceipt.category} · {submittedReceipt.skillLevel}
                  </p>
                  <p className="text-[#4A5951] dark:text-[#9EB0A6]">{submittedReceipt.cityState}</p>
                  {submittedReceipt.entryFeeInr && (
                    <div className="pt-2 mt-2 border-t border-[#E2E6E3] dark:border-[#243B2F] flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                        Paid {formatInr(submittedReceipt.entryFeeInr)} via UPI QR
                      </span>
                      {submittedReceipt.paymentRef && (
                        <span className="font-mono text-[#5A6B62] dark:text-[#9EB0A6]">
                          UTR: {submittedReceipt.paymentRef}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSubmittedReceipt(null)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register Another Tournament Entry</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#E2E6E3] dark:border-[#1E3328] pb-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#0E1A14] dark:text-white">
                      Tournament Entry Form
                    </h3>
                    <p className="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6]">
                      {paymentStep
                        ? 'Step 2 of 2: Complete UPI QR payment and enter UTR'
                        : 'Step 1 of 2: Enter player & event details'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] block">
                      Entry Fee ({isDoubles ? 'Pair' : 'Singles'})
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                      {formatInr(entryFeeInr)}
                    </span>
                  </div>
                </div>

                {!paymentStep ? (
                  <>
                    {/* Tournament Selector */}
                    <div>
                      <label htmlFor="reg-tournament" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                        Select Tournament
                      </label>
                      <select
                        id="reg-tournament"
                        value={activeTournament?.id ?? ''}
                        onChange={(e) => {
                          setTournamentId(e.target.value);
                          setErrorMsg('');
                        }}
                        className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm font-medium text-[#0E1A14] dark:text-[#F1F5F3]"
                      >
                        {tournaments.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} · {t.city} ({t.dates})
                          </option>
                        ))}
                      </select>

                      {activeTournament && (
                        <div className="mt-2 p-2.5 rounded-lg bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4A5951] dark:text-[#9EB0A6]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#0F7652] dark:text-[#4ADE80]" />
                            {activeTournament.venue}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#0F7652] dark:text-[#4ADE80]" />
                            {activeTournament.dates}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#0E1A14] dark:text-white">
                            <Trophy className="w-3 h-3 text-[#0F7652] dark:text-[#4ADE80]" />
                            {activeTournament.prizePurseUsd}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                            Fee: {formatInr(entryFeeInr)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="reg-disc" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                          Event Discipline
                        </label>
                        <select
                          id="reg-disc"
                          value={discipline}
                          onChange={(e) => setDiscipline(e.target.value as Discipline)}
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
                        <label htmlFor="reg-cat" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                          Tournament Category
                        </label>
                        <select
                          id="reg-cat"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className={isDoubles ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                      <div>
                        <label htmlFor="reg-name" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                          {isDoubles ? 'Player 1 Full Name' : 'Player Full Name'}
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          required
                          value={playerName}
                          onChange={(e) => {
                            setPlayerName(e.target.value);
                            setErrorMsg('');
                          }}
                          placeholder="e.g. Karthik Subramanian"
                          className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                        />
                      </div>

                      {isDoubles && (
                        <div>
                          <label htmlFor="reg-partner" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                            {discipline === 'Mixed Doubles' ? 'Partner Name (Mixed)' : 'Partner Full Name'}
                          </label>
                          <input
                            id="reg-partner"
                            type="text"
                            required={isDoubles}
                            value={partnerName}
                            onChange={(e) => {
                              setPartnerName(e.target.value);
                              setErrorMsg('');
                            }}
                            placeholder="e.g. Ananya Krishnan"
                            className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="reg-city" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                          City & State
                        </label>
                        <input
                          id="reg-city"
                          type="text"
                          required
                          value={cityState}
                          onChange={(e) => {
                            setCityState(e.target.value);
                            setErrorMsg('');
                          }}
                          placeholder="e.g. Coimbatore, Tamil Nadu"
                          className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                        />
                      </div>

                      <div>
                        <label htmlFor="reg-skill" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                          Playing Level
                        </label>
                        <select
                          id="reg-skill"
                          value={skillLevel}
                          onChange={(e) => setSkillLevel(e.target.value)}
                          className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                        >
                          {SKILL_LEVELS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-contact" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                        Mobile Number / Email
                      </label>
                      <input
                        id="reg-contact"
                        type="text"
                        required
                        value={contact}
                        onChange={(e) => {
                          setContact(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="+91 98765 43210"
                        className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-notes" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                        BAI ID / Academy Note (Optional)
                      </label>
                      <input
                        id="reg-notes"
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. BAI Player ID or club affiliation"
                        className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>

                    {errorMsg && (
                      <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Proceed to UPI QR Payment ({formatInr(entryFeeInr)})</span>
                    </button>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="p-3 rounded-lg bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] text-xs space-y-1">
                      <p className="font-semibold text-[#0E1A14] dark:text-white">
                        {activeTournament?.name}
                      </p>
                      <p className="text-[#4A5951] dark:text-[#9EB0A6]">
                        {isDoubles ? `${playerName} & ${partnerName}` : playerName} · {discipline} · {category}
                      </p>
                    </div>

                    <UpiQrPaymentBox
                      amountInr={entryFeeInr}
                      title={`${activeTournament?.name ?? 'Tournament'} Entry Fee`}
                      purposeNote={`ENTRY-${activeTournament?.id ?? 'TRN'}-${discipline}`}
                      paymentRef={paymentRef}
                      onPaymentRefChange={(val) => {
                        setPaymentRef(val);
                        setErrorMsg('');
                      }}
                      submitLabel={`Verify UTR & Submit Entry (${formatInr(entryFeeInr)})`}
                      submitting={submitting}
                      insideForm={true}
                      onCancel={() => {
                        setPaymentStep(false);
                        setErrorMsg('');
                      }}
                    />

                    {errorMsg && (
                      <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                        {errorMsg}
                      </p>
                    )}
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
