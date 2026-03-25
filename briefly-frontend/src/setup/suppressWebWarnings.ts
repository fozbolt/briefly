// Suppress React Native Web whitespace text-node warnings (web-only, harmless on mobile)
// Must be imported before any RN components render
if (typeof document !== 'undefined') {
  const origError = console.error;
  console.error = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('Unexpected text node')) return;
    origError.apply(console, args);
  };
}
