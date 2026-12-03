import * as XLSX from "xlsx";
import { MeterRecord } from "../types";
import { parseCsvLine } from "./csvParser";

export type IdPelMatchCategory =
  | "WILL_COMPLETE"
  | "ALREADY_COMPLETED"
  | "NOT_FOUND";

export interface UploadedIdPelEntry {
  idPel: string;
  rawText: string;
  rowNumber: number;
}

export interface IdPelMatchPreviewItem {
  idPel: string;
  rowNumber: number;
  category: IdPelMatchCategory;
  matchedCount: number;
  alreadyDoneCount: number;
  willUpdateCount: number;
  sampleMeter?: {
    id: string;
    namaPelanggan: string;
    tarif: string;
    daya: number;
    pnj: string;
    status: MeterRecord["status"];
    petugas: string;
    jenis: MeterRecord["jenis"];
  };
}

export interface IdPelMatchSummary {
  totalRawRows: number;
  totalUniqueIds: number;
  duplicateCount: number;
  willCompleteIdsCount: number;
  willCompleteRecordsCount: number;
  alreadyCompletedIdsCount: number;
  alreadyCompletedRecordsCount: number;
  notFoundIdsCount: number;
  items: IdPelMatchPreviewItem[];
  willCompleteIdSet: Set<string>;
}

export interface ParsedExcelWorkbookData {
  sheetNames: string[];
  sheets: Record<string, string[][]>;
}

export interface DetectedColumnInfo {
  index: number;
  colLetter: string;
  label: string;
  sample: string;
}

export interface ColumnDetectionResult {
  colIndex: number;
  headerRowIndex: number;
  hasHeader: boolean;
  columns: DetectedColumnInfo[];
}

/**
 * Normalizes an ID Pelanggan value from Excel/CSV/Text into a clean comparable string.
 * Preserves leading zeros while trimming whitespace, apostrophes, and trailing ".0".
 */
export function normalizeIdPel(value: unknown): string {
  if (value === null || value === undefined) return "";

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "";
    // PLN ID Pel is typically a 12-digit integer (well within MAX_SAFE_INTEGER)
    if (Math.abs(value - Math.round(value)) < 1e-6) {
      return String(Math.round(value));
    }
    return String(value).trim();
  }

  let str = String(value).trim();
  if (!str) return "";

  // Remove leading single/double quotes (Excel text prefix like '411340318513)
  str = str.replace(/^['"]+|['"]+$/g, "").trim();

  // Remove trailing ".0" or ".00" added by float conversion
  if (/^\d+\.0+$/.test(str)) {
    str = str.replace(/\.0+$/, "");
  }

  // Handle scientific notation if a CSV exported large integers like 4.1134E+11
  if (/^\d+(?:[.,]\d+)?[eE][+-]?\d+$/.test(str)) {
    const parsedNum = Number(str.replace(",", "."));
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      return String(Math.round(parsedNum));
    }
  }

  // Strip internal spaces/dashes for pure digit IDs
  const stripped = str.replace(/[\s-]+/g, "");
  if (/^\d+$/.test(stripped)) {
    return stripped;
  }

  return str.toUpperCase();
}

function getExcelColLetter(index: number): string {
  let letter = "";
  let n = index;
  while (n >= 0) {
    letter = String.fromCharCode((n % 26) + 65) + letter;
    n = Math.floor(n / 26) - 1;
  }
  return letter;
}

function cellToCleanString(cell: unknown): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "number") {
    if (!Number.isFinite(cell)) return "";
    if (Math.abs(cell - Math.round(cell)) < 1e-6) {
      return String(Math.round(cell));
    }
    return String(cell);
  }
  return String(cell).trim();
}

/**
 * Parses an Excel (.xlsx/.xls) or CSV buffer into raw 2D string rows per sheet.
 */
export function parseExcelOrCsvRows(
  buffer: ArrayBuffer,
  fileName: string
): ParsedExcelWorkbookData {
  const lowerName = fileName.toLowerCase();
  const isCsv = lowerName.endsWith(".csv") || lowerName.endsWith(".txt");

  if (isCsv) {
    const decoder = new TextDecoder("utf-8");
    const text = decoder.decode(buffer);
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const rows = lines.map((line) => parseCsvLine(line));
    return {
      sheetNames: ["CSV Data"],
      sheets: { "CSV Data": rows },
    };
  }

  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetNames = workbook.SheetNames || [];
  const sheets: Record<string, string[][]> = {};

  for (const name of sheetNames) {
    const ws = workbook.Sheets[name];
    if (!ws) continue;
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      raw: true,
      defval: "",
    });
    const cleanRows = rawRows
      .map((row) => (Array.isArray(row) ? row.map(cellToCleanString) : []))
      .filter((row) => row.some((c) => c.trim().length > 0));
    sheets[name] = cleanRows;
  }

  return { sheetNames, sheets };
}

const ID_PEL_HEADER_REGEX =
  /^(id\s*pel|idpel|id_pel|id\s*pelanggan|id_pelanggan|idpelanggan|no\.?\s*pelanggan|no_pel|nopel)$/i;
const ID_PEL_PARTIAL_HEADER_REGEX =
  /(id\s*pel|idpel|id_pel|pelanggan)/i;
const NON_ID_HEADER_REGEX =
  /(nama|alamat|tarif|daya|jenis|meter|status|petugas|koordinat|kordinat|lat|long|lng|pnj|tanggal)/i;

/**
 * Auto-detects header row and the ID Pel column from parsed 2D rows.
 */
export function detectIdPelColumn(rows: string[][]): ColumnDetectionResult {
  if (!rows || rows.length === 0) {
    return { colIndex: 0, headerRowIndex: -1, hasHeader: false, columns: [] };
  }

  const maxCols = rows.reduce((max, r) => Math.max(max, r.length), 0);
  if (maxCols === 0) {
    return { colIndex: 0, headerRowIndex: -1, hasHeader: false, columns: [] };
  }

  let headerRowIndex = -1;
  let detectedColIndex = -1;

  // Scan first 10 rows for an explicit ID Pel header
  const scanLimit = Math.min(10, rows.length);
  for (let r = 0; r < scanLimit; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const cell = (row[c] || "").trim();
      if (!cell) continue;
      if (ID_PEL_HEADER_REGEX.test(cell)) {
        headerRowIndex = r;
        detectedColIndex = c;
        break;
      }
    }
    if (detectedColIndex !== -1) break;
  }

  // Secondary header scan (partial match like "ID PEL (12 DIGIT)" without "NAMA")
  if (detectedColIndex === -1) {
    for (let r = 0; r < scanLimit; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const cell = (row[c] || "").trim();
        if (!cell) continue;
        if (
          ID_PEL_PARTIAL_HEADER_REGEX.test(cell) &&
          !/nama|alamat/i.test(cell)
        ) {
          headerRowIndex = r;
          detectedColIndex = c;
          break;
        }
      }
      if (detectedColIndex !== -1) break;
    }
  }

  // Check if row 0 looks like a general table header even if ID Pel header wasn't matched
  if (headerRowIndex === -1 && rows.length > 1) {
    const firstRowTextCount = rows[0].filter(
      (c) => c.trim().length > 0 && NON_ID_HEADER_REGEX.test(c.trim())
    ).length;
    if (firstRowTextCount >= 1) {
      headerRowIndex = 0;
    }
  }

  const dataStartRow = headerRowIndex >= 0 ? headerRowIndex + 1 : 0;

  // Heuristic data-content scan if header didn't pinpoint the column
  if (detectedColIndex === -1) {
    let bestScore = -1;
    for (let c = 0; c < maxCols; c++) {
      let score = 0;
      const sampleEnd = Math.min(rows.length, dataStartRow + 25);
      for (let r = dataStartRow; r < sampleEnd; r++) {
        const norm = normalizeIdPel(rows[r]?.[c]);
        if (/^\d{10,14}$/.test(norm)) {
          score += norm.startsWith("4") ? 3 : 2;
        } else if (/^\d{8,15}$/.test(norm)) {
          score += 1;
        }
      }
      if (score > bestScore && score > 0) {
        bestScore = score;
        detectedColIndex = c;
      }
    }
  }

  if (detectedColIndex === -1) {
    detectedColIndex = 0;
  }

  const columns: DetectedColumnInfo[] = [];
  for (let c = 0; c < maxCols; c++) {
    const colLetter = getExcelColLetter(c);
    const headerText =
      headerRowIndex >= 0 ? (rows[headerRowIndex]?.[c] || "").trim() : "";
    let sample = "";
    for (let r = dataStartRow; r < Math.min(rows.length, dataStartRow + 10); r++) {
      const val = (rows[r]?.[c] || "").trim();
      if (val) {
        sample = val;
        break;
      }
    }
    columns.push({
      index: c,
      colLetter,
      label: headerText ? `Kolom ${colLetter} (${headerText})` : `Kolom ${colLetter}`,
      sample,
    });
  }

  return {
    colIndex: detectedColIndex,
    headerRowIndex,
    hasHeader: headerRowIndex >= 0,
    columns,
  };
}

/**
 * Extracts normalized ID Pel entries from a selected column in parsed rows.
 */
export function extractIdPelFromRows(
  rows: string[][],
  colIndex: number,
  startRowIndex: number
): UploadedIdPelEntry[] {
  const entries: UploadedIdPelEntry[] = [];
  for (let r = startRowIndex; r < rows.length; r++) {
    const raw = (rows[r]?.[colIndex] || "").trim();
    if (!raw) continue;

    // Skip accidental header labels
    if (
      ID_PEL_HEADER_REGEX.test(raw) ||
      /^(no\.?|nomor)$/i.test(raw)
    ) {
      continue;
    }

    const normalized = normalizeIdPel(raw);
    if (!normalized) continue;

    entries.push({
      idPel: normalized,
      rawText: raw,
      rowNumber: r + 1,
    });
  }
  return entries;
}

/**
 * Parses pasted ID Pel text (one per line, or separated by comma/semicolon/tab/spaces).
 */
export function parsePastedIdPelText(text: string): UploadedIdPelEntry[] {
  if (!text || !text.trim()) return [];
  const tokens = text
    .split(/[\r\n,;\t]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const entries: UploadedIdPelEntry[] = [];
  tokens.forEach((raw, idx) => {
    if (ID_PEL_HEADER_REGEX.test(raw)) return;
    const normalized = normalizeIdPel(raw);
    if (normalized) {
      entries.push({
        idPel: normalized,
        rawText: raw,
        rowNumber: idx + 1,
      });
    }
  });
  return entries;
}

/**
 * Matches uploaded ID Pel list against master kWh meter dataset without modifying anything yet.
 * Rules:
 * - Matching ID Pel & master status !== "SELESAI" -> WILL_COMPLETE (auto-turns SELESAI / Hijau)
 * - Matching ID Pel & master status === "SELESAI" -> ALREADY_COMPLETED (remains unchanged)
 * - ID Pel not found in master -> NOT_FOUND (no change)
 */
export function analyzeIdPelMatch(
  uploadedEntries: UploadedIdPelEntry[],
  masterMeters: MeterRecord[]
): IdPelMatchSummary {
  const masterMap = new Map<string, MeterRecord[]>();
  for (const m of masterMeters) {
    const key = normalizeIdPel(m.idPelanggan);
    if (!key) continue;
    const list = masterMap.get(key);
    if (list) {
      list.push(m);
    } else {
      masterMap.set(key, [m]);
    }
  }

  const uniqueEntriesMap = new Map<string, UploadedIdPelEntry>();
  for (const entry of uploadedEntries) {
    if (!uniqueEntriesMap.has(entry.idPel)) {
      uniqueEntriesMap.set(entry.idPel, entry);
    }
  }

  const totalRawRows = uploadedEntries.length;
  const totalUniqueIds = uniqueEntriesMap.size;
  const duplicateCount = Math.max(0, totalRawRows - totalUniqueIds);

  let willCompleteIdsCount = 0;
  let willCompleteRecordsCount = 0;
  let alreadyCompletedIdsCount = 0;
  let alreadyCompletedRecordsCount = 0;
  let notFoundIdsCount = 0;

  const items: IdPelMatchPreviewItem[] = [];
  const willCompleteIdSet = new Set<string>();

  uniqueEntriesMap.forEach((entry) => {
    const matchedRecords = masterMap.get(entry.idPel);
    if (!matchedRecords || matchedRecords.length === 0) {
      notFoundIdsCount++;
      items.push({
        idPel: entry.idPel,
        rowNumber: entry.rowNumber,
        category: "NOT_FOUND",
        matchedCount: 0,
        alreadyDoneCount: 0,
        willUpdateCount: 0,
      });
      return;
    }

    const willUpdateRecords = matchedRecords.filter((m) => m.status !== "SELESAI");
    const alreadyDoneRecords = matchedRecords.filter((m) => m.status === "SELESAI");
    const sample = willUpdateRecords[0] || matchedRecords[0];

    if (willUpdateRecords.length > 0) {
      willCompleteIdsCount++;
      willCompleteRecordsCount += willUpdateRecords.length;
      alreadyCompletedRecordsCount += alreadyDoneRecords.length;
      willCompleteIdSet.add(entry.idPel);

      items.push({
        idPel: entry.idPel,
        rowNumber: entry.rowNumber,
        category: "WILL_COMPLETE",
        matchedCount: matchedRecords.length,
        alreadyDoneCount: alreadyDoneRecords.length,
        willUpdateCount: willUpdateRecords.length,
        sampleMeter: {
          id: sample.id,
          namaPelanggan: sample.namaPelanggan,
          tarif: sample.tarif,
          daya: sample.daya,
          pnj: sample.pnj,
          status: sample.status,
          petugas: sample.petugas,
          jenis: sample.jenis,
        },
      });
    } else {
      alreadyCompletedIdsCount++;
      alreadyCompletedRecordsCount += alreadyDoneRecords.length;

      items.push({
        idPel: entry.idPel,
        rowNumber: entry.rowNumber,
        category: "ALREADY_COMPLETED",
        matchedCount: matchedRecords.length,
        alreadyDoneCount: alreadyDoneRecords.length,
        willUpdateCount: 0,
        sampleMeter: {
          id: sample.id,
          namaPelanggan: sample.namaPelanggan,
          tarif: sample.tarif,
          daya: sample.daya,
          pnj: sample.pnj,
          status: sample.status,
          petugas: sample.petugas,
          jenis: sample.jenis,
        },
      });
    }
  });

  // Sort items so actionable updates appear first, then already completed, then not found
  const priority: Record<IdPelMatchCategory, number> = {
    WILL_COMPLETE: 0,
    ALREADY_COMPLETED: 1,
    NOT_FOUND: 2,
  };
  items.sort((a, b) => priority[a.category] - priority[b.category] || a.rowNumber - b.rowNumber);

  return {
    totalRawRows,
    totalUniqueIds,
    duplicateCount,
    willCompleteIdsCount,
    willCompleteRecordsCount,
    alreadyCompletedIdsCount,
    alreadyCompletedRecordsCount,
    notFoundIdsCount,
    items,
    willCompleteIdSet,
  };
}

/**
 * Applies matched ID Pel updates to masterMeters:
 * - Only records whose normalized idPelanggan is in targetIdSet AND status !== "SELESAI" are updated to "SELESAI".
 * - Already "SELESAI" records and non-matching records remain untouched (exact same object reference).
 */
export function applyIdPelMatchToMeters(
  masterMeters: MeterRecord[],
  targetIdSet: Set<string>
): {
  updatedMeters: MeterRecord[];
  newlyCompletedMeters: MeterRecord[];
} {
  const nowIso = new Date().toISOString();
  const newlyCompletedMeters: MeterRecord[] = [];

  const updatedMeters = masterMeters.map((m) => {
    const key = normalizeIdPel(m.idPelanggan);
    if (!key || !targetIdSet.has(key)) {
      return m;
    }

    // If already SELESAI, make zero changes ("tetap seperti sebelumnya")
    if (m.status === "SELESAI") {
      return m;
    }

    const updatedRecord: MeterRecord = {
      ...m,
      status: "SELESAI",
      kendala: "",
      updatedAt: nowIso,
    };
    newlyCompletedMeters.push(updatedRecord);
    return updatedRecord;
  });

  return { updatedMeters, newlyCompletedMeters };
}

/**
 * Downloads a sample Excel template containing only the ID Pel column.
 */
export function downloadIdPelFilterTemplate(sampleMeters: MeterRecord[]): void {
  const rows = (sampleMeters.length > 0 ? sampleMeters.slice(0, 5) : []).map((m) => ({
    "ID Pel": m.idPelanggan,
  }));

  if (rows.length === 0) {
    rows.push(
      { "ID Pel": "411340318513" },
      { "ID Pel": "411340318514" },
      { "ID Pel": "411340318515" }
    );
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [{ wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Filter ID Pel");
  XLSX.writeFile(wb, "Template_Upload_ID_Pel_GM_Mobile.xlsx");
}

/**
 * Exports matching analysis report as an Excel file (.xlsx).
 */
export function exportIdPelMatchReport(items: IdPelMatchPreviewItem[]): void {
  const rows = items.map((item, idx) => ({
    No: idx + 1,
    "Baris Excel": item.rowNumber,
    "ID Pel": item.idPel,
    "Nama Pelanggan (Master)": item.sampleMeter?.namaPelanggan || "-",
    "Tarif / Daya": item.sampleMeter
      ? `${item.sampleMeter.tarif} / ${item.sampleMeter.daya} VA`
      : "-",
    "PNJ / Lokasi": item.sampleMeter?.pnj || "-",
    "Status Sebelumnya": item.sampleMeter?.status || "TIDAK TERDAFTAR",
    "Hasil Pencocokan":
      item.category === "WILL_COMPLETE"
        ? "COCOK - DIUBAH JADI SELESAI (HIJAU)"
        : item.category === "ALREADY_COMPLETED"
        ? "COCOK - SUDAH SELESAI (TETAP)"
        : "TIDAK SAMA - TIDAK ADA PERUBAHAN",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 18 },
    { wch: 28 },
    { wch: 16 },
    { wch: 28 },
    { wch: 18 },
    { wch: 36 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Hasil Filter ID Pel");
  XLSX.writeFile(
    wb,
    `Hasil_Filter_ID_Pel_GM_Mobile_${new Date().toISOString().split("T")[0]}.xlsx`
  );
}
