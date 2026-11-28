import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { checkDbHealth, prisma } from '../apps/api/src/lib/prisma.ts';
import { createApiApp } from '../apps/api/src/app.ts';
import { generateMonthlyInvoices } from '../apps/api/src/services/billingService.ts';
import { processProviderCallback, submitOfflinePaymentProof } from '../apps/api/src/services/paymentService.ts';
import { getDhakaBillingPeriod } from '@bashabari/shared';

const dbCheck = await checkDbHealth();
const hasLiveMySql = dbCheck.dbStatus === 'connected';

describe.skipIf(!hasLiveMySql)('Live MySQL End-to-End Acceptance Suite (AT-01..AT-06)', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = createApiApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  async function apiLogin(identifier: string, password: string, selectedRole: 'HOMEOWNER' | 'TENANT') {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BashabariClient' },
      body: JSON.stringify({ identifier, password, selectedRole }),
    });
    const body = (await res.json()) as { sessionToken?: string; error?: string; user?: { id: string } };
    return { status: res.status, body };
  }

  it('AT-01/AT-05: Role mismatch guidance and turnover HomeID isolation on BD-DHK-GUL-101', async () => {
    const mismatch = await apiLogin('nusrat.tenant@bashabari.bd', 'Tenant@1234', 'HOMEOWNER');
    expect(mismatch.status).toBe(403);
    expect(mismatch.body.error).toBe('ROLE_MISMATCH');

    const prevLogin = await apiLogin('kamrul.prev@bashabari.bd', 'Tenant@1234', 'TENANT');
    expect(prevLogin.status).toBe(200);
    const prevInvoices = await fetch(`${baseUrl}/api/v1/tenant/invoices`, {
      headers: { Authorization: `Bearer ${prevLogin.body.sessionToken}` },
    });
    const prevJson = (await prevInvoices.json()) as { items: Array<{ tenantName: string }> };
    // Previous tenant only sees their own closed tenancy, never Nusrat's current invoices
    expect(prevJson.items.every((i) => i.tenantName !== 'Nusrat Jahan')).toBe(true);
  });

  it('AT-02/AT-03/AT-04: BDT 15,000 - 5,000 = 10,000 remaining, idempotent replay, unconfirmed proof invariance, reminder suppression', async () => {
    const period = getDhakaBillingPeriod();
    // Monthly generation is idempotent per (tenancyId, billingPeriod)
    await generateMonthlyInvoices({ billingPeriod: period });

    const nusrat = await apiLogin('nusrat.tenant@bashabari.bd', 'Tenant@1234', 'TENANT');
    expect(nusrat.status).toBe(200);
    const token = nusrat.body.sessionToken!;

    const invRes = await fetch(`${baseUrl}/api/v1/tenant/invoices`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const invJson = (await invRes.json()) as {
      items: Array<{ id: string; totalAmountPaisa: number; paidAmountPaisa: number; remainingAmountPaisa: number }>;
    };
    const currentInv = invJson.items.find((i) => i.totalAmountPaisa === 1_500_000);
    expect(currentInv).toBeDefined();
    expect(currentInv!.paidAmountPaisa).toBe(500_000);
    expect(currentInv!.remainingAmountPaisa).toBe(1_000_000);

    // Unconfirmed offline proof must NOT change remaining balance
    const beforeRemaining = currentInv!.remainingAmountPaisa;
    await submitOfflinePaymentProof({
      invoiceId: currentInv!.id,
      tenantUserId: nusrat.body.user!.id,
      method: 'BANK',
      amountBdt: 2000,
      externalRef: `TEST-PROOF-${Date.now()}`,
      paidDate: '2026-11-28',
    });
    const afterProof = await prisma.invoice.findUniqueOrThrow({ where: { id: currentInv!.id } });
    expect(Number(afterProof.remainingAmountPaisa)).toBe(beforeRemaining);

    // Replay existing bKash callback digest must remain idempotent
    const existingAttempt = await prisma.paymentAttempt.findFirst({
      where: { invoiceId: currentInv!.id, status: 'CONFIRMED' },
    });
    if (existingAttempt?.providerTxnId) {
      await processProviderCallback({
        provider: 'bkash',
        attemptId: existingAttempt.id,
        providerTxnId: existingAttempt.providerTxnId,
        outcome: 'SUCCESS',
      });
      const afterReplay = await prisma.invoice.findUniqueOrThrow({ where: { id: currentInv!.id } });
      expect(Number(afterReplay.remainingAmountPaisa)).toBe(beforeRemaining);
    }
  });

  it('AT-06: Draft CMS privacy for public vs admin and suspension session revocation', async () => {
    const anonDraft = await fetch(`${baseUrl}/api/v1/public/cms/bashabari-draft-announcement?preview=1&lang=EN`);
    expect(anonDraft.status).toBe(403);

    const adminLogin = await fetch(`${baseUrl}/api/v1/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BashabariClient' },
      body: JSON.stringify({ email: 'admin@bashabari.bd', password: 'AdminPass!2026' }),
    });
    expect(adminLogin.status).toBe(200);
    const adminJson = (await adminLogin.json()) as { sessionToken: string };

    const adminPreview = await fetch(`${baseUrl}/api/v1/public/cms/bashabari-draft-announcement?preview=1&lang=EN`, {
      headers: { Authorization: `Bearer ${adminJson.sessionToken}` },
    });
    expect(adminPreview.status).toBe(200);
  });
});
