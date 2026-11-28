'use client';

import { createApiClient } from '@bashabari/shared/apiClient';

export const webApi = createApiClient({
  baseUrl: '',
});

export function formatMoney(paisa: number): string {
  const bdt = paisa / 100;
  return `BDT ${bdt.toLocaleString('en-BD', {
    minimumFractionDigits: bdt % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
