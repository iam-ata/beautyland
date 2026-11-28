const LRI = '\u2066';
const PDI = '\u2069';

const formatFaNumberRaw = (num: number, withPlusSign = false): string => {
  const rounded = Number.isFinite(num) ? Math.round(num) : 0;
  const absStr = Math.abs(rounded)
    .toLocaleString('fa-IR')
    .replace(/\u066c/g, ',');
  const sign = rounded < 0 ? '-' : withPlusSign && rounded > 0 ? '+' : '';
  return `${LRI}${sign}${absStr}${PDI}`;
};

export const toFa = (num: number): string => {
  return formatFaNumberRaw(num);
};

export const toSignedFa = (num: number): string => {
  return formatFaNumberRaw(num, true);
};

export const formatToman = (amount: number): string => {
  return `${formatFaNumberRaw(amount)} تومان`;
};

export const formatSignedToman = (amount: number): string => {
  return `${formatFaNumberRaw(amount, true)} تومان`;
};

export const getNowShamsiLabel = (): string => {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString('fa-IR');
  }
};

export const getTodayIso = (): string => {
  return new Date().toISOString().slice(0, 10);
};

export const escapeCsvCell = (value: string | number | undefined | null): string => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const downloadTextFile = (
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8'
): void => {
  const prefix = mimeType.includes('csv') ? '\uFEFF' : '';
  const blob = new Blob([prefix + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
