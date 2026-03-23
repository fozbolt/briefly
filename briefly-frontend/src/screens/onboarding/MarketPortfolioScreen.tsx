import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, Card, ProgressBar, Toggle } from '../../components/common';
import { popularAssets } from '../../data/onboardingData';
import { searchMarketAssets } from '../../services/marketService';
import type { MarketAsset } from '../../services/marketService';
import {
  disablePriceAlerts,
  enablePriceAlerts,
  getPriceAlertSettings,
  setLocalPriceAlertThreshold,
  syncPriceAlertsWithBackend,
} from '../../services/notificationService';
import {
  getSelectedPortfolioSymbols,
  setSelectedPortfolioSymbols,
} from '../../services/preferencesService';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type MarketPortfolioScreenProps = NativeStackScreenProps<RootStackParamList, 'MarketPortfolio'>;

const INITIAL_SELECTED: string[] = [];

export const MarketPortfolioScreen: React.FC<MarketPortfolioScreenProps> = ({ navigation, route }) => {
  const source = route?.params?.source;
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [searchQuery, setSearchQuery] = useState('');
  const [priceAlertsEnabled, setPriceAlertsEnabled] = useState(false);
  const [priceAlertThreshold, setPriceAlertThreshold] = useState(3);
  const [searchResults, setSearchResults] = useState<MarketAsset[]>(popularAssets);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>(INITIAL_SELECTED);

  useEffect(() => {
    let mounted = true;
    const loadSymbols = async () => {
      const [symbols, alertSettings] = await Promise.all([
        getSelectedPortfolioSymbols(),
        getPriceAlertSettings(),
      ]);
      if (mounted) {
        setSelectedSymbols(symbols.length > 0 ? symbols : alertSettings.trackedAssets);
        setPriceAlertsEnabled(alertSettings.enabled);
        setPriceAlertThreshold(alertSettings.thresholdPercent);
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
      try {
        const results = await searchMarketAssets(searchQuery);
        if (mounted) {
          setSearchResults(results.length > 0 ? results : popularAssets);
        }
      } catch (error) {
        console.warn('Failed to search market assets:', error);
        if (mounted) {
          setSearchResults(popularAssets);
        }
      } finally {
        if (mounted) {
          setIsSearching(false);
        }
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
    try {
      await setSelectedPortfolioSymbols(selectedSymbols);
      if (priceAlertsEnabled) {
        await syncPriceAlertsWithBackend({
          trackedSymbols: selectedSymbols,
          thresholdPercent: priceAlertThreshold,
          enabled: true,
        });
      }
      if (source === 'settings') {
        navigation.goBack();
      } else {
        navigation.navigate('PersonalizeGrowth');
      }
    } catch (error) {
      console.warn('Failed to save portfolio selections:', error);
      Alert.alert(
        t('onboarding.market.errorTitle', { defaultValue: 'Error' }),
        t('onboarding.market.errorSavingPortfolio', { defaultValue: 'Failed to save your portfolio selections. Please try again.' })
      );
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handlePriceAlertsToggle = async () => {
    try {
      if (priceAlertsEnabled) {
        await disablePriceAlerts();
        setPriceAlertsEnabled(false);
        return;
      }

      if (selectedSymbols.length === 0) {
        Alert.alert(
          t('onboarding.market.trackAssetFirst'),
          t('onboarding.market.trackAssetFirstMessage')
        );
        return;
      }

      const result = await enablePriceAlerts({
        trackedSymbols: selectedSymbols,
        thresholdPercent: priceAlertThreshold,
      });
      if (!result.enabled) {
        Alert.alert(
          t('onboarding.market.notificationsDisabled'),
          result.message || t('onboarding.market.notificationsDisabledMessage')
        );
        return;
      }

      setPriceAlertsEnabled(true);
      Alert.alert(
        t('onboarding.market.priceAlertsEnabled'),
        result.synced
          ? t('onboarding.market.priceAlertsEnabledSynced', { defaultValue: 'You will receive push alerts when tracked assets move more than {{threshold}}%.', threshold: priceAlertThreshold.toFixed(1) })
          : result.message || t('onboarding.market.priceAlertsEnabledLocal', { defaultValue: 'Alerts are enabled locally and will sync after sign-in.' })
      );
    } catch (error) {
      console.warn('Failed to toggle price alerts:', error);
      Alert.alert(
        t('onboarding.market.errorTitle', { defaultValue: 'Error' }),
        t('onboarding.market.errorTogglingAlerts', { defaultValue: 'Failed to update price alert settings. Please try again.' })
      );
    }
  };

  const adjustThreshold = async (delta: number) => {
    const next = Math.min(25, Math.max(0.5, Number((priceAlertThreshold + delta).toFixed(1))));
    setPriceAlertThreshold(next);
    try {
      await setLocalPriceAlertThreshold(next);
      if (priceAlertsEnabled) {
        await syncPriceAlertsWithBackend({
          trackedSymbols: selectedSymbols,
          thresholdPercent: next,
          enabled: true,
        });
      }
    } catch (error) {
      console.warn('Failed to update price alert threshold:', error);
      Alert.alert(
        t('onboarding.market.errorTitle', { defaultValue: 'Error' }),
        t('onboarding.market.errorUpdatingThreshold', { defaultValue: 'Failed to update the alert threshold. Please try again.' })
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
          {t('onboarding.market.headerTitle')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.onboardingProgressRow}>
          <Text style={styles.onboardingProgressLabel}>{t('onboarding.market.onboardingProgress')}</Text>
          <Text style={styles.onboardingProgressValue}>{t('onboarding.market.progressValue')}</Text>
        </View>

        <ProgressBar
          step={4}
          totalSteps={6}
          label={t('onboarding.market.step')}
        />

        <View style={styles.sectionHeaderRow}>
          <Ionicons name="briefcase-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionHeading, { color: palette.textPrimary }]}>
            {t('onboarding.market.portfolioTracker')}
          </Text>
        </View>
        <Text style={[styles.sectionSubtitle, { color: palette.textSecondary }]}>
          {t('onboarding.market.portfolioSubtitle')}
        </Text>

        <View
          style={[
            styles.searchContainer,
            { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search-outline" size={20} color={palette.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: palette.textPrimary }]}
            placeholder={t('onboarding.market.searchPlaceholder')}
            placeholderTextColor={palette.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {isSearching ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color={palette.textMuted} />
              </TouchableOpacity>
            )
          )}
        </View>

        <Text style={[styles.listLabel, { color: palette.textMuted }]}>
          {searchQuery.trim()
            ? t('onboarding.market.searchResults')
            : t('onboarding.market.popularAssets')}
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
                  <Text style={[styles.assetName, { color: palette.textPrimary }]}>
                    {asset.name} ({asset.symbol})
                  </Text>
                  <Text style={[styles.assetType, { color: palette.textSecondary }]}>{asset.type}</Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.addButton,
                    {
                      backgroundColor: isDark && !added ? palette.surface : 'transparent',
                    },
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
                    {added ? t('onboarding.market.added') : t('onboarding.market.add')}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}

        <View style={styles.cryptoSectionHeader}>
          <Ionicons name="notifications-outline" size={22} color={colors.primary} />
          <Text style={[styles.sectionHeading, { color: palette.textPrimary }]}>
            {t('onboarding.market.priceAlerts')}
          </Text>
        </View>

        <Card style={styles.toggleCard}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={[styles.toggleTitle, { color: palette.textPrimary }]}>
                {t('onboarding.market.enablePriceAlerts')}
              </Text>
              <Text style={[styles.toggleSubtitle, { color: palette.textSecondary }]}>
                {t('onboarding.market.priceAlertsSubtitle')}
              </Text>
            </View>
            <Toggle
              value={priceAlertsEnabled}
              onToggle={handlePriceAlertsToggle}
            />
          </View>
          <View style={[styles.thresholdRow, { borderTopColor: palette.border }]}>
            <View style={styles.thresholdCopy}>
              <Text style={[styles.toggleTitle, { color: palette.textPrimary }]}>
                {t('onboarding.market.alertThreshold')}
              </Text>
              <Text style={[styles.toggleSubtitle, { color: palette.textSecondary }]}>
                {t('onboarding.market.alertThresholdSubtitle')}
              </Text>
            </View>
            <View style={styles.thresholdStepper}>
              <TouchableOpacity
                style={[
                  styles.thresholdButton,
                  { borderColor: palette.border, backgroundColor: palette.surfaceAlt },
                ]}
                onPress={() => adjustThreshold(-0.5)}
              >
                <Ionicons name="remove" size={18} color={palette.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.thresholdValue}>{priceAlertThreshold.toFixed(1)}%</Text>
              <TouchableOpacity
                style={[
                  styles.thresholdButton,
                  { borderColor: palette.border, backgroundColor: palette.surfaceAlt },
                ]}
                onPress={() => adjustThreshold(0.5)}
              >
                <Ionicons name="add" size={18} color={palette.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        </Card>
      </ScrollView>

      <View
        style={[
          styles.bottomContainer,
          { backgroundColor: palette.surface, borderTopColor: palette.divider },
        ]}
      >
        <Button
          title={t('onboarding.market.continueToGrowth')}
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
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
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
  thresholdRow: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
  },
  toggleInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  thresholdCopy: {
    marginBottom: spacing.md,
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
  thresholdStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  thresholdButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thresholdValue: {
    ...typography.headingS,
    color: colors.primary,
    minWidth: 76,
    textAlign: 'center',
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
