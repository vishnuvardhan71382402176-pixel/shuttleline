import React, { useCallback, useEffect, useState } from 'react';
import { INITIAL_MATCHES, PLAYERS, TOURNAMENTS } from './data/tournamentData';
import {
  AuthSession,
  AuthStatus,
  BadmintonMatch,
  BracketSlot,
  CourtBooking,
  OfficiatingEvent,
  PlayerRegistration,
  Tournament,
  UserRole,
} from './types/badminton';
import { awardPointToMatch } from './utils/scoring';
import { TopBar } from './components/TopBar';
import { LiveScoreboardHero } from './components/LiveScoreboardHero';
import { MatchFeedSection } from './components/MatchFeedSection';
import { TournamentsAndBracketSection } from './components/TournamentsAndBracketSection';
import { PlayersDirectorySection } from './components/PlayersDirectorySection';
import { PlayerRegistrationSection } from './components/PlayerRegistrationSection';
import { CourtRentalSection } from './components/CourtRentalSection';
import { UmpirePadDrawer } from './components/UmpirePadDrawer';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { CreateMatchModal } from './components/CreateMatchModal';
import { OrganizeTournamentModal } from './components/OrganizeTournamentModal';
import { AuthAccessModal } from './components/AuthAccessModal';
import { AdminConsoleSection } from './components/AdminConsoleSection';
import { AdminPortalGate } from './components/AdminPortalGate';

const STORAGE_KEY = 'shuttleline_india_matches_v2';
const FAVORITES_KEY = 'shuttleline_india_favorites_v2';
const THEME_KEY = 'shuttleline_theme_v1';
const BOOKINGS_KEY = 'shuttleline_bookings_v1';
const TOURNAMENTS_KEY = 'shuttleline_india_tournaments_v1';

export default function App() {
  const [matches, setMatches] = useState<BadmintonMatch[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return INITIAL_MATCHES;
  });

  const [tournaments, setTournaments] = useState<Tournament[]>(() => {
    try {
      const saved = localStorage.getItem(TOURNAMENTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return TOURNAMENTS;
  });

  const [historyByMatch, setHistoryByMatch] = useState<Record<string, BadmintonMatch[]>>({});
  const [selectedMatchId, setSelectedMatchId] = useState<string>(INITIAL_MATCHES[0].id);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>(TOURNAMENTS[0].id);
  const [autoStream, setAutoStream] = useState<boolean>(true);
  const [isUmpireOpen, setIsUmpireOpen] = useState<boolean>(false);
  const [activePlayerId, setActivePlayerId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>('live-courts');
  const [tournamentViewTab, setTournamentViewTab] = useState<'bracket' | 'statistics'>('bracket');
  const [isCreateMatchOpen, setIsCreateMatchOpen] = useState<boolean>(false);
  const [isOrganizeTournamentOpen, setIsOrganizeTournamentOpen] = useState<boolean>(false);

  // In-memory auth session (never persisted in localStorage/sessionStorage)
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    configured: false,
    envAdminLocked: false,
    envUmpireLocked: false,
    hasUmpireAccount: false,
  });
  const [authModal, setAuthModal] = useState<{
    isOpen: boolean;
    mode: 'login' | 'manage-umpire';
    requiredRole?: UserRole;
    targetCourt?: string;
    purposeText?: string;
    pendingAction?:
      | { type: 'open-umpire'; matchId?: string }
      | { type: 'open-create-match' }
      | { type: 'open-organize' };
  }>({ isOpen: false, mode: 'login' });

  const [registrations, setRegistrations] = useState<PlayerRegistration[]>([]);
  const [prefillRegistration, setPrefillRegistration] = useState<PlayerRegistration | null>(null);

  const [favoritePlayerIds, setFavoritePlayerIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return ['lakshya-varma', 'priya-sindhu'];
  });

  const [matchReactions, setMatchReactions] = useState<Record<string, Record<string, number>>>({});
  const [matchVotes, setMatchVotes] = useState<
    Record<string, { a: number; b: number; userVote?: 'A' | 'B' }>
  >({});

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [courtBookings, setCourtBookings] = useState<CourtBooking[]>(() => {
    try {
      const saved = localStorage.getItem(BOOKINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      localStorage.setItem(THEME_KEY, isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(matches));
    } catch {
      // Ignore storage write errors
    }
  }, [matches]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoritePlayerIds));
    } catch {
      // Ignore storage write errors
    }
  }, [favoritePlayerIds]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(courtBookings));
    } catch {
      // Ignore storage write errors
    }
  }, [courtBookings]);

  useEffect(() => {
    try {
      localStorage.setItem(TOURNAMENTS_KEY, JSON.stringify(tournaments));
    } catch {
      // Ignore storage write errors
    }
  }, [tournaments]);

  // Live rally feed simulation across active LIVE courts
  useEffect(() => {
    if (!autoStream || isUmpireOpen) return;

    const timer = window.setInterval(() => {
      setMatches((prevMatches) => {
        const liveMatches = prevMatches.filter((m) => m.status === 'LIVE');
        if (liveMatches.length === 0) return prevMatches;

        // Prioritize updating the currently watched match 60% of the time for clear live motion
        const target =
          liveMatches.find((m) => m.id === selectedMatchId && Math.random() < 0.65) ??
          liveMatches[Math.floor(Math.random() * liveMatches.length)];

        const winnerSide: 'A' | 'B' = Math.random() < 0.52 ? 'A' : 'B';

        return prevMatches.map((m) =>
          m.id === target.id ? awardPointToMatch(m, winnerSide) : m
        );
      });
    }, 4500);

    return () => window.clearInterval(timer);
  }, [autoStream, isUmpireOpen, selectedMatchId]);

  // Fetch auth status on load
  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = (await res.json()) as AuthStatus;
        setAuthStatus(data);
      }
    } catch {
      // Ignore network errors on status check
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const checkIsAdminUrl = () => {
    const params = new URLSearchParams(window.location.search);
    return (
      window.location.pathname.toLowerCase() === '/admin' ||
      window.location.hash.toLowerCase() === '#admin' ||
      params.has('admin')
    );
  };

  const [isAdminPortalRoute, setIsAdminPortalRoute] = useState<boolean>(checkIsAdminUrl);

  useEffect(() => {
    const syncAdminRoute = () => {
      setIsAdminPortalRoute(checkIsAdminUrl());
    };
    window.addEventListener('popstate', syncAdminRoute);
    window.addEventListener('hashchange', syncAdminRoute);
    return () => {
      window.removeEventListener('popstate', syncAdminRoute);
      window.removeEventListener('hashchange', syncAdminRoute);
    };
  }, []);

  const handleBackToPlayerView = () => {
    window.history.pushState(null, '', '/');
    setIsAdminPortalRoute(false);
  };

  // Fetch player registrations strictly when authenticated as Admin
  const fetchRegistrations = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/registrations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { registrations: PlayerRegistration[] };
        setRegistrations(Array.isArray(data.registrations) ? data.registrations : []);
      }
    } catch {
      // Ignore fetch errors
    }
  }, []);

  useEffect(() => {
    if (session?.role === 'ADMIN') {
      void fetchRegistrations(session.token);
    } else {
      setRegistrations([]);
    }
  }, [session, fetchRegistrations]);

  // Escape key closes open drawers/modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsUmpireOpen(false);
        setActivePlayerId(null);
        setIsCreateMatchOpen(false);
        setIsOrganizeTournamentOpen(false);
        setAuthModal((prev) => ({ ...prev, isOpen: false }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const activeTournament =
    tournaments.find((t) => t.id === selectedTournamentId) ?? tournaments[0];

  const activeMatch =
    matches.find((m) => m.id === selectedMatchId) ?? matches[0];

  const activePlayer =
    PLAYERS.find((p) => p.id === activePlayerId) ?? null;

  const handleNavigate = (sectionId: string) => {
    setActiveSection(sectionId);
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (sectionId === 'statistics') {
      setTournamentViewTab('statistics');
      const el = document.getElementById('tournaments');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (sectionId === 'bracket') {
      setTournamentViewTab('bracket');
      const el = document.getElementById('tournaments');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAwardPoint = (side: 'A' | 'B', shotType: string) => {
    setHistoryByMatch((prev) => ({
      ...prev,
      [activeMatch.id]: [...(prev[activeMatch.id] ?? []), activeMatch].slice(-25),
    }));

    setMatches((prev) =>
      prev.map((m) => (m.id === activeMatch.id ? awardPointToMatch(m, side, shotType) : m))
    );
  };

  const handleUndoPoint = () => {
    const stack = historyByMatch[activeMatch.id];
    if (!stack || stack.length === 0) return;

    const previousSnapshot = stack[stack.length - 1];
    setHistoryByMatch((prev) => ({
      ...prev,
      [activeMatch.id]: stack.slice(0, -1),
    }));
    setMatches((prev) =>
      prev.map((m) => (m.id === activeMatch.id ? previousSnapshot : m))
    );
  };

  const handleResetMatch = () => {
    const initial = INITIAL_MATCHES.find((m) => m.id === activeMatch.id);
    if (!initial) return;
    setHistoryByMatch((prev) => ({
      ...prev,
      [activeMatch.id]: [],
    }));
    setMatches((prev) =>
      prev.map((m) => (m.id === activeMatch.id ? initial : m))
    );
  };

  const handleToggleFavorite = (playerId: string) => {
    setFavoritePlayerIds((prev) =>
      prev.includes(playerId)
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId]
    );
  };

  const handleReactToMatch = (matchId: string, reactionKey: string) => {
    setMatchReactions((prev) => {
      const current = prev[matchId] ?? { rally: 18, smash: 24, net: 11, save: 9 };
      return {
        ...prev,
        [matchId]: {
          ...current,
          [reactionKey]: (current[reactionKey] ?? 0) + 1,
        },
      };
    });
  };

  const handleVoteMatchWinner = (matchId: string, side: 'A' | 'B') => {
    setMatchVotes((prev) => {
      const current = prev[matchId] ?? { a: 62, b: 38 };
      if (current.userVote === side) return prev;
      let nextA = current.a;
      let nextB = current.b;
      if (current.userVote === 'A') nextA = Math.max(0, nextA - 1);
      if (current.userVote === 'B') nextB = Math.max(0, nextB - 1);
      if (side === 'A') nextA += 1;
      else nextB += 1;
      return {
        ...prev,
        [matchId]: { a: nextA, b: nextB, userVote: side },
      };
    });
  };

  const isAdmin = session?.role === 'ADMIN';

  const normalizeCourtName = (raw: string) => {
    const trimmed = raw.trim();
    if (/center court/i.test(trimmed)) return 'Court 1';
    const match = trimmed.match(/Court\s*([1-6])/i);
    if (match) return `Court ${match[1]}`;
    return trimmed;
  };

  const canSessionUmpireCourt = (auth: AuthSession | null, courtLabel: string) => {
    if (!auth) return false;
    if (auth.role === 'ADMIN') return true;
    if (!auth.assignedCourt || auth.assignedCourt === 'ALL') return true;
    return normalizeCourtName(auth.assignedCourt) === normalizeCourtName(courtLabel);
  };

  const requestOpenUmpire = (matchId?: string) => {
    const targetMatch = matches.find((m) => m.id === (matchId ?? selectedMatchId)) ?? activeMatch;
    if (canSessionUmpireCourt(session, targetMatch.court)) {
      if (matchId) setSelectedMatchId(matchId);
      setIsUmpireOpen(true);
      return;
    }

    const normalizedCourt = normalizeCourtName(targetMatch.court);
    const mismatchMsg =
      session?.role === 'UMPIRE' && session.assignedCourt
        ? `You are signed in for ${session.assignedCourt} (${session.userId}). Enter the ${normalizedCourt} Umpire User ID & Password to score ${targetMatch.court}.`
        : `Enter the ${normalizedCourt} Umpire User ID & Password to open the Umpire Pad for ${targetMatch.court}.`;

    setAuthModal({
      isOpen: true,
      mode: 'login',
      requiredRole: 'UMPIRE',
      targetCourt: normalizedCourt,
      purposeText: mismatchMsg,
      pendingAction: { type: 'open-umpire', matchId: targetMatch.id },
    });
  };

  const requestOpenCreateMatch = (reg?: PlayerRegistration) => {
    if (isAdmin) {
      setPrefillRegistration(reg ?? null);
      setIsCreateMatchOpen(true);
      return;
    }
    setAuthModal({
      isOpen: true,
      mode: 'login',
      requiredRole: 'ADMIN',
      purposeText: 'Only the Tournament Admin can add matches for players. Sign in with your Admin User ID and Password.',
      pendingAction: { type: 'open-create-match' },
    });
  };

  const requestOpenOrganizeTournament = () => {
    if (isAdmin) {
      setIsOrganizeTournamentOpen(true);
      return;
    }
    setAuthModal({
      isOpen: true,
      mode: 'login',
      requiredRole: 'ADMIN',
      purposeText: 'Only the Tournament Admin can organize tournaments and manage draws.',
      pendingAction: { type: 'open-organize' },
    });
  };

  const handleAuthenticated = (nextSession: AuthSession, nextStatus?: AuthStatus) => {
    setSession(nextSession);
    if (nextStatus) {
      setAuthStatus(nextStatus);
    } else {
      void refreshAuthStatus();
    }

    const pending = authModal.pendingAction;
    setAuthModal({ isOpen: false, mode: 'login' });

    if (pending?.type === 'open-umpire') {
      const targetMatch = matches.find((m) => m.id === (pending.matchId ?? selectedMatchId)) ?? activeMatch;
      if (canSessionUmpireCourt(nextSession, targetMatch.court)) {
        if (pending.matchId) setSelectedMatchId(pending.matchId);
        setIsUmpireOpen(true);
      }
    } else if (pending?.type === 'open-create-match' && nextSession.role === 'ADMIN') {
      setIsCreateMatchOpen(true);
    } else if (pending?.type === 'open-organize' && nextSession.role === 'ADMIN') {
      setIsOrganizeTournamentOpen(true);
    }
  };

  const handleSignOut = async () => {
    if (session?.token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.token}` },
        });
      } catch {
        // Ignore logout network error
      }
    }
    setSession(null);
    setRegistrations([]);
    setIsUmpireOpen(false);
    setIsCreateMatchOpen(false);
    setIsOrganizeTournamentOpen(false);
  };

  const handleUpdateRegistrationStatus = async (
    id: string,
    status: PlayerRegistration['status']
  ) => {
    if (!session || session.role !== 'ADMIN') return;
    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = (await res.json()) as { registrations: PlayerRegistration[] };
        setRegistrations(data.registrations);
      }
    } catch {
      // Ignore update errors
    }
  };

  const handleDeleteRegistration = async (id: string) => {
    if (!session || session.role !== 'ADMIN') return;
    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { registrations: PlayerRegistration[] };
        setRegistrations(data.registrations);
      }
    } catch {
      // Ignore delete errors
    }
  };

  const handleCreateMatch = (newMatch: BadmintonMatch, scheduledRegIds?: string[]) => {
    if (!isAdmin) return;
    setMatches((prev) => [newMatch, ...prev]);
    if (scheduledRegIds && scheduledRegIds.length > 0) {
      for (const regId of scheduledRegIds) {
        void handleUpdateRegistrationStatus(regId, 'SCHEDULED');
      }
    }
    if (newMatch.status === 'LIVE') {
      setSelectedMatchId(newMatch.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCreateBooking = (newBooking: CourtBooking) => {
    setCourtBookings((prev) => [newBooking, ...prev]);
  };

  const handleCancelBooking = (bookingId: string) => {
    setCourtBookings((prev) =>
      prev.map((bk) => (bk.id === bookingId ? { ...bk, status: 'CANCELLED' } : bk))
    );
  };

  const handleCreateTournament = (newTournament: Tournament) => {
    setTournaments((prev) => [newTournament, ...prev]);
    setSelectedTournamentId(newTournament.id);
    setTournamentViewTab('bracket');
  };

  const handleLaunchBracketMatch = (tournament: Tournament, slot: BracketSlot) => {
    const matchId = `bracket-match-${slot.id}`;
    const existing = matches.find((m) => m.id === matchId);

    if (!existing) {
      const toShort = (fullName: string) => {
        const trimmed = fullName.trim();
        if (trimmed.includes('&') || trimmed.length <= 14) return trimmed;
        const parts = trimmed.split(/\s+/);
        return parts[parts.length - 1] || trimmed;
      };

      const courtMatch = slot.matchLabel.match(/Court\s*\d+|Center Court/i);
      const courtLabel = courtMatch ? courtMatch[0] : 'Court 1';

      const newMatch: BadmintonMatch = {
        id: matchId,
        tournamentId: tournament.id,
        court: courtLabel,
        discipline: tournament.bracketDiscipline,
        round: slot.round,
        status: 'LIVE',
        scheduledTime: 'Live Now',
        elapsedMinutes: 1,
        currentSetIndex: 0,
        sets: [{ a: 0, b: 0 }],
        server: 'A',
        sideA: {
          playerId: slot.sideA.playerId ?? `local-a-${slot.id}`,
          name: slot.sideA.name,
          shortName: toShort(slot.sideA.name),
          country: slot.sideA.country === 'TBD' ? 'IND' : slot.sideA.country,
          countryName: 'India',
          seed: slot.sideA.seed,
        },
        sideB: {
          playerId: slot.sideB.playerId ?? `local-b-${slot.id}`,
          name: slot.sideB.name,
          shortName: toShort(slot.sideB.name),
          country: slot.sideB.country === 'TBD' ? 'IND' : slot.sideB.country,
          countryName: 'India',
          seed: slot.sideB.seed,
        },
        rallies: [],
        longestRallyShots: 0,
        fastestSmashKmh: 0,
        shuttlesUsed: 1,
        challengesA: 2,
        challengesB: 2,
        officiatingLogs: [
          {
            id: `off-start-${Date.now()}`,
            type: 'INTERVAL',
            label: `🏸 ${tournament.name} · ${slot.round} started on ${courtLabel}`,
            timestamp: 'S1 · 0-0',
          },
        ],
      };

      setMatches((prev) => [newMatch, ...prev]);
    }

    setTournaments((prev) =>
      prev.map((t) =>
        t.id !== tournament.id
          ? t
          : {
              ...t,
              brackets: t.brackets.map((b) =>
                b.id === slot.id ? { ...b, status: 'LIVE' } : b
              ),
            }
      )
    );

    setSelectedMatchId(matchId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdvanceBracketWinner = (
    tournamentId: string,
    slotId: string,
    winner: 'A' | 'B'
  ) => {
    setTournaments((prev) =>
      prev.map((t) => {
        if (t.id !== tournamentId) return t;

        const targetSlot = t.brackets.find((b) => b.id === slotId);
        if (!targetSlot) return t;

        const winningSide = winner === 'A' ? targetSlot.sideA : targetSlot.sideB;
        const qfs = t.brackets.filter((b) => b.round === 'Quarterfinal');
        const sfs = t.brackets.filter((b) => b.round === 'Semifinal');
        const finals = t.brackets.filter((b) => b.round === 'Final');

        let downstreamSlotId: string | null = null;
        let downstreamSide: 'sideA' | 'sideB' | null = null;

        if (targetSlot.round === 'Quarterfinal') {
          const qfIdx = qfs.findIndex((b) => b.id === slotId);
          const sfTarget = sfs[Math.floor(qfIdx / 2)];
          if (sfTarget) {
            downstreamSlotId = sfTarget.id;
            downstreamSide = qfIdx % 2 === 0 ? 'sideA' : 'sideB';
          }
        } else if (targetSlot.round === 'Semifinal') {
          const sfIdx = sfs.findIndex((b) => b.id === slotId);
          const finalTarget = finals[0];
          if (finalTarget) {
            downstreamSlotId = finalTarget.id;
            downstreamSide = sfIdx % 2 === 0 ? 'sideA' : 'sideB';
          }
        }

        const updatedBrackets = t.brackets.map((b) => {
          if (b.id === slotId) {
            return {
              ...b,
              status: 'COMPLETED' as const,
              sideA: {
                ...b.sideA,
                won: winner === 'A',
                score: b.sideA.score ?? (winner === 'A' ? '21-15, 21-17' : '15-21, 17-21'),
              },
              sideB: {
                ...b.sideB,
                won: winner === 'B',
                score: b.sideB.score ?? (winner === 'B' ? '21-15, 21-17' : '15-21, 17-21'),
              },
            };
          }

          if (downstreamSlotId && downstreamSide && b.id === downstreamSlotId) {
            return {
              ...b,
              [downstreamSide]: {
                name: winningSide.name,
                country: winningSide.country,
                seed: winningSide.seed,
                playerId: winningSide.playerId,
              },
            };
          }

          return b;
        });

        const newlyCompleted = updatedBrackets.filter((b) => b.status === 'COMPLETED').length;

        return {
          ...t,
          completedMatches: t.isLocal
            ? newlyCompleted
            : Math.max(t.completedMatches, newlyCompleted),
          brackets: updatedBrackets,
        };
      })
    );
  };

  const makeOfficiatingTimestamp = (m: BadmintonMatch) => {
    const setNum = m.currentSetIndex + 1;
    const sc = m.sets[m.currentSetIndex] ?? { a: 0, b: 0 };
    return `S${setNum} · ${sc.a}-${sc.b}`;
  };

  const handleSwitchServer = () => {
    setMatches((prev) =>
      prev.map((m) =>
        m.id === activeMatch.id
          ? { ...m, server: m.server === 'A' ? 'B' : 'A' }
          : m
      )
    );
  };

  const handleIncrementShuttle = () => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== activeMatch.id) return m;
        const nextCount = (m.shuttlesUsed ?? 6) + 1;
        const evt: OfficiatingEvent = {
          id: `off-${Date.now()}`,
          type: 'SHUTTLE',
          label: `🏸 New shuttlecock dispensed (#${nextCount})`,
          timestamp: makeOfficiatingTimestamp(m),
        };
        return {
          ...m,
          shuttlesUsed: nextCount,
          officiatingLogs: [evt, ...(m.officiatingLogs ?? [])].slice(0, 15),
        };
      })
    );
  };

  const handleRecordChallenge = (side: 'A' | 'B', won: boolean) => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== activeMatch.id) return m;
        const playerLabel = side === 'A' ? m.sideA.shortName : m.sideB.shortName;
        const cA = m.challengesA ?? 2;
        const cB = m.challengesB ?? 2;
        const nextA = side === 'A' && !won ? Math.max(0, cA - 1) : cA;
        const nextB = side === 'B' && !won ? Math.max(0, cB - 1) : cB;
        const evt: OfficiatingEvent = {
          id: `off-${Date.now()}`,
          type: won ? 'CHALLENGE_WON' : 'CHALLENGE_LOST',
          side,
          label: won
            ? `📹 ${playerLabel} won Hawk-Eye challenge (retained)`
            : `📹 ${playerLabel} lost Hawk-Eye challenge (-1)`,
          timestamp: makeOfficiatingTimestamp(m),
        };
        return {
          ...m,
          challengesA: nextA,
          challengesB: nextB,
          officiatingLogs: [evt, ...(m.officiatingLogs ?? [])].slice(0, 15),
        };
      })
    );
  };

  const handleLogOfficiatingEvent = (
    type: OfficiatingEvent['type'],
    side?: 'A' | 'B'
  ) => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== activeMatch.id) return m;
        const targetName = side === 'A' ? m.sideA.shortName : side === 'B' ? m.sideB.shortName : '';
        let label = '';
        let updatedMatch = m;

        if (type === 'YELLOW_CARD') {
          label = `🟨 Yellow Card Warning · ${targetName}`;
        } else if (type === 'RED_CARD' && side) {
          const opponentSide: 'A' | 'B' = side === 'A' ? 'B' : 'A';
          label = `🟥 Red Card Fault · ${targetName} (+1 pt opponent)`;
          updatedMatch = awardPointToMatch(m, opponentSide, 'Red Card Penalty Point');
        } else if (type === 'LET') {
          label = '🔄 Umpire called Let · Replay rally';
        } else if (type === 'INTERVAL') {
          label = '⏱️ Medical / Towel Break authorized';
        }

        const evt: OfficiatingEvent = {
          id: `off-${Date.now()}`,
          type,
          side,
          label,
          timestamp: makeOfficiatingTimestamp(updatedMatch),
        };
        return {
          ...updatedMatch,
          officiatingLogs: [evt, ...(updatedMatch.officiatingLogs ?? [])].slice(0, 15),
        };
      })
    );
  };

  if (isAdminPortalRoute && !isAdmin) {
    return (
      <AdminPortalGate
        authStatus={authStatus}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((d) => !d)}
        onAuthenticated={(nextSession, nextStatus) => {
          setSession(nextSession);
          if (nextStatus) {
            setAuthStatus(nextStatus);
          } else {
            void refreshAuthStatus();
          }
        }}
        onBackToSite={handleBackToPlayerView}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F7] dark:bg-[#09110D] text-[#0E1A14] dark:text-[#F1F5F3] transition-colors duration-150">
      <TopBar
        onOpenUmpire={() => requestOpenUmpire()}
        activeSection={activeSection}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {isAdmin && session && (
          <AdminConsoleSection
            session={session}
            tournaments={tournaments}
            registrations={registrations}
            liveMatchesCount={matches.filter((m) => m.status === 'LIVE').length}
            configuredCourtCount={authStatus.configuredCourtCount ?? 0}
            onOpenCreateMatch={(reg) => requestOpenCreateMatch(reg)}
            onOpenOrganizeTournament={requestOpenOrganizeTournament}
            onOpenManageCredentials={() =>
              setAuthModal({
                isOpen: true,
                mode: 'manage-umpire',
                requiredRole: 'ADMIN',
              })
            }
            onUpdateRegistrationStatus={(id, status) =>
              void handleUpdateRegistrationStatus(id, status)
            }
            onDeleteRegistration={(id) => void handleDeleteRegistration(id)}
          />
        )}

        <LiveScoreboardHero
          tournament={activeTournament}
          matches={matches}
          selectedMatchId={selectedMatchId}
          onSelectMatch={setSelectedMatchId}
          autoStream={autoStream}
          onToggleAutoStream={() => setAutoStream((v) => !v)}
          onOpenUmpire={() => requestOpenUmpire()}
          onSelectPlayer={(playerId) => setActivePlayerId(playerId)}
          matchReactions={matchReactions}
          onReactToMatch={handleReactToMatch}
          matchVotes={matchVotes}
          onVoteMatchWinner={handleVoteMatchWinner}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((d) => !d)}
          session={session}
          onOpenManageUmpire={() =>
            setAuthModal({
              isOpen: true,
              mode: 'manage-umpire',
              requiredRole: 'ADMIN',
            })
          }
          onSignOut={() => void handleSignOut()}
          onOpenUmpireForMatch={(matchId) => requestOpenUmpire(matchId)}
        />

        <MatchFeedSection
          matches={matches}
          selectedMatchId={selectedMatchId}
          onSelectMatch={setSelectedMatchId}
          onOpenUmpireForMatch={(matchId) => requestOpenUmpire(matchId)}
          onSelectPlayer={(playerId) => setActivePlayerId(playerId)}
          favoritePlayerIds={favoritePlayerIds}
          isAdmin={isAdmin}
          onOpenCreateMatch={() => requestOpenCreateMatch()}
        />

        <TournamentsAndBracketSection
          tournaments={tournaments}
          matches={matches}
          selectedTournamentId={selectedTournamentId}
          onSelectTournament={setSelectedTournamentId}
          activeTab={tournamentViewTab}
          onChangeTab={setTournamentViewTab}
          onSelectPlayer={(playerId) => setActivePlayerId(playerId)}
          onFocusCourtMatch={(matchId) => {
            setSelectedMatchId(matchId);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          isAdmin={isAdmin}
          onOpenOrganizeTournament={requestOpenOrganizeTournament}
          onLaunchBracketMatch={(t, s) => {
            if (!isAdmin) return;
            handleLaunchBracketMatch(t, s);
          }}
          onAdvanceBracketWinner={(tId, sId, w) => {
            if (!isAdmin) return;
            handleAdvanceBracketWinner(tId, sId, w);
          }}
        />

        <PlayersDirectorySection
          players={PLAYERS}
          onSelectPlayer={(playerId) => setActivePlayerId(playerId)}
          favoritePlayerIds={favoritePlayerIds}
          onToggleFavorite={handleToggleFavorite}
        />

        <PlayerRegistrationSection
          tournaments={tournaments}
          selectedTournamentId={selectedTournamentId}
          onSubmittedRegistration={(reg) => {
            if (isAdmin) {
              setRegistrations((prev) => [reg, ...prev]);
            }
          }}
        />

        <CourtRentalSection
          bookings={courtBookings}
          matches={matches}
          tournaments={tournaments}
          onCreateBooking={handleCreateBooking}
          onCancelBooking={handleCancelBooking}
        />
      </main>

      <footer className="bg-white dark:bg-[#101C16] border-t border-[#E2E6E3] dark:border-[#1E3328] py-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
          <div>
            <span className="font-display text-lg font-bold text-[#0E1A14] dark:text-white mr-3">
              ShuttleLine
            </span>
            <span>All-India Badminton Tournaments & Court Booking</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#live-courts" className="hover:text-[#0E1A14] dark:hover:text-white transition-colors">
              Live Courts
            </a>
            <a href="#tournaments" className="hover:text-[#0E1A14] dark:hover:text-white transition-colors">
              Tournaments
            </a>
            <a href="#players" className="hover:text-[#0E1A14] dark:hover:text-white transition-colors">
              Players
            </a>
            <a href="#register" className="hover:text-[#0E1A14] dark:hover:text-white transition-colors">
              Register
            </a>
            <a href="#book-court" className="hover:text-[#0E1A14] dark:hover:text-white transition-colors">
              Book Court
            </a>
            <button
              type="button"
              onClick={() => setIsDarkMode((d) => !d)}
              className="hover:text-[#0E1A14] dark:hover:text-white font-medium cursor-pointer"
            >
              {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>
            <span>© 2026 ShuttleLine</span>
          </div>
        </div>
      </footer>

      <UmpirePadDrawer
        isOpen={canSessionUmpireCourt(session, activeMatch.court) && isUmpireOpen}
        onClose={() => setIsUmpireOpen(false)}
        match={activeMatch}
        canUndo={(historyByMatch[activeMatch.id]?.length ?? 0) > 0}
        onAwardPoint={handleAwardPoint}
        onUndo={handleUndoPoint}
        onResetMatch={handleResetMatch}
        onSwitchServer={handleSwitchServer}
        onIncrementShuttle={handleIncrementShuttle}
        onRecordChallenge={handleRecordChallenge}
        onLogOfficiatingEvent={handleLogOfficiatingEvent}
      />

      <PlayerProfileModal
        player={activePlayer}
        allPlayers={PLAYERS}
        onClose={() => setActivePlayerId(null)}
        onSwitchPlayer={(id) => setActivePlayerId(id)}
        isFavorite={activePlayer ? favoritePlayerIds.includes(activePlayer.id) : false}
        onToggleFavorite={handleToggleFavorite}
      />

      <CreateMatchModal
        isOpen={isAdmin && isCreateMatchOpen}
        onClose={() => {
          setIsCreateMatchOpen(false);
          setPrefillRegistration(null);
        }}
        tournamentId={prefillRegistration?.tournamentId || selectedTournamentId}
        players={PLAYERS}
        registrations={registrations}
        prefillRegistration={prefillRegistration}
        authToken={session?.token}
        onCreateMatch={handleCreateMatch}
      />

      <OrganizeTournamentModal
        isOpen={isAdmin && isOrganizeTournamentOpen}
        onClose={() => setIsOrganizeTournamentOpen(false)}
        onCreateTournament={handleCreateTournament}
      />

      <AuthAccessModal
        isOpen={authModal.isOpen}
        mode={authModal.mode}
        requiredRole={authModal.requiredRole}
        targetCourt={authModal.targetCourt}
        purposeText={authModal.purposeText}
        authStatus={authStatus}
        session={session}
        onClose={() => setAuthModal((prev) => ({ ...prev, isOpen: false }))}
        onAuthenticated={handleAuthenticated}
        onSessionRefreshed={(nextSession, nextStatus) => {
          setSession(nextSession);
          if (nextStatus) setAuthStatus(nextStatus);
        }}
        onStatusUpdated={setAuthStatus}
      />
    </div>
  );
}
