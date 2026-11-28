export const escapeCsvCell = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  let str: string;
  if (typeof val === 'string') {
    str = val;
  } else if (typeof val === 'number' || typeof val === 'boolean') {
    str = String(val);
  } else {
    str = JSON.stringify(val);
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const serializeCsvRows = (headers: string[], rows: unknown[][]): string => {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) =>
    headers.map((_, idx) => escapeCsvCell(row[idx])).join(',')
  );
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
};

export interface ParsedCsvData {
  headers: string[];
  rows: string[][];
}

export const parseCsvText = (raw: string): ParsedCsvData => {
  const clean = raw.replace(/^\uFEFF/, '');
  if (!clean.trim()) {
    return { headers: [], rows: [] };
  }

  const allRows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell);
      allRows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      allRows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    allRows.push(currentRow);
  }

  const nonEmptyRows = allRows.filter(
    (r) => !(r.length === 1 && r[0].trim() === '')
  );
  if (nonEmptyRows.length === 0) {
    return { headers: [], rows: [] };
  }

  const [rawHeaders, ...dataRows] = nonEmptyRows;
  const headers = rawHeaders.map((h) => h.trim());
  const normalizedRows = dataRows.map((row) =>
    headers.map((_, idx) => (row[idx] !== undefined ? row[idx] : ''))
  );

  return { headers, rows: normalizedRows };
};

export const parseCsvObjects = (
  raw: string
): { headers: string[]; records: Record<string, string>[] } => {
  const { headers, rows } = parseCsvText(raw);
  const records = rows.map((row) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) rec[h] = row[idx] ?? '';
    });
    return rec;
  });
  return { headers, records };
};
