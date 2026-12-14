/** Small pure helpers shared by the admin lists. */

export type SortDir = "asc" | "desc";

export function sortRows<T>(rows: T[], value: (row: T) => number | string, dir: SortDir = "asc"): T[] {
  const copy = [...rows];
  copy.sort((a, b) => {
    const left = value(a);
    const right = value(b);
    if (typeof left === "number" && typeof right === "number") return dir === "asc" ? left - right : right - left;
    const result = String(left).localeCompare(String(right), "fa");
    return dir === "asc" ? result : -result;
  });
  return copy;
}

export function paginate<T>(rows: T[], page: number, size: number) {
  const safeSize = Math.max(1, Math.floor(size) || 10);
  const pages = Math.max(1, Math.ceil(rows.length / safeSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const start = (current - 1) * safeSize;
  return { rows: rows.slice(start, start + safeSize), page: current, pages, total: rows.length, from: rows.length ? start + 1 : 0, to: Math.min(start + safeSize, rows.length) };
}

function cell(value: string | number | null | undefined) {
  const text = value == null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV with a byte order mark so Excel shows Persian text correctly. */
export function toCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  return "\uFEFF" + [headers.map(cell).join(","), ...rows.map((row) => row.map(cell).join(","))].join("\r\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
