import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import {
  LanguageCode,
  ReminderChannel,
  bdtToPaisa,
  formatBdt,
  getDhakaBillingPeriod,
  getDhakaDueDate,
  getDhakaMonthBounds,
  isValidBangladeshPhone,
  maskEmail,
  maskPhone,
  normalizeBangladeshPhone,
  paisaToBdt,
} from '@bashabari/shared';
import { createApiApp } from '../apps/api/src/app.ts';
import { validateTemplatePlaceholders } from '../apps/api/src/lib/providers/messagingProviders.ts';
import { getGatewayCapabilities, getPaymentProviderMode } from '../apps/api/src/lib/providers/paymentProviders.ts';

describe('Shared Bangladesh Domain Helpers', () => {
  it('computes integer minor-unit BDT arithmetic accurately (BDT 15,000 - BDT 5,000 = BDT 10,000)', () => {
    const invoiceTotalPaisa = bdtToPaisa(15000);
    const installmentPaisa = bdtToPaisa(5000);
    const remainingPaisa = invoiceTotalPaisa - installmentPaisa;

    expect(invoiceTotalPaisa).toBe(1_500_000);
    expect(installmentPaisa).toBe(500_000);
    expect(remainingPaisa).toBe(1_000_000);
    expect(paisaToBdt(remainingPaisa)).toBe(10000);
    expect(formatBdt(remainingPaisa)).toBe('BDT 10,000');
  });

  it('normalizes and validates Bangladesh mobile numbers while masking sensitive views', () => {
    expect(normalizeBangladeshPhone('01711-223344')).toBe('+8801711223344');
    expect(normalizeBangladeshPhone('8801812345678')).toBe('+8801812345678');
    expect(isValidBangladeshPhone('01711223344')).toBe(true);
    expect(isValidBangladeshPhone('01211223344')).toBe(false);

    expect(maskPhone('+8801711223344')).toBe('+88017****344');
    expect(maskEmail('tariq.homeowner@bashabari.bd')).toBe('ta***@bashabari.bd');
  });

  it('calculates Asia/Dhaka month bounds and due dates reliably across UTC boundaries', () => {
    // 2026-10-31 18:30:00 UTC is 2026-11-01 00:30:00 Asia/Dhaka
    const dhakaNovStart = new Date('2026-10-31T18:30:00.000Z');
    expect(getDhakaBillingPeriod(dhakaNovStart)).toBe('2026-11');

    const bounds = getDhakaMonthBounds('2026-11');
    expect(bounds.startUtc.toISOString()).toBe('2026-10-31T18:00:00.000Z');
    expect(bounds.endUtc.toISOString()).toBe('2026-11-30T18:00:00.000Z');

    const due = getDhakaDueDate('2026-11', 10);
    expect(due.toISOString()).toBe('2026-11-10T17:59:59.000Z');
  });

  it('validates notification template placeholders against safe whitelist', () => {
    const valid = validateTemplatePlaceholders(
      'Hi {{tenantName}}, rent {{remainingAmountBdt}} due {{dueDate}} for {{homeId}}. Pay: {{actionUrl}}',
    );
    expect(valid.valid).toBe(true);

    const invalid = validateTemplatePlaceholders('Hello {{tenantName}}, token {{secretApiKey}}');
    expect(invalid.valid).toBe(false);
    expect(invalid.invalidTokens).toContain('secretApiKey');
  });
});

describe('Payment & Messaging Provider Mode Safety', () => {
  it('defaults safely to simulator mode and refuses live simulation without credentials', () => {
    const prevMode = process.env.PAYMENT_PROVIDER_MODE;
    try {
      delete process.env.PAYMENT_PROVIDER_MODE;
      expect(getPaymentProviderMode()).toBe('simulator');
      const simCaps = getGatewayCapabilities();
      expect(simCaps.find((g) => g.provider === 'bkash')?.checkoutSupported).toBe(true);

      process.env.PAYMENT_PROVIDER_MODE = 'live';
      expect(getPaymentProviderMode()).toBe('live');
      const liveCaps = getGatewayCapabilities();
      expect(liveCaps.find((g) => g.provider === 'bkash')?.configured).toBe(false);
      expect(liveCaps.find((g) => g.provider === 'bkash')?.checkoutSupported).toBe(false);
      expect(liveCaps.find((g) => g.provider === 'nagad')?.checkoutSupported).toBe(false);
    } finally {
      if (prevMode === undefined) delete process.env.PAYMENT_PROVIDER_MODE;
      else process.env.PAYMENT_PROVIDER_MODE = prevMode;
    }
  });
});

describe('API HTTP Surface, CSRF Protection, and Honest DB Health', () => {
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
  });

  it('reports honest MySQL connection status on /api/v1/health', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      service: string;
      dbStatus: string;
      setupCommands: string[];
    };
    expect(body.service).toBe('bashabari-api');
    expect(['connected', 'unconfigured', 'unreachable']).toContain(body.dbStatus);
    expect(body.setupCommands).toContain('npx prisma migrate deploy');
  });

  it('exposes explicit payment gateway capabilities', async () => {
    const res = await fetch(`${baseUrl}/api/v1/payments/capabilities`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      mode: string;
      gateways: Array<{ provider: string; label: string }>;
    };
    expect(body.gateways.map((g) => g.provider)).toEqual(['bkash', 'nagad', 'rocket', 'card', 'bank']);
    expect(LanguageCode.EN).toBe('EN');
    expect(ReminderChannel.SMS).toBe('SMS');
  });

  it('rejects cookie-authenticated mutations lacking matching Origin or X-Requested-With', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: 'bashabari_session=fake-cookie-token',
        Origin: 'https://evil-attacker.example',
      },
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('CSRF_FAILED');
  });

  it('enforces authentication on protected homeowner, tenant, and admin routes', async () => {
    const endpoints = ['/api/v1/homeowner/dashboard', '/api/v1/tenant/dashboard', '/api/v1/admin/users'];
    for (const ep of endpoints) {
      const res = await fetch(`${baseUrl}${ep}`);
      // Without MySQL or without token, middleware returns 401 UNAUTHENTICATED before hitting DB
      expect(res.status).toBe(401);
    }
  });
});
