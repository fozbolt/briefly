import type { Email, UnreadMessage } from '../types';
import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const INTEGRATIONS_KEY = 'briefly.integrations.v1';

export type IntegrationProvider = 'gmail' | 'outlook' | 'slack' | 'messenger';

export interface IntegrationConnection {
  provider: IntegrationProvider;
  connected: boolean;
  connectedAt?: string;
  accountLabel?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  metadata?: Record<string, string>;
}

type IntegrationState = Record<IntegrationProvider, IntegrationConnection>;

interface GmailListResponse {
  messages?: Array<{ id?: string }>;
}

interface GmailMessageResponse {
  id?: string;
  snippet?: string;
  payload?: {
    headers?: Array<{ name?: string; value?: string }>;
  };
}

interface OutlookMessagesResponse {
  value?: Array<{
    id?: string;
    subject?: string;
    bodyPreview?: string;
    receivedDateTime?: string;
    from?: {
      emailAddress?: {
        name?: string;
        address?: string;
      };
    };
  }>;
}

interface SlackConversationsResponse {
  ok?: boolean;
  channels?: Array<{
    id?: string;
    name?: string;
    is_im?: boolean;
    unread_count_display?: number;
  }>;
}

interface SlackHistoryResponse {
  ok?: boolean;
  messages?: Array<{
    text?: string;
    ts?: string;
  }>;
}

interface MessengerAccountsResponse {
  data?: Array<{
    id?: string;
    name?: string;
    access_token?: string;
  }>;
}

interface MessengerConversationsResponse {
  data?: Array<{
    id?: string;
    updated_time?: string;
    unread_count?: number;
    snippet?: string;
    participants?: {
      data?: Array<{ name?: string }>;
    };
  }>;
}

function createDefaultState(): IntegrationState {
  return {
    gmail: { provider: 'gmail', connected: false },
    outlook: { provider: 'outlook', connected: false },
    slack: { provider: 'slack', connected: false },
    messenger: { provider: 'messenger', connected: false },
  };
}

function isTokenExpired(expiresAt?: string): boolean {
  if (!expiresAt) {
    return false;
  }
  return Date.now() >= new Date(expiresAt).getTime();
}

function normalizeState(raw: unknown): IntegrationState {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const parsed = raw as Partial<Record<IntegrationProvider, Partial<IntegrationConnection>>>;
  const merged = { ...defaults };
  (Object.keys(defaults) as IntegrationProvider[]).forEach((provider) => {
    const next = parsed[provider];
    if (next && typeof next === 'object') {
      merged[provider] = {
        ...defaults[provider],
        ...next,
        provider,
        connected: Boolean(next.connected && next.accessToken && !isTokenExpired(next.expiresAt)),
      };
    }
  });

  return merged;
}

async function readState(): Promise<IntegrationState> {
  const raw = await storageGetItem(INTEGRATIONS_KEY);
  if (!raw) {
    return createDefaultState();
  }

  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

async function writeState(state: IntegrationState): Promise<void> {
  await storageSetItem(INTEGRATIONS_KEY, JSON.stringify(state));
}

async function upsertConnection(
  provider: IntegrationProvider,
  connection: Partial<IntegrationConnection>
): Promise<IntegrationConnection> {
  const state = await readState();
  state[provider] = {
    ...state[provider],
    ...connection,
    provider,
    connected: Boolean(connection.accessToken ?? state[provider].accessToken),
    connectedAt: connection.connectedAt ?? state[provider].connectedAt ?? new Date().toISOString(),
  };
  await writeState(state);
  return state[provider];
}

export async function getIntegrationConnections(): Promise<IntegrationState> {
  return readState();
}

export async function getIntegrationConnection(
  provider: IntegrationProvider
): Promise<IntegrationConnection> {
  const state = await readState();
  return state[provider];
}

export async function disconnectIntegration(provider: IntegrationProvider): Promise<void> {
  const state = await readState();
  state[provider] = {
    provider,
    connected: false,
  };
  await writeState(state);
}

export async function clearIntegrationsForTests(): Promise<void> {
  await storageRemoveItem(INTEGRATIONS_KEY);
}

export async function setIntegrationConnectionForTests(
  provider: IntegrationProvider,
  connection: Partial<IntegrationConnection>
): Promise<void> {
  await upsertConnection(provider, connection);
}

function getHeader(headers: Array<{ name?: string; value?: string }> | undefined, key: string): string {
  const hit = headers?.find((item) => item.name?.toLowerCase() === key.toLowerCase());
  return hit?.value?.trim() || '';
}

function toRelativeTime(input?: string): string {
  if (!input) return 'now';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return 'now';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.max(1, Math.round(diffMs / 60000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h`;
  const diffDay = Math.round(diffHour / 24);
  return `${diffDay}d`;
}

async function authFetchJson<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

async function fetchGmailEmails(accessToken: string, maxResults: number): Promise<Email[]> {
  const list = await authFetchJson<GmailListResponse>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread&maxResults=${Math.max(1, maxResults)}&labelIds=INBOX`,
    accessToken
  );
  const ids = (list.messages ?? []).map((item) => item.id).filter(Boolean) as string[];
  if (ids.length === 0) {
    return [];
  }

  const details = await Promise.all(
    ids.map((id) =>
      authFetchJson<GmailMessageResponse>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        accessToken
      ).catch(() => null)
    )
  );

  return details
    .filter(Boolean)
    .map((item) => {
      const message = item as GmailMessageResponse;
      const subject = getHeader(message.payload?.headers, 'Subject') || '(No subject)';
      const from = getHeader(message.payload?.headers, 'From') || 'Unknown sender';
      const dateHeader = getHeader(message.payload?.headers, 'Date');
      return {
        id: `gmail-${message.id ?? Math.random().toString(36).slice(2)}`,
        title: subject,
        sender: from,
        preview: message.snippet?.trim() || 'No preview available.',
        time: toRelativeTime(dateHeader),
      } satisfies Email;
    })
    .slice(0, maxResults);
}

async function fetchOutlookEmails(accessToken: string, maxResults: number): Promise<Email[]> {
  const data = await authFetchJson<OutlookMessagesResponse>(
    `https://graph.microsoft.com/v1.0/me/messages?$top=${Math.max(1, maxResults)}&$filter=isRead eq false&$select=id,subject,bodyPreview,receivedDateTime,from`,
    accessToken
  );

  return (data.value ?? []).map((item, index) => ({
    id: `outlook-${item.id ?? index}`,
    title: item.subject?.trim() || '(No subject)',
    sender:
      item.from?.emailAddress?.name ||
      item.from?.emailAddress?.address ||
      'Unknown sender',
    preview: item.bodyPreview?.trim() || 'No preview available.',
    time: toRelativeTime(item.receivedDateTime),
  }));
}

async function fetchSlackUnreadMessages(
  accessToken: string,
  maxResults: number
): Promise<UnreadMessage[]> {
  const list = await authFetchJson<SlackConversationsResponse>(
    'https://slack.com/api/conversations.list?types=public_channel,private_channel,im,mpim&exclude_archived=true&limit=60',
    accessToken
  );
  if (!list.ok) {
    return [];
  }

  const unreadChannels = (list.channels ?? [])
    .filter((channel) => (channel.unread_count_display ?? 0) > 0 && channel.id)
    .slice(0, maxResults);

  const histories = await Promise.all(
    unreadChannels.map((channel) =>
      authFetchJson<SlackHistoryResponse>(
        `https://slack.com/api/conversations.history?channel=${encodeURIComponent(channel.id ?? '')}&limit=1`,
        accessToken
      ).catch(() => null)
    )
  );

  return unreadChannels.map((channel, index) => {
    const message = histories[index]?.messages?.[0];
    return {
      id: `slack-${channel.id ?? index}`,
      platform: 'Slack',
      sender: channel.is_im ? 'Direct message' : `#${channel.name ?? 'channel'}`,
      preview: message?.text?.trim() || 'New unread message.',
      time: toRelativeTime(message?.ts ? String(Number(message.ts) * 1000) : undefined),
      unreadCount: Math.max(1, channel.unread_count_display ?? 1),
    } satisfies UnreadMessage;
  });
}

async function fetchMessengerUnreadMessages(
  connection: IntegrationConnection,
  maxResults: number
): Promise<UnreadMessage[]> {
  const pageId = connection.metadata?.pageId;
  const pageToken = connection.metadata?.pageAccessToken;
  if (!pageId || !pageToken) {
    return [];
  }

  const data = await authFetchJson<MessengerConversationsResponse>(
    `https://graph.facebook.com/v20.0/${encodeURIComponent(pageId)}/conversations?fields=id,updated_time,unread_count,snippet,participants{name}&limit=${Math.max(1, maxResults)}&access_token=${encodeURIComponent(pageToken)}`,
    pageToken
  );

  return (data.data ?? [])
    .filter((item) => (item.unread_count ?? 0) > 0)
    .map((item, index) => {
      const sender =
        item.participants?.data?.find((participant) => participant.name !== connection.accountLabel)
          ?.name ||
        item.participants?.data?.[0]?.name ||
        'Messenger chat';

      return {
        id: `messenger-${item.id ?? index}`,
        platform: 'Messenger',
        sender,
        preview: item.snippet?.trim() || 'Unread message.',
        time: toRelativeTime(item.updated_time),
        unreadCount: Math.max(1, item.unread_count ?? 1),
      } satisfies UnreadMessage;
    })
    .slice(0, maxResults);
}

export async function fetchConnectedEmails(maxResults = 6): Promise<Email[]> {
  const state = await readState();
  const jobs: Array<Promise<Email[]>> = [];

  if (state.gmail.connected && state.gmail.accessToken) {
    jobs.push(fetchGmailEmails(state.gmail.accessToken, maxResults).catch(() => []));
  }
  if (state.outlook.connected && state.outlook.accessToken) {
    jobs.push(fetchOutlookEmails(state.outlook.accessToken, maxResults).catch(() => []));
  }

  const flattened = (await Promise.all(jobs)).flat();
  return flattened.slice(0, maxResults);
}

export async function fetchUnreadMessages(maxResults = 6): Promise<UnreadMessage[]> {
  const state = await readState();
  const jobs: Array<Promise<UnreadMessage[]>> = [];

  if (state.slack.connected && state.slack.accessToken) {
    jobs.push(fetchSlackUnreadMessages(state.slack.accessToken, maxResults).catch(() => []));
  }
  if (state.messenger.connected && state.messenger.accessToken) {
    jobs.push(fetchMessengerUnreadMessages(state.messenger, maxResults).catch(() => []));
  }

  const flattened = (await Promise.all(jobs)).flat();
  return flattened.slice(0, maxResults);
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required for this integration.`);
  }
  return value;
}

function expiresAtFromNow(expiresIn?: number): string | undefined {
  if (!expiresIn || Number.isNaN(expiresIn)) {
    return undefined;
  }
  return new Date(Date.now() + Math.max(0, expiresIn - 30) * 1000).toISOString();
}

async function connectGoogleGmail(): Promise<IntegrationConnection> {
  const AuthSession = await import('expo-auth-session');
  const WebBrowser = await import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();

  const clientId = requireEnv('EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID');
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly' });
  const discovery = {
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
  };

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ['openid', 'profile', 'email', 'https://www.googleapis.com/auth/gmail.readonly'],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    extraParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  });

  const result = await request.promptAsync(discovery);
  if (result.type !== 'success' || !result.params?.code) {
    throw new Error('Google OAuth was cancelled.');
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
  const refreshToken = (token as { refreshToken?: string }).refreshToken;
  const expiresIn = (token as { expiresIn?: number }).expiresIn;
  if (!accessToken) {
    throw new Error('Google OAuth did not return an access token.');
  }

  const profile: { emailAddress?: string } = await authFetchJson<{ emailAddress?: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/profile',
    accessToken
  ).catch(() => ({ emailAddress: undefined }));

  return upsertConnection('gmail', {
    connected: true,
    accountLabel: profile.emailAddress ?? 'Gmail',
    accessToken,
    refreshToken,
    expiresAt: expiresAtFromNow(expiresIn),
  });
}

async function connectMicrosoftOutlook(): Promise<IntegrationConnection> {
  const AuthSession = await import('expo-auth-session');
  const WebBrowser = await import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();

  const clientId = requireEnv('EXPO_PUBLIC_MICROSOFT_OAUTH_CLIENT_ID');
  const tenantId = process.env.EXPO_PUBLIC_MICROSOFT_TENANT_ID || 'common';
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly' });
  const discovery = {
    authorizationEndpoint: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize`,
    tokenEndpoint: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
  };

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ['openid', 'profile', 'email', 'offline_access', 'Mail.Read'],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
  });

  const result = await request.promptAsync(discovery);
  if (result.type !== 'success' || !result.params?.code) {
    throw new Error('Microsoft OAuth was cancelled.');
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
  const refreshToken = (token as { refreshToken?: string }).refreshToken;
  const expiresIn = (token as { expiresIn?: number }).expiresIn;
  if (!accessToken) {
    throw new Error('Microsoft OAuth did not return an access token.');
  }

  const me: { displayName?: string; userPrincipalName?: string } = await authFetchJson<{
    displayName?: string;
    userPrincipalName?: string;
  }>(
    'https://graph.microsoft.com/v1.0/me?$select=displayName,userPrincipalName',
    accessToken
  ).catch(() => ({ displayName: undefined, userPrincipalName: undefined }));

  return upsertConnection('outlook', {
    connected: true,
    accountLabel: me.userPrincipalName ?? me.displayName ?? 'Outlook',
    accessToken,
    refreshToken,
    expiresAt: expiresAtFromNow(expiresIn),
  });
}

async function connectSlack(): Promise<IntegrationConnection> {
  const clientId = process.env.EXPO_PUBLIC_SLACK_CLIENT_ID?.trim();
  const clientSecret = process.env.EXPO_PUBLIC_SLACK_CLIENT_SECRET?.trim();
  const presetToken = process.env.EXPO_PUBLIC_SLACK_USER_TOKEN?.trim();

  if (presetToken) {
    return upsertConnection('slack', {
      connected: true,
      accountLabel: 'Slack',
      accessToken: presetToken,
    });
  }

  if (!clientId || !clientSecret) {
    throw new Error(
      'Slack requires EXPO_PUBLIC_SLACK_CLIENT_ID and EXPO_PUBLIC_SLACK_CLIENT_SECRET, or EXPO_PUBLIC_SLACK_USER_TOKEN.'
    );
  }

  const AuthSession = await import('expo-auth-session');
  const WebBrowser = await import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly' });
  const scopes =
    process.env.EXPO_PUBLIC_SLACK_SCOPES ||
    'channels:read,groups:read,im:read,mpim:read,channels:history,groups:history,im:history,mpim:history';

  const authUrl =
    `https://slack.com/oauth/v2/authorize?client_id=${encodeURIComponent(clientId)}` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&user_scope=${encodeURIComponent(scopes)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  if (result.type !== 'success' || !result.url) {
    throw new Error('Slack OAuth was cancelled.');
  }

  const callbackUrl = new URL(result.url);
  const code = callbackUrl.searchParams.get('code');
  if (!code) {
    throw new Error('Slack OAuth did not return an authorization code.');
  }

  const response = await fetch('https://slack.com/api/oauth.v2.access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }).toString(),
  });

  const data = (await response.json()) as {
    ok?: boolean;
    access_token?: string;
    team?: { name?: string };
    authed_user?: { access_token?: string };
  };
  if (!data.ok) {
    throw new Error('Slack token exchange failed.');
  }

  const accessToken = data.authed_user?.access_token || data.access_token;
  if (!accessToken) {
    throw new Error('Slack OAuth did not return a usable access token.');
  }

  return upsertConnection('slack', {
    connected: true,
    accountLabel: data.team?.name ?? 'Slack',
    accessToken,
  });
}

async function connectMessenger(): Promise<IntegrationConnection> {
  const clientId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID?.trim();
  const clientSecret = process.env.EXPO_PUBLIC_FACEBOOK_APP_SECRET?.trim();
  const presetToken = process.env.EXPO_PUBLIC_MESSENGER_PAGE_TOKEN?.trim();
  const presetPageId = process.env.EXPO_PUBLIC_MESSENGER_PAGE_ID?.trim();
  const presetPageName = process.env.EXPO_PUBLIC_MESSENGER_PAGE_NAME?.trim();

  if (presetToken && presetPageId) {
    return upsertConnection('messenger', {
      connected: true,
      accountLabel: presetPageName ?? 'Messenger',
      accessToken: presetToken,
      metadata: {
        pageId: presetPageId,
        pageAccessToken: presetToken,
      },
    });
  }

  if (!clientId || !clientSecret) {
    throw new Error(
      'Messenger requires EXPO_PUBLIC_FACEBOOK_APP_ID and EXPO_PUBLIC_FACEBOOK_APP_SECRET, or a preset page token + page ID.'
    );
  }

  const AuthSession = await import('expo-auth-session');
  const WebBrowser = await import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly' });
  const scopes =
    process.env.EXPO_PUBLIC_FACEBOOK_SCOPES ||
    'pages_show_list,pages_read_engagement,pages_messaging';

  const authUrl =
    `https://www.facebook.com/v20.0/dialog/oauth?client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(scopes)}`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  if (result.type !== 'success' || !result.url) {
    throw new Error('Facebook OAuth was cancelled.');
  }

  const callback = new URL(result.url);
  const code = callback.searchParams.get('code');
  if (!code) {
    throw new Error('Facebook OAuth did not return an authorization code.');
  }

  const tokenResponse = await fetch(
    'https://graph.facebook.com/v20.0/oauth/access_token?' +
      new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code,
      }).toString()
  );
  const tokenData = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('Facebook token exchange failed.');
  }

  const pages = await authFetchJson<MessengerAccountsResponse>(
    `https://graph.facebook.com/v20.0/me/accounts?fields=id,name,access_token&access_token=${encodeURIComponent(tokenData.access_token)}`,
    tokenData.access_token
  );
  const firstPage = pages.data?.[0];
  if (!firstPage?.id || !firstPage.access_token) {
    throw new Error('No Facebook Page found for Messenger access.');
  }

  return upsertConnection('messenger', {
    connected: true,
    accountLabel: firstPage.name ?? 'Messenger',
    accessToken: tokenData.access_token,
    metadata: {
      pageId: firstPage.id,
      pageAccessToken: firstPage.access_token,
    },
  });
}

export async function connectIntegration(provider: IntegrationProvider): Promise<IntegrationConnection> {
  switch (provider) {
    case 'gmail':
      return connectGoogleGmail();
    case 'outlook':
      return connectMicrosoftOutlook();
    case 'slack':
      return connectSlack();
    case 'messenger':
      return connectMessenger();
    default:
      throw new Error('Unsupported integration provider.');
  }
}
