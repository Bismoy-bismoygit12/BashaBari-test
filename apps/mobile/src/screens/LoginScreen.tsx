import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  getConfiguredApiBaseUrl,
  mobileApi,
  MobileApiError,
  setConfiguredApiBaseUrl,
  setStoredSessionToken,
} from '../lib/mobileClient';

export interface MobileUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: 'HOMEOWNER' | 'TENANT';
  status: string;
  language: 'EN' | 'BN';
}

interface LoginScreenProps {
  onAuthenticated: (user: MobileUser) => void;
}

export function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<'HOMEOWNER' | 'TENANT' | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mismatchRole, setMismatchRole] = useState<'HOMEOWNER' | 'TENANT' | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getConfiguredApiBaseUrl().then(setApiBaseUrl);
  }, []);

  async function submitLogin(roleToUse: 'HOMEOWNER' | 'TENANT') {
    setError(null);
    setMismatchRole(null);
    setLoading(true);
    try {
      await setConfiguredApiBaseUrl(apiBaseUrl);
      const res = await mobileApi.post<{ user: MobileUser; sessionToken: string }>('/auth/login', {
        identifier: identifier.trim(),
        password,
        selectedRole: roleToUse,
      });
      await setStoredSessionToken(res.sessionToken);
      onAuthenticated(res.user);
    } catch (err) {
      const apiErr = err as MobileApiError;
      setError(apiErr.message || 'Sign in failed.');
      if (apiErr.code === 'ROLE_MISMATCH') {
        setMismatchRole(roleToUse === 'HOMEOWNER' ? 'TENANT' : 'HOMEOWNER');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.brand}>Bashabari</Text>
      <Text style={styles.title}>Sign in to your residential portal</Text>
      <Text style={styles.subtitle}>Choose your account role below to continue.</Text>

      {/* Strictly two visible role choices */}
      <View style={styles.roleRow}>
        <TouchableOpacity
          style={[styles.roleButton, selectedRole === 'HOMEOWNER' && styles.roleButtonActive]}
          onPress={() => {
            setSelectedRole('HOMEOWNER');
            setError(null);
            setMismatchRole(null);
          }}
        >
          <Text style={[styles.roleLabel, selectedRole === 'HOMEOWNER' && styles.roleLabelActive]}>
            Log in as Homeowner
          </Text>
          <Text style={styles.roleHint}>Manage units, rent invoices, proofs &amp; agreements</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleButton, selectedRole === 'TENANT' && styles.roleButtonActive]}
          onPress={() => {
            setSelectedRole('TENANT');
            setError(null);
            setMismatchRole(null);
          }}
        >
          <Text style={[styles.roleLabel, selectedRole === 'TENANT' && styles.roleLabelActive]}>
            Log in as Tenant
          </Text>
          <Text style={styles.roleHint}>Pay via bKash/Nagad, receipts &amp; maintenance</Text>
        </TouchableOpacity>
      </View>

      {selectedRole && (
        <View style={styles.card}>
          <Text style={styles.cardHeading}>
            {selectedRole === 'HOMEOWNER' ? 'Homeowner Sign In' : 'Tenant Sign In'}
          </Text>
          <Text style={styles.fieldLabel}>Email or Bangladesh Phone (+8801...)</Text>
          <TextInput
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            placeholder="01711223344 or email@example.com"
            style={styles.input}
          />
          <Text style={styles.fieldLabel}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Enter password"
            style={styles.input}
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              {mismatchRole && (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedRole(mismatchRole);
                    submitLogin(mismatchRole);
                  }}
                >
                  <Text style={styles.switchLink}>
                    Switch to {mismatchRole === 'HOMEOWNER' ? 'Log in as Homeowner' : 'Log in as Tenant'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          <TouchableOpacity
            disabled={loading}
            onPress={() => submitLogin(selectedRole)}
            style={styles.primaryButton}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {selectedRole === 'HOMEOWNER' ? 'Log in as Homeowner' : 'Log in as Tenant'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity onPress={() => setShowApiConfig((v) => !v)} style={styles.configToggle}>
        <Text style={styles.configToggleText}>
          {showApiConfig ? 'Hide API Endpoint Setting' : 'Configure API Server URL'}
        </Text>
      </TouchableOpacity>

      {showApiConfig && (
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>API Base URL (Android emulator: http://10.0.2.2:4000)</Text>
          <TextInput
            value={apiBaseUrl}
            onChangeText={setApiBaseUrl}
            autoCapitalize="none"
            style={styles.input}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#f8fafc', padding: 20, justifyContent: 'center' },
  brand: { fontSize: 22, fontWeight: '700', color: '#0f766e', marginBottom: 6 },
  title: { fontSize: 24, fontWeight: '700', color: '#0f172a' },
  subtitle: { fontSize: 14, color: '#475569', marginTop: 4, marginBottom: 20 },
  roleRow: { gap: 12, marginBottom: 16 },
  roleButton: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
  },
  roleButtonActive: { borderColor: '#0f766e', backgroundColor: '#f0fdfa' },
  roleLabel: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  roleLabelActive: { color: '#0f766e' },
  roleHint: { fontSize: 12, color: '#64748b', marginTop: 4 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 14,
  },
  cardHeading: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { fontSize: 12, color: '#991b1b' },
  switchLink: { fontSize: 12, fontWeight: '700', color: '#0f766e', marginTop: 6 },
  primaryButton: {
    backgroundColor: '#0f766e',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  configToggle: { alignSelf: 'center', paddingVertical: 8 },
  configToggleText: { fontSize: 12, color: '#475569', textDecorationLine: 'underline' },
});
