import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, Card, ProgressBar, Toggle } from '../../components/common';
import { mockAssets } from '../../data/mockData';

interface MarketPortfolioScreenProps {
  navigation: any;
}

export const MarketPortfolioScreen: React.FC<MarketPortfolioScreenProps> = ({ navigation }) => {
  const [assets, setAssets] = useState(
    mockAssets.map((item) => ({ ...item }))
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [liveFeedEnabled, setLiveFeedEnabled] = useState(false);
  const [priceAlertsEnabled, setPriceAlertsEnabled] = useState(false);

  const filteredAssets = assets.filter((asset) =>
    asset.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleToggleAsset = (id: string) => {
    setAssets((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, added: !item.added } : item
      )
    );
  };

  const handleContinue = () => {
    navigation.navigate('PersonalizeGrowth');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Market & Portfolio Config</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.onboardingProgressRow}>
          <Text style={styles.onboardingProgressLabel}>Onboarding Progress</Text>
          <Text style={styles.onboardingProgressValue}>2 of 3</Text>
        </View>

        <ProgressBar
          step={2}
          totalSteps={3}
          label="Step 2: Market & Portfolio"
        />

        {/* Portfolio Tracker Section */}
        <View style={styles.sectionHeaderRow}>
          <Ionicons name="briefcase-outline" size={24} color={colors.primary} />
          <Text style={styles.sectionHeading}>Portfolio Tracker</Text>
        </View>
        <Text style={styles.sectionSubtitle}>
          Select assets to track in your dashboard
        </Text>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search assets..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Asset Cards */}
        {filteredAssets.map((asset) => (
          <Card key={asset.id} style={styles.assetCard}>
            <View style={styles.assetRow}>
              <View style={[styles.assetIcon, { backgroundColor: asset.color + '20' }]}>
                <Text style={[styles.assetIconText, { color: asset.color }]}>
                  {asset.icon}
                </Text>
              </View>
              <View style={styles.assetInfo}>
                <Text style={styles.assetName}>{asset.name}</Text>
                <Text style={styles.assetType}>{asset.type}</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.addButton,
                  asset.added && styles.addedButton,
                ]}
                onPress={() => handleToggleAsset(asset.id)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={asset.added ? 'checkmark' : 'add'}
                  size={18}
                  color={asset.added ? colors.white : colors.primary}
                />
                <Text
                  style={[
                    styles.addButtonText,
                    asset.added && styles.addedButtonText,
                  ]}
                >
                  {asset.added ? 'Added' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))}

        {/* Crypto Prices Section */}
        <View style={styles.cryptoSectionHeader}>
          <Ionicons name="trending-up-outline" size={24} color={colors.primary} />
          <Text style={styles.sectionHeading}>Crypto Prices</Text>
        </View>

        {/* Live Feed Toggle */}
        <Card style={styles.toggleCard}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Live Feed</Text>
              <Text style={styles.toggleSubtitle}>Stream real-time price changes</Text>
            </View>
            <Toggle
              value={liveFeedEnabled}
              onToggle={() => setLiveFeedEnabled(!liveFeedEnabled)}
            />
          </View>
        </Card>

        {/* Price Alerts Toggle */}
        <Card style={styles.toggleCard}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Price Alerts</Text>
              <Text style={styles.toggleSubtitle}>Notify on 5% volatility</Text>
            </View>
            <Toggle
              value={priceAlertsEnabled}
              onToggle={() => setPriceAlertsEnabled(!priceAlertsEnabled)}
            />
          </View>
        </Card>
      </ScrollView>

      <View style={styles.bottomContainer}>
        <Button
          title="Continue to Final Step"
          onPress={handleContinue}
          variant="primary"
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    minHeight: 52,
  },
  backButton: {
    padding: spacing.xs,
    width: 44,
  },
  headerTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  onboardingProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  onboardingProgressLabel: {
    ...typography.bodyS,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  onboardingProgressValue: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '600',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  sectionHeading: {
    ...typography.headingM,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  sectionSubtitle: {
    ...typography.bodyM,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyL,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    paddingVertical: 0,
  },
  assetCard: {
    marginBottom: spacing.md,
  },
  assetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  assetIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assetIconText: {
    fontSize: 22,
  },
  assetInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  assetName: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  assetType: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  addedButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  addButtonText: {
    ...typography.buttonS,
    color: colors.primary,
    marginLeft: spacing.xs,
  },
  addedButtonText: {
    color: colors.white,
  },
  cryptoSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing['2xl'],
    marginBottom: spacing.lg,
  },
  toggleCard: {
    marginBottom: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleInfo: {
    flex: 1,
    marginRight: spacing.lg,
  },
  toggleTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  toggleSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default MarketPortfolioScreen;
