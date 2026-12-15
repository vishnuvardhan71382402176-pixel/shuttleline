export type Discipline =
  | "Men's Singles"
  | "Women's Singles"
  | "Men's Doubles"
  | "Women's Doubles"
  | "Mixed Doubles";

export type MatchStatus = 'LIVE' | 'COMPLETED' | 'UPCOMING';

export interface SetScore {
  a: number;
  b: number;
}

export interface RallyEvent {
  id: string;
  setNumber: number;
  scoreA: number;
  scoreB: number;
  winnerSide: 'A' | 'B';
  shotType: string;
  speedKmh?: number;
  timestamp: string;
  courtZone: { x: number; y: number };
}

export interface MatchParticipant {
  playerId: string;
  name: string;
  shortName: string;
  country: string;
  countryName: string;
  seed?: number;
  partnerName?: string;
}

export interface OfficiatingEvent {
  id: string;
  type: 'CHALLENGE_WON' | 'CHALLENGE_LOST' | 'YELLOW_CARD' | 'RED_CARD' | 'LET' | 'SHUTTLE' | 'INTERVAL';
  side?: 'A' | 'B';
  label: string;
  timestamp: string;
}

export interface BadmintonMatch {
  id: string;
  tournamentId: string;
  court: string;
  discipline: Discipline;
  round: string;
  status: MatchStatus;
  scheduledTime: string;
  elapsedMinutes: number;
  sideA: MatchParticipant;
  sideB: MatchParticipant;
  sets: SetScore[];
  currentSetIndex: number;
  server: 'A' | 'B';
  fastestSmashKmh: number;
  longestRallyShots: number;
  rallies: RallyEvent[];
  umpireName?: string;
  serviceJudgeName?: string;
  shuttlesUsed?: number;
  challengesA?: number;
  challengesB?: number;
  officiatingLogs?: OfficiatingEvent[];
}

export interface PlayerRecentMatch {
  tournament: string;
  round: string;
  opponent: string;
  opponentCountry: string;
  score: string;
  result: 'W' | 'L';
  date: string;
}

export interface PlayerSkillProfile {
  smashPower: number;
  netControl: number;
  defensiveReach: number;
  footworkSpeed: number;
  deception: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  country: string;
  countryName: string;
  discipline: Discipline;
  worldRank: number;
  rankingPoints: number;
  age: number;
  heightCm: number;
  playingHand: 'Right' | 'Left';
  racketModel: string;
  stringTensionLbs: number;
  careerWins: number;
  careerLosses: number;
  seasonTitles: number;
  careerTitles: number;
  avgSmashKmh: number;
  peakSmashKmh: number;
  portraitUrl?: string;
  jerseyAccent: string;
  bio: string;
  skills: PlayerSkillProfile;
  recentMatches: PlayerRecentMatch[];
}

export interface BracketSlot {
  id: string;
  round: 'Quarterfinal' | 'Semifinal' | 'Final';
  matchLabel: string;
  sideA: { name: string; country: string; seed?: number; playerId?: string; score?: string; won?: boolean };
  sideB: { name: string; country: string; seed?: number; playerId?: string; score?: string; won?: boolean };
  status: MatchStatus;
}

export interface LongestRallyRecord {
  id: string;
  shots: number;
  durationSec: number;
  discipline: Discipline;
  round: string;
  court: string;
  playerA: { name: string; country: string; playerId?: string };
  playerB: { name: string; country: string; playerId?: string };
  winnerName: string;
  winningShot: string;
  setScoreAtPoint: string;
}

export interface UpsetAlert {
  id: string;
  discipline: Discipline;
  round: string;
  court: string;
  status: 'CONFIRMED' | 'LIVE_WATCH';
  underdog: { name: string; country: string; seed?: number; playerId?: string };
  favorite: { name: string; country: string; seed: number; playerId?: string };
  seedDifferential: number;
  scoreline: string;
  summary: string;
}

export interface TournamentAnalytics {
  totalRalliesLogged: number;
  avgMatchMinutes: number;
  threeSetMatches: number;
  totalCompletedForRatio: number;
  avgRallyShots: number;
  shotBreakdown: {
    smashesPct: number;
    netDropsPct: number;
    drivesPct: number;
    clearsAndErrorsPct: number;
  };
}

export interface Tournament {
  id: string;
  name: string;
  tier: string;
  city: string;
  venue: string;
  dates: string;
  prizePurseUsd: string;
  surfaceColor: string;
  totalMatches: number;
  completedMatches: number;
  bracketDiscipline: Discipline;
  isLocal?: boolean;
  entryFeeInr?: string;
  brackets: BracketSlot[];
  analytics: TournamentAnalytics;
  longestRallies: LongestRallyRecord[];
  upsetAlerts: UpsetAlert[];
}

export type BookingMatchFormat = 'Singles' | 'Doubles' | 'Mixed Doubles' | 'Solo Drill';

export interface RentalCourt {
  id: string;
  courtNumber: string;
  name: string;
  zone: string;
  surface: string;
  hourlyRateInr: number;
  lightingLux: string;
  ceilingHeightM: string;
  climateControlled: boolean;
  maxPlayers: number;
  description: string;
  bookedSlotsByDate: Record<string, string[]>;
}

export interface CourtAddOn {
  id: string;
  label: string;
  emoji: string;
  priceInr: number;
  detail: string;
}

export interface CourtBooking {
  id: string;
  bookingCode: string;
  courtId: string;
  courtName: string;
  dateKey: string;
  dateLabel: string;
  timeSlots: string[];
  matchFormat?: BookingMatchFormat;
  playerNames?: string[];
  playerCount: number;
  bookerName: string;
  bookerContact: string;
  addOns: string[];
  totalPriceInr?: number;
  totalPriceUsd?: number;
  paymentMethod?: 'UPI_QR';
  paymentRef?: string;
  createdAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

export type UserRole = 'ADMIN' | 'UMPIRE';

export interface AuthSession {
  token: string;
  role: UserRole;
  userId: string;
  assignedCourt?: string | null;
}

export interface AuthStatus {
  configured: boolean;
  envAdminLocked: boolean;
  envUmpireLocked: boolean;
  hasUmpireAccount: boolean;
  configuredCourtCount?: number;
  hasAdminRecovery?: boolean;
}

export interface CourtUmpireSummary {
  court: string;
  userId: string;
  updatedAt: string;
}

export interface PlayerRegistration {
  id: string;
  code: string;
  tournamentId: string;
  tournamentName: string;
  playerName: string;
  partnerName?: string;
  discipline: Discipline;
  category: string;
  cityState: string;
  contact?: string;
  skillLevel: string;
  notes?: string;
  entryFeeInr?: number;
  paymentRef?: string;
  paymentStatus?: 'PAID_UPI_QR';
  status: 'PENDING' | 'APPROVED' | 'SCHEDULED';
  createdAt: string;
}

