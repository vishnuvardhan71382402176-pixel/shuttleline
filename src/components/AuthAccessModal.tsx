import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, MailCheck, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import { AuthSession, AuthStatus, CourtUmpireSummary, UserRole } from '../types/badminton';

interface AuthAccessModalProps {
  isOpen: boolean;
  mode: 'login' | 'manage-umpire';
  requiredRole?: UserRole;
  targetCourt?: string;
  purposeText?: string;
  authStatus: AuthStatus;
  session: AuthSession | null;
  onClose: () => void;
  onAuthenticated: (session: AuthSession, nextStatus?: AuthStatus) => void;
  onSessionRefreshed?: (session: AuthSession, nextStatus?: AuthStatus) => void;
  onStatusUpdated: (status: AuthStatus) => void;
}

const ALL_COURTS = ['Court 1', 'Court 2', 'Court 3', 'Court 4', 'Court 5', 'Court 6'];

const DEFAULT_COURT_ROWS = ALL_COURTS.map((court, idx) => ({
  court,
  userId: `umpire-c${idx + 1}`,
  password: '',
}));

export const AuthAccessModal: React.FC<AuthAccessModalProps> = ({
  isOpen,
  mode,
  requiredRole,
  targetCourt,
  purposeText,
  authStatus,
  session,
  onClose,
  onAuthenticated,
  onSessionRefreshed,
  onStatusUpdated,
}) => {
  // First-run setup fields
  const [setupAdminId, setSetupAdminId] = useState('admin');
  const [setupAdminPass, setSetupAdminPass] = useState('');
  const [setupRecoveryEmail, setSetupRecoveryEmail] = useState('');
  const [setupRecoveryPass, setSetupRecoveryPass] = useState('');
  const [setupIncludeCourts, setSetupIncludeCourts] = useState(true);
  const [setupCourtRows, setSetupCourtRows] = useState(DEFAULT_COURT_ROWS);

  // Login & Admin Forgot Password fields
  const [loginUserId, setLoginUserId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [forgotAdminMode, setForgotAdminMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotRecoveryPass, setForgotRecoveryPass] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');

  // Manage credentials tabs & state (Admin)
  const [settingsTab, setSettingsTab] = useState<'accounts' | 'courts'>('accounts');
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [newAdminUserId, setNewAdminUserId] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');

  const [activeRecoveryEmail, setActiveRecoveryEmail] = useState<string | null>(null);
  const [recoveryCurrentAdminPassword, setRecoveryCurrentAdminPassword] = useState('');
  const [recoveryEmailInput, setRecoveryEmailInput] = useState('');
  const [recoveryPasswordInput, setRecoveryPasswordInput] = useState('');

  const [activeGeneralUmpireId, setActiveGeneralUmpireId] = useState<string | null>(null);
  const [generalUmpireId, setGeneralUmpireId] = useState('umpire');
  const [generalUmpirePassword, setGeneralUmpirePassword] = useState('');

  const [existingCourtUmpires, setExistingCourtUmpires] = useState<CourtUmpireSummary[]>([]);
  const [manageCourtRows, setManageCourtRows] = useState(DEFAULT_COURT_ROWS);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadCourtUmpires = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/auth/umpire-credentials', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          courtUmpires: CourtUmpireSummary[];
          generalUmpireUserId?: string | null;
          adminRecoveryEmail?: string | null;
        };
        const list = Array.isArray(data.courtUmpires) ? data.courtUmpires : [];
        setExistingCourtUmpires(list);
        setActiveGeneralUmpireId(data.generalUmpireUserId ?? null);
        setActiveRecoveryEmail(data.adminRecoveryEmail ?? null);
        if (data.adminRecoveryEmail) {
          setRecoveryEmailInput(data.adminRecoveryEmail);
        }
        if (data.generalUmpireUserId) {
          setGeneralUmpireId(data.generalUmpireUserId);
        }
        setManageCourtRows(
          ALL_COURTS.map((court, idx) => {
            const found = list.find((item) => item.court === court);
            return {
              court,
              userId: found?.userId ?? `umpire-c${idx + 1}`,
              password: '',
            };
          })
        );
      }
    } catch {
      // Ignore load error
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
      setLoginPassword('');
      setSetupAdminPass('');
      setSetupRecoveryPass('');
      setForgotAdminMode(false);
      setForgotRecoveryPass('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setCurrentAdminPassword('');
      setNewAdminPassword('');
      setRecoveryCurrentAdminPassword('');
      setRecoveryPasswordInput('');
      setGeneralUmpirePassword('');
      setSetupCourtRows((prev) => prev.map((r) => ({ ...r, password: '' })));
      if (mode === 'manage-umpire' && session?.role === 'ADMIN') {
        setNewAdminUserId(session.userId);
        void loadCourtUmpires(session.token);
      }
    }
  }, [isOpen, mode, requiredRole, session, loadCourtUmpires]);

  if (!isOpen) return null;

  const isSetupMode = !authStatus.configured;
  const isManageUmpireMode = mode === 'manage-umpire' && session?.role === 'ADMIN';

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const payload: {
        adminUserId: string;
        adminPassword: string;
        recoveryEmail?: string;
        recoveryPassword?: string;
        courtUmpires?: Array<{ court: string; userId: string; password: string }>;
      } = {
        adminUserId: setupAdminId.trim(),
        adminPassword: setupAdminPass,
      };

      if (setupRecoveryEmail.trim() || setupRecoveryPass) {
        payload.recoveryEmail = setupRecoveryEmail.trim();
        payload.recoveryPassword = setupRecoveryPass;
      }

      if (setupIncludeCourts) {
        payload.courtUmpires = setupCourtRows
          .filter((r) => r.userId.trim() && r.password)
          .map((r) => ({
            court: r.court,
            userId: r.userId.trim(),
            password: r.password,
          }));
      }

      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save credentials.');
        return;
      }
      onAuthenticated(
        {
          token: data.token,
          role: data.role,
          userId: data.userId,
          assignedCourt: data.assignedCourt ?? null,
        },
        data.status
      );
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: loginUserId.trim(),
          password: loginPassword,
          preferredRole: requiredRole,
          targetCourt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Invalid User ID or password.');
        return;
      }
      onAuthenticated({
        token: data.token,
        role: data.role,
        userId: data.userId,
        assignedCourt: data.assignedCourt ?? null,
      });
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCourtUmpires = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setErrorMsg('');
    setSuccessMsg('');

    const filledEntries = manageCourtRows
      .filter((r) => r.password.length > 0)
      .map((r) => ({
        court: r.court,
        umpireUserId: r.userId.trim(),
        umpirePassword: r.password,
      }));

    if (filledEntries.length === 0) {
      setErrorMsg('Enter a new password for at least one court to save or update its Umpire login.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/umpire-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ entries: filledEntries }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update court Umpire credentials.');
        return;
      }
      if (Array.isArray(data.courtUmpires)) {
        setExistingCourtUmpires(data.courtUmpires);
      }
      if (data.status) {
        onStatusUpdated(data.status);
      }
      setManageCourtRows((prev) => prev.map((r) => ({ ...r, password: '' })));
      setSuccessMsg(
        `Saved separate Umpire credentials for ${data.updatedCount} court${
          data.updatedCount > 1 ? 's' : ''
        }.`
      );
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAdminCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/admin-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          currentPassword: currentAdminPassword,
          newAdminUserId: newAdminUserId.trim(),
          newAdminPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update Admin ID & Password.');
        return;
      }
      setCurrentAdminPassword('');
      setNewAdminPassword('');
      const refreshedSession: AuthSession = {
        token: data.token,
        role: 'ADMIN',
        userId: data.userId,
        assignedCourt: null,
      };
      if (onSessionRefreshed) {
        onSessionRefreshed(refreshedSession, data.status);
      } else {
        onAuthenticated(refreshedSession, data.status);
      }
      setSuccessMsg(`Updated Admin User ID to "${data.userId}" and saved new Admin password.`);
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAdminRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/admin-recovery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          currentPassword: recoveryCurrentAdminPassword,
          recoveryEmail: recoveryEmailInput.trim(),
          recoveryPassword: recoveryPasswordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update Admin recovery details.');
        return;
      }
      setRecoveryCurrentAdminPassword('');
      setRecoveryPasswordInput('');
      setActiveRecoveryEmail(data.adminRecoveryEmail ?? recoveryEmailInput.trim());
      if (data.status) {
        onStatusUpdated(data.status);
      }
      setSuccessMsg(
        `Saved Admin recovery email "${data.adminRecoveryEmail ?? recoveryEmailInput.trim()}" and security password.`
      );
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMsg('New Admin Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/admin-forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recoveryEmail: forgotEmail.trim(),
          recoveryPassword: forgotRecoveryPass,
          newAdminPassword: forgotNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not verify recovery email and password.');
        return;
      }
      setForgotRecoveryPass('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      onAuthenticated(
        {
          token: data.token,
          role: 'ADMIN',
          userId: data.userId,
          assignedCourt: null,
        },
        data.status
      );
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveGeneralUmpire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/general-umpire-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          umpireUserId: generalUmpireId.trim(),
          umpirePassword: generalUmpirePassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update General Umpire ID & Password.');
        return;
      }
      setGeneralUmpirePassword('');
      setActiveGeneralUmpireId(data.generalUmpireUserId ?? generalUmpireId.trim());
      if (data.status) {
        onStatusUpdated(data.status);
      }
      setSuccessMsg(
        `Saved General Umpire login "${data.generalUmpireUserId ?? generalUmpireId.trim()}" for all courts.`
      );
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveCourtUmpire = async (court: string) => {
    if (!session) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`/api/auth/umpire-credentials/${encodeURIComponent(court)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.token}` },
      });
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.courtUmpires)) {
          setExistingCourtUmpires(data.courtUmpires);
        }
        if (data.status) onStatusUpdated(data.status);
        setSuccessMsg(`Removed Umpire login for ${court}.`);
      }
    } catch {
      setErrorMsg('Could not remove court credentials.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className={`bg-white dark:bg-[#101C16] w-full ${
          isSetupMode || isManageUmpireMode ? 'max-w-2xl' : 'max-w-md'
        } max-h-[92vh] rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden flex flex-col`}
      >
        <div className="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
              {isSetupMode
                ? '🔐 First-Time Credential Setup'
                : isManageUmpireMode
                ? '🔐 Credential Management'
                : requiredRole === 'ADMIN' && forgotAdminMode
                ? '🔑 Admin Password Recovery'
                : requiredRole === 'ADMIN'
                ? '🛡️ Tournament Admin Access'
                : targetCourt
                ? `⚖️ ${targetCourt} Umpire Sign-In`
                : '⚖️ Court Umpire Sign-In'}
            </p>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]"
            >
              {isSetupMode
                ? 'Set Admin & Court Umpire Logins'
                : isManageUmpireMode
                ? 'Change Admin, Umpire & Court Logins'
                : requiredRole === 'ADMIN' && forgotAdminMode
                ? 'Reset Admin Password'
                : requiredRole === 'ADMIN'
                ? 'Admin Sign In'
                : targetCourt
                ? `Sign In for ${targetCourt}`
                : 'Court Umpire Sign In'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSetupMode ? (
          <form onSubmit={handleSetupSubmit} className="p-6 space-y-4 overflow-y-auto">
            <p className="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">
              Create your Admin User ID & Password to add matches and manage tournaments, plus set a separate Umpire User ID & Password for each court (Courts 1–6).
            </p>

            <div className="space-y-3 p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F]">
              <p className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" />
                <span>Admin Credentials (All Courts + Add Match)</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="setup-admin-id" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                    Admin User ID
                  </label>
                  <input
                    id="setup-admin-id"
                    type="text"
                    required
                    minLength={3}
                    value={setupAdminId}
                    onChange={(e) => setSetupAdminId(e.target.value)}
                    placeholder="admin"
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                  />
                </div>
                <div>
                  <label htmlFor="setup-admin-pw" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                    Admin Password (min 6)
                  </label>
                  <input
                    id="setup-admin-pw"
                    type="password"
                    required
                    minLength={6}
                    value={setupAdminPass}
                    onChange={(e) => setSetupAdminPass(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                  />
                </div>
                <div>
                  <label htmlFor="setup-rec-email" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                    Admin Recovery Email (for Forgot Password)
                  </label>
                  <input
                    id="setup-rec-email"
                    type="email"
                    value={setupRecoveryEmail}
                    onChange={(e) => setSetupRecoveryEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                  />
                </div>
                <div>
                  <label htmlFor="setup-rec-pw" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                    Recovery Security Password (min 6)
                  </label>
                  <input
                    id="setup-rec-pw"
                    type="password"
                    minLength={6}
                    value={setupRecoveryPass}
                    onChange={(e) => setSetupRecoveryPass(e.target.value)}
                    placeholder="Optional backup password"
                    className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F]">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" />
                  <span>Set Separate Umpire Logins for Courts 1–6 (Optional now, editable later)</span>
                </span>
                <input
                  type="checkbox"
                  checked={setupIncludeCourts}
                  onChange={(e) => setSetupIncludeCourts(e.target.checked)}
                  className="w-4 h-4 accent-[#0F7652]"
                />
              </label>

              {setupIncludeCourts && (
                <div className="space-y-2 pt-1">
                  {setupCourtRows.map((row, idx) => (
                    <div
                      key={row.court}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    >
                      <span className="sm:col-span-3 text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
                        {row.court}
                      </span>
                      <input
                        type="text"
                        aria-label={`${row.court} Umpire User ID`}
                        value={row.userId}
                        onChange={(e) =>
                          setSetupCourtRows((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, userId: e.target.value } : item
                            )
                          )
                        }
                        placeholder={`umpire-c${idx + 1}`}
                        className="sm:col-span-4 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                      <input
                        type="password"
                        aria-label={`${row.court} Umpire Password`}
                        value={row.password}
                        onChange={(e) =>
                          setSetupCourtRows((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, password: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Password (min 6, optional)"
                        className="sm:col-span-5 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Saving Credentials...' : 'Save Credentials & Sign In as Admin'}
            </button>
          </form>
        ) : isManageUmpireMode ? (
          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F1F4F2] dark:bg-[#0B1410] border border-[#E2E6E3] dark:border-[#243B2F]">
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('accounts');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`min-h-[34px] px-3.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  settingsTab === 'accounts'
                    ? 'bg-[#0F7652] text-white'
                    : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
                }`}
              >
                🛡️ Admin & General Umpire
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('courts');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`min-h-[34px] px-3.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  settingsTab === 'courts'
                    ? 'bg-[#0F7652] text-white'
                    : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
                }`}
              >
                🏟️ Each Court Umpire (1–6)
              </button>
            </div>

            {settingsTab === 'accounts' ? (
              <div className="space-y-5">
                <form
                  onSubmit={handleSaveAdminCredentials}
                  className="p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]" />
                      <span>Change Admin User ID & Password</span>
                    </p>
                    <span className="text-[11px] font-mono text-[#0F7652] dark:text-[#4ADE80]">
                      Current ID: {session?.userId}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="admin-current-pw" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        Current Admin Password
                      </label>
                      <input
                        id="admin-current-pw"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={currentAdminPassword}
                        onChange={(e) => {
                          setCurrentAdminPassword(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Verify current password"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-new-id" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        New Admin User ID
                      </label>
                      <input
                        id="admin-new-id"
                        type="text"
                        required
                        minLength={3}
                        value={newAdminUserId}
                        onChange={(e) => {
                          setNewAdminUserId(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="admin"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-new-pw" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        New Admin Password (min 6)
                      </label>
                      <input
                        id="admin-new-pw"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={newAdminPassword}
                        onChange={(e) => {
                          setNewAdminPassword(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Enter new password"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Updating...' : 'Update Admin Login'}</span>
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={handleSaveGeneralUmpire}
                  className="p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]" />
                      <span>Change General Umpire User ID & Password (All Courts)</span>
                    </p>
                    <span className="text-[11px] font-mono text-[#5A6B62] dark:text-[#9EB0A6]">
                      {activeGeneralUmpireId ? `Active: ${activeGeneralUmpireId}` : 'Not set'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4A5951] dark:text-[#9EB0A6]">
                    Chief Umpire login with Umpire Pad access across all courts. For single-court umpires, use the Each Court Umpire (1–6) tab.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="gen-umpire-id" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        General Umpire User ID
                      </label>
                      <input
                        id="gen-umpire-id"
                        type="text"
                        required
                        minLength={3}
                        value={generalUmpireId}
                        onChange={(e) => {
                          setGeneralUmpireId(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="umpire"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                    <div>
                      <label htmlFor="gen-umpire-pw" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        New General Umpire Password (min 6)
                      </label>
                      <input
                        id="gen-umpire-pw"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={generalUmpirePassword}
                        onChange={(e) => {
                          setGeneralUmpirePassword(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Enter new password"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0E1A14] dark:bg-[#243B2F] hover:bg-[#1E3328] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Saving...' : 'Update General Umpire Login'}</span>
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={handleSaveAdminRecovery}
                  className="p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                      <MailCheck className="w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]" />
                      <span>Admin Recovery Email & Security Password (Forgot Password)</span>
                    </p>
                    <span className="text-[11px] font-mono text-[#5A6B62] dark:text-[#9EB0A6]">
                      {activeRecoveryEmail ? `Active: ${activeRecoveryEmail}` : 'Not configured'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4A5951] dark:text-[#9EB0A6]">
                    Both the Recovery Email and Recovery Security Password are verified if you ever use Forgot Password on Admin Sign In.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="rec-current-pw" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        Current Admin Password
                      </label>
                      <input
                        id="rec-current-pw"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={recoveryCurrentAdminPassword}
                        onChange={(e) => {
                          setRecoveryCurrentAdminPassword(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Verify current password"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                    <div>
                      <label htmlFor="rec-email-input" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        Admin Recovery Email
                      </label>
                      <input
                        id="rec-email-input"
                        type="email"
                        required
                        value={recoveryEmailInput}
                        onChange={(e) => {
                          setRecoveryEmailInput(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="admin@example.com"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                    <div>
                      <label htmlFor="rec-pw-input" className="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        Recovery Security Password (min 6)
                      </label>
                      <input
                        id="rec-pw-input"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={recoveryPasswordInput}
                        onChange={(e) => {
                          setRecoveryPasswordInput(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Set recovery password"
                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <MailCheck className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Saving...' : 'Save Admin Recovery'}</span>
                    </button>
                  </div>
                </form>

                {errorMsg && (
                  <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
                )}
                {successMsg && (
                  <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">{successMsg}</p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveCourtUmpires} className="space-y-4">
                <p className="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">
                  Assign or change a separate User ID and Password for each court. Court umpires can only open and score on the Umpire Pad for their assigned court.
                </p>

                <div className="divide-y divide-[#E2E6E3] dark:divide-[#1E3328] border border-[#E2E6E3] dark:border-[#243B2F] rounded-xl overflow-hidden">
                  {manageCourtRows.map((row, idx) => {
                    const assigned = existingCourtUmpires.find((u) => u.court === row.court);
                    return (
                      <div
                        key={row.court}
                        className="p-3 bg-[#F7F8F7] dark:bg-[#16261E] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <div className="sm:col-span-3">
                          <p className="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                            {row.court}
                          </p>
                          <p
                            className={`text-[11px] font-mono ${
                              assigned
                                ? 'text-[#0F7652] dark:text-[#4ADE80]'
                                : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                            }`}
                          >
                            {assigned ? `Active: ${assigned.userId}` : 'Not assigned'}
                          </p>
                        </div>

                        <input
                          type="text"
                          aria-label={`${row.court} User ID`}
                          value={row.userId}
                          onChange={(e) => {
                            setManageCourtRows((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, userId: e.target.value } : item
                              )
                            );
                            setErrorMsg('');
                          }}
                          placeholder={`umpire-c${idx + 1}`}
                          className="sm:col-span-4 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                        />

                        <input
                          type="password"
                          aria-label={`${row.court} New Password`}
                          value={row.password}
                          onChange={(e) => {
                            setManageCourtRows((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, password: e.target.value } : item
                              )
                            );
                            setErrorMsg('');
                          }}
                          placeholder={assigned ? 'New password to update' : 'Set password (min 6)'}
                          className="sm:col-span-4 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]"
                        />

                        <div className="sm:col-span-1 flex justify-end">
                          {assigned && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveCourtUmpire(row.court)}
                              aria-label={`Remove ${row.court} umpire`}
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md border border-[#E2E6E3] dark:border-[#243B2F] text-[#5A6B62] hover:text-[#B91C1C] dark:text-[#9EB0A6] dark:hover:text-[#FCA5A5] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
                )}
                {successMsg && (
                  <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">{successMsg}</p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Saving...' : 'Save Court Umpire Logins'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : requiredRole === 'ADMIN' && forgotAdminMode ? (
          <form onSubmit={handleAdminForgotPassword} className="p-6 space-y-4 overflow-y-auto">
            <p className="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">
              Verify your registered Admin Recovery Email and Recovery Security Password to reset your Admin password.
            </p>

            <div>
              <label htmlFor="forgot-admin-email" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Admin Recovery Email
              </label>
              <input
                id="forgot-admin-email"
                type="email"
                required
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => {
                  setForgotEmail(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="admin@example.com"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>

            <div>
              <label htmlFor="forgot-recovery-pw" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                Recovery Security Password
              </label>
              <input
                id="forgot-recovery-pw"
                type="password"
                required
                autoComplete="current-password"
                value={forgotRecoveryPass}
                onChange={(e) => {
                  setForgotRecoveryPass(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Enter recovery security password"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="forgot-new-pw" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                  New Admin Password (min 6)
                </label>
                <input
                  id="forgot-new-pw"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={forgotNewPassword}
                  onChange={(e) => {
                    setForgotNewPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="New password"
                  className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                />
              </div>
              <div>
                <label htmlFor="forgot-confirm-pw" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                  Confirm New Password
                </label>
                <input
                  id="forgot-confirm-pw"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={forgotConfirmPassword}
                  onChange={(e) => {
                    setForgotConfirmPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Repeat new password"
                  className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setForgotAdminMode(false);
                  setErrorMsg('');
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MailCheck className="w-3.5 h-3.5" />
                <span>{submitting ? 'Verifying...' : 'Verify & Reset Password'}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
            <p className="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">
              {purposeText ??
                (requiredRole === 'ADMIN'
                  ? 'Enter your Admin User ID and Password to add matches for players, manage tournament registrations, and configure court umpires.'
                  : targetCourt
                  ? `Enter the ${targetCourt} Umpire User ID and Password to unlock the Umpire Pad for ${targetCourt}.`
                  : 'Enter your Court Umpire User ID and Password to open the Umpire Pad.')}
            </p>

            <div>
              <label htmlFor="login-userid" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                User ID
              </label>
              <input
                id="login-userid"
                type="text"
                required
                autoComplete="username"
                value={loginUserId}
                onChange={(e) => {
                  setLoginUserId(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={
                  requiredRole === 'ADMIN'
                    ? 'Admin User ID'
                    : targetCourt
                    ? `${targetCourt} Umpire User ID`
                    : 'Court Umpire User ID'
                }
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">
                  Password
                </label>
                {requiredRole === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => {
                      setForgotAdminMode(true);
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => {
                  setLoginPassword(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Enter password"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{submitting ? 'Verifying...' : 'Sign In'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
