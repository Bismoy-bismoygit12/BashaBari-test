import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { formatBdtMobile, getConfiguredApiBaseUrl, mobileApi, MobileApiError } from '../lib/mobileClient';
import type { MobileUser } from './LoginScreen';

type TenantTab = 'dashboard' | 'invoices' | 'payments' | 'plans' | 'notifications' | 'maintenance' | 'agreement';

interface TenantDashboardDto {
  tenancy: {
    id: string;
    homeId: string;
    propertyName: string;
    unitCode: string;
    homeownerName: string;
    monthlyRentPaisa: number;
    fixedServiceChargePaisa: number;
    autopay: Array<{ id: string; provider: string; status: string; lastFailureReason: string | null }>;
  } | null;
  pendingInvoices: Array<{
    id: string;
    invoiceNumber: string;
    billingPeriod: string;
    status: string;
    totalAmountPaisa: number;
    paidAmountPaisa: number;
    remainingAmountPaisa: number;
    dueAt: string;
  }>;
  recentNotifications: Array<{ id: string; channel: string; renderedBody: string; createdAt: string }>;
}

export function TenantApp({ user, onLogout }: { user: MobileUser; onLogout: () => void }) {
  const [tab, setTab] = useState<TenantTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<TenantDashboardDto | null>(null);
  const [invoices, setInvoices] = useState<Array<{ id: string; invoiceNumber: string; billingPeriod: string; status: string; totalAmountPaisa: number; paidAmountPaisa: number; remainingAmountPaisa: number; dueAt: string }>>([]);
  const [payments, setPayments] = useState<Array<{ id: string; receiptNumber: string | null; method: string; amountPaisa: number; status: string; paidAt: string; invoiceNumber: string }>>([]);
  const [plans, setPlans] = useState<Array<{ id: string; invoiceNumber: string; status: string; coveredAmountPaisa: number; installments: Array<{ id: string; dueDate: string; amountPaisa: number; status: string }> }>>([]);
  const [notifications, setNotifications] = useState<Array<{ id: string; channel: string; renderedBody: string; status: string; createdAt: string }>>([]);
  const [maintenance, setMaintenance] = useState<Array<{ id: string; title: string; category: string; status: string; responseNote: string | null }>>([]);
  const [agreements, setAgreements] = useState<Array<{ id: string; version: number; title: string; effectiveFrom: string; expiresAt: string; termsSummary: string }>>([]);

  const [payAmountBdt, setPayAmountBdt] = useState('5000');
  const [payMethod, setPayMethod] = useState<'BKASH' | 'NAGAD' | 'CARD'>('BKASH');
  const [offlineRef, setOfflineRef] = useState('');
  const [ptpDate, setPtpDate] = useState('2026-12-05');
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDesc, setIssueDesc] = useState('');

  const loadTab = useCallback(async () => {
    setError(null);
    try {
      const dash = await mobileApi.get<TenantDashboardDto>('/tenant/dashboard');
      setDashboard(dash);
      if (tab === 'invoices') {
        const res = await mobileApi.get<{ items: typeof invoices }>('/tenant/invoices?limit=25');
        setInvoices(res.items);
      } else if (tab === 'payments') {
        const res = await mobileApi.get<{ items: typeof payments }>('/tenant/payments?limit=25');
        setPayments(res.items);
      } else if (tab === 'plans') {
        const res = await mobileApi.get<{ plans: typeof plans }>('/tenant/payment-plans');
        setPlans(res.plans);
      } else if (tab === 'notifications') {
        const res = await mobileApi.get<{ items: typeof notifications }>('/tenant/notifications');
        setNotifications(res.items);
      } else if (tab === 'maintenance') {
        const res = await mobileApi.get<{ items: typeof maintenance }>('/tenant/maintenance');
        setMaintenance(res.items);
      } else if (tab === 'agreement') {
        const res = await mobileApi.get<{ agreements: typeof agreements }>('/tenant/agreement');
        setAgreements(res.agreements);
      }
    } catch (err) {
      setError((err as MobileApiError).message || 'Failed to load tenant portal.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  async function startCheckout(invoiceId: string, remainingPaisa: number) {
    setError(null);
    setNotice(null);
    const amountBdt = Number(payAmountBdt) || Math.round(remainingPaisa / 100);
    const idempotencyKey = `mob-${invoiceId.slice(-6)}-${Date.now()}`;

    try {
      const res = await mobileApi.post<{
        attempt: { id: string; checkoutUrl?: string | null; status: string };
      }>('/tenant/payments/checkout', {
        invoiceId,
        method: payMethod,
        amountBdt,
        idempotencyKey,
        returnUrl: 'bashabari://payment-return',
      });

      const baseUrl = await getConfiguredApiBaseUrl();
      if (res.attempt.checkoutUrl) {
        const fullUrl = res.attempt.checkoutUrl.startsWith('http')
          ? res.attempt.checkoutUrl
          : `${baseUrl}${res.attempt.checkoutUrl}`;
        await WebBrowser.openBrowserAsync(fullUrl);
      }

      // Immediately re-poll server attempt status upon returning to the app
      const statusRes = await mobileApi.get<{ attempt: { status: string; failureReason?: string | null } }>(
        `/tenant/payments/attempts/${res.attempt.id}`,
      );
      setNotice(`Returned from checkout — server status: ${statusRes.attempt.status}`);
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Checkout initiation failed.');
    }
  }

  async function submitOfflineProof(invoiceId: string, remainingPaisa: number) {
    if (!offlineRef.trim()) {
      setError('Enter bank/bKash reference or cash receipt note.');
      return;
    }
    setError(null);
    try {
      const amountBdt = Number(payAmountBdt) || Math.round(remainingPaisa / 100);
      await mobileApi.post('/tenant/payments/offline-proof', {
        invoiceId,
        method: 'BANK',
        amountBdt,
        externalRef: offlineRef.trim(),
        paidDate: new Date().toISOString().slice(0, 10),
      });
      setOfflineRef('');
      setNotice('Proof submitted (Pending Confirmation). Invoice balance waits until homeowner confirms.');
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Proof submission failed.');
    }
  }

  async function proposePtp(invoiceId: string, remainingPaisa: number) {
    setError(null);
    try {
      const amountBdt = Number(payAmountBdt) || Math.round(remainingPaisa / 100);
      await mobileApi.post('/tenant/payment-plans', {
        invoiceId,
        notes: 'Submitted from mobile tenant app',
        installments: [{ dueDate: ptpDate, amountBdt }],
      });
      setNotice('Promise-to-Pay proposal sent to homeowner for review.');
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Failed to propose Promise-to-Pay.');
    }
  }

  async function submitMaintenance() {
    if (!issueTitle.trim() || !issueDesc.trim()) return;
    setError(null);
    try {
      await mobileApi.post('/tenant/maintenance', {
        category: 'PLUMBING_WATER',
        title: issueTitle.trim(),
        description: issueDesc.trim(),
      });
      setIssueTitle('');
      setIssueDesc('');
      setNotice('Maintenance issue submitted.');
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Failed to submit issue.');
    }
  }

  const failedAutopay = dashboard?.tenancy?.autopay.find(
    (m) => m.status === 'EXHAUSTED' || m.status === 'REQUIRES_REAUTHORIZATION',
  );

  const tabs: Array<{ key: TenantTab; label: string }> = [
    { key: 'dashboard', label: 'Home' },
    { key: 'invoices', label: 'Pay / Due' },
    { key: 'payments', label: 'Receipts' },
    { key: 'plans', label: 'Plans' },
    { key: 'notifications', label: 'Alerts' },
    { key: 'maintenance', label: 'Issues' },
    { key: 'agreement', label: 'Lease' },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerBrand}>Bashabari · Tenant</Text>
          <Text style={styles.headerName}>{user.fullName}</Text>
        </View>
        <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadTab(); }} />}
      >
        {notice && <View style={styles.noticeBox}><Text style={styles.noticeText}>{notice}</Text></View>}
        {error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}
        {loading && <ActivityIndicator style={{ marginVertical: 20 }} color="#0f766e" />}

        {failedAutopay && (
          <View style={styles.warnBox}>
            <Text style={styles.warnTitle}>Auto-Pay Stopped ({failedAutopay.provider.toUpperCase()})</Text>
            <Text style={styles.warnText}>
              {failedAutopay.lastFailureReason || 'Automatic retries stopped.'} Pay manually via Nagad/bKash or propose a payment date.
            </Text>
            <TouchableOpacity onPress={() => setTab('invoices')} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Pay Manually or Propose Date</Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === 'dashboard' && dashboard?.tenancy && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.meta}>HomeID: {dashboard.tenancy.homeId}</Text>
              <Text style={styles.cardTitle}>
                {dashboard.tenancy.propertyName} · Unit {dashboard.tenancy.unitCode}
              </Text>
              <Text style={styles.meta}>Homeowner: {dashboard.tenancy.homeownerName}</Text>
              <Text style={styles.meta}>
                Rent {formatBdtMobile(dashboard.tenancy.monthlyRentPaisa)} + Fixed Service Charge{' '}
                {formatBdtMobile(dashboard.tenancy.fixedServiceChargePaisa)}
              </Text>
            </View>
            {dashboard.pendingInvoices.map((inv) => (
              <View key={inv.id} style={styles.card}>
                <Text style={styles.cardTitle}>{inv.invoiceNumber} ({inv.billingPeriod})</Text>
                <Text style={styles.metricValue}>{formatBdtMobile(inv.remainingAmountPaisa)} due</Text>
                <TouchableOpacity onPress={() => setTab('invoices')} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Pay Now or Propose Date</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === 'invoices' && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.meta}>Payment Amount (BDT) &amp; Method</Text>
              <TextInput value={payAmountBdt} onChangeText={setPayAmountBdt} keyboardType="numeric" style={styles.input} />
              <View style={styles.actionRow}>
                {(['BKASH', 'NAGAD', 'CARD'] as const).map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setPayMethod(m)}
                    style={[styles.chip, payMethod === m && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, payMethod === m && styles.chipTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {invoices.map((inv) => (
              <View key={inv.id} style={styles.card}>
                <Text style={styles.cardTitle}>{inv.invoiceNumber} · {inv.billingPeriod} ({inv.status})</Text>
                <Text style={styles.metricValue}>{formatBdtMobile(inv.remainingAmountPaisa)} remaining</Text>
                <Text style={styles.meta}>
                  Total {formatBdtMobile(inv.totalAmountPaisa)} · Paid {formatBdtMobile(inv.paidAmountPaisa)}
                </Text>
                {inv.status !== 'PAID' && (
                  <>
                    <TouchableOpacity
                      onPress={() => startCheckout(inv.id, inv.remainingAmountPaisa)}
                      style={[styles.primaryBtn, { marginTop: 10 }]}
                    >
                      <Text style={styles.primaryBtnText}>Pay via {payMethod} (Checkout)</Text>
                    </TouchableOpacity>
                    <TextInput
                      value={offlineRef}
                      onChangeText={setOfflineRef}
                      placeholder="Bank / Cash ref (submits Pending Proof)"
                      style={styles.input}
                    />
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        onPress={() => submitOfflineProof(inv.id, inv.remainingAmountPaisa)}
                        style={styles.secondaryBtn}
                      >
                        <Text style={styles.secondaryBtnText}>Submit Offline Proof</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => proposePtp(inv.id, inv.remainingAmountPaisa)}
                        style={styles.secondaryBtn}
                      >
                        <Text style={styles.secondaryBtnText}>Propose {ptpDate}</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'payments' && (
          <View style={styles.section}>
            {payments.map((p) => (
              <View key={p.id} style={styles.card}>
                <Text style={styles.cardTitle}>{p.receiptNumber || 'Pending Confirmation'}</Text>
                <Text style={styles.metricValue}>{formatBdtMobile(p.amountPaisa)}</Text>
                <Text style={styles.meta}>{p.invoiceNumber} · {p.method} · {p.status}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'plans' && (
          <View style={styles.section}>
            {plans.map((p) => (
              <View key={p.id} style={styles.card}>
                <Text style={styles.cardTitle}>{p.invoiceNumber} · {p.status}</Text>
                <Text style={styles.metricValue}>{formatBdtMobile(p.coveredAmountPaisa)}</Text>
                {p.installments.map((i) => (
                  <Text key={i.id} style={styles.meta}>{i.dueDate}: {formatBdtMobile(i.amountPaisa)} ({i.status})</Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {tab === 'notifications' && (
          <View style={styles.section}>
            {notifications.map((n) => (
              <View key={n.id} style={styles.card}>
                <Text style={styles.cardTitle}>{n.channel} · {n.status}</Text>
                <Text style={styles.meta}>{n.renderedBody}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'maintenance' && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Report Maintenance Issue</Text>
              <TextInput value={issueTitle} onChangeText={setIssueTitle} placeholder="Issue title" style={styles.input} />
              <TextInput value={issueDesc} onChangeText={setIssueDesc} placeholder="Details" style={styles.input} />
              <TouchableOpacity onPress={submitMaintenance} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Submit Issue</Text>
              </TouchableOpacity>
            </View>
            {maintenance.map((m) => (
              <View key={m.id} style={styles.card}>
                <Text style={styles.cardTitle}>{m.title}</Text>
                <Text style={styles.meta}>{m.category} · {m.status}</Text>
                {m.responseNote && <Text style={styles.meta}>Homeowner note: {m.responseNote}</Text>}
              </View>
            ))}
          </View>
        )}

        {tab === 'agreement' && (
          <View style={styles.section}>
            {agreements.map((a) => (
              <View key={a.id} style={styles.card}>
                <Text style={styles.cardTitle}>v{a.version} · {a.title}</Text>
                <Text style={styles.meta}>{a.effectiveFrom} → {a.expiresAt}</Text>
                <Text style={styles.meta}>{a.termsSummary}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8fafc' },
  header: { backgroundColor: '#0f172a', paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerBrand: { color: '#5eead4', fontSize: 12, fontWeight: '700' },
  headerName: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  logoutBtn: { borderWidth: 1, borderColor: '#334155', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  logoutText: { color: '#e2e8f0', fontSize: 12 },
  tabBar: { maxHeight: 46, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingHorizontal: 8 },
  tabBtn: { paddingHorizontal: 12, paddingVertical: 12 },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: '#0f766e' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  tabTextActive: { color: '#0f766e' },
  body: { flex: 1, padding: 16 },
  section: { gap: 12, paddingBottom: 40 },
  card: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 14, marginBottom: 10 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  metricValue: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  meta: { fontSize: 12, color: '#475569', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 13, marginTop: 8, marginBottom: 6 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  chipActive: { borderColor: '#0f766e', backgroundColor: '#f0fdfa' },
  chipText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  chipTextActive: { color: '#0f766e' },
  primaryBtn: { backgroundColor: '#0f766e', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 8, alignSelf: 'flex-start', marginTop: 6 },
  primaryBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: '#cbd5e1', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  secondaryBtnText: { color: '#0f172a', fontSize: 12, fontWeight: '600' },
  warnBox: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 10, padding: 14, marginBottom: 12 },
  warnTitle: { fontSize: 14, fontWeight: '700', color: '#92400e' },
  warnText: { fontSize: 12, color: '#78350f', marginTop: 4, marginBottom: 8 },
  noticeBox: { backgroundColor: '#f0fdfa', borderWidth: 1, borderColor: '#99f6e4', padding: 10, borderRadius: 8, marginBottom: 10 },
  noticeText: { color: '#115e59', fontSize: 12 },
  errorBox: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', padding: 10, borderRadius: 8, marginBottom: 10 },
  errorText: { color: '#991b1b', fontSize: 12 },
});
