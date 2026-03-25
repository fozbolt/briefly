import React from 'react';
import { Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface DigestTabBarProps {
  tabs: string[];
  selectedTab: string;
  onTabSelect: (tab: string) => void;
}

export const DigestTabBar: React.FC<DigestTabBarProps> = ({
  tabs,
  selectedTab,
  onTabSelect,
}) => {
  const { palette } = useAppPalette();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tabBarScroll}
      contentContainerStyle={styles.tabBarContent}
    >
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab}
          style={[
            styles.tab,
            { backgroundColor: palette.surface, borderColor: palette.border },
            selectedTab === tab && styles.tabActive,
          ]}
          onPress={() => onTabSelect(tab)}
        >
          <Text
            style={[
              styles.tabText,
              { color: palette.textSecondary },
              selectedTab === tab && styles.tabTextActive,
            ]}
          >
            {tab}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  tabBarScroll: {
    marginBottom: spacing.lg,
  },
  tabBarContent: {
    paddingHorizontal: spacing.lg,
  },
  tab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    ...typography.bodyM,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.white,
    fontWeight: '600',
  },
});
