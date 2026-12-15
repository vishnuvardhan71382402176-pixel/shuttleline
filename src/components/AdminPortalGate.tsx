import React, { useState } from 'react';
import { ArrowLeft, Lock, MailCheck, ShieldCheck } from 'lucide-react';
import { AuthSession, AuthStatus } from '../types/badminton';

interface AdminPortalGateProps {
  authStatus: AuthStatus;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onAuthenticated: (session: AuthSession, nextStatus?: AuthStatus) => void;
  onBackToSite: () => void;
}

export const AdminPortalGate: React.FC<AdminPortalGateProps> = ({
  authStatus,
  isDarkMode,
  onToggleDarkMode,
  onAuthenticated,
  onBackToSite,
}) => {
  const [setupAdminId, setSetupAdminId] = useState('admin');
  const [setupAdminPass, setSetupAdminPass] = useState('');
  const [setupRecoveryEmail, setSetupRecoveryEmail] = useState('');
  const [setupRecoveryPass, setSetupRecoveryPass] = useState('');

  const [loginUserId, setLoginUserId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotRecoveryPass, setForgotRecoveryPass] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isSetupMode = !authStatus.configured;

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
      } = {
        adminUserId: setupAdminId.trim(),
        adminPassword: setupAdminPass,
      };
      if (setupRecoveryEmail.trim() || setupRecoveryPass) {
        payload.recoveryEmail = setupRecoveryEmail.trim();
        payload.recoveryPassword = setupRecoveryPass;
      }

      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save Admin credentials.');
        return;
      }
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
          preferredRole: 'ADMIN',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Invalid Admin User ID or password.');
        return;
      }
      onAuthenticated({
        token: data.token,
        role: 'ADMIN',
        userId: data.userId,
        assignedCourt: null,
      });
    } catch {
      setErrorMsg('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F7] dark:bg-[#09110D] text-[#0E1A14] dark:text-[#F1F5F3]">
      <header className="border-b border-[#E2E6E3] dark:border-[#1E3328] bg-white dark:bg-[#101C16]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-2xl font-bold tracking-tight text-[#0E1A14] dark:text-white whitespace-nowrap shrink-0">
            ShuttleLine
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Player View</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <section
          aria-labelledby="admin-portal-heading"
          className="w-full max-w-lg bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div>
            <p className="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isSetupMode
                  ? 'First-Time Admin Setup'
                  : forgotMode
                  ? 'Admin Password Recovery'
                  : 'Tournament Admin Portal'}
              </span>
            </p>
            <h1
              id="admin-portal-heading"
              className="font-display text-3xl font-bold text-[#0E1A14] dark:text-white mt-1"
            >
              {isSetupMode
                ? 'Set Up Admin Credentials'
                : forgotMode
                ? 'Reset Admin Password'
                : 'Admin Section Sign In'}
            </h1>
            <p className="text-xs text-[#4A5951] dark:text-[#9EB0A6] mt-1 leading-relaxed">
              {isSetupMode
                ? 'Create your Tournament Admin User ID, password, and optional recovery email & security password.'
                : forgotMode
                ? 'Verify your registered Admin Recovery Email and Recovery Security Password to set a new Admin password.'
                : 'Sign in with your Admin credentials to open the Admin-only Tournament Control section.'}
            </p>
          </div>

          {isSetupMode ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="portal-setup-id" className="block text-xs font-semibold mb-1">
                    Admin User ID
                  </label>
                  <input
                    id="portal-setup-id"
                    type="text"
                    required
                    minLength={3}
                    value={setupAdminId}
                    onChange={(e) => setSetupAdminId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="portal-setup-pw" className="block text-xs font-semibold mb-1">
                    Admin Password (min 6)
                  </label>
                  <input
                    id="portal-setup-pw"
                    type="password"
                    required
                    minLength={6}
                    value={setupAdminPass}
                    onChange={(e) => setSetupAdminPass(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="portal-rec-email" className="block text-xs font-semibold mb-1">
                    Recovery Email (Optional)
                  </label>
                  <input
                    id="portal-rec-email"
                    type="email"
                    value={setupRecoveryEmail}
                    onChange={(e) => setSetupRecoveryEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="portal-rec-pw" className="block text-xs font-semibold mb-1">
                    Recovery Security Password
                  </label>
                  <input
                    id="portal-rec-pw"
                    type="password"
                    minLength={6}
                    value={setupRecoveryPass}
                    onChange={(e) => setSetupRecoveryPass(e.target.value)}
                    placeholder="Optional backup password"
                    className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save & Open Admin Section'}
              </button>
            </form>
          ) : forgotMode ? (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label htmlFor="portal-forgot-email" className="block text-xs font-semibold mb-1">
                  Admin Recovery Email
                </label>
                <input
                  id="portal-forgot-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={forgotEmail}
                  onChange={(e) => {
                    setForgotEmail(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="admin@example.com"
                  className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                />
              </div>

              <div>
                <label htmlFor="portal-forgot-rec-pw" className="block text-xs font-semibold mb-1">
                  Recovery Security Password
                </label>
                <input
                  id="portal-forgot-rec-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={forgotRecoveryPass}
                  onChange={(e) => {
                    setForgotRecoveryPass(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Enter recovery security password"
                  className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="portal-forgot-new-pw" className="block text-xs font-semibold mb-1">
                    New Admin Password (min 6)
                  </label>
                  <input
                    id="portal-forgot-new-pw"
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
                    className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="portal-forgot-confirm-pw" className="block text-xs font-semibold mb-1">
                    Confirm New Password
                  </label>
                  <input
                    id="portal-forgot-confirm-pw"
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
                    className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setErrorMsg('');
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back to Sign In</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Verifying...' : 'Verify & Reset Password'}</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="portal-login-id" className="block text-xs font-semibold mb-1">
                  Admin User ID
                </label>
                <input
                  id="portal-login-id"
                  type="text"
                  required
                  autoComplete="username"
                  value={loginUserId}
                  onChange={(e) => {
                    setLoginUserId(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Enter Admin User ID"
                  className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="portal-login-pw" className="block text-xs font-semibold">
                    Admin Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setErrorMsg('');
                    }}
                    className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  id="portal-login-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Enter Admin password"
                  className="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Verifying...' : 'Sign In to Admin Section'}</span>
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
};
