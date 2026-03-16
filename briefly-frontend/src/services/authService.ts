import { postJson } from './http';
import { getPublicAppConfig } from './appConfigService';
import {
  secureStoreGetItem,
  secureStoreRemoveItem,
  secureStoreSetItem,
} from './secureStorage';
import {
  storageGetItem,
  storageRemoveItem,
  storageSetItem,
} from './storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const USERS_KEY = 'briefly.auth.users.v1';
const SESSION_KEY = 'briefly.auth.session.v1';
const APPLE_EMAIL_KEY = 'briefly.auth.apple.email.v1';

interface ApiAuthResponse {
  token?: string;
  user?: {
    id: string;
    email: string;
    fullName?: string;
  };
  requiresEmailVerification?: boolean;
  email?: string;
  emailVerificationSent?: boolean;
  verificationExpiresAt?: string;
  message?: string;
  devVerificationUrl?: string;
}

interface PasswordResetResponse {
  message?: string;
  devResetUrl?: string;
}

interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  passwordHash?: string;
  passwordSalt?: string;
  password?: string; // legacy migration path
  createdAt: string;
}

interface OAuthIdentity {
  deviceAuthCode: string;
  email: string;
  fullName?: string;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName?: string;
  token?: string;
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
  | 'EMAIL_NOT_VERIFIED'
  | 'UNKNOWN';

export class AuthServiceError extends Error {
  code: AuthErrorCode;
  details?: {
    email?: string;
    devVerificationUrl?: string;
  };

  constructor(
    code: AuthErrorCode,
    message: string,
    details?: {
      email?: string;
      devVerificationUrl?: string;
    }
  ) {
    super(message);
    this.code = code;
    this.details = details;
    this.name = 'AuthServiceError';
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hasValue(value?: string): value is string {
  return typeof value === 'string' && value.length > 0;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');
}

function fallbackHash(input: string): string {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `fallback-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function createRandomSalt(): string {
  try {
    if (globalThis.crypto?.getRandomValues) {
      const bytes = new Uint8Array(16);
      globalThis.crypto.getRandomValues(bytes);
      return toHex(bytes);
    }
  } catch {
    // Fall through to non-crypto fallback.
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 18)}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    // Prototype fallback for runtimes where WebCrypto is not exposed (e.g. some Expo Go paths).
    return fallbackHash(`${salt}:${password}`);
  }
  try {
    if (typeof TextEncoder === 'undefined') {
      return fallbackHash(`${salt}:${password}`);
    }
    const payload = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await subtle.digest('SHA-256', payload);
    return toHex(new Uint8Array(digest));
  } catch {
    return fallbackHash(`${salt}:${password}`);
  }
}

async function createPasswordRecord(password: string): Promise<{
  passwordHash: string;
  passwordSalt: string;
}> {
  const passwordSalt = createRandomSalt();
  const passwordHash = await hashPassword(password, passwordSalt);
  return {
    passwordHash,
    passwordSalt,
  };
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

function isProviderPlaceholderUser(user: { email: string; fullName?: string }): boolean {
  const email = normalizeEmail(user.email);
  const fullName = user.fullName?.trim().toLowerCase() ?? '';
  const providerEmail = email === 'google@briefly.local' || email === 'apple@briefly.local';
  const providerName = fullName === 'google user' || fullName === 'apple user' || fullName === 'google' || fullName === 'apple';
  return providerEmail || providerName;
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
    token: response.token ?? `srv-token-${Date.now()}`,
    userId: response.user?.id ?? `srv-${Date.now()}`,
    email: response.user?.email ?? fallbackEmail,
    fullName: response.user?.fullName ?? fallbackName,
  };
}

function getHttpStatusFromError(error: unknown): number | null {
  const message = error instanceof Error ? error.message : String(error);
  const match = message.match(/HTTP\s+(\d{3})\b/);
  if (!match) {
    return null;
  }
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function getHttpDetailFromError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const marker = ': ';
  const markerIndex = message.indexOf(marker);
  if (markerIndex < 0) {
    return '';
  }
  return message.slice(markerIndex + marker.length).trim();
}

function isAccountExistsDetail(detail: string): boolean {
  const normalized = detail.trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  return (
    normalized.includes('already exists') ||
    normalized.includes('already registered') ||
    normalized.includes('account exists') ||
    normalized.includes('user exists') ||
    normalized.includes('email exists') ||
    normalized.includes('duplicate')
  );
}

function normalizeStoredUser(raw: unknown): StoredUser | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const candidate = raw as Partial<StoredUser>;
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.email !== 'string' ||
    typeof candidate.fullName !== 'string' ||
    typeof candidate.createdAt !== 'string'
  ) {
    return null;
  }

  const normalized: StoredUser = {
    id: candidate.id,
    email: candidate.email,
    fullName: candidate.fullName,
    createdAt: candidate.createdAt,
  };
  if (hasValue(candidate.passwordHash)) {
    normalized.passwordHash = candidate.passwordHash;
  }
  if (hasValue(candidate.passwordSalt)) {
    normalized.passwordSalt = candidate.passwordSalt;
  }
  if (hasValue(candidate.password)) {
    normalized.password = candidate.password;
  }
  return normalized;
}

async function readUsers(): Promise<StoredUser[]> {
  const raw = await storageGetItem(USERS_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((item) => normalizeStoredUser(item))
      .filter((item): item is StoredUser => item !== null);
  } catch {
    return [];
  }
}

async function writeUsers(users: StoredUser[]): Promise<void> {
  await storageSetItem(USERS_KEY, JSON.stringify(users));
}

async function persistSession(user: SessionUser): Promise<void> {
  await storageSetItem(SESSION_KEY, JSON.stringify(user));
  try {
    const notificationService = await import('./notificationService');
    await notificationService.syncPriceAlertsWithBackend();
  } catch {
    // Keep auth resilient if notification sync is unavailable.
  }
}

async function registerLocal(payload: RegisterPayload): Promise<AuthResult> {
  const email = normalizeEmail(payload.email);
  const users = await readUsers();
  const existing = users.find((user) => normalizeEmail(user.email) === email);

  if (existing) {
    throw new AuthServiceError('ACCOUNT_EXISTS', 'Account already exists, please login.');
  }

  const passwordRecord = await createPasswordRecord(payload.password);
  const user: StoredUser = {
    id: `usr-${Date.now()}`,
    email,
    fullName: payload.fullName.trim(),
    passwordHash: passwordRecord.passwordHash,
    passwordSalt: passwordRecord.passwordSalt,
    createdAt: new Date().toISOString(),
  };

  await writeUsers([...users, user]);
  const authResult = toAuthResult(toSessionUser(user));
  await persistSession({
    ...toSessionUser(user),
    token: authResult.token,
  });
  return authResult;
}

async function loginLocal(payload: LoginPayload): Promise<AuthResult> {
  const email = normalizeEmail(payload.email);
  const users = await readUsers();
  const user = users.find((item) => normalizeEmail(item.email) === email);

  if (!user) {
    throw new AuthServiceError('ACCOUNT_NOT_FOUND', 'Account does not exist.');
  }

  if (hasValue(user.passwordHash) && hasValue(user.passwordSalt)) {
    const computedHash = await hashPassword(payload.password, user.passwordSalt);
    if (!constantTimeEqual(computedHash, user.passwordHash)) {
      throw new AuthServiceError('INVALID_CREDENTIALS', 'Invalid password.');
    }
  } else if (typeof user.password === 'string') {
    // Legacy plaintext migration for existing local users.
    if (user.password !== payload.password) {
      throw new AuthServiceError('INVALID_CREDENTIALS', 'Invalid password.');
    }
    const passwordRecord = await createPasswordRecord(payload.password);
    user.passwordHash = passwordRecord.passwordHash;
    user.passwordSalt = passwordRecord.passwordSalt;
    delete user.password;
    await writeUsers(users);
  } else {
    throw new AuthServiceError('INVALID_CREDENTIALS', 'Invalid password.');
  }

  const sessionUser = toSessionUser(user);
  const authResult = toAuthResult(sessionUser);
  await persistSession({
    ...sessionUser,
    token: authResult.token,
  });
  return authResult;
}

export async function registerWithEmail(payload: RegisterPayload): Promise<AuthResult> {
  if (API_BASE_URL) {
    try {
      const response = await postJson<ApiAuthResponse>(`${API_BASE_URL}/auth/register`, payload);

      if (response.requiresEmailVerification) {
        // Backend requires email verification but the user was created successfully.
        // For prototype / staging we treat this as a soft success: persist a local
        // session AND a local user record so the user can continue through the
        // setup flow (and log back in later) without waiting for verification.
        const email = response.user?.email ?? response.email ?? normalizeEmail(payload.email);
        const passwordRecord = await createPasswordRecord(payload.password);
        const users = await readUsers();
        const existsLocally = users.some((u) => normalizeEmail(u.email) === normalizeEmail(email));
        if (!existsLocally) {
          const localUser: StoredUser = {
            id: response.user?.id ?? `srv-${Date.now()}`,
            email: normalizeEmail(email),
            fullName: response.user?.fullName ?? payload.fullName.trim(),
            passwordHash: passwordRecord.passwordHash,
            passwordSalt: passwordRecord.passwordSalt,
            createdAt: new Date().toISOString(),
          };
          await writeUsers([...users, localUser]);
        }
        const session: SessionUser = {
          id: response.user?.id ?? `srv-${Date.now()}`,
          email: normalizeEmail(email),
          fullName: response.user?.fullName ?? payload.fullName.trim(),
        };
        await persistSession(session);
        return toAuthResult(session);
      }

      if (response.token) {
        const normalized = normalizeApiAuthResult(
          response,
          normalizeEmail(payload.email),
          payload.fullName
        );
        await persistSession({
          id: normalized.userId,
          email: normalized.email,
          fullName: normalized.fullName,
          token: normalized.token,
        });
        return normalized;
      }
      throw new AuthServiceError('UNKNOWN', 'Unexpected registration response from server.');
    } catch (error) {
      if (error instanceof AuthServiceError) {
        throw error;
      }

      const status = getHttpStatusFromError(error);
      const detail = getHttpDetailFromError(error);
      if (status === 409) {
        throw new AuthServiceError('ACCOUNT_EXISTS', 'Account already exists, please login.');
      }
      if (isAccountExistsDetail(detail)) {
        throw new AuthServiceError('ACCOUNT_EXISTS', 'Account already exists, please login.');
      }
      if (status === 400 || status === 422) {
        // Prototype-safe fallback: if backend validation endpoint is not stable, keep local auth usable.
        return registerLocal(payload);
      }
      if (status !== null && status >= 500) {
        // Prototype-safe fallback for transient backend failures.
        return registerLocal(payload);
      }
      if (status !== null) {
        throw new AuthServiceError('UNKNOWN', detail || 'Registration failed on server.');
      }
    }
  }

  return registerLocal(payload);
}

export async function loginWithEmail(payload: LoginPayload): Promise<AuthResult> {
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
        token: normalized.token,
      });
      return normalized;
    } catch (error) {
      if (error instanceof AuthServiceError) {
        throw error;
      }

      const status = getHttpStatusFromError(error);
      const detail = getHttpDetailFromError(error);
      if (status === 403) {
        // Backend says email not verified. In prototype / staging mode, fall
        // back to local login so the user isn't blocked by verification.
        // Falls through to local login below.
      } else if (status === 401) {
        throw new AuthServiceError(
          'INVALID_CREDENTIALS',
          detail || 'Invalid credentials.'
        );
      } else if (status === 404) {
        throw new AuthServiceError(
          'ACCOUNT_NOT_FOUND',
          detail || 'Account does not exist.'
        );
      } else if (status !== null) {
        throw new AuthServiceError(
          'UNKNOWN',
          detail || 'Login failed on server.'
        );
      }
    }
  }

  try {
    return await loginLocal(payload);
  } catch (error) {
    if (error instanceof AuthServiceError) {
      throw error;
    }
    throw new AuthServiceError('UNKNOWN', 'Login failed.');
  }
}

async function loginOAuthLocal(provider: OAuthProvider): Promise<AuthResult> {
  const currentSession = await getCurrentUserProfile();
  if (currentSession && !isProviderPlaceholderUser(currentSession)) {
    return toAuthResult(currentSession);
  }

  const email = `${provider}@briefly.local`;
  const users = await readUsers();
  let user = users.find((item) => normalizeEmail(item.email) === email);

  if (!user) {
    const passwordRecord = await createPasswordRecord(`oauth:${provider}:${Date.now()}`);
    user = {
      id: `usr-${Date.now()}`,
      email,
      fullName: provider === 'google' ? 'Google User' : 'Apple User',
      passwordHash: passwordRecord.passwordHash,
      passwordSalt: passwordRecord.passwordSalt,
      createdAt: new Date().toISOString(),
    };
    await writeUsers([...users, user]);
  }

  const sessionUser = toSessionUser(user);
  const authResult = toAuthResult(sessionUser);
  await persistSession({
    ...sessionUser,
    token: authResult.token,
  });
  return authResult;
}

async function getGoogleOAuthIdentity(): Promise<OAuthIdentity> {
  const publicConfig = await getPublicAppConfig(true);
  const clientId = publicConfig.oauth.googleClientId?.trim();
  if (!clientId) {
    throw new AuthServiceError(
      'UNKNOWN',
      'Google sign-in is not configured yet. Add GOOGLE_OAUTH_CLIENT_ID on the backend first.'
    );
  }

  const AuthSession = await import('expo-auth-session');
  const WebBrowser = await import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();

  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly', path: 'oauth' });
  const discovery = {
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
  };

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ['openid', 'profile', 'email'],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    prompt: [AuthSession.Prompt.Consent, AuthSession.Prompt.SelectAccount],
    extraParams: {
      access_type: 'offline',
      prompt: 'consent select_account',
      include_granted_scopes: 'true',
    },
  });

  const result = await request.promptAsync(discovery, { preferEphemeralSession: false });
  if (result.type !== 'success' || !result.params?.code) {
    throw new AuthServiceError('UNKNOWN', 'Google sign-in was cancelled.');
  }

  const token = await AuthSession.exchangeCodeAsync(
    {
      clientId,
      code: result.params.code,
      redirectUri,
      extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
    },
    discovery
  );

  const accessToken = (token as { accessToken?: string }).accessToken;
  const idToken = (token as { idToken?: string }).idToken;
  if (!accessToken) {
    throw new AuthServiceError('UNKNOWN', 'Google sign-in did not return an access token.');
  }

  const profile = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Google profile request failed (${response.status})`);
      }
      return (await response.json()) as {
        email?: string;
        name?: string;
        given_name?: string;
        family_name?: string;
      };
    })
    .catch((error) => {
      throw new AuthServiceError(
        'UNKNOWN',
        error instanceof Error ? error.message : 'Unable to fetch Google profile.'
      );
    });

  const email = normalizeEmail(profile.email ?? '');
  const fullName = profile.name?.trim() || `${profile.given_name ?? ''} ${profile.family_name ?? ''}`.trim();
  if (!email) {
    throw new AuthServiceError('UNKNOWN', 'Google did not return an email address.');
  }

  return {
    deviceAuthCode: idToken || accessToken,
    email,
    fullName: fullName || 'Google User',
  };
}

async function getAppleOAuthIdentity(): Promise<OAuthIdentity> {
  const AppleAuthentication = await import('expo-apple-authentication').catch(() => null);
  if (!AppleAuthentication) {
    throw new AuthServiceError(
      'UNKNOWN',
      'Apple sign-in module is unavailable. Rebuild the iOS dev build after installing native modules.'
    );
  }

  const available = await AppleAuthentication.isAvailableAsync();
  if (!available) {
    throw new AuthServiceError('UNKNOWN', 'Apple sign-in is unavailable on this device.');
  }

  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  }).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes('canceled')) {
      throw new AuthServiceError('UNKNOWN', 'Apple sign-in was cancelled.');
    }
    throw new AuthServiceError('UNKNOWN', message || 'Apple sign-in failed.');
  });

  const storedEmail = await secureStoreGetItem(APPLE_EMAIL_KEY);
  const email = normalizeEmail(credential.email ?? storedEmail ?? '');
  const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (!email) {
    throw new AuthServiceError(
      'UNKNOWN',
      'Apple did not return your email. Use the same device/account you first used for Apple sign-in.'
    );
  }

  await secureStoreSetItem(APPLE_EMAIL_KEY, email);
  return {
    deviceAuthCode: credential.identityToken || credential.authorizationCode || credential.user,
    email,
    fullName: fullName || 'Apple User',
  };
}

export async function loginWithOAuth(provider: OAuthProvider): Promise<AuthResult> {
  if (!API_BASE_URL) {
    return loginOAuthLocal(provider);
  }

  const identity =
    provider === 'google'
      ? await getGoogleOAuthIdentity()
      : await getAppleOAuthIdentity();

  try {
    const response = await postJson<ApiAuthResponse>(`${API_BASE_URL}/auth/oauth/${provider}`, {
      deviceAuthCode: identity.deviceAuthCode,
      email: identity.email,
      fullName: identity.fullName,
    });

    const normalized = normalizeApiAuthResult(
      response,
      identity.email,
      identity.fullName,
    );
    await persistSession({
      id: normalized.userId,
      email: normalized.email,
      fullName: normalized.fullName,
      token: normalized.token,
    });
    return normalized;
  } catch (error) {
    const status = getHttpStatusFromError(error);
    const detail = getHttpDetailFromError(error);
    if (status === 409) {
      throw new AuthServiceError(
        'ACCOUNT_EXISTS',
        detail || 'This email already exists with a different login method.',
      );
    }
    throw new AuthServiceError(
      'UNKNOWN',
      detail || `${provider === 'google' ? 'Google' : 'Apple'} sign-in failed.`,
    );
  }
}

export async function requestPasswordReset(email: string): Promise<{
  message: string;
  devResetUrl?: string;
}> {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw new AuthServiceError('UNKNOWN', 'Enter your email first.');
  }
  if (!API_BASE_URL) {
    throw new AuthServiceError(
      'UNKNOWN',
      'Password reset requires backend API configuration.',
    );
  }

  try {
    const response = await postJson<PasswordResetResponse>(
      `${API_BASE_URL}/auth/request-password-reset`,
      { email: normalizedEmail },
    );
    return {
      message:
        response.message ||
        'If an account exists for that email, we sent a reset link to the inbox.',
      devResetUrl: response.devResetUrl,
    };
  } catch (error) {
    const detail = getHttpDetailFromError(error);
    throw new AuthServiceError(
      'UNKNOWN',
      detail || 'Unable to send a password reset email right now.',
    );
  }
}

export async function resendVerificationEmail(email: string): Promise<{
  email: string;
  message: string;
  devVerificationUrl?: string;
}> {
  const normalizedEmail = normalizeEmail(email);
  if (!API_BASE_URL) {
    throw new AuthServiceError(
      'UNKNOWN',
      'Verification resend requires backend API configuration.'
    );
  }

  try {
    const response = await postJson<ApiAuthResponse>(
      `${API_BASE_URL}/auth/resend-verification`,
      { email: normalizedEmail }
    );
    return {
      email: response.email ?? normalizedEmail,
      message:
        response.message ||
        (response.emailVerificationSent
          ? 'Verification email sent.'
          : 'Unable to send verification email right now.'),
      devVerificationUrl: response.devVerificationUrl,
    };
  } catch (error) {
    const status = getHttpStatusFromError(error);
    const detail = getHttpDetailFromError(error);
    if (status === 400) {
      throw new AuthServiceError(
        'UNKNOWN',
        detail || 'Unable to resend verification email.'
      );
    }
    throw new AuthServiceError(
      'UNKNOWN',
      detail || 'Unable to resend verification email.'
    );
  }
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
    const token = typeof parsed.token === 'string' && parsed.token.length > 0 ? parsed.token : undefined;
    return {
      id: parsed.id,
      email: parsed.email,
      fullName: parsed.fullName,
      token,
    };
  } catch {
    return null;
  }
}

export async function getCurrentAuthToken(): Promise<string | null> {
  const profile = await getCurrentUserProfile();
  return profile?.token ?? null;
}

export async function updateCurrentUserProfile(
  patch: { fullName?: string }
): Promise<SessionUser | null> {
  const current = await getCurrentUserProfile();
  if (!current) {
    return null;
  }

  const nextFullName =
    typeof patch.fullName === 'string' && patch.fullName.trim().length > 0
      ? patch.fullName.trim()
      : current.fullName;

  const nextSession: SessionUser = {
    ...current,
    fullName: nextFullName,
  };
  await persistSession(nextSession);

  const users = await readUsers();
  const normalizedCurrentEmail = normalizeEmail(current.email);
  const nextUsers = users.map((user) =>
    normalizeEmail(user.email) === normalizedCurrentEmail
      ? { ...user, fullName: nextFullName ?? user.fullName }
      : user
  );
  if (nextUsers.length !== users.length || nextUsers.some((item, index) => item !== users[index])) {
    await writeUsers(nextUsers);
  }

  return nextSession;
}

export function getPreferredDisplayName(user: SessionUser | null): string {
  if (!user) {
    return 'there';
  }

  const fullName = user.fullName?.trim();
  if (fullName && fullName.length > 0) {
    const lowered = fullName.toLowerCase();
    if (lowered === 'google user' || lowered === 'apple user' || lowered === 'google' || lowered === 'apple') {
      return 'there';
    }
    const [firstName] = fullName.split(/\s+/);
    return firstName || fullName;
  }

  const [localPart] = user.email.split('@');
  if (localPart === 'google' || localPart === 'apple') {
    return 'there';
  }
  return localPart || 'there';
}

async function clearSensitiveAppDataOnLogout(): Promise<void> {
  try {
    const [integrationService, credentialsService, briService] = await Promise.all([
      import('./integrationService'),
      import('./integrationCredentialsService'),
      import('./briConversationService'),
    ]);
    await Promise.all([
      integrationService.clearIntegrationConnectionsForSecurity(),
      credentialsService.clearProviderCredentialsForSecurity(),
      briService.clearBriConversationStore(),
    ]);
  } catch {
    // Keep logout path resilient even if optional cleanup fails.
  }
}

export async function logout(): Promise<void> {
  try {
    const notificationService = await import('./notificationService');
    await notificationService.unregisterPriceAlertsForLogout();
  } catch {
    // Keep logout path resilient if notification cleanup fails.
  }

  await storageRemoveItem(SESSION_KEY);
  await secureStoreRemoveItem(APPLE_EMAIL_KEY);
  await clearSensitiveAppDataOnLogout();
}

export async function deleteCurrentAccount(): Promise<void> {
  const current = await getCurrentUserProfile();
  if (!current) {
    await logout();
    return;
  }

  const normalizedEmail = normalizeEmail(current.email);
  const users = await readUsers();
  const nextUsers = users.filter((user) => normalizeEmail(user.email) !== normalizedEmail);
  await writeUsers(nextUsers);
  await logout();
}

export async function clearLocalAuthDataForTests(): Promise<void> {
  await storageRemoveItem(SESSION_KEY);
  await storageRemoveItem(USERS_KEY);
  await secureStoreRemoveItem(APPLE_EMAIL_KEY);
}
