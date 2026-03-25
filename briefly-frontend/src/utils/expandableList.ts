export const DEFAULT_COLLAPSED_COUNT = 3;
export const MAX_EXPANDED_COUNT = 10;

export interface ExpandableListState<T> {
  visibleItems: T[];
  actionText?: 'VIEW ALL' | 'MINIMIZE';
}

export function getExpandableListState<T>(
  items: T[],
  expanded: boolean,
  collapsedCount = DEFAULT_COLLAPSED_COUNT,
  expandedCount = MAX_EXPANDED_COUNT
): ExpandableListState<T> {
  const safeCollapsedCount = Math.max(1, Math.round(collapsedCount));
  const safeExpandedCount = Math.max(safeCollapsedCount, Math.round(expandedCount));

  if (items.length <= safeCollapsedCount) {
    return {
      visibleItems: items.slice(0, safeCollapsedCount),
    };
  }

  if (expanded) {
    return {
      visibleItems: items.slice(0, safeExpandedCount),
      actionText: 'MINIMIZE',
    };
  }

  return {
    visibleItems: items.slice(0, safeCollapsedCount),
    actionText: 'VIEW ALL',
  };
}
