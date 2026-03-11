import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  getFocusAreaSelections: vi.fn(),
  fetchJson: vi.fn(),
}));

vi.mock('./preferencesService', () => ({
  getFocusAreaSelections: serviceMocks.getFocusAreaSelections,
}));

vi.mock('./http', () => ({
  fetchJson: serviceMocks.fetchJson,
}));

import { fetchFocusDrivenContent } from './learningService';

describe('learningService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds knowledge and career content from selected focus areas', async () => {
    serviceMocks.getFocusAreaSelections.mockResolvedValue({
      selectedAreaIds: ['books', 'execution'],
      selectedSubcategoryIds: ['books-science', 'execution-focus'],
    });

    serviceMocks.fetchJson.mockImplementation(async (url: string) => {
      if (url.includes('/r/science/')) {
        return {
          data: {
            children: [
              {
                data: {
                  title: 'Researchers stabilize quantum network links',
                  selftext: 'A multi-lab collaboration reduced error rates in room-temperature networks.',
                  permalink: '/r/science/comments/s1/quantum_network_links/',
                  subreddit: 'science',
                  score: 91,
                },
              },
            ],
          },
        };
      }
      if (url.includes('/r/productivity/')) {
        return {
          data: {
            children: [
              {
                data: {
                  title: 'Focus sprint routine that survives busy weeks',
                  selftext: 'A repeatable method for protecting deep-work time during heavy meeting cycles.',
                  permalink: '/r/productivity/comments/p1/focus_sprint_routine/',
                  subreddit: 'productivity',
                  score: 77,
                },
              },
            ],
          },
        };
      }
      throw new Error('not found');
    });

    const content = await fetchFocusDrivenContent();

    expect(content.book.title).toBe('Researchers stabilize quantum network links');
    expect(content.book.readTime).toContain('min read summary');
    expect(content.book.sourceUrl).toContain('/r/science/comments/s1');
    expect(content.careerTip.title).toBe('Focus sprint routine that survives busy weeks');
    expect(content.careerTip.tag).toContain('FOCUS');
    expect(content.careerTip.sourceUrl).toContain('/r/productivity/comments/p1');
  });

  it('returns fallback focus content when APIs are unavailable', async () => {
    serviceMocks.getFocusAreaSelections.mockResolvedValue({
      selectedAreaIds: [],
      selectedSubcategoryIds: [],
    });
    serviceMocks.fetchJson.mockRejectedValue(new Error('offline'));

    const content = await fetchFocusDrivenContent();

    expect(content.book.title).toContain('curated reads');
    expect(content.book.sourceUrl).toContain('reddit.com/r/');
    expect(content.careerTip.title).toContain('playbook');
    expect(content.careerTip.sourceUrl).toContain('reddit.com/r/');
  });
});
