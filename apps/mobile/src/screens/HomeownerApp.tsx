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
import { formatBdtMobile, mobileApi, MobileApiError } from '../lib/mobileClient';
import type { MobileUser } from './LoginScreen';

type HomeownerTab = 'dashboard' | 'properties' | 'invoices' | 'payments' | 'plans' | 'maintenance' | 'agreements';

interface HomeownerDashboardDto {
  billingPeriod: string;
  kpis: {
    activeUnitsCount: number;
    billedPaisa: number;
    collectedPaisa: number;
    outstandingPaisa: number;
    overdueTenanciesCount: number;
    pendingProofsCount: number;
    pendingPtpCount: number;
    openMaintenanceCount: number;
  };
}

export function HomeownerApp({ user, onLogout }: { user: MobileUser; onLogout: () => void }) {
  const [tab, setTab] = useState<HomeownerTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<HomeownerDashboardDto | null>(null);
  const [properties, setProperties] = useState<Array<{ id: string; name: string; area: string; units: Array<{ id: string; homeId: string; unitCode: string; defaultRentPaisa: number; activeTenancy?: { tenantName: string } | null }> }>>([]);
  const [invoices, setInvoices] = useState<Array<{ id: string; invoiceNumber: string; billingPeriod: string; homeId: string; tenantName: string; totalAmountPaisa: number; paidAmountPaisa: number; remainingAmountPaisa: number; status: string }>>([]);
  const [proofs, setProofs] = useState<Array<{ id: string; invoiceNumber: string; homeId: string; tenantName: string; method: string; amountPaisa: number; externalRef: string; status: string }>>([]);
  const [plans, setPlans] = useState<Array<{ id: string; invoiceNumber: string; homeId: string; tenantName: string; status: string; coveredAmountPaisa: number; installments: Array<{ id: string; dueDate: string; amountPaisa: number; status: string }> }>>([]);
  const [maintenance, setMaintenance] = useState<Array<{ id: string; title: string; homeId: string; category: string; status: string; responseNote: string | null }>>([]);
  const [agreements, setAgreements] = useState<Array<{ id: string; homeId: string; propertyName: string; unitCode: string; tenantName: string; status: string; agreements: Array<{ id: string; version: number; title: string }> }>>([]);

  const [newPropName, setNewPropName] = useState('');
  const [newPropArea, setNewPropArea] = useState('Gulshan 2');
  const [responseNote, setResponseNote] = useState('Plumber assigned for tomorrow morning.');

  const loadTab = useCallback(async () => {
    setError(null);
    try {
      const dash = await mobileApi.get<HomeownerDashboardDto>('/homeowner/dashboard');
      setDashboard(dash);
      if (tab === 'properties') {
        const res = await mobileApi.get<{ properties: typeof properties }>('/homeowner/properties');
        setProperties(res.properties);
      } else if (tab === 'invoices') {
        const res = await mobileApi.get<{ items: typeof invoices }>('/homeowner/invoices?limit=25');
        setInvoices(res.items);
      } else if (tab === 'payments') {
        const res = await mobileApi.get<{ proofs: typeof proofs }>('/homeowner/offline-proofs');
        setProofs(res.proofs);
      } else if (tab === 'plans') {
        const res = await mobileApi.get<{ plans: typeof plans }>('/homeowner/payment-plans');
        setPlans(res.plans);
      } else if (tab === 'maintenance') {
        const res = await mobileApi.get<{ items: typeof maintenance }>('/homeowner/maintenance');
        setMaintenance(res.items);
      } else if (tab === 'agreements') {
        const res = await mobileApi.get<{ tenancies: typeof agreements }>('/homeowner/agreements');
        setAgreements(res.tenancies);
      }
    } catch (err) {
      setError((err as MobileApiError).message || 'Failed to load data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  async function sendReminder(invoiceId: string) {
    setNotice(null);
    setError(null);
    try {
      await mobileApi.post('/homeowner/reminders/send', { invoiceId, channel: 'WHATSAPP' });
      setNotice('Reminder queued and delivered via messaging provider.');
    } catch (err) {
      setError((err as MobileApiError).message || 'Reminder failed.');
    }
  }

  async function reviewProof(proofId: string, decision: 'CONFIRM' | 'REJECT') {
    setNotice(null);
    setError(null);
    try {
      await mobileApi.post(`/homeowner/offline-proofs/${proofId}/review`, { decision });
      setNotice(decision === 'CONFIRM' ? 'Payment proof confirmed and invoice updated.' : 'Proof rejected.');
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Proof review failed.');
    }
  }

  async function decidePlan(planId: string, decision: 'APPROVE' | 'DECLINE' | 'REQUEST_REVISION') {
    setNotice(null);
    setError(null);
    try {
      await mobileApi.post(`/homeowner/payment-plans/${planId}/decide`, { decision });
      setNotice(`Promise-to-Pay updated (${decision}).`);
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Failed to update plan.');
    }
  }

  async function updateTicket(id: string, status: 'IN_PROGRESS' | 'RESOLVED') {
    setNotice(null);
    setError(null);
    try {
      await mobileApi.patch(`/homeowner/maintenance/${id}`, { status, responseNote });
      setNotice(`Maintenance marked ${status}.`);
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Update failed.');
    }
  }

  async function createProperty() {
    if (!newPropName.trim()) return;
    setError(null);
    try {
      await mobileApi.post('/homeowner/properties', {
        name: newPropName.trim(),
        addressLine: `${newPropArea.trim()}, Dhaka`,
        area: newPropArea.trim(),
        city: 'Dhaka',
      });
      setNewPropName('');
      setNotice('Property created.');
      loadTab();
    } catch (err) {
      setError((err as MobileApiError).message || 'Create property failed.');
    }
  }

  const tabs: Array<{ key: HomeownerTab; label: string }> = [
    { key: 'dashboard', label: 'Overview' },
    { key: 'properties', label: 'HomeIDs' },
    { key: 'invoices', label: 'Invoices' },
    { key: 'payments', label: 'Proofs' },
    { key: 'plans', label: 'Plans' },
    { key: 'maintenance', label: 'Issues' },
    { key: 'agreements', label: 'Leases' },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerBrand}>Bashabari · Homeowner</Text>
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

        {tab === 'dashboard' && dashboard && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Billing Summary ({dashboard.billingPeriod})</Text>
            <View style={styles.card}>
              <Text style={styles.metricLabel}>Billed This Month</Text>
              <Text style={styles.metricValue}>{formatBdtMobile(dashboard.kpis.billedPaisa)}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.metricLabel}>Collected</Text>
              <Text style={[styles.metricValue, { color: '#0f766e' }]}>{formatBdtMobile(dashboard.kpis.collectedPaisa)}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.metricLabel}>Outstanding Due</Text>
              <Text style={[styles.metricValue, { color: '#b45309' }]}>{formatBdtMobile(dashboard.kpis.outstandingPaisa)}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.meta}>
                Pending Offline Proofs: {dashboard.kpis.pendingProofsCount} · Pending PTP: {dashboard.kpis.pendingPtpCount} · Open Issues: {dashboard.kpis.openMaintenanceCount}
              </Text>
            </View>
          </View>
        )}

        {tab === 'properties' && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Quick Add Property</Text>
              <TextInput value={newPropName} onChangeText={setNewPropName} placeholder="Building name" style={styles.input} />
              <TextInput value={newPropArea} onChangeText={setNewPropArea} placeholder="Area (e.g. Dhanmondi)" style={styles.input} />
              <TouchableOpacity onPress={createProperty} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Create Property</Text>
              </TouchableOpacity>
            </View>
            {properties.map((p) => (
              <View key={p.id} style={styles.card}>
                <Text style={styles.cardTitle}>{p.name} ({p.area})</Text>
                {p.units.map((u) => (
                  <Text key={u.id} style={styles.meta}>
                    {u.homeId} · Unit {u.unitCode} · {u.activeTenancy?.tenantName || 'Vacant'}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {tab === 'invoices' && (
          <View style={styles.section}>
            {invoices.map((inv) => (
              <View key={inv.id} style={styles.card}>
                <Text style={styles.cardTitle}>{inv.invoiceNumber} · {inv.homeId}</Text>
                <Text style={styles.meta}>{inv.tenantName} · {inv.billingPeriod} · {inv.status}</Text>
                <Text style={styles.metricValue}>{formatBdtMobile(inv.remainingAmountPaisa)} remaining</Text>
                <Text style={styles.meta}>
                  Total {formatBdtMobile(inv.totalAmountPaisa)} · Paid {formatBdtMobile(inv.paidAmountPaisa)}
                </Text>
                {inv.status !== 'PAID' && (
                  <TouchableOpacity onPress={() => sendReminder(inv.id)} style={styles.secondaryBtn}>
                    <Text style={styles.secondaryBtnText}>Send Payment Reminder</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'payments' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tenant Offline Payment Proofs</Text>
            {proofs.map((p) => (
              <View key={p.id} style={styles.card}>
                <Text style={styles.cardTitle}>{p.invoiceNumber} · {p.homeId}</Text>
                <Text style={styles.meta}>{p.tenantName} · {p.method} · Ref {p.externalRef}</Text>
                <Text style={styles.metricValue}>{formatBdtMobile(p.amountPaisa)} ({p.status})</Text>
                {p.status === 'PENDING_CONFIRMATION' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => reviewProof(p.id, 'CONFIRM')} style={styles.primaryBtn}>
                      <Text style={styles.primaryBtnText}>Confirm Payment</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => reviewProof(p.id, 'REJECT')} style={styles.dangerBtn}>
                      <Text style={styles.dangerBtnText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'plans' && (
          <View style={styles.section}>
            {plans.map((p) => (
              <View key={p.id} style={styles.card}>
                <Text style={styles.cardTitle}>{p.invoiceNumber} · {p.homeId}</Text>
                <Text style={styles.meta}>{p.tenantName} · {p.status}</Text>
                <Text style={styles.metricValue}>{formatBdtMobile(p.coveredAmountPaisa)}</Text>
                {p.installments.map((inst) => (
                  <Text key={inst.id} style={styles.meta}>
                    Due {inst.dueDate}: {formatBdtMobile(inst.amountPaisa)} ({inst.status})
                  </Text>
                ))}
                {p.status === 'PROPOSED' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => decidePlan(p.id, 'APPROVE')} style={styles.primaryBtn}>
                      <Text style={styles.primaryBtnText}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => decidePlan(p.id, 'REQUEST_REVISION')} style={styles.secondaryBtn}>
                      <Text style={styles.secondaryBtnText}>Revise</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => decidePlan(p.id, 'DECLINE')} style={styles.dangerBtn}>
                      <Text style={styles.dangerBtnText}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'maintenance' && (
          <View style={styles.section}>
            <View style={styles.card}>
              <Text style={styles.meta}>Default Response Note</Text>
              <TextInput value={responseNote} onChangeText={setResponseNote} style={styles.input} />
            </View>
            {maintenance.map((m) => (
              <View key={m.id} style={styles.card}>
                <Text style={styles.cardTitle}>{m.title}</Text>
                <Text style={styles.meta}>{m.homeId} · {m.category} · {m.status}</Text>
                {m.responseNote && <Text style={styles.meta}>Note: {m.responseNote}</Text>}
                {m.status !== 'RESOLVED' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => updateTicket(m.id, 'IN_PROGRESS')} style={styles.secondaryBtn}>
                      <Text style={styles.secondaryBtnText}>In Progress</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => updateTicket(m.id, 'RESOLVED')} style={styles.primaryBtn}>
                      <Text style={styles.primaryBtnText}>Resolve</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === 'agreements' && (
          <View style={styles.section}>
            {agreements.map((t) => (
              <View key={t.id} style={styles.card}>
                <Text style={styles.cardTitle}>{t.homeId} · {t.propertyName} ({t.unitCode})</Text>
                <Text style={styles.meta}>Tenant: {t.tenantName} · {t.status}</Text>
                {t.agreements.map((a) => (
                  <Text key={a.id} style={styles.meta}>v{a.version}: {a.title}</Text>
                ))}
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
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  card: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 14, marginBottom: 10 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  metricLabel: { fontSize: 12, color: '#64748b' },
  metricValue: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginTop: 2 },
  meta: { fontSize: 12, color: '#475569', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 13, marginTop: 8, marginBottom: 8 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  primaryBtn: { backgroundColor: '#0f766e', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  primaryBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: '#cbd5e1', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginTop: 8, alignSelf: 'flex-start' },
  secondaryBtnText: { color: '#0f172a', fontSize: 12, fontWeight: '600' },
  dangerBtn: { borderWidth: 1, borderColor: '#fca5a5', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  dangerBtnText: { color: '#b91c1c', fontSize: 12, fontWeight: '600' },
  noticeBox: { backgroundColor: '#f0fdfa', borderWidth: 1, borderColor: '#99f6e4', padding: 10, borderRadius: 8, marginBottom: 10 },
  noticeText: { color: '#115e59', fontSize: 12 },
  errorBox: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', padding: 10, borderRadius: 8, marginBottom: 10 },
  errorText: { color: '#991b1b', fontSize: 12 },
});
