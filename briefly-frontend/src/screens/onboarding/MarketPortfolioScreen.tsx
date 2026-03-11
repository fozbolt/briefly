import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Button, Card, ProgressBar, Toggle } from '../../components/common';
import { popularAssets } from '../../data/onboardingData';
import { searchMarketAssets, type MarketAsset } from '../../services/marketService';
import { enablePriceAlerts, disablePriceAlerts } from '../../services/notificationService';
import {
  getSelectedPortfolioSymbols,
  setSelectedPortfolioSymbols,
} from '../../services/preferencesService';

interface MarketPortfolioScreenProps {
  navigation: any;
}

const INITIAL_SELECTED: string[] = [];

export const MarketPortfolioScreen: React.FC<MarketPortfolioScreenProps> = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [priceAlertsEnabled, setPriceAlertsEnabled] = useState(false);
  const [searchResults, setSearchResults] = useState<MarketAsset[]>(popularAssets);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>(INITIAL_SELECTED);

  useEffect(() => {
    let mounted = true;
    const loadSymbols = async () => {
      const symbols = await getSelectedPortfolioSymbols();
      if (mounted) {
        setSelectedSymbols(symbols);
      }
    };
    loadSymbols();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const timeout = setTimeout(async () => {
      setIsSearching(true);
      const results = await searchMarketAssets(searchQuery);
      if (mounted) {
        setSearchResults(results.length > 0 ? results : popularAssets);
        setIsSearching(false);
      }
    }, 300);

    return () => {
      mounted = false;
      clearTimeout(timeout);
    };
  }, [searchQuery]);

  const shownAssets = useMemo(
    () => (searchQuery.trim().length === 0 ? popularAssets : searchResults),
    [searchQuery, searchResults]
  );

  const handleToggleAsset = (symbol: string) => {
    setSelectedSymbols((prev) =>
      prev.includes(symbol)
        ? prev.filter((item) => item !== symbol)
        : [...prev, symbol]
    );
  };

  const handleContinue = async () => {
    await setSelectedPortfolioSymbols(selectedSymbols);
    navigation.navigate('PersonalizeGrowth');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handlePriceAlertsToggle = async () => {
    if (priceAlertsEnabled) {
      await disablePriceAlerts();
      setPriceAlertsEnabled(false);
      return;
    }

    const enabled = await enablePriceAlerts();
    if (!enabled) {
      Alert.alert(
        'Notifications Disabled',
        'Enable notifications in system settings to receive price alerts.'
      );
      return;
    }

    setPriceAlertsEnabled(true);
    Alert.alert(
      'Price Alerts Enabled',
      'Notifications are enabled. You will receive alert updates for tracked assets.'
    );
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
          <Text style={styles.onboardingProgressValue}>3 of 5</Text>
        </View>

        <ProgressBar
          step={3}
          totalSteps={5}
          label="Step 3: Market & Portfolio"
        />

        <View style={styles.sectionHeaderRow}>
          <Ionicons name="briefcase-outline" size={24} color={colors.primary} />
          <Text style={styles.sectionHeading}>Portfolio Tracker</Text>
        </View>
        <Text style={styles.sectionSubtitle}>
          Search the web for any asset symbol (stocks, ETFs, crypto) or browse popular picks.
        </Text>

        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search assets globally (e.g. emerging markets ETF)"
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {isSearching ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            )
          )}
        </View>

        <Text style={styles.listLabel}>
          {searchQuery.trim() ? 'Search Results' : 'Popular Assets'}
        </Text>

        {shownAssets.map((asset) => {
          const added = selectedSymbols.includes(asset.symbol);
          return (
            <Card key={`${asset.id}-${asset.symbol}`} style={styles.assetCard}>
              <View style={styles.assetRow}>
                <View style={[styles.assetIcon, { backgroundColor: `${asset.color}20` }]}>
                  <Text style={[styles.assetIconText, { color: asset.color }]}>
                    {asset.icon}
                  </Text>
                </View>
                <View style={styles.assetInfo}>
                  <Text style={styles.assetName}>
                    {asset.name} ({asset.symbol})
                  </Text>
                  <Text style={styles.assetType}>{asset.type}</Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.addButton,
                    added && styles.addedButton,
                  ]}
                  onPress={() => handleToggleAsset(asset.symbol)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={added ? 'checkmark' : 'add'}
                    size={18}
                    color={added ? colors.white : colors.primary}
                  />
                  <Text
                    style={[
                      styles.addButtonText,
                      added && styles.addedButtonText,
                    ]}
                  >
                    {added ? 'Added' : 'Add'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}

        <View style={styles.cryptoSectionHeader}>
          <Ionicons name="notifications-outline" size={22} color={colors.primary} />
          <Text style={styles.sectionHeading}>Price Alerts</Text>
        </View>

        <Card style={styles.toggleCard}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Enable Price Alerts</Text>
              <Text style={styles.toggleSubtitle}>
                Receive push-style alerts when tracked assets cross major thresholds.
              </Text>
            </View>
            <Toggle
              value={priceAlertsEnabled}
              onToggle={handlePriceAlertsToggle}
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
    lineHeight: 22,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyM,
    color: colors.textPrimary,
  },
  listLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  assetCard: {
    marginBottom: spacing.md,
  },
  assetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  assetIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  assetIconText: {
    fontSize: 22,
  },
  assetInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  assetName: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  assetType: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  addButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 88,
    justifyContent: 'center',
  },
  addedButton: {
    backgroundColor: colors.primary,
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
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  toggleCard: {
    marginBottom: spacing.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  toggleTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  toggleSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    lineHeight: 18,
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
