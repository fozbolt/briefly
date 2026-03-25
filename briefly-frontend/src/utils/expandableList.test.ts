import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COLLAPSED_COUNT,
  MAX_EXPANDED_COUNT,
  getExpandableListState,
} from './expandableList';

describe('expandableList', () => {
  it('keeps short lists collapsed without an action', () => {
    const items = ['a', 'b', 'c'];
    expect(getExpandableListState(items, false)).toEqual({
      visibleItems: items,
    });
  });

  it('returns a view-all action when more than the collapsed count exists', () => {
    const items = Array.from({ length: DEFAULT_COLLAPSED_COUNT + 2 }, (_, index) => index);
    const state = getExpandableListState(items, false);

    expect(state.actionText).toBe('VIEW ALL');
    expect(state.visibleItems).toEqual(items.slice(0, DEFAULT_COLLAPSED_COUNT));
  });

  it('caps expanded lists at ten items and switches the action to minimize', () => {
    const items = Array.from({ length: MAX_EXPANDED_COUNT + 4 }, (_, index) => index);
    const state = getExpandableListState(items, true);

    expect(state.actionText).toBe('MINIMIZE');
    expect(state.visibleItems).toEqual(items.slice(0, MAX_EXPANDED_COUNT));
  });
});
