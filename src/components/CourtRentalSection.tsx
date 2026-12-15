import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import {
  COURT_ADD_ONS,
  RENTAL_COURTS,
  RENTAL_DATES,
  RENTAL_TIME_SLOTS,
  formatInr,
} from '../data/courtRentalData';
import {
  BadmintonMatch,
  BookingMatchFormat,
  CourtBooking,
  RentalCourt,
  Tournament,
} from '../types/badminton';
import { UpiQrPaymentBox } from './UpiQrPaymentBox';

interface CourtRentalSectionProps {
  bookings: CourtBooking[];
  matches: BadmintonMatch[];
  tournaments: Tournament[];
  onCreateBooking: (booking: CourtBooking) => void;
  onCancelBooking: (bookingId: string) => void;
}

interface SlotConflict {
  type: 'TOURNAMENT' | 'BOOKED';
  label: string;
  reason: string;
}

const MATCH_FORMATS: { id: BookingMatchFormat; label: string; count: number; slots: string[] }[] = [
  {
    id: 'Singles',
    label: '🏸 Singles (2)',
    count: 2,
    slots: ['Side A · Player 1', 'Side B · Player 2'],
  },
  {
    id: 'Doubles',
    label: '👥 Doubles (4)',
    count: 4,
    slots: [
      'Team A · Player 1',
      'Team A · Player 2',
      'Team B · Player 1',
      'Team B · Player 2',
    ],
  },
  {
    id: 'Mixed Doubles',
    label: '⚡ Mixed Doubles (4)',
    count: 4,
    slots: [
      "Pair A · Men's Player",
      "Pair A · Women's Player",
      "Pair B · Men's Player",
      "Pair B · Women's Player",
    ],
  },
  {
    id: 'Solo Drill',
    label: '🎯 Solo Drill (1)',
    count: 1,
    slots: ['Player Name'],
  },
];

function normalizeCourtNumber(raw: string): string {
  const trimmed = raw.trim();
  if (/center court/i.test(trimmed)) return 'Court 1';
  const match = trimmed.match(/Court\s*([1-6])/i);
  if (match) return `Court ${match[1]}`;
  return trimmed;
}

function getSlotsForMatchTime(scheduledTime: string, status: BadmintonMatch['status']): string[] {
  const hourMatch = scheduledTime.match(/(\d{1,2}):\d{2}/);
  let startHour = hourMatch ? Number(hourMatch[1]) : 14;
  if (startHour < 8 || startHour > 20) {
    startHour = 14;
  }
  const slot1 = RENTAL_TIME_SLOTS.find((s) => s.startsWith(`${String(startHour).padStart(2, '0')}:`));
  const nextHour = startHour + 1;
  const slot2 = RENTAL_TIME_SLOTS.find((s) => s.startsWith(`${String(nextHour).padStart(2, '0')}:`));
  if (status === 'LIVE' || status === 'UPCOMING') {
    return [slot1, slot2].filter((s): s is string => Boolean(s));
  }
  return slot1 ? [slot1] : [];
}

export const CourtRentalSection: React.FC<CourtRentalSectionProps> = ({
  bookings,
  matches,
  tournaments,
  onCreateBooking,
  onCancelBooking,
}) => {
  const [selectedCourtId, setSelectedCourtId] = useState<string>(RENTAL_COURTS[0].id);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(RENTAL_DATES[0].key);
  const [checkTimeFilter, setCheckTimeFilter] = useState<string>('ALL');
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [matchFormat, setMatchFormat] = useState<BookingMatchFormat>('Singles');
  const [playerInputs, setPlayerInputs] = useState<string[]>(['', '', '', '']);
  const [bookerName, setBookerName] = useState<string>('');
  const [bookerContact, setBookerContact] = useState<string>('');
  const [paymentStep, setPaymentStep] = useState<boolean>(false);
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [conflictNotice, setConflictNotice] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [lastConfirmed, setLastConfirmed] = useState<CourtBooking | null>(null);
  const [viewMode, setViewMode] = useState<'reserve' | 'bookings'>('reserve');

  const selectedCourt =
    RENTAL_COURTS.find((c) => c.id === selectedCourtId) ?? RENTAL_COURTS[0];

  const selectedDate =
    RENTAL_DATES.find((d) => d.key === selectedDateKey) ?? RENTAL_DATES[0];

  const activeFormatConfig =
    MATCH_FORMATS.find((f) => f.id === matchFormat) ?? MATCH_FORMATS[0];

  // Build map of tournament conflicts per court for the selected date
  const tournamentConflictsByCourt = useMemo(() => {
    const map: Record<string, Record<string, SlotConflict>> = {};
    const isToday = selectedDateKey === RENTAL_DATES[0].key;
    const isTomorrow = selectedDateKey === RENTAL_DATES[1].key;

    if (!isToday && !isTomorrow) return map;

    matches.forEach((m) => {
      if (m.status === 'COMPLETED') return;
      if (isTomorrow && m.status !== 'UPCOMING') return;

      const courtNum = normalizeCourtNumber(m.court);
      const tourney = tournaments.find((t) => t.id === m.tournamentId);
      const tourneyLabel = tourney ? tourney.name : 'Tournament Match';
      const blockedSlots = getSlotsForMatchTime(m.scheduledTime, m.status);

      if (!map[courtNum]) map[courtNum] = {};
      blockedSlots.forEach((slot) => {
        map[courtNum][slot] = {
          type: 'TOURNAMENT',
          label: 'Tournament',
          reason: `This court is unavailable for ${slot} — ${tourneyLabel} (${m.sideA.shortName} vs ${m.sideB.shortName}) is scheduled on ${courtNum}.`,
        };
      });
    });

    return map;
  }, [matches, tournaments, selectedDateKey]);

  const getSlotConflict = (
    court: RentalCourt,
    dateKey: string,
    slot: string
  ): SlotConflict | null => {
    const tourneyConflict = tournamentConflictsByCourt[court.courtNumber]?.[slot];
    if (tourneyConflict) return tourneyConflict;

    const userBooking = bookings.find(
      (b) =>
        b.status === 'CONFIRMED' &&
        (b.courtId === court.id || b.courtName === court.name) &&
        b.dateKey === dateKey &&
        b.timeSlots.includes(slot)
    );
    if (userBooking) {
      return {
        type: 'BOOKED',
        label: 'Already Booked',
        reason: `This court is unavailable for ${slot} — already booked (Pass #${userBooking.bookingCode}).`,
      };
    }

    const venueBooked = court.bookedSlotsByDate[dateKey] ?? [];
    if (venueBooked.includes(slot)) {
      return {
        type: 'BOOKED',
        label: 'Already Booked',
        reason: `This court is unavailable for ${slot} — another player has already reserved this slot.`,
      };
    }

    return null;
  };

  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED');

  const handleSelectCourt = (courtId: string) => {
    const nextCourt = RENTAL_COURTS.find((c) => c.id === courtId) ?? RENTAL_COURTS[0];
    setSelectedCourtId(courtId);
    setSelectedSlots([]);
    setPaymentStep(false);
    setErrorMsg('');
    setLastConfirmed(null);

    if (checkTimeFilter !== 'ALL') {
      const conflict = getSlotConflict(nextCourt, selectedDateKey, checkTimeFilter);
      if (conflict) {
        setConflictNotice(conflict.reason);
      } else {
        setConflictNotice('');
        setSelectedSlots([checkTimeFilter]);
      }
    } else {
      setConflictNotice('');
    }
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setSelectedSlots([]);
    setPaymentStep(false);
    setConflictNotice('');
    setErrorMsg('');
    setLastConfirmed(null);
  };

  const handleTimeFilterChange = (slot: string) => {
    setCheckTimeFilter(slot);
    setPaymentStep(false);
    setErrorMsg('');
    if (slot === 'ALL') {
      setConflictNotice('');
      return;
    }
    const conflict = getSlotConflict(selectedCourt, selectedDateKey, slot);
    if (conflict) {
      setSelectedSlots((prev) => prev.filter((s) => s !== slot));
      setConflictNotice(conflict.reason);
    } else {
      setConflictNotice('');
      setSelectedSlots([slot]);
    }
  };

  const toggleSlot = (slot: string) => {
    const conflict = getSlotConflict(selectedCourt, selectedDateKey, slot);
    if (conflict) {
      setConflictNotice(conflict.reason);
      setErrorMsg('');
      return;
    }
    setConflictNotice('');
    setErrorMsg('');
    setLastConfirmed(null);
    setPaymentStep(false);
    setSelectedSlots((prev) =>
      prev.includes(slot)
        ? prev.filter((s) => s !== slot)
        : [...prev, slot].sort(
            (a, b) => RENTAL_TIME_SLOTS.indexOf(a) - RENTAL_TIME_SLOTS.indexOf(b)
          )
    );
  };

  const toggleAddOn = (addOnId: string) => {
    setPaymentStep(false);
    setSelectedAddOnIds((prev) =>
      prev.includes(addOnId) ? prev.filter((id) => id !== addOnId) : [...prev, addOnId]
    );
  };

  const handlePlayerInputChange = (index: number, value: string) => {
    setPlayerInputs((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    setErrorMsg('');
  };

  const courtSubtotal = selectedSlots.length * selectedCourt.hourlyRateInr;
  const addOnsSubtotal = COURT_ADD_ONS.filter((a) =>
    selectedAddOnIds.includes(a.id)
  ).reduce((sum, a) => sum + a.priceInr, 0);
  const totalPriceInr = courtSubtotal + addOnsSubtotal;

  const validateDetailsBeforeQr = (): string[] | null => {
    if (selectedSlots.length === 0) {
      setErrorMsg('Select at least one available hourly court slot.');
      return null;
    }

    // Double-check no selected slot became unavailable
    for (const slot of selectedSlots) {
      const conflict = getSlotConflict(selectedCourt, selectedDateKey, slot);
      if (conflict) {
        setConflictNotice(conflict.reason);
        setErrorMsg(conflict.reason);
        return null;
      }
    }

    const activePlayerNames = activeFormatConfig.slots.map((_, idx) =>
      playerInputs[idx]?.trim() ?? ''
    );
    if (activePlayerNames.some((name) => !name)) {
      setErrorMsg(
        `Please enter all ${activeFormatConfig.count} player name${
          activeFormatConfig.count > 1 ? 's' : ''
        } for ${activeFormatConfig.id}.`
      );
      return null;
    }

    if (!bookerContact.trim()) {
      setErrorMsg('Enter an email or phone number for court entry pass confirmation.');
      return null;
    }

    return activePlayerNames;
  };

  const handleProceedToQr = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const validPlayers = validateDetailsBeforeQr();
    if (!validPlayers) return;
    setPaymentStep(true);
  };

  const handleConfirmBookingWithQr = () => {
    setErrorMsg('');
    const activePlayerNames = validateDetailsBeforeQr();
    if (!activePlayerNames) return;

    const cleanRef = paymentRef.trim();
    if (cleanRef.length < 6) {
      setErrorMsg('Please scan the UPI QR code and enter your 6+ character UTR / Transaction Reference ID.');
      return;
    }

    const resolvedBookerName = bookerName.trim() || activePlayerNames[0] || '';
    const addOnLabels = COURT_ADD_ONS.filter((a) =>
      selectedAddOnIds.includes(a.id)
    ).map((a) => `${a.emoji} ${a.label}`);

    const codeNum = Math.floor(1000 + Math.random() * 9000);
    const newBooking: CourtBooking = {
      id: `bk-${Date.now()}`,
      bookingCode: `SL-${codeNum}`,
      courtId: selectedCourt.id,
      courtName: selectedCourt.name,
      dateKey: selectedDate.key,
      dateLabel: selectedDate.label,
      timeSlots: selectedSlots,
      matchFormat,
      playerNames: activePlayerNames,
      playerCount: activeFormatConfig.count,
      bookerName: resolvedBookerName,
      bookerContact: bookerContact.trim(),
      addOns: addOnLabels,
      totalPriceInr,
      paymentMethod: 'UPI_QR',
      paymentRef: cleanRef,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'CONFIRMED',
    };

    onCreateBooking(newBooking);
    setLastConfirmed(newBooking);
    setSelectedSlots([]);
    setSelectedAddOnIds([]);
    setPlayerInputs(['', '', '', '']);
    setPaymentRef('');
    setPaymentStep(false);
    setConflictNotice('');
    setErrorMsg('');
  };

  const formatLineup = (bk: CourtBooking): string => {
    const names = bk.playerNames ?? [];
    if (names.length === 0) return `${bk.playerCount} Players`;
    if (bk.matchFormat === 'Singles' && names.length >= 2) {
      return `${names[0]} vs ${names[1]}`;
    }
    if (
      (bk.matchFormat === 'Doubles' || bk.matchFormat === 'Mixed Doubles') &&
      names.length >= 4
    ) {
      return `${names[0]} & ${names[1]} vs ${names[2]} & ${names[3]}`;
    }
    return names.join(', ');
  };

  return (
    <section
      id="book-court"
      className="py-12 border-t border-[#E2E6E3] dark:border-[#1E3328] bg-[#F7F8F7] dark:bg-[#09110D]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading + Mode Switch */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
              🏟️ All 6 Arena Courts · Hourly INR Rent · Live Tournament & Booking Check
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-[#F1F5F3]">
              Book a Court for Rent
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#101C16] border border-transparent dark:border-[#1E3328] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setViewMode('reserve')}
              className={`min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'reserve'
                  ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                  : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
              }`}
            >
              🏸 Reserve Court
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bookings')}
              className={`min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'bookings'
                  ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                  : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
              }`}
            >
              📋 My Bookings ({confirmedBookings.length})
            </button>
          </div>
        </div>

        {viewMode === 'bookings' ? (
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6E3] dark:border-[#1E3328] mb-5">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                  Your Confirmed Court Passes
                </h3>
                <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">
                  Present your booking code & UPI payment reference at the Arena Reception Desk 10 minutes before your session.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('reserve')}
                className="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Book Another Court
              </button>
            </div>

            {bookings.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                  No court reservations yet
                </p>
                <p className="text-sm text-[#5A6B62] dark:text-[#9EB0A6] mt-1 mb-5">
                  Pick any open arena court, check hourly availability, pay via UPI QR, and reserve your slots.
                </p>
                <button
                  type="button"
                  onClick={() => setViewMode('reserve')}
                  className="min-h-[40px] px-5 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Browse All Courts
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
                {bookings.map((bk) => {
                  const isCancelled = bk.status === 'CANCELLED';
                  const displayPrice =
                    bk.totalPriceInr ?? (bk.totalPriceUsd ? bk.totalPriceUsd * 85 : 0);
                  return (
                    <div
                      key={bk.id}
                      className={`py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                        isCancelled ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0F7652] dark:text-[#4ADE80]">
                            #{bk.bookingCode}
                          </span>
                          <span className="text-[#5A6B62] dark:text-[#9EB0A6]">·</span>
                          <span
                            className={`font-semibold ${
                              isCancelled
                                ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                : 'text-[#0F7652] dark:text-[#4ADE80]'
                            }`}
                          >
                            {isCancelled ? 'Cancelled' : 'Confirmed'}
                          </span>
                          <span className="text-[#5A6B62] dark:text-[#9EB0A6]">·</span>
                          <span className="text-[#5A6B62] dark:text-[#9EB0A6]">
                            {bk.dateLabel} · {bk.matchFormat ?? `${bk.playerCount} Players`}
                          </span>
                          {bk.paymentRef && (
                            <>
                              <span className="text-[#5A6B62] dark:text-[#9EB0A6]">·</span>
                              <span className="font-mono text-[#0F7652] dark:text-[#4ADE80]">
                                UPI Ref: {bk.paymentRef}
                              </span>
                            </>
                          )}
                        </div>

                        <h4 className="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                          {bk.courtName}
                        </h4>

                        <p className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
                          Players: {formatLineup(bk)}
                        </p>

                        <p className="text-xs text-[#4A5951] dark:text-[#C5D2CB] font-mono tabular-nums">
                          Slots: {bk.timeSlots.join(', ')}
                        </p>

                        <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                          Booked by <strong className="text-[#0E1A14] dark:text-[#F1F5F3]">{bk.bookerName}</strong> ({bk.bookerContact})
                          {bk.addOns.length > 0 ? ` · Add-ons: ${bk.addOns.join(', ')}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                        <div className="text-left lg:text-right">
                          <span className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] block">
                            Paid Total
                          </span>
                          <span className="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                            {formatInr(displayPrice)}
                          </span>
                        </div>

                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => onCancelBooking(bk.id)}
                            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#B91C1C] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Release Slots</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Columns: Date/Time Quick Check + All 6 Courts + Time Slots + Add-Ons */}
            <div className="lg:col-span-7 space-y-6">
              {/* Quick Date & Time Availability Bar */}
              <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                    <span>Check Availability Across All 6 Courts</span>
                  </span>
                  <select
                    aria-label="Check availability for a specific time slot"
                    value={checkTimeFilter}
                    onChange={(e) => handleTimeFilterChange(e.target.value)}
                    className="min-h-[36px] px-3 py-1 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-mono text-[#0E1A14] dark:text-[#F1F5F3]"
                  >
                    <option value="ALL">All Time Slots (08:00 – 21:00)</option>
                    {RENTAL_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {RENTAL_DATES.map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => handleSelectDate(d.key)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedDateKey === d.key
                          ? 'bg-[#0F7652] border-[#0F7652] text-white'
                          : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 1: All 6 Courts with Hourly Rent & Tournament/Booking Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {RENTAL_COURTS.map((court) => {
                  const isSelected = court.id === selectedCourtId;
                  const slotStatuses = RENTAL_TIME_SLOTS.map((slot) =>
                    getSlotConflict(court, selectedDateKey, slot)
                  );
                  const openCount = slotStatuses.filter((c) => c === null).length;
                  const tourneyHoldCount = slotStatuses.filter(
                    (c) => c?.type === 'TOURNAMENT'
                  ).length;

                  const specificFilterConflict =
                    checkTimeFilter !== 'ALL'
                      ? getSlotConflict(court, selectedDateKey, checkTimeFilter)
                      : null;

                  return (
                    <button
                      key={court.id}
                      type="button"
                      onClick={() => handleSelectCourt(court.id)}
                      className={`text-left rounded-xl border p-4 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-[#0E1A14] border-[#0F7652] text-white'
                          : 'bg-white dark:bg-[#101C16] border-[#E2E6E3] dark:border-[#1E3328] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p
                            className={`text-xs font-medium ${
                              isSelected
                                ? 'text-[#4ADE80]'
                                : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                            }`}
                          >
                            {court.zone}
                          </p>
                          <h3 className="font-display text-xl font-bold mt-0.5">
                            {court.name}
                          </h3>
                        </div>
                        <span
                          className={`font-mono text-base font-bold tabular-nums shrink-0 ${
                            isSelected
                              ? 'text-[#4ADE80]'
                              : 'text-[#0F7652] dark:text-[#4ADE80]'
                          }`}
                        >
                          {formatInr(court.hourlyRateInr)}/hr
                        </span>
                      </div>

                      <p
                        className={`text-xs leading-relaxed ${
                          isSelected
                            ? 'text-[#C5D2CB]'
                            : 'text-[#4A5951] dark:text-[#9EB0A6]'
                        }`}
                      >
                        {court.surface} · {court.ceilingHeightM} · {court.lightingLux}
                      </p>

                      <div
                        className={`pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums ${
                          isSelected
                            ? 'border-[#1E3328] text-[#9EB0A6]'
                            : 'border-[#F0F2F1] dark:border-[#1E3328] text-[#5A6B62] dark:text-[#9EB0A6]'
                        }`}
                      >
                        {tourneyHoldCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#D97706] dark:text-[#FBBF24]">
                            <Trophy className="w-3 h-3" aria-hidden="true" />
                            <span>{tourneyHoldCount} tournament slots</span>
                          </span>
                        ) : (
                          <span>Max {court.maxPlayers} players</span>
                        )}

                        {checkTimeFilter !== 'ALL' ? (
                          <span
                            className={
                              specificFilterConflict
                                ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                                : isSelected
                                ? 'text-[#4ADE80] font-semibold'
                                : 'text-[#0F7652] dark:text-[#4ADE80] font-semibold'
                            }
                          >
                            {specificFilterConflict
                              ? `Unavailable (${specificFilterConflict.label})`
                              : `Available (${checkTimeFilter})`}
                          </span>
                        ) : (
                          <span
                            className={
                              openCount > 0
                                ? isSelected
                                  ? 'text-[#4ADE80]'
                                  : 'text-[#0F7652] dark:text-[#4ADE80]'
                                : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            }
                          >
                            {openCount > 0 ? `${openCount} slots open` : 'Unavailable today'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Step 2: Hourly Time Slots Grid with Conflict Explanation */}
              <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                    <h3 className="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                      {selectedCourt.courtNumber} Time Slots · {selectedDate.label}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#5A6B62] dark:text-[#9EB0A6]">
                    60-min blocks · {formatInr(selectedCourt.hourlyRateInr)}/hr
                  </span>
                </div>

                {conflictNotice && (
                  <div
                    role="status"
                    className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{conflictNotice}</span>
                  </div>
                )}

                {/* Hourly Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {RENTAL_TIME_SLOTS.map((slot) => {
                    const conflict = getSlotConflict(selectedCourt, selectedDateKey, slot);
                    const isTournament = conflict?.type === 'TOURNAMENT';
                    const isBooked = conflict?.type === 'BOOKED';
                    const isUnavailable = Boolean(conflict);
                    const isChosen = selectedSlots.includes(slot);

                    return (
                      <button
                        key={slot}
                        type="button"
                        aria-disabled={isUnavailable}
                        onClick={() => toggleSlot(slot)}
                        className={`min-h-[50px] px-2.5 py-2 rounded-lg border text-xs font-mono tabular-nums transition-colors flex flex-col items-center justify-center gap-0.5 ${
                          isTournament
                            ? 'bg-[#FEF3C7]/60 dark:bg-[#29200F] border-[#FDE68A] dark:border-[#78350F] text-[#92400E] dark:text-[#FCD34D] cursor-not-allowed'
                            : isBooked
                            ? 'bg-[#EAECEB]/75 dark:bg-[#0D1611] border-[#E2E6E3] dark:border-[#192A21] text-[#7B8B82] dark:text-[#4F6358] cursor-not-allowed'
                            : isChosen
                            ? 'bg-[#0F7652] border-[#0F7652] text-white font-semibold cursor-pointer'
                            : 'bg-white dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer'
                        }`}
                      >
                        <span className={isUnavailable ? 'line-through' : ''}>{slot}</span>
                        <span
                          className={`text-[10px] font-sans ${
                            isTournament
                              ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                              : isBooked
                              ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                              : isChosen
                              ? 'text-white/90'
                              : 'text-[#0F7652] dark:text-[#4ADE80]'
                          }`}
                        >
                          {isTournament
                            ? 'Unavailable · Tournament'
                            : isBooked
                            ? 'Unavailable · Booked'
                            : isChosen
                            ? 'Selected'
                            : formatInr(selectedCourt.hourlyRateInr)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Step 3: Optional Gear & Court Add-Ons */}
                <div className="pt-4 border-t border-[#E2E6E3] dark:border-[#1E3328]">
                  <p className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-3">
                    Optional Gear & Facility Add-Ons
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {COURT_ADD_ONS.map((addOn) => {
                      const active = selectedAddOnIds.includes(addOn.id);
                      return (
                        <button
                          key={addOn.id}
                          type="button"
                          onClick={() => toggleAddOn(addOn.id)}
                          className={`text-left min-h-[52px] px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                            active
                              ? 'bg-[#0F7652]/10 dark:bg-[#0F7652]/20 border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
                              : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              {addOn.emoji} {addOn.label}
                            </p>
                            <p className="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] truncate">
                              {addOn.detail}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80] shrink-0">
                            +{formatInr(addOn.priceInr)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Match Format, Player Names & UPI QR Checkout */}
            <div className="lg:col-span-5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 sm:p-6 space-y-5">
              <div className="pb-4 border-b border-[#E2E6E3] dark:border-[#1E3328]">
                <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
                  🧾 Reservation & UPI QR Checkout
                </p>
                <h3 className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mt-0.5">
                  {selectedCourt.name}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                    {selectedCourt.zone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                    {selectedDate.label}
                  </span>
                </div>
              </div>

              {lastConfirmed && (
                <div className="p-4 rounded-xl bg-[#0F7652]/10 dark:bg-[#0F7652]/20 border border-[#0F7652]/40 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Court Booked & Paid via UPI QR
                    </span>
                    <span className="font-mono font-bold">#{lastConfirmed.bookingCode}</span>
                  </div>
                  <p className="text-xs text-[#0E1A14] dark:text-[#F1F5F3]">
                    {lastConfirmed.matchFormat}: {formatLineup(lastConfirmed)} · {lastConfirmed.timeSlots.join(', ')}
                  </p>
                  {lastConfirmed.paymentRef && (
                    <p className="text-[11px] font-mono text-[#0F7652] dark:text-[#4ADE80]">
                      UPI Ref: {lastConfirmed.paymentRef} · Paid {formatInr(lastConfirmed.totalPriceInr ?? 0)}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewMode('bookings')}
                    className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] underline cursor-pointer"
                  >
                    View all passes ({confirmedBookings.length})
                  </button>
                </div>
              )}

              <form onSubmit={handleProceedToQr} className="space-y-4">
                {/* Match Format Selector */}
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-2">
                    <Users className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                    Select Match Format & Add Player Names
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {MATCH_FORMATS.map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          setMatchFormat(fmt.id);
                          setPaymentStep(false);
                          setErrorMsg('');
                        }}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          matchFormat === fmt.id
                            ? 'bg-[#0F7652] border-[#0F7652] text-white'
                            : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic Player Name Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeFormatConfig.slots.map((slotLabel, idx) => (
                    <div
                      key={`${matchFormat}-${idx}`}
                      className={activeFormatConfig.count === 1 ? 'sm:col-span-2' : ''}
                    >
                      <label
                        htmlFor={`bk-player-${idx}`}
                        className="block text-[11px] font-semibold text-[#5A6B62] dark:text-[#9EB0A6] mb-1"
                      >
                        {slotLabel}
                      </label>
                      <input
                        id={`bk-player-${idx}`}
                        type="text"
                        value={playerInputs[idx] ?? ''}
                        onChange={(e) => handlePlayerInputChange(idx, e.target.value)}
                        placeholder={`Enter ${slotLabel.split('·').pop()?.trim()}`}
                        className="w-full min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]"
                      />
                    </div>
                  ))}
                </div>

                {/* Primary Booker & Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="bk-name"
                      className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1"
                    >
                      Booking Contact Name
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      value={bookerName}
                      onChange={(e) => {
                        setBookerName(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="Optional (defaults to Player 1)"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bk-contact"
                      className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1"
                    >
                      Phone or Email for Pass
                    </label>
                    <input
                      id="bk-contact"
                      type="text"
                      value={bookerContact}
                      onChange={(e) => {
                        setBookerContact(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="+91 98765 43210"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]"
                    />
                  </div>
                </div>

                {/* Live Cost Breakdown */}
                <div className="pt-4 border-t border-[#E2E6E3] dark:border-[#1E3328] space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#5A6B62] dark:text-[#9EB0A6]">
                    <span>
                      Court Rental ({selectedSlots.length} hr{selectedSlots.length === 1 ? '' : 's'} × {formatInr(selectedCourt.hourlyRateInr)})
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                      {formatInr(courtSubtotal)}
                    </span>
                  </div>

                  {selectedAddOnIds.length > 0 && (
                    <div className="flex items-center justify-between text-[#5A6B62] dark:text-[#9EB0A6]">
                      <span>Equipment & Facility Add-Ons ({selectedAddOnIds.length})</span>
                      <span className="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                        {formatInr(addOnsSubtotal)}
                      </span>
                    </div>
                  )}

                  {selectedSlots.length > 0 && (
                    <p className="text-[11px] font-mono text-[#0F7652] dark:text-[#4ADE80] pt-1">
                      Selected: {selectedSlots.join(', ')}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#F0F2F1] dark:border-[#1E3328] flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
                      Total Payable (INR)
                    </span>
                    <span className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                      {formatInr(totalPriceInr)}
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                    {errorMsg}
                  </p>
                )}

                {paymentStep && totalPriceInr > 0 ? (
                  <UpiQrPaymentBox
                    amountInr={totalPriceInr}
                    title={`${selectedCourt.courtNumber} Rental (${selectedSlots.length} hr)`}
                    purposeNote={`Court ${selectedCourt.courtNumber} ${selectedDate.key}`}
                    paymentRef={paymentRef}
                    onPaymentRefChange={(val) => {
                      setPaymentRef(val);
                      setErrorMsg('');
                    }}
                    submitLabel={`Verify Payment & Confirm (${formatInr(totalPriceInr)})`}
                    onCancel={() => {
                      setPaymentStep(false);
                      setErrorMsg('');
                    }}
                    onConfirmPayment={handleConfirmBookingWithQr}
                  />
                ) : (
                  <button
                    type="submit"
                    className="w-full min-h-[44px] px-5 py-2.5 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {selectedSlots.length > 0
                        ? `Pay via UPI QR & Book (${formatInr(totalPriceInr)})`
                        : 'Select Time Slot to Book'}
                    </span>
                  </button>
                )}

                <p className="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] flex items-center gap-1.5 justify-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                  Free cancellation up to 2 hours before start time
                </p>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
