import { CourtAddOn, Discipline, RentalCourt, Tournament } from '../types/badminton';

export const RENTAL_DATES = [
  { key: '2026-12-14', label: 'Today · Dec 14' },
  { key: '2026-12-15', label: 'Tomorrow · Dec 15' },
  { key: '2026-12-16', label: 'Wed · Dec 16' },
  { key: '2026-12-17', label: 'Thu · Dec 17' },
];

export const RENTAL_TIME_SLOTS = [
  '08:00 – 09:00',
  '09:00 – 10:00',
  '10:00 – 11:00',
  '11:00 – 12:00',
  '12:00 – 13:00',
  '14:00 – 15:00',
  '15:00 – 16:00',
  '16:00 – 17:00',
  '17:00 – 18:00',
  '18:00 – 19:00',
  '19:00 – 20:00',
  '20:00 – 21:00',
];

export const COURT_ADD_ONS: CourtAddOn[] = [
  {
    id: 'feather-tube',
    label: 'Tournament Feather Shuttles (12-Pack)',
    emoji: '🪶',
    priceInr: 450,
    detail: 'Speed 77 BWF-grade goose feather tube',
  },
  {
    id: 'pro-rackets',
    label: '2x Pro Carbon Rackets',
    emoji: '🏸',
    priceInr: 300,
    detail: 'Strung at 26 lbs with fresh overgrips',
  },
  {
    id: 'umpire-display',
    label: 'Court-Side Scoreboard & Timer',
    emoji: '📟',
    priceInr: 200,
    detail: 'Syncs live to wireless remote clicker',
  },
  {
    id: 'shuttle-feeder',
    label: 'Automated Multi-Feed Launcher',
    emoji: '🎯',
    priceInr: 600,
    detail: 'Programmable net, smash & footwork drills',
  },
];

// All 6 Arena Courts with hourly INR rent and date/time booking schedules
export const RENTAL_COURTS: RentalCourt[] = [
  {
    id: 'court-1',
    courtNumber: 'Court 1',
    name: 'Court 1 · Center Show Court',
    zone: 'Main Championship Bowl',
    surface: 'Pro Taraflex Championship Mat',
    hourlyRateInr: 1500,
    lightingLux: '1,800 lux Broadcast Spec',
    ceilingHeightM: '16.0m Clear',
    climateControlled: true,
    maxPlayers: 4,
    description: 'Flagship TV-broadcast arena court with Hawk-Eye camera truss and cushioned international flooring.',
    bookedSlotsByDate: {
      '2026-12-14': ['09:00 – 10:00', '10:00 – 11:00', '11:00 – 12:00', '12:00 – 13:00'],
      '2026-12-15': ['10:00 – 11:00', '14:00 – 15:00', '15:00 – 16:00', '18:00 – 19:00'],
      '2026-12-16': ['14:00 – 15:00', '18:00 – 19:00'],
      '2026-12-17': ['17:00 – 18:00'],
    },
  },
  {
    id: 'court-2',
    courtNumber: 'Court 2',
    name: 'Court 2 · TV Arena Court',
    zone: 'Main Championship Bowl',
    surface: 'Pro Taraflex Shock-Absorb',
    hourlyRateInr: 1300,
    lightingLux: '1,650 lux Broadcast Spec',
    ceilingHeightM: '15.0m Clear',
    climateControlled: true,
    maxPlayers: 4,
    description: 'Second center-bowl championship court with wide doubles alleys and anti-glare vertical LED.',
    bookedSlotsByDate: {
      '2026-12-14': ['08:00 – 09:00', '17:00 – 18:00'],
      '2026-12-15': ['11:00 – 12:00', '18:00 – 19:00', '19:00 – 20:00'],
      '2026-12-16': ['19:00 – 20:00'],
      '2026-12-17': [],
    },
  },
  {
    id: 'court-3',
    courtNumber: 'Court 3',
    name: 'Court 3 · Emerald Pro Court',
    zone: 'West Concourse Hall',
    surface: 'BWF Green Synthetic PVC (5.2mm)',
    hourlyRateInr: 1150,
    lightingLux: '1,500 lux Anti-Glare LED',
    ceilingHeightM: '14.0m Clear',
    climateControlled: true,
    maxPlayers: 4,
    description: 'High-grip tournament court mat tailored for fast men’s and women’s doubles rallies.',
    bookedSlotsByDate: {
      '2026-12-14': ['10:00 – 11:00', '18:00 – 19:00'],
      '2026-12-15': ['09:00 – 10:00', '17:00 – 18:00'],
      '2026-12-16': ['16:00 – 17:00'],
      '2026-12-17': ['19:00 – 20:00'],
    },
  },
  {
    id: 'court-4',
    courtNumber: 'Court 4',
    name: 'Court 4 · Championship Wing',
    zone: 'West Concourse Hall',
    surface: 'BWF Green Synthetic PVC (5.2mm)',
    hourlyRateInr: 1050,
    lightingLux: '1,450 lux Anti-Glare LED',
    ceilingHeightM: '13.5m Clear',
    climateControlled: true,
    maxPlayers: 4,
    description: 'Cushioned competition court with dedicated baseline clearance and spectator viewing rail.',
    bookedSlotsByDate: {
      '2026-12-14': ['11:00 – 12:00', '19:00 – 20:00'],
      '2026-12-15': ['16:00 – 17:00', '20:00 – 21:00'],
      '2026-12-16': ['18:00 – 19:00'],
      '2026-12-17': [],
    },
  },
  {
    id: 'court-5',
    courtNumber: 'Court 5',
    name: 'Court 5 · East Pro Practice',
    zone: 'East Practice Hall',
    surface: 'BWF Green Synthetic PVC (5.2mm)',
    hourlyRateInr: 850,
    lightingLux: '1,400 lux Anti-Glare LED',
    ceilingHeightM: '13.0m Clear',
    climateControlled: true,
    maxPlayers: 4,
    description: 'Tournament-grade cushioned practice mat with zero-draft climate ventilation.',
    bookedSlotsByDate: {
      '2026-12-14': ['09:00 – 10:00', '17:00 – 18:00', '18:00 – 19:00'],
      '2026-12-15': ['10:00 – 11:00', '19:00 – 20:00'],
      '2026-12-16': ['18:00 – 19:00'],
      '2026-12-17': [],
    },
  },
  {
    id: 'court-6',
    courtNumber: 'Court 6',
    name: 'Court 6 · Velocity Doubles Annex',
    zone: 'South Performance Wing',
    surface: 'BWF Charcoal-Emerald Carbon Mat',
    hourlyRateInr: 950,
    lightingLux: '1,500 lux Anti-Glare LED',
    ceilingHeightM: '13.0m Clear',
    climateControlled: true,
    maxPlayers: 4,
    description: 'High-contrast dark-emerald surface engineered for fast doubles drives and shuttle visibility.',
    bookedSlotsByDate: {
      '2026-12-14': ['12:00 – 13:00', '19:00 – 20:00'],
      '2026-12-15': ['09:00 – 10:00', '17:00 – 18:00'],
      '2026-12-16': ['17:00 – 18:00'],
      '2026-12-17': ['10:00 – 11:00'],
    },
  },
];

export const formatInr = (amount: number): string =>
  `₹${amount.toLocaleString('en-IN')}`;

export function getTournamentEntryFeeInr(
  tournament: Tournament | undefined,
  discipline: Discipline
): number {
  const isDoubles =
    discipline === "Men's Doubles" ||
    discipline === "Women's Doubles" ||
    discipline === 'Mixed Doubles';

  if (tournament?.entryFeeInr) {
    const numeric = Number(tournament.entryFeeInr.replace(/[^\d]/g, ''));
    if (Number.isFinite(numeric) && numeric >= 100) {
      return isDoubles ? Math.round(numeric * 1.6) : numeric;
    }
  }

  if (tournament?.isLocal) {
    return isDoubles ? 950 : 600;
  }

  return isDoubles ? 1600 : 1000;
}
