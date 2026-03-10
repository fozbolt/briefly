import { postJson } from './http';
import {
  storageGetItem,
  storageRemoveItem,
  storageSetItem,
} from './storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const USERS_KEY = 'briefly.auth.users.v1';
const SESSION_KEY = 'briefly.auth.session.v1';

interface ApiAuthResponse {
  token: string;
  user?: {
    id: string;
    email: string;
    fullName?: string;
  };
}

interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  password: string;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName?: string;
}

export interface AuthResult {
  token: string;
  userId: string;
  email: string;
  fullName?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type OAuthProvider = 'google' | 'apple';

export type AuthErrorCode =
  | 'ACCOUNT_EXISTS'
  | 'ACCOUNT_NOT_FOUND'
  | 'INVALID_CREDENTIALS'
  | 'UNKNOWN';

export class AuthServiceError extends Error {
  code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'AuthServiceError';
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toAuthResult(user: SessionUser): AuthResult {
  return {
    token: `local-token-${user.id}-${Date.now()}`,
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
  };
}

function toSessionUser(user: StoredUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
  };
}

function normalizeApiAuthResult(
  response: ApiAuthResponse,
  fallbackEmail: string,
  fallbackName?: string
): AuthResult {
  return {
    token: response.token,
    userId: response.user?.id ?? `srv-${Date.now()}`,
    email: response.user?.email ?? fallbackEmail,
    fullName: response.user?.fullName ?? fallbackName,
  };
}

async function readUsers(): Promise<StoredUser[]> {
  const raw = await storageGetItem(USERS_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as StoredUser[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeUsers(users: StoredUser[]): Promise<void> {
  await storageSetItem(USERS_KEY, JSON.stringify(users));
}

async function persistSession(user: SessionUser): Promise<void> {
  await storageSetItem(SESSION_KEY, JSON.stringify(user));
}

async function registerLocal(payload: RegisterPayload): Promise<AuthResult> {
  const email = normalizeEmail(payload.email);
  const users = await readUsers();
  const existing = users.find((user) => normalizeEmail(user.email) === email);

  if (existing) {
    throw new AuthServiceError('ACCOUNT_EXISTS', 'Account already exists, please login.');
  }

  const user: StoredUser = {
    id: `usr-${Date.now()}`,
    email,
    fullName: payload.fullName.trim(),
    password: payload.password,
    createdAt: new Date().toISOString(),
  };

  await writeUsers([...users, user]);
  await persistSession(toSessionUser(user));
  return toAuthResult(toSessionUser(user));
}

async function loginLocal(payload: LoginPayload): Promise<AuthResult> {
  const email = normalizeEmail(payload.email);
  const users = await readUsers();
  const user = users.find((item) => normalizeEmail(item.email) === email);

  if (!user) {
    throw new AuthServiceError('ACCOUNT_NOT_FOUND', 'Account does not exist.');
  }

  if (user.password !== payload.password) {
    throw new AuthServiceError('INVALID_CREDENTIALS', 'Invalid password.');
  }

  const sessionUser = toSessionUser(user);
  await persistSession(sessionUser);
  return toAuthResult(sessionUser);
}

export async function registerWithEmail(payload: RegisterPayload): Promise<AuthResult> {
  const localResult = await registerLocal(payload);

  if (API_BASE_URL) {
    try {
      await postJson<ApiAuthResponse>(`${API_BASE_URL}/auth/register`, payload);
    } catch {
      // Keep local account functional even if backend is unavailable.
    }
  }

  return localResult;
}

export async function loginWithEmail(payload: LoginPayload): Promise<AuthResult> {
  try {
    return await loginLocal(payload);
  } catch (error) {
    if (API_BASE_URL) {
      try {
        const response = await postJson<ApiAuthResponse>(
          `${API_BASE_URL}/auth/login`,
          payload
        );
        const normalized = normalizeApiAuthResult(
          response,
          normalizeEmail(payload.email)
        );
        await persistSession({
          id: normalized.userId,
          email: normalized.email,
          fullName: normalized.fullName,
        });
        return normalized;
      } catch {
        // Continue to throw local error below.
      }
    }

    if (error instanceof AuthServiceError) {
      throw error;
    }
    throw new AuthServiceError('UNKNOWN', 'Login failed.');
  }
}

async function loginOAuthLocal(provider: OAuthProvider): Promise<AuthResult> {
  const email = `${provider}@briefly.local`;
  const users = await readUsers();
  let user = users.find((item) => normalizeEmail(item.email) === email);

  if (!user) {
    user = {
      id: `usr-${Date.now()}`,
      email,
      fullName: provider === 'google' ? 'Google User' : 'Apple User',
      password: '',
      createdAt: new Date().toISOString(),
    };
    await writeUsers([...users, user]);
  }

  const sessionUser = toSessionUser(user);
  await persistSession(sessionUser);
  return toAuthResult(sessionUser);
}

export async function loginWithOAuth(provider: OAuthProvider): Promise<AuthResult> {
  const localResult = await loginOAuthLocal(provider);

  if (API_BASE_URL) {
    try {
      await postJson<ApiAuthResponse>(
        `${API_BASE_URL}/auth/oauth/${provider}`,
        {
          deviceAuthCode: `device-${provider}-${Date.now()}`,
        }
      );
    } catch {
      // Keep local session if backend OAuth is not available.
    }
  }

  return localResult;
}

export async function getCurrentUserProfile(): Promise<SessionUser | null> {
  const raw = await storageGetItem(SESSION_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed?.id || !parsed?.email) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getPreferredDisplayName(user: SessionUser | null): string {
  if (!user) {
    return 'there';
  }

  const fullName = user.fullName?.trim();
  if (fullName && fullName.length > 0) {
    const [firstName] = fullName.split(/\s+/);
    return firstName || fullName;
  }

  const [localPart] = user.email.split('@');
  return localPart || 'there';
}

export async function logout(): Promise<void> {
  await storageRemoveItem(SESSION_KEY);
}

export async function clearLocalAuthDataForTests(): Promise<void> {
  await storageRemoveItem(SESSION_KEY);
  await storageRemoveItem(USERS_KEY);
}

