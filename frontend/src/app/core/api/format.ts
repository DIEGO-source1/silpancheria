import type { ApiNumber } from './contracts';

const amountFormatter = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 });
const moneyFormatter = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function asNumber(value: ApiNumber): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMoney(value: ApiNumber): string {
  return `Bs ${moneyFormatter.format(asNumber(value))}`;
}

export function formatAmount(value: ApiNumber): string {
  return amountFormatter.format(asNumber(value));
}
