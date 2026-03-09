import { TextStyle } from 'react-native';

export const typography: Record<string, TextStyle> = {
  headingXL: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 40,
  },
  headingL: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
  },
  headingM: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 28,
  },
  headingS: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  },
  bodyL: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  bodyM: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  bodyS: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  caption: {
    fontSize: 11,
    fontWeight: '400',
    lineHeight: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  button: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
  },
  buttonS: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
};
