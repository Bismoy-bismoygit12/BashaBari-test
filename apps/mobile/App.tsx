import React, { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { getStoredSessionToken, mobileApi, setStoredSessionToken } from './src/lib/mobileClient';
import { LoginScreen, type MobileUser } from './src/screens/LoginScreen';
import { HomeownerApp } from './src/screens/HomeownerApp';
import { TenantApp } from './src/screens/TenantApp';

export default function App() {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const token = await getStoredSessionToken();
        if (token) {
          const res = await mobileApi.get<{ user: MobileUser | null }>('/auth/me');
          if (res.user && (res.user.role === 'HOMEOWNER' || res.user.role === 'TENANT')) {
            setUser(res.user);
          } else {
            await setStoredSessionToken(null);
          }
        }
      } catch {
        await setStoredSessionToken(null);
      } finally {
        setBooting(false);
      }
    }
    restoreSession();
  }, []);

  async function handleLogout() {
    try {
      await mobileApi.post('/auth/logout', {});
    } catch {
      // Ignore network failure during sign-out cleanup
    }
    await setStoredSessionToken(null);
    setUser(null);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {booting ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0f766e" />
        </View>
      ) : !user ? (
        <LoginScreen onAuthenticated={setUser} />
      ) : user.role === 'HOMEOWNER' ? (
        <HomeownerApp user={user} onLogout={handleLogout} />
      ) : (
        <TenantApp user={user} onLogout={handleLogout} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
