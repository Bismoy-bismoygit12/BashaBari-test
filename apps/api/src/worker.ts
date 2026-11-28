import 'dotenv/config';
import crypto from 'node:crypto';
import { getDhakaBillingPeriod } from '@bashabari/shared';
import { checkDbHealth } from './lib/prisma.ts';
import { enqueueWorkerJob, runDueWorkerBatch } from './services/workerService.ts';

const WORKER_ID = `worker-${process.pid}-${crypto.randomBytes(3).toString('hex')}`;
const POLL_MS = Number(process.env.WORKER_POLL_MS || 5000);

async function tick() {
  const health = await checkDbHealth();
  if (health.dbStatus !== 'connected') {
    console.warn(`[Bashabari Worker] Waiting for MySQL (${health.dbStatus}): ${health.message || ''}`);
    return;
  }

  const period = getDhakaBillingPeriod();
  await enqueueWorkerJob({
    jobType: 'GENERATE_MONTHLY_INVOICES',
    occurrenceKey: `MONTHLY_INVOICE:${period}`,
    payload: { billingPeriod: period },
  });

  const res = await runDueWorkerBatch(WORKER_ID, 25);
  if (res.claimed > 0) {
    console.log(`[Bashabari Worker] processed batch:`, res);
  }
}

async function main() {
  const once = process.argv.includes('--once');
  await tick();
  if (once) {
    process.exit(0);
  }
  setInterval(() => {
    tick().catch((err) => console.error('[Bashabari Worker Error]', err));
  }, POLL_MS);
}

main().catch((err) => {
  console.error('[Bashabari Worker Fatal]', err);
  process.exit(1);
});
