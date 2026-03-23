import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryInnerProps extends ErrorBoundaryProps {
  isDark: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundaryInner extends Component<
  ErrorBoundaryInnerProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryInnerProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { isDark } = this.props;
    const dynamicStyles = getDynamicStyles(isDark);

    return (
      <View style={[styles.container, dynamicStyles.container]}>
        <Ionicons
          name="alert-circle-outline"
          size={64}
          color={colors.error}
          style={styles.icon}
        />
        <Text style={[styles.title, dynamicStyles.title]}>
          Something went wrong
        </Text>
        {__DEV__ && this.state.error && (
          <Text style={[styles.errorMessage, dynamicStyles.errorMessage]}>
            {this.state.error.message}
          </Text>
        )}
        <TouchableOpacity
          style={styles.button}
          onPress={this.handleReset}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

export const ErrorBoundary: React.FC<ErrorBoundaryProps> = ({ children }) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return <ErrorBoundaryInner isDark={isDark}>{children}</ErrorBoundaryInner>;
};

const getDynamicStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      backgroundColor: isDark ? '#020817' : colors.background,
    },
    title: {
      color: isDark ? '#F8FAFC' : colors.textPrimary,
    },
    errorMessage: {
      color: isDark ? '#94A3B8' : colors.textSecondary,
    },
  });

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['3xl'],
  },
  icon: {
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.headingM,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  errorMessage: {
    ...typography.bodyM,
    textAlign: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing['3xl'],
    borderRadius: borderRadius.md,
    marginTop: spacing.lg,
  },
  buttonText: {
    ...typography.button,
    color: colors.white,
    textAlign: 'center',
  },
});
