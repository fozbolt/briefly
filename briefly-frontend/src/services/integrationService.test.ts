import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearIntegrationsForTests,
  disconnectIntegration,
  fetchConnectedEmails,
  fetchUnreadMessages,
  getIntegrationConnection,
  setIntegrationConnectionForTests,
} from './integrationService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

function createMemoryAdapter() {
  const map = new Map<string, string>();
  return {
    getItem: async (key: string) => map.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: async (key: string) => {
      map.delete(key);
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
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearIntegrationsForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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
            messages: [{ text: 'Slack unread message', ts: `${Date.now() / 1000}` }],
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
    expect(messages[1]?.platform).toBe('Messenger');
    expect(messages[1]?.sender).toBe('Alex');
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
});
