import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

type UserRole = 'ADMIN' | 'UMPIRE';

interface StoredCredential {
  userId: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface AdminCredential extends StoredCredential {
  recoveryEmail?: string;
  recoverySalt?: string;
  recoveryHash?: string;
  passwordResetAt?: number;
}

interface CourtUmpireCredential extends StoredCredential {
  court: string;
}

interface AuthStore {
  admin?: AdminCredential;
  umpire?: StoredCredential;
  courtUmpires?: Record<string, CourtUmpireCredential>;
}

interface RegistrationRecord {
  id: string;
  code: string;
  tournamentId: string;
  tournamentName: string;
  playerName: string;
  partnerName?: string;
  discipline: string;
  category: string;
  cityState: string;
  contact: string;
  skillLevel: string;
  notes?: string;
  status: 'PENDING' | 'APPROVED' | 'SCHEDULED';
  entryFeeInr?: number;
  paymentRef?: string;
  paymentStatus?: 'PAID_UPI_QR';
  createdAt: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: {
    userId: string;
    role: UserRole;
    assignedCourt: string | null;
    tokenId: string;
  };
}

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, '.data');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET && process.env.AUTH_SESSION_SECRET.trim().length >= 16
    ? process.env.AUTH_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const revokedTokenIds = new Set<string>();
const AUTH_RATE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_MAX_ATTEMPTS = 10;
const authFailedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return String(ip).slice(0, 64);
}

function isRateLimited(bucketKey: string): boolean {
  const now = Date.now();
  const entry = authFailedAttempts.get(bucketKey);
  if (!entry) return false;
  if (now > entry.resetAt) {
    authFailedAttempts.delete(bucketKey);
    return false;
  }
  return entry.count >= AUTH_RATE_MAX_ATTEMPTS;
}

function recordFailedAuthAttempt(bucketKey: string): void {
  const now = Date.now();
  const entry = authFailedAttempts.get(bucketKey);
  if (!entry || now > entry.resetAt) {
    authFailedAttempts.set(bucketKey, { count: 1, resetAt: now + AUTH_RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailedAuthAttempts(bucketKey: string): void {
  authFailedAttempts.delete(bucketKey);
}

function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

const ALL_COURTS = ['Court 1', 'Court 2', 'Court 3', 'Court 4', 'Court 5', 'Court 6'];
const ALLOWED_COURTS_SET = new Set(ALL_COURTS);

const ALLOWED_DISCIPLINES = new Set([
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
]);

const ALLOWED_CATEGORIES = new Set([
  'Open Senior',
  'Under-19 Junior',
  'Veterans 35+',
  'Club / Corporate',
]);

const ALLOWED_SKILLS = new Set(['Club', 'District', 'State Ranked', 'National']);

function normalizeCourtName(raw: string): string {
  const trimmed = raw.trim();
  if (/center court/i.test(trimmed)) return 'Court 1';
  const match = trimmed.match(/Court\s*([1-6])/i);
  if (match) return `Court ${match[1]}`;
  return trimmed;
}

function resolveDataFile(filename: string): string {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const resolved = path.resolve(DATA_DIR, filename);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  return resolved;
}

function readJsonFile<T>(filename: string, fallback: T): T {
  try {
    const filePath = resolveDataFile(filename);
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filename: string, payload: unknown): void {
  const filePath = resolveDataFile(filename);
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), { mode: 0o600 });
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  try {
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvAdmin(): { userId: string; password: string } | null {
  const userId = process.env.ADMIN_USER_ID?.trim() ?? '';
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (userId && password) return { userId, password };
  return null;
}

function getEnvUmpire(): { userId: string; password: string } | null {
  const userId = process.env.UMPIRE_USER_ID?.trim() ?? '';
  const password = process.env.UMPIRE_PASSWORD ?? '';
  if (userId && password) return { userId, password };
  return null;
}

function summarizeCourtUmpires(store: AuthStore) {
  const map = store.courtUmpires ?? {};
  return ALL_COURTS.filter((c) => Boolean(map[c])).map((c) => ({
    court: c,
    userId: map[c].userId,
    updatedAt: map[c].updatedAt,
  }));
}

function getActiveAdmin(store: AuthStore):
  | { kind: 'store'; userId: string; salt: string; hash: string }
  | { kind: 'env'; userId: string; password: string }
  | null {
  if (store.admin) {
    return {
      kind: 'store',
      userId: store.admin.userId,
      salt: store.admin.salt,
      hash: store.admin.hash,
    };
  }
  const envAdmin = getEnvAdmin();
  if (envAdmin) {
    return { kind: 'env', userId: envAdmin.userId, password: envAdmin.password };
  }
  return null;
}

function getActiveGeneralUmpire(store: AuthStore):
  | { kind: 'store'; userId: string; salt: string; hash: string }
  | { kind: 'env'; userId: string; password: string }
  | null {
  if (store.umpire) {
    return {
      kind: 'store',
      userId: store.umpire.userId,
      salt: store.umpire.salt,
      hash: store.umpire.hash,
    };
  }
  const envUmpire = getEnvUmpire();
  if (envUmpire) {
    return { kind: 'env', userId: envUmpire.userId, password: envUmpire.password };
  }
  return null;
}

function getEnvAdminRecovery(): { email: string; passcode: string } | null {
  const email = (process.env.ADMIN_RECOVERY_EMAIL?.trim() ?? '').toLowerCase();
  const passcode = process.env.ADMIN_RECOVERY_PASSCODE ?? '';
  if (email && passcode) return { email, passcode };
  return null;
}

function getActiveAdminRecovery(store: AuthStore):
  | { kind: 'store'; email: string; salt: string; hash: string }
  | { kind: 'env'; email: string; passcode: string }
  | null {
  if (store.admin?.recoveryEmail && store.admin.recoverySalt && store.admin.recoveryHash) {
    return {
      kind: 'store',
      email: store.admin.recoveryEmail.toLowerCase(),
      salt: store.admin.recoverySalt,
      hash: store.admin.recoveryHash,
    };
  }
  const envRec = getEnvAdminRecovery();
  if (envRec) {
    return { kind: 'env', email: envRec.email, passcode: envRec.passcode };
  }
  return null;
}

function getAuthStatusPayload() {
  const store = readJsonFile<AuthStore>('auth-store.json', {});
  const activeAdmin = getActiveAdmin(store);
  const activeUmpire = getActiveGeneralUmpire(store);
  const activeRecovery = getActiveAdminRecovery(store);
  const courtMap = store.courtUmpires ?? {};
  const configuredCourtCount = Object.keys(courtMap).length;
  const hasAdmin = Boolean(activeAdmin);
  const hasUmpire = Boolean(activeUmpire || configuredCourtCount > 0);
  return {
    configured: hasAdmin,
    envAdminLocked: false,
    envUmpireLocked: false,
    hasUmpireAccount: hasUmpire,
    configuredCourtCount,
    hasAdminRecovery: Boolean(activeRecovery),
  };
}

function issueToken(
  userId: string,
  role: UserRole,
  assignedCourt: string | null = null,
  issuedAtMs?: number
): string {
  const iat = issuedAtMs ?? Date.now();
  const payload = {
    jti: crypto.randomBytes(12).toString('hex'),
    sub: userId,
    role,
    court: assignedCourt,
    iat,
    exp: iat + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifyToken(
  token: string
): { userId: string; role: UserRole; assignedCourt: string | null; tokenId: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  if (!safeEqualText(sigB64, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      jti: string;
      sub: string;
      role: UserRole;
      court?: string | null;
      iat?: number;
      exp: number;
    };
    if (!decoded.jti || !decoded.sub || (decoded.role !== 'ADMIN' && decoded.role !== 'UMPIRE')) {
      return null;
    }
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) return null;
    if (revokedTokenIds.has(decoded.jti)) return null;

    if (decoded.role === 'ADMIN') {
      const store = readJsonFile<AuthStore>('auth-store.json', {});
      const resetAt = store.admin?.passwordResetAt;
      if (typeof resetAt === 'number' && (typeof decoded.iat !== 'number' || decoded.iat <= resetAt)) {
        return null;
      }
    }

    return {
      userId: decoded.sub,
      role: decoded.role,
      assignedCourt: typeof decoded.court === 'string' ? decoded.court : null,
      tokenId: decoded.jti,
    };
  } catch {
    return null;
  }
}

function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    if (!allowedRoles.includes(verified.role)) {
      res.status(403).json({ error: 'You do not have permission for this action.' });
      return;
    }
    req.authUser = verified;
    next();
  };
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json(getAuthStatusPayload());
  });

  // One-time first-run setup when env credentials are not set
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const status = getAuthStatusPayload();
    if (status.configured) {
      res.status(409).json({ error: 'Credentials are already configured. Please sign in.' });
      return;
    }

    const adminUserId = cleanText(req.body?.adminUserId, 40);
    const adminPassword = typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';
    const recoveryEmail = cleanText(req.body?.recoveryEmail, 120).toLowerCase();
    const recoveryPassword =
      typeof req.body?.recoveryPassword === 'string' ? req.body.recoveryPassword : '';

    if (adminUserId.length < 3) {
      res.status(400).json({ error: 'Admin User ID must be at least 3 characters.' });
      return;
    }
    if (adminPassword.length < 6) {
      res.status(400).json({ error: 'Admin Password must be at least 6 characters.' });
      return;
    }
    if (recoveryEmail || recoveryPassword) {
      if (!isValidEmail(recoveryEmail)) {
        res.status(400).json({ error: 'Please enter a valid Admin Recovery Email address.' });
        return;
      }
      if (recoveryPassword.length < 6) {
        res.status(400).json({
          error: 'Admin Recovery Security Password must be at least 6 characters.',
        });
        return;
      }
    }

    const courtEntriesInput = Array.isArray(req.body?.courtUmpires)
      ? (req.body.courtUmpires as Array<{ court?: unknown; userId?: unknown; password?: unknown }>)
      : [];

    const seenUserIds = new Set<string>([adminUserId.toLowerCase()]);
    const courtUmpiresMap: Record<string, CourtUmpireCredential> = {};

    for (const item of courtEntriesInput) {
      const court = cleanText(item?.court, 24);
      const uId = cleanText(item?.userId, 40);
      const pw = typeof item?.password === 'string' ? item.password : '';
      if (!uId && !pw) continue;

      if (!ALLOWED_COURTS_SET.has(court)) {
        res.status(400).json({ error: `Invalid court name: ${court || 'unknown'}` });
        return;
      }
      if (uId.length < 3 || pw.length < 6) {
        res.status(400).json({
          error: `${court}: Umpire User ID must be at least 3 characters and password at least 6 characters.`,
        });
        return;
      }
      if (seenUserIds.has(uId.toLowerCase())) {
        res.status(400).json({
          error: `Duplicate User ID "${uId}". Each court umpire and Admin must have a unique User ID.`,
        });
        return;
      }
      seenUserIds.add(uId.toLowerCase());
      const hashed = hashPassword(pw);
      courtUmpiresMap[court] = {
        court,
        userId: uId,
        salt: hashed.salt,
        hash: hashed.hash,
        updatedAt: new Date().toISOString(),
      };
    }

    const adminHashed = hashPassword(adminPassword);
    const recoveryHashed = recoveryEmail && recoveryPassword ? hashPassword(recoveryPassword) : null;
    const nextStore: AuthStore = {
      admin: {
        userId: adminUserId,
        salt: adminHashed.salt,
        hash: adminHashed.hash,
        updatedAt: new Date().toISOString(),
        ...(recoveryHashed
          ? {
              recoveryEmail,
              recoverySalt: recoveryHashed.salt,
              recoveryHash: recoveryHashed.hash,
            }
          : {}),
      },
      courtUmpires: courtUmpiresMap,
    };

    writeJsonFile('auth-store.json', nextStore);

    const token = issueToken(adminUserId, 'ADMIN', null);
    res.status(201).json({
      token,
      role: 'ADMIN',
      userId: adminUserId,
      assignedCourt: null,
      status: getAuthStatusPayload(),
    });
  });

  // Login for Admin or Court-specific Umpire
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const rateKey = `login:${getClientIp(req)}`;
    if (isRateLimited(rateKey)) {
      res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait 15 minutes before trying again.',
      });
      return;
    }

    const userId = cleanText(req.body?.userId, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole = req.body?.preferredRole as UserRole | undefined;
    const rawTargetCourt = cleanText(req.body?.targetCourt, 40);
    const targetCourt = rawTargetCourt ? normalizeCourtName(rawTargetCourt) : '';

    if (!userId || !password) {
      res.status(400).json({ error: 'Please enter both User ID and password.' });
      return;
    }

    const store = readJsonFile<AuthStore>('auth-store.json', {});
    const activeAdmin = getActiveAdmin(store);
    const activeGeneralUmpire = getActiveGeneralUmpire(store);

    let authenticatedRole: UserRole | null = null;
    let authenticatedUserId = '';
    let assignedCourt: string | null = null;

    // 1. Check Admin credentials (explicit store override or env)
    if (activeAdmin) {
      if (activeAdmin.kind === 'env') {
        if (
          safeEqualText(userId, activeAdmin.userId) &&
          safeEqualText(password, activeAdmin.password)
        ) {
          authenticatedRole = 'ADMIN';
          authenticatedUserId = activeAdmin.userId;
        }
      } else if (
        safeEqualText(userId, activeAdmin.userId) &&
        verifyPassword(password, activeAdmin.salt, activeAdmin.hash)
      ) {
        authenticatedRole = 'ADMIN';
        authenticatedUserId = activeAdmin.userId;
      }
    }

    // 2. Check per-court Umpire credentials
    if (!authenticatedRole && store.courtUmpires) {
      for (const courtName of Object.keys(store.courtUmpires)) {
        const entry = store.courtUmpires[courtName];
        if (
          entry &&
          safeEqualText(userId, entry.userId) &&
          verifyPassword(password, entry.salt, entry.hash)
        ) {
          authenticatedRole = 'UMPIRE';
          authenticatedUserId = entry.userId;
          assignedCourt = entry.court;
          break;
        }
      }
    }

    // 3. Fallback: general umpire credential (store.umpire or envUmpire)
    if (!authenticatedRole && activeGeneralUmpire) {
      if (activeGeneralUmpire.kind === 'env') {
        if (
          safeEqualText(userId, activeGeneralUmpire.userId) &&
          safeEqualText(password, activeGeneralUmpire.password)
        ) {
          authenticatedRole = 'UMPIRE';
          authenticatedUserId = activeGeneralUmpire.userId;
          assignedCourt = 'ALL';
        }
      } else if (
        safeEqualText(userId, activeGeneralUmpire.userId) &&
        verifyPassword(password, activeGeneralUmpire.salt, activeGeneralUmpire.hash)
      ) {
        authenticatedRole = 'UMPIRE';
        authenticatedUserId = activeGeneralUmpire.userId;
        assignedCourt = 'ALL';
      }
    }

    if (!authenticatedRole) {
      recordFailedAuthAttempt(rateKey);
      res.status(401).json({ error: 'Invalid User ID or password.' });
      return;
    }

    if (requestedRole === 'ADMIN' && authenticatedRole !== 'ADMIN') {
      recordFailedAuthAttempt(rateKey);
      res.status(403).json({ error: 'Admin User ID and password are required for this action.' });
      return;
    }

    if (
      authenticatedRole === 'UMPIRE' &&
      targetCourt &&
      assignedCourt &&
      assignedCourt !== 'ALL' &&
      normalizeCourtName(assignedCourt) !== targetCourt
    ) {
      res.status(403).json({
        error: `Account "${authenticatedUserId}" is assigned to ${assignedCourt}. Please sign in with ${targetCourt} Umpire credentials.`,
      });
      return;
    }

    clearFailedAuthAttempts(rateKey);
    const token = issueToken(authenticatedUserId, authenticatedRole, assignedCourt);
    res.json({
      token,
      role: authenticatedRole,
      userId: authenticatedUserId,
      assignedCourt,
    });
  });

  app.get('/api/auth/me', requireRole(['ADMIN', 'UMPIRE']), (req: AuthenticatedRequest, res: Response) => {
    res.json({
      userId: req.authUser!.userId,
      role: req.authUser!.role,
      assignedCourt: req.authUser!.assignedCourt,
    });
  });

  app.post('/api/auth/logout', requireRole(['ADMIN', 'UMPIRE']), (req: AuthenticatedRequest, res: Response) => {
    if (req.authUser?.tokenId) {
      revokedTokenIds.add(req.authUser.tokenId);
    }
    res.json({ ok: true });
  });

  // Admin-only: list configured per-court umpire User IDs & general umpire User ID (never passwords/hashes)
  app.get(
    '/api/auth/umpire-credentials',
    requireRole(['ADMIN']),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readJsonFile<AuthStore>('auth-store.json', {});
      const activeUmpire = getActiveGeneralUmpire(store);
      const activeRecovery = getActiveAdminRecovery(store);
      res.json({
        courts: ALL_COURTS,
        courtUmpires: summarizeCourtUmpires(store),
        generalUmpireUserId: activeUmpire?.userId ?? null,
        adminRecoveryEmail: activeRecovery?.email ?? null,
        envUmpireLocked: false,
      });
    }
  );

  // Admin-only: change Admin User ID and Password (verifies current Admin password)
  app.post(
    '/api/auth/admin-credentials',
    requireRole(['ADMIN']),
    (req: AuthenticatedRequest, res: Response) => {
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newAdminUserId = cleanText(req.body?.newAdminUserId, 40);
      const newAdminPassword =
        typeof req.body?.newAdminPassword === 'string' ? req.body.newAdminPassword : '';

      if (!currentPassword) {
        res.status(400).json({ error: 'Please enter your current Admin password.' });
        return;
      }
      if (newAdminUserId.length < 3) {
        res.status(400).json({ error: 'New Admin User ID must be at least 3 characters.' });
        return;
      }
      if (newAdminPassword.length < 6) {
        res.status(400).json({ error: 'New Admin Password must be at least 6 characters.' });
        return;
      }

      const store = readJsonFile<AuthStore>('auth-store.json', {});
      const activeAdmin = getActiveAdmin(store);
      if (!activeAdmin) {
        res.status(400).json({ error: 'Admin account is not configured.' });
        return;
      }

      const currentValid =
        activeAdmin.kind === 'env'
          ? safeEqualText(currentPassword, activeAdmin.password)
          : verifyPassword(currentPassword, activeAdmin.salt, activeAdmin.hash);

      if (!currentValid) {
        res.status(403).json({ error: 'Current Admin password is incorrect.' });
        return;
      }

      // Ensure new Admin User ID does not conflict with an existing Court or General Umpire ID
      if (store.courtUmpires) {
        for (const courtName of Object.keys(store.courtUmpires)) {
          if (store.courtUmpires[courtName].userId.toLowerCase() === newAdminUserId.toLowerCase()) {
            res.status(400).json({
              error: `User ID "${newAdminUserId}" is already used by ${courtName} Umpire.`,
            });
            return;
          }
        }
      }
      const activeGeneralUmpire = getActiveGeneralUmpire(store);
      if (
        activeGeneralUmpire &&
        activeGeneralUmpire.userId.toLowerCase() === newAdminUserId.toLowerCase()
      ) {
        res.status(400).json({
          error: `User ID "${newAdminUserId}" is already used by the General Umpire account.`,
        });
        return;
      }

      const hashed = hashPassword(newAdminPassword);
      const resetAt = Date.now();
      store.admin = {
        userId: newAdminUserId,
        salt: hashed.salt,
        hash: hashed.hash,
        updatedAt: new Date().toISOString(),
        passwordResetAt: resetAt,
        ...(store.admin?.recoveryEmail && store.admin?.recoverySalt && store.admin?.recoveryHash
          ? {
              recoveryEmail: store.admin.recoveryEmail,
              recoverySalt: store.admin.recoverySalt,
              recoveryHash: store.admin.recoveryHash,
            }
          : {}),
      };
      writeJsonFile('auth-store.json', store);

      if (req.authUser?.tokenId) {
        revokedTokenIds.add(req.authUser.tokenId);
      }
      const nextToken = issueToken(newAdminUserId, 'ADMIN', null, resetAt + 1);

      res.json({
        ok: true,
        token: nextToken,
        role: 'ADMIN',
        userId: newAdminUserId,
        assignedCourt: null,
        status: getAuthStatusPayload(),
      });
    }
  );

  // Admin-only: set or update Admin recovery email and recovery security password
  app.post(
    '/api/auth/admin-recovery',
    requireRole(['ADMIN']),
    (req: AuthenticatedRequest, res: Response) => {
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const recoveryEmail = cleanText(req.body?.recoveryEmail, 120).toLowerCase();
      const recoveryPassword =
        typeof req.body?.recoveryPassword === 'string' ? req.body.recoveryPassword : '';

      if (!currentPassword) {
        res.status(400).json({ error: 'Please enter your current Admin password to confirm.' });
        return;
      }
      if (!isValidEmail(recoveryEmail)) {
        res.status(400).json({ error: 'Please enter a valid Admin Recovery Email address.' });
        return;
      }
      if (recoveryPassword.length < 6) {
        res.status(400).json({
          error: 'Recovery Security Password must be at least 6 characters.',
        });
        return;
      }

      const store = readJsonFile<AuthStore>('auth-store.json', {});
      const activeAdmin = getActiveAdmin(store);
      if (!activeAdmin) {
        res.status(400).json({ error: 'Admin account is not configured.' });
        return;
      }

      const currentValid =
        activeAdmin.kind === 'env'
          ? safeEqualText(currentPassword, activeAdmin.password)
          : verifyPassword(currentPassword, activeAdmin.salt, activeAdmin.hash);

      if (!currentValid) {
        res.status(403).json({ error: 'Current Admin password is incorrect.' });
        return;
      }

      const recoveryHashed = hashPassword(recoveryPassword);
      if (activeAdmin.kind === 'env') {
        const adminHashed = hashPassword(activeAdmin.password);
        store.admin = {
          userId: activeAdmin.userId,
          salt: adminHashed.salt,
          hash: adminHashed.hash,
          updatedAt: new Date().toISOString(),
          recoveryEmail,
          recoverySalt: recoveryHashed.salt,
          recoveryHash: recoveryHashed.hash,
        };
      } else if (store.admin) {
        store.admin = {
          ...store.admin,
          recoveryEmail,
          recoverySalt: recoveryHashed.salt,
          recoveryHash: recoveryHashed.hash,
          updatedAt: new Date().toISOString(),
        };
      }
      writeJsonFile('auth-store.json', store);

      res.json({
        ok: true,
        adminRecoveryEmail: recoveryEmail,
        status: getAuthStatusPayload(),
      });
    }
  );

  // Admin Forgot Password: verify Recovery Email + Recovery Security Password, then set new Admin Password
  app.post('/api/auth/admin-forgot-password', (req: Request, res: Response) => {
    const rateKey = `forgot:${getClientIp(req)}`;
    if (isRateLimited(rateKey)) {
      res.status(429).json({
        error: 'Too many recovery attempts. Please wait 15 minutes before trying again.',
      });
      return;
    }

    const recoveryEmail = cleanText(req.body?.recoveryEmail, 120).toLowerCase();
    const recoveryPassword =
      typeof req.body?.recoveryPassword === 'string' ? req.body.recoveryPassword : '';
    const newAdminPassword =
      typeof req.body?.newAdminPassword === 'string' ? req.body.newAdminPassword : '';
    const requestedNewAdminId = cleanText(req.body?.newAdminUserId, 40);

    if (!isValidEmail(recoveryEmail) || !recoveryPassword) {
      res.status(400).json({ error: 'Please enter both your Recovery Email and Recovery Password.' });
      return;
    }
    if (newAdminPassword.length < 6) {
      res.status(400).json({ error: 'New Admin Password must be at least 6 characters.' });
      return;
    }
    if (requestedNewAdminId && requestedNewAdminId.length < 3) {
      res.status(400).json({ error: 'New Admin User ID must be at least 3 characters.' });
      return;
    }

    const store = readJsonFile<AuthStore>('auth-store.json', {});
    const activeAdmin = getActiveAdmin(store);
    const activeRecovery = getActiveAdminRecovery(store);

    if (!activeAdmin) {
      res.status(400).json({ error: 'Admin account is not configured.' });
      return;
    }
    if (!activeRecovery) {
      res.status(400).json({
        error:
          'Admin recovery email & recovery password are not configured yet. Sign in as Admin and set them under IDs & Passwords, or configure ADMIN_RECOVERY_EMAIL and ADMIN_RECOVERY_PASSCODE in Secrets.',
      });
      return;
    }

    const emailMatches = safeEqualText(recoveryEmail, activeRecovery.email);
    const passwordMatches =
      activeRecovery.kind === 'env'
        ? safeEqualText(recoveryPassword, activeRecovery.passcode)
        : verifyPassword(recoveryPassword, activeRecovery.salt, activeRecovery.hash);

    if (!emailMatches || !passwordMatches) {
      recordFailedAuthAttempt(rateKey);
      res.status(403).json({ error: 'Recovery email or recovery password is incorrect.' });
      return;
    }

    const finalAdminUserId = requestedNewAdminId || activeAdmin.userId;

    if (store.courtUmpires) {
      for (const courtName of Object.keys(store.courtUmpires)) {
        if (store.courtUmpires[courtName].userId.toLowerCase() === finalAdminUserId.toLowerCase()) {
          res.status(400).json({
            error: `User ID "${finalAdminUserId}" is already used by ${courtName} Umpire.`,
          });
          return;
        }
      }
    }
    const activeGeneralUmpire = getActiveGeneralUmpire(store);
    if (
      activeGeneralUmpire &&
      activeGeneralUmpire.userId.toLowerCase() === finalAdminUserId.toLowerCase()
    ) {
      res.status(400).json({
        error: `User ID "${finalAdminUserId}" is already used by the General Umpire account.`,
      });
      return;
    }

    const hashed = hashPassword(newAdminPassword);
    const resetAt = Date.now();
    const preservedRecovery =
      activeRecovery.kind === 'store'
        ? {
            recoveryEmail: activeRecovery.email,
            recoverySalt: activeRecovery.salt,
            recoveryHash: activeRecovery.hash,
          }
        : (() => {
            const recHashed = hashPassword(activeRecovery.passcode);
            return {
              recoveryEmail: activeRecovery.email,
              recoverySalt: recHashed.salt,
              recoveryHash: recHashed.hash,
            };
          })();

    store.admin = {
      userId: finalAdminUserId,
      salt: hashed.salt,
      hash: hashed.hash,
      updatedAt: new Date().toISOString(),
      passwordResetAt: resetAt,
      ...preservedRecovery,
    };
    writeJsonFile('auth-store.json', store);

    clearFailedAuthAttempts(rateKey);
    const nextToken = issueToken(finalAdminUserId, 'ADMIN', null, resetAt + 1);

    res.json({
      ok: true,
      token: nextToken,
      role: 'ADMIN',
      userId: finalAdminUserId,
      assignedCourt: null,
      status: getAuthStatusPayload(),
    });
  });

  // Admin-only: change General (all-court) Umpire User ID & Password
  app.post(
    '/api/auth/general-umpire-credentials',
    requireRole(['ADMIN']),
    (req: AuthenticatedRequest, res: Response) => {
      const umpireUserId = cleanText(req.body?.umpireUserId, 40);
      const umpirePassword =
        typeof req.body?.umpirePassword === 'string' ? req.body.umpirePassword : '';

      if (umpireUserId.length < 3) {
        res.status(400).json({ error: 'Umpire User ID must be at least 3 characters.' });
        return;
      }
      if (umpirePassword.length < 6) {
        res.status(400).json({ error: 'Umpire Password must be at least 6 characters.' });
        return;
      }

      const store = readJsonFile<AuthStore>('auth-store.json', {});
      const activeAdmin = getActiveAdmin(store);
      if (activeAdmin && activeAdmin.userId.toLowerCase() === umpireUserId.toLowerCase()) {
        res.status(400).json({ error: 'Umpire User ID must be different from Admin User ID.' });
        return;
      }

      if (store.courtUmpires) {
        for (const courtName of Object.keys(store.courtUmpires)) {
          if (store.courtUmpires[courtName].userId.toLowerCase() === umpireUserId.toLowerCase()) {
            res.status(400).json({
              error: `User ID "${umpireUserId}" is already assigned to ${courtName}.`,
            });
            return;
          }
        }
      }

      const hashed = hashPassword(umpirePassword);
      store.umpire = {
        userId: umpireUserId,
        salt: hashed.salt,
        hash: hashed.hash,
        updatedAt: new Date().toISOString(),
      };
      writeJsonFile('auth-store.json', store);

      res.json({
        ok: true,
        generalUmpireUserId: umpireUserId,
        status: getAuthStatusPayload(),
      });
    }
  );

  // Admin-only: set or update separate Umpire User ID & Password per court (single or batch)
  app.post(
    '/api/auth/umpire-credentials',
    requireRole(['ADMIN']),
    (req: AuthenticatedRequest, res: Response) => {
      const store = readJsonFile<AuthStore>('auth-store.json', {});
      const adminId = (getActiveAdmin(store)?.userId ?? '').toLowerCase();
      const nextMap: Record<string, CourtUmpireCredential> = { ...(store.courtUmpires ?? {}) };

      const entries: Array<{ court: unknown; umpireUserId: unknown; umpirePassword: unknown }> =
        Array.isArray(req.body?.entries)
          ? req.body.entries
          : [
              {
                court: req.body?.court,
                umpireUserId: req.body?.umpireUserId,
                umpirePassword: req.body?.umpirePassword,
              },
            ];

      let updatedCount = 0;

      for (const entry of entries) {
        const court = cleanText(entry.court, 24);
        const umpireUserId = cleanText(entry.umpireUserId, 40);
        const umpirePassword =
          typeof entry.umpirePassword === 'string' ? entry.umpirePassword : '';

        if (!umpireUserId && !umpirePassword) continue;

        if (!ALLOWED_COURTS_SET.has(court)) {
          res.status(400).json({ error: `Invalid court selected: ${court || 'missing'}.` });
          return;
        }
        if (umpireUserId.length < 3) {
          res.status(400).json({ error: `${court}: User ID must be at least 3 characters.` });
          return;
        }
        if (umpirePassword.length < 6) {
          res.status(400).json({ error: `${court}: Password must be at least 6 characters.` });
          return;
        }
        if (adminId && umpireUserId.toLowerCase() === adminId) {
          res.status(400).json({
            error: `${court}: Umpire User ID must be different from Admin User ID.`,
          });
          return;
        }

        // Check duplicate against other courts
        for (const existingCourt of Object.keys(nextMap)) {
          if (
            existingCourt !== court &&
            nextMap[existingCourt].userId.toLowerCase() === umpireUserId.toLowerCase()
          ) {
            res.status(400).json({
              error: `User ID "${umpireUserId}" is already assigned to ${existingCourt}. Each court must have a separate User ID.`,
            });
            return;
          }
        }

        const hashed = hashPassword(umpirePassword);
        nextMap[court] = {
          court,
          userId: umpireUserId,
          salt: hashed.salt,
          hash: hashed.hash,
          updatedAt: new Date().toISOString(),
        };
        updatedCount += 1;
      }

      if (updatedCount === 0) {
        res.status(400).json({ error: 'Enter a User ID and password for at least one court.' });
        return;
      }

      store.courtUmpires = nextMap;
      writeJsonFile('auth-store.json', store);

      res.json({
        ok: true,
        updatedCount,
        courtUmpires: summarizeCourtUmpires(store),
        status: getAuthStatusPayload(),
      });
    }
  );

  // Admin-only: remove a court's umpire credentials
  app.delete(
    '/api/auth/umpire-credentials/:court',
    requireRole(['ADMIN']),
    (req: AuthenticatedRequest, res: Response) => {
      const court = cleanText(decodeURIComponent(req.params.court ?? ''), 24);
      const store = readJsonFile<AuthStore>('auth-store.json', {});
      if (store.courtUmpires && store.courtUmpires[court]) {
        delete store.courtUmpires[court];
        writeJsonFile('auth-store.json', store);
      }
      res.json({
        ok: true,
        courtUmpires: summarizeCourtUmpires(store),
        status: getAuthStatusPayload(),
      });
    }
  );

  // Public Tournament-Only Player Registration submission
  app.post('/api/registrations', (req: Request, res: Response) => {
    const tournamentId = cleanText(req.body?.tournamentId, 80);
    const tournamentName = cleanText(req.body?.tournamentName, 120);
    const playerName = cleanText(req.body?.playerName, 80);
    const partnerName = cleanText(req.body?.partnerName, 80);
    const discipline = cleanText(req.body?.discipline, 40);
    const category = cleanText(req.body?.category, 40);
    const cityState = cleanText(req.body?.cityState, 80);
    const contact = cleanText(req.body?.contact, 30);
    const skillLevel = cleanText(req.body?.skillLevel, 30);
    const notes = cleanText(req.body?.notes, 200);
    const paymentRef = cleanText(req.body?.paymentRef, 40);
    const rawEntryFee = Number(req.body?.entryFeeInr);

    if (tournamentId.length < 2 || tournamentName.length < 2) {
      res.status(400).json({ error: 'Please select a tournament to register for.' });
      return;
    }
    if (playerName.length < 2) {
      res.status(400).json({ error: 'Please enter the player full name.' });
      return;
    }
    if (!ALLOWED_DISCIPLINES.has(discipline)) {
      res.status(400).json({ error: 'Please select a valid discipline.' });
      return;
    }
    if (
      (discipline === "Men's Doubles" ||
        discipline === "Women's Doubles" ||
        discipline === 'Mixed Doubles') &&
      partnerName.length < 2
    ) {
      res.status(400).json({ error: 'Please enter the partner name for doubles or mixed doubles.' });
      return;
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    if (cityState.length < 2) {
      res.status(400).json({ error: 'Please enter your city and state.' });
      return;
    }
    if (contact.length < 6) {
      res.status(400).json({ error: 'Please enter a valid phone number or email.' });
      return;
    }
    if (!ALLOWED_SKILLS.has(skillLevel)) {
      res.status(400).json({ error: 'Please select a valid skill level.' });
      return;
    }
    if (!Number.isFinite(rawEntryFee) || rawEntryFee < 100 || rawEntryFee > 50000) {
      res.status(400).json({ error: 'Invalid tournament entry fee amount.' });
      return;
    }
    if (paymentRef.length < 6) {
      res.status(400).json({
        error: 'Please complete the UPI QR payment and enter a valid Transaction / UTR Reference.',
      });
      return;
    }

    const list = readJsonFile<RegistrationRecord[]>('registrations.json', []);
    const code = `REG-${Math.floor(1000 + Math.random() * 9000)}`;
    const record: RegistrationRecord = {
      id: `reg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      code,
      tournamentId,
      tournamentName,
      playerName,
      partnerName: partnerName || undefined,
      discipline,
      category,
      cityState,
      contact,
      skillLevel,
      notes: notes || undefined,
      status: 'PENDING',
      entryFeeInr: Math.round(rawEntryFee),
      paymentRef,
      paymentStatus: 'PAID_UPI_QR',
      createdAt: new Date().toISOString(),
    };

    const updated = [record, ...list].slice(0, 200);
    writeJsonFile('registrations.json', updated);

    res.status(201).json({
      registration: {
        id: record.id,
        code: record.code,
        tournamentId: record.tournamentId,
        tournamentName: record.tournamentName,
        playerName: record.playerName,
        partnerName: record.partnerName,
        discipline: record.discipline,
        category: record.category,
        cityState: record.cityState,
        skillLevel: record.skillLevel,
        status: record.status,
        entryFeeInr: record.entryFeeInr,
        paymentRef: record.paymentRef,
        paymentStatus: record.paymentStatus,
        createdAt: record.createdAt,
      },
    });
  });

  // Admin-only: view all registered players
  app.get(
    '/api/registrations',
    requireRole(['ADMIN']),
    (_req: AuthenticatedRequest, res: Response) => {
      const registrations = readJsonFile<RegistrationRecord[]>('registrations.json', []);
      res.json({ registrations });
    }
  );

  // Admin-only: update registration status
  app.patch(
    '/api/registrations/:id',
    requireRole(['ADMIN']),
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = cleanText(req.params.id, 64);
      const status = req.body?.status;
      if (status !== 'PENDING' && status !== 'APPROVED' && status !== 'SCHEDULED') {
        res.status(400).json({ error: 'Invalid registration status.' });
        return;
      }

      const list = readJsonFile<RegistrationRecord[]>('registrations.json', []);
      let found = false;
      const updated = list.map((r) => {
        if (r.id === targetId) {
          found = true;
          return { ...r, status };
        }
        return r;
      });

      if (!found) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }

      writeJsonFile('registrations.json', updated);
      res.json({ ok: true, registrations: updated });
    }
  );

  // Admin-only: delete registration
  app.delete(
    '/api/registrations/:id',
    requireRole(['ADMIN']),
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = cleanText(req.params.id, 64);
      const list = readJsonFile<RegistrationRecord[]>('registrations.json', []);
      const filtered = list.filter((r) => r.id !== targetId);
      writeJsonFile('registrations.json', filtered);
      res.json({ ok: true, registrations: filtered });
    }
  );

  // Admin-only: authorize creating a match for any/all players
  app.post('/api/matches', requireRole(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
    const sideAName = cleanText(req.body?.sideA?.name, 100);
    const sideBName = cleanText(req.body?.sideB?.name, 100);
    const discipline = cleanText(req.body?.discipline, 40);

    if (!sideAName || !sideBName || !ALLOWED_DISCIPLINES.has(discipline)) {
      res.status(400).json({ error: 'Invalid match details provided.' });
      return;
    }

    res.status(201).json({
      ok: true,
      authorizedBy: req.authUser!.userId,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShuttleLine server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
