import React, { useState } from 'react';
import {
  Calendar,
  ClipboardCheck,
  KeyRound,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { AuthSession, Discipline, PlayerRegistration, Tournament } from '../types/badminton';

interface AdminConsoleSectionProps {
  session: AuthSession;
  tournaments: Tournament[];
  registrations: PlayerRegistration[];
  liveMatchesCount: number;
  configuredCourtCount: number;
  onOpenCreateMatch: (prefill?: PlayerRegistration) => void;
  onOpenOrganizeTournament: () => void;
  onOpenManageCredentials: () => void;
  onUpdateRegistrationStatus: (id: string, status: PlayerRegistration['status']) => void;
  onDeleteRegistration: (id: string) => void;
}

const DISCIPLINES: ('All' | Discipline)[] = [
  'All',
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
];

export const AdminConsoleSection: React.FC<AdminConsoleSectionProps> = ({
  session,
  tournaments,
  registrations,
  liveMatchesCount,
  configuredCourtCount,
  onOpenCreateMatch,
  onOpenOrganizeTournament,
  onOpenManageCredentials,
  onUpdateRegistrationStatus,
  onDeleteRegistration,
}) => {
  const [filterTournamentId, setFilterTournamentId] = useState<'All' | string>('All');
  const [filterDiscipline, setFilterDiscipline] = useState<'All' | Discipline>('All');
  const [filterStatus, setFilterStatus] = useState<'All' | PlayerRegistration['status']>('All');

  if (session.role !== 'ADMIN') return null;

  const pendingCount = registrations.filter((r) => r.status === 'PENDING').length;

  const filteredRegistrations = registrations.filter((r) => {
    const matchTourney =
      filterTournamentId === 'All' || r.tournamentId === filterTournamentId;
    const matchDisc = filterDiscipline === 'All' || r.discipline === filterDiscipline;
    const matchStatus = filterStatus === 'All' || r.status === filterStatus;
    return matchTourney && matchDisc && matchStatus;
  });

  return (
    <section
      id="admin-console"
      aria-label="Tournament Admin Console"
      className="py-10 border-b border-[#E2E6E3] dark:border-[#1E3328] bg-[#EEF3F0] dark:bg-[#0C1712]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header & Primary Admin Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin-Only Workspace · Signed in as {session.userId}</span>
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-white text-balance">
              Tournament Admin Control Panel
            </h2>
            <p className="text-sm text-[#4A5951] dark:text-[#9EB0A6] mt-1 max-w-2xl">
              This private section is visible only to the signed-in Tournament Admin. Schedule matches for players, organize local draws, review registrations, and update Admin or court Umpire credentials.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenCreateMatch()}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Match</span>
            </button>
            <button
              type="button"
              onClick={onOpenOrganizeTournament}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0E1A14] dark:bg-[#16261E] hover:bg-[#1B2F25] border border-[#0E1A14] dark:border-[#243B2F] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-[#BEF264]" aria-hidden="true" />
              <span>Organize Tournament</span>
            </button>
            <button
              type="button"
              onClick={onOpenManageCredentials}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
              <span>IDs, Passwords & Recovery</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">
              Registered Entries
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">
              {registrations.length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">
              Pending Approval
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#D97706] dark:text-[#FBBF24] mt-1">
              {pendingCount}
            </p>
          </div>
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">
              Live Matches Active
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80] mt-1">
              {liveMatchesCount}
            </p>
          </div>
          <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">
              Court Umpires Assigned
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">
              {configuredCourtCount} / 6
            </p>
          </div>
        </div>

        {/* Registered Players Queue */}
        <div className="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[#0E1A14] dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                <span>Registered Tournament Players ({filteredRegistrations.length})</span>
              </h3>
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">
                Approve player registrations or schedule them directly onto a live court.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter registrations by tournament"
                value={filterTournamentId}
                onChange={(e) => setFilterTournamentId(e.target.value)}
                className="min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                <option value="All">All Tournaments</option>
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter registrations by discipline"
                value={filterDiscipline}
                onChange={(e) => setFilterDiscipline(e.target.value as 'All' | Discipline)}
                className="min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d === 'All' ? 'All Disciplines' : d}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter registrations by status"
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as 'All' | PlayerRegistration['status'])
                }
                className="min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3]"
              >
                <option value="All">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="SCHEDULED">Scheduled</option>
              </select>
            </div>
          </div>

          {filteredRegistrations.length === 0 ? (
            <div className="py-10 text-center border-t border-[#E2E6E3] dark:border-[#1E3328]">
              <p className="text-sm font-semibold text-[#0E1A14] dark:text-white">
                No player registrations match these filters
              </p>
              <p className="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-1">
                Entries submitted by players from the Tournament Registration form appear here immediately.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E2E6E3] dark:divide-[#1E3328] border-t border-[#E2E6E3] dark:border-[#1E3328]">
              {filteredRegistrations.map((reg) => {
                const statusColor =
                  reg.status === 'SCHEDULED'
                    ? 'text-[#0F7652] dark:text-[#4ADE80]'
                    : reg.status === 'APPROVED'
                    ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'text-[#D97706] dark:text-[#FBBF24]';

                return (
                  <div
                    key={reg.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                        <span className="font-mono font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
                          {reg.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-mono font-semibold ${statusColor}`}>
                          {reg.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{reg.tournamentName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{reg.discipline}</span>
                        <span aria-hidden="true">·</span>
                        <span>{reg.category}</span>
                      </div>

                      <p className="text-sm font-bold text-[#0E1A14] dark:text-white">
                        {reg.playerName}
                        {reg.partnerName ? ` & ${reg.partnerName}` : ''}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#4A5951] dark:text-[#9EB0A6]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                          <span>{reg.cityState}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{reg.skillLevel}</span>
                        {reg.contact && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{reg.contact}</span>
                          </>
                        )}
                        {reg.entryFeeInr && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                              ₹{reg.entryFeeInr.toLocaleString('en-IN')} Paid
                            </span>
                          </>
                        )}
                        {reg.paymentRef && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">UTR: {reg.paymentRef}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{new Date(reg.createdAt).toLocaleDateString('en-IN')}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {reg.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => onUpdateRegistrationStatus(reg.id, 'APPROVED')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
                          <span>Approve</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenCreateMatch(reg)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Schedule Match</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteRegistration(reg.id)}
                        aria-label={`Remove registration ${reg.code}`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#5A6B62] hover:text-[#B91C1C] dark:text-[#9EB0A6] dark:hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
