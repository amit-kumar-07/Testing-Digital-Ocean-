// ════════════════════════════════════════════════════════════
//  App entry point
// ════════════════════════════════════════════════════════════
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './navigation/RootNavigator';
import { useThemeStore } from './stores/theme.store';
import { useTheme } from './hooks/useTheme';
import { DialogProvider } from './contexts/DialogContext';
import SplashScreen from './screens/SplashScreen';

// ── Error Boundary ───────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  state = { hasError: false, error: undefined as Error | undefined };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const { Text, View } = require('react-native');
      return (
        <View style={{ flex: 1, backgroundColor: '#FF0000', justifyContent: 'center', padding: 24 }}>
          <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '700', marginBottom: 12 }}>
            App Crashed
          </Text>
          <Text style={{ color: '#FFF', fontSize: 14 }}>
            {this.state.error?.message}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

function AppInner() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <ErrorBoundary>
        <RootNavigator />
      </ErrorBoundary>
    </>
  );
}

export default function App() {
  const hydrate = useThemeStore((s) => s.hydrate);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <SafeAreaProvider>
      <DialogProvider>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
        <AppInner />
      </DialogProvider>
    </SafeAreaProvider>
  );
}
