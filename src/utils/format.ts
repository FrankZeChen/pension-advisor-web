export function formatYuan(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '¥0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}¥${abs.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatWan(valueYuan: number, decimals = 1): string {
  if (!Number.isFinite(valueYuan)) return '0万元';
  const wan = valueYuan / 10000;
  return `${wan.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}万元`;
}

export function formatWanShort(valueYuan: number): string {
  if (!Number.isFinite(valueYuan)) return '0万';
  const wan = valueYuan / 10000;
  if (Math.abs(wan) >= 100) return `${wan.toFixed(0)}万`;
  return `${wan.toFixed(1)}万`;
}

export function formatPct(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}
