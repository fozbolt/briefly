import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearIntegrationsForTests,
  connectIntegration,
  disconnectIntegration,
  fetchConnectedEmails,
  fetchUnreadMessages,
  getIntegrationConnection,
  getProviderSetupStatus,
  setIntegrationConnectionForTests,
} from './integrationService';
import {
  clearProviderCredentialsForTests,
  setProviderCredentials,
} from './integrationCredentialsService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

let storageMap = new Map<string, string>();

function createMemoryAdapter() {
  storageMap = new Map<string, string>();
  return {
    getItem: async (key: string) => storageMap.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      storageMap.set(key, value);
    },
    removeItem: async (key: string) => {
      storageMap.delete(key);
    },
  };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('integrationService data fetches', () => {
  const originalEnv = { ...process.env };

  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearIntegrationsForTests();
    await clearProviderCredentialsForTests();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    process.env = { ...originalEnv };
    resetStorageAdapterForTests();
  });

  it('fetches unread emails from connected Gmail and Outlook providers', async () => {
    await setIntegrationConnectionForTests('gmail', {
      connected: true,
      accessToken: 'gmail-token',
    });
    await setIntegrationConnectionForTests('outlook', {
      connected: true,
      accessToken: 'outlook-token',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown) => {
        const url = String(input);

        if (url.includes('gmail.googleapis.com/gmail/v1/users/me/messages?q=')) {
          return jsonResponse({ messages: [{ id: 'g1' }] });
        }

        if (url.includes('gmail.googleapis.com/gmail/v1/users/me/messages/g1')) {
          return jsonResponse({
            id: 'g1',
            snippet: 'Gmail preview text',
            payload: {
              headers: [
                { name: 'Subject', value: 'Gmail subject' },
                { name: 'From', value: 'gmail-sender@example.com' },
                { name: 'Date', value: new Date().toUTCString() },
              ],
            },
          });
        }

        if (url.includes('graph.microsoft.com/v1.0/me/messages')) {
          return jsonResponse({
            value: [
              {
                id: 'o1',
                subject: 'Outlook subject',
                bodyPreview: 'Outlook preview',
                receivedDateTime: new Date().toISOString(),
                from: { emailAddress: { name: 'Outlook Sender' } },
              },
            ],
          });
        }

        return jsonResponse({}, 404);
      })
    );

    const emails = await fetchConnectedEmails(6);
    expect(emails).toHaveLength(2);
    expect(emails[0]?.title).toBe('Gmail subject');
    expect(emails[1]?.title).toBe('Outlook subject');
  });

  it('returns demo email cards when no email provider is connected', async () => {
    const emails = await fetchConnectedEmails(6);
    expect(emails.length).toBeGreaterThan(0);
    expect(emails[0]?.id).toContain('demo-email');
  });

  it('returns an empty email list when providers are connected but there are no unread emails', async () => {
    await setIntegrationConnectionForTests('gmail', {
      connected: true,
      accessToken: 'gmail-token',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown) => {
        const url = String(input);
        if (url.includes('gmail.googleapis.com/gmail/v1/users/me/messages?q=')) {
          return jsonResponse({ messages: [] });
        }
        return jsonResponse({}, 404);
      })
    );

    const emails = await fetchConnectedEmails(6);
    expect(emails).toEqual([]);
  });

  it('fetches unread Slack and Messenger items for the Unread Messages section', async () => {
    await setIntegrationConnectionForTests('slack', {
      connected: true,
      accessToken: 'slack-token',
    });
    await setIntegrationConnectionForTests('messenger', {
      connected: true,
      accessToken: 'messenger-user-token',
      accountLabel: 'Briefly Page',
      metadata: {
        pageId: 'page-1',
        pageAccessToken: 'page-token',
      },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown) => {
        const url = String(input);

        if (url.includes('slack.com/api/conversations.list')) {
          return jsonResponse({
            ok: true,
            channels: [
              {
                id: 'c1',
                name: 'product',
                is_im: false,
                unread_count_display: 3,
              },
            ],
          });
        }

        if (url.includes('slack.com/api/conversations.history')) {
          return jsonResponse({
            ok: true,
            messages: [{ text: 'Slack unread message', ts: `${Date.now() / 1000 - 600}` }],
          });
        }

        if (url.includes('graph.facebook.com/v20.0/page-1/conversations')) {
          return jsonResponse({
            data: [
              {
                id: 'm1',
                updated_time: new Date().toISOString(),
                unread_count: 2,
                snippet: 'Messenger unread preview',
                participants: {
                  data: [{ name: 'Briefly Page' }, { name: 'Alex' }],
                },
              },
            ],
          });
        }

        return jsonResponse({}, 404);
      })
    );

    const messages = await fetchUnreadMessages(6);
    expect(messages).toHaveLength(2);
    expect(messages[0]?.platform).toBe('Slack');
    expect(messages[0]?.unreadCount).toBe(3);
    expect(messages[0]?.time).not.toBe('now');
    expect(messages[1]?.platform).toBe('Messenger');
    expect(messages[1]?.sender).toBe('Alex');
  });

  it('returns demo unread cards when no social provider is connected', async () => {
    const messages = await fetchUnreadMessages(6);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages[0]?.id).toContain('demo-unread');
  });

  it('returns an empty unread list when providers are connected but there are no unread messages', async () => {
    await setIntegrationConnectionForTests('slack', {
      connected: true,
      accessToken: 'slack-token',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown) => {
        const url = String(input);
        if (url.includes('slack.com/api/conversations.list')) {
          return jsonResponse({
            ok: true,
            channels: [],
          });
        }
        return jsonResponse({}, 404);
      })
    );

    const messages = await fetchUnreadMessages(6);
    expect(messages).toEqual([]);
  });

  it('disconnects provider and clears connection state', async () => {
    await setIntegrationConnectionForTests('gmail', {
      connected: true,
      accessToken: 'gmail-token',
    });

    await disconnectIntegration('gmail');
    const gmail = await getIntegrationConnection('gmail');

    expect(gmail.connected).toBe(false);
    expect(gmail.accessToken).toBeUndefined();
  });

  it('does not persist provider access tokens to storage', async () => {
    await setIntegrationConnectionForTests('gmail', {
      connected: true,
      accessToken: 'super-secret-token',
      refreshToken: 'refresh-secret-token',
      metadata: {
        pageAccessToken: 'sensitive-page-token',
        pageId: 'safe-page-id',
      },
    });

    const raw = storageMap.get('briefly.integrations.v1') ?? '';
    expect(raw).not.toContain('super-secret-token');
    expect(raw).not.toContain('refresh-secret-token');
    expect(raw).not.toContain('sensitive-page-token');
    expect(raw).toContain('safe-page-id');

    const connection = await getIntegrationConnection('gmail');
    expect(connection.accessToken).toBe('super-secret-token');
    expect(connection.refreshToken).toBe('refresh-secret-token');
    expect(connection.metadata?.pageAccessToken).toBe('sensitive-page-token');
  });

  it('reports missing setup for OAuth providers without credentials', async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_MICROSOFT_OAUTH_CLIENT_ID;

    const gmailStatus = await getProviderSetupStatus('gmail');
    const outlookStatus = await getProviderSetupStatus('outlook');

    expect(gmailStatus.ready).toBe(false);
    expect(gmailStatus.missing).toContain('Google OAuth Client ID');
    expect(outlookStatus.ready).toBe(false);
    expect(outlookStatus.missing).toContain('Microsoft OAuth Client ID');
  });

  it('accepts runtime setup credentials for OAuth providers', async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID;
    await setProviderCredentials('gmail', { googleClientId: 'runtime-google-id' });

    const status = await getProviderSetupStatus('gmail');
    expect(status.ready).toBe(true);
    expect(status.mode).toBe('oauth');
    expect(status.missing).toHaveLength(0);
  });

  it('supports token shortcut mode for Slack and Messenger', async () => {
    delete process.env.EXPO_PUBLIC_SLACK_USER_TOKEN;
    delete process.env.EXPO_PUBLIC_MESSENGER_PAGE_TOKEN;
    delete process.env.EXPO_PUBLIC_MESSENGER_PAGE_ID;

    await setProviderCredentials('slack', { slackUserToken: 'xoxp-runtime' });
    await setProviderCredentials('messenger', {
      messengerPageToken: 'page-token-runtime',
      messengerPageId: 'page-id-runtime',
    });

    const slack = await getProviderSetupStatus('slack');
    const messenger = await getProviderSetupStatus('messenger');

    expect(slack.ready).toBe(true);
    expect(slack.mode).toBe('token');
    expect(messenger.ready).toBe(true);
    expect(messenger.mode).toBe('token');
  });

  it('throws clear errors when OAuth connect is attempted without required setup', async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_MICROSOFT_OAUTH_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_SLACK_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_SLACK_CLIENT_SECRET;
    delete process.env.EXPO_PUBLIC_SLACK_USER_TOKEN;
    delete process.env.EXPO_PUBLIC_FACEBOOK_APP_ID;
    delete process.env.EXPO_PUBLIC_FACEBOOK_APP_SECRET;
    delete process.env.EXPO_PUBLIC_MESSENGER_PAGE_TOKEN;
    delete process.env.EXPO_PUBLIC_MESSENGER_PAGE_ID;

    await expect(connectIntegration('gmail')).rejects.toThrow('Google OAuth Client ID is missing');
    await expect(connectIntegration('outlook')).rejects.toThrow('Microsoft OAuth Client ID is missing');
    await expect(connectIntegration('slack')).rejects.toThrow('Slack requires');
    await expect(connectIntegration('messenger')).rejects.toThrow('Messenger requires');
  });

  it('connects Slack from runtime user token without OAuth popup', async () => {
    delete process.env.EXPO_PUBLIC_SLACK_USER_TOKEN;
    await setProviderCredentials('slack', {
      slackUserToken: 'xoxp-runtime-token',
    });

    const connection = await connectIntegration('slack');
    expect(connection.connected).toBe(true);
    expect(connection.accessToken).toBe('xoxp-runtime-token');
    expect(connection.accountLabel).toBe('Slack');
  });

  it('connects Messenger from runtime page token + page id without OAuth popup', async () => {
    delete process.env.EXPO_PUBLIC_MESSENGER_PAGE_TOKEN;
    delete process.env.EXPO_PUBLIC_MESSENGER_PAGE_ID;
    await setProviderCredentials('messenger', {
      messengerPageToken: 'page-token-runtime',
      messengerPageId: 'page-id-runtime',
      messengerPageName: 'Support Inbox',
    });

    const connection = await connectIntegration('messenger');
    expect(connection.connected).toBe(true);
    expect(connection.accountLabel).toBe('Support Inbox');
    expect(connection.metadata?.pageId).toBe('page-id-runtime');
    expect(connection.metadata?.pageAccessToken).toBe('page-token-runtime');
  });
});
