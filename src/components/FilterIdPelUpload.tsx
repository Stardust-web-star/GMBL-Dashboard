import React, { useState, useMemo, useRef } from "react";
import {
  FileCheck2,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  MapPin,
  Download,
  Search,
  AlertCircle,
  X,
  ClipboardList,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Ban,
  MinusCircle,
  ArrowRight,
} from "lucide-react";
import { MeterRecord } from "../types";
import {
  parseExcelOrCsvRows,
  detectIdPelColumn,
  extractIdPelFromRows,
  parsePastedIdPelText,
  analyzeIdPelMatch,
  applyIdPelMatchToMeters,
  downloadIdPelFilterTemplate,
  exportIdPelMatchReport,
  ParsedExcelWorkbookData,
  IdPelMatchCategory,
} from "../utils/idPelMatcher";

interface Props {
  meters: MeterRecord[];
  onApplyCompletedMeters: (
    updatedMeters: MeterRecord[],
    newlyCompletedMeters: MeterRecord[]
  ) => Promise<void> | void;
  onGoToMap: () => void;
}

type FilterCategory = "ALL" | IdPelMatchCategory;

export const FilterIdPelUpload: React.FC<Props> = ({
  meters,
  onApplyCompletedMeters,
  onGoToMap,
}) => {
  const [inputMode, setInputMode] = useState<"file" | "paste">("file");
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [workbookData, setWorkbookData] = useState<ParsedExcelWorkbookData | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [selectedColIndex, setSelectedColIndex] = useState<number>(0);
  const [startRowIndex, setStartRowIndex] = useState<number>(0);

  const [pasteText, setPasteText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<{
    updatedCount: number;
    alreadyDoneCount: number;
    notFoundCount: number;
    timestamp: string;
  } | null>(null);

  const [filterCat, setFilterCat] = useState<FilterCategory>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentSheetRows = useMemo(() => {
    if (!workbookData || !selectedSheet) return [];
    return workbookData.sheets[selectedSheet] || [];
  }, [workbookData, selectedSheet]);

  const detectedColumnsInfo = useMemo(() => {
    if (!currentSheetRows.length) return null;
    return detectIdPelColumn(currentSheetRows);
  }, [currentSheetRows]);

  const handleSelectSheet = (sheetName: string, data: ParsedExcelWorkbookData) => {
    setSelectedSheet(sheetName);
    const rows = data.sheets[sheetName] || [];
    const det = detectIdPelColumn(rows);
    setSelectedColIndex(det.colIndex);
    setStartRowIndex(det.headerRowIndex >= 0 ? det.headerRowIndex + 1 : 0);
    setCurrentPage(1);
    setApplyResult(null);
  };

  const handleProcessFile = (file: File) => {
    const lower = file.name.toLowerCase();
    const isSupported =
      lower.endsWith(".xlsx") ||
      lower.endsWith(".xls") ||
      lower.endsWith(".csv") ||
      lower.endsWith(".txt");

    if (!isSupported) {
      setErrorMsg("Format file tidak didukung. Harap unggah file Excel (.xlsx, .xls) atau .csv.");
      return;
    }

    setErrorMsg(null);
    setApplyResult(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buffer = e.target?.result as ArrayBuffer;
        const parsed = parseExcelOrCsvRows(buffer, file.name);
        if (!parsed.sheetNames.length) {
          setErrorMsg("File Excel kosong atau tidak memiliki sheet yang dapat dibaca.");
          return;
        }
        const firstSheet = parsed.sheetNames[0];
        const firstRows = parsed.sheets[firstSheet] || [];
        if (firstRows.length === 0) {
          setErrorMsg("Tidak ada baris data yang ditemukan pada sheet pertama file Excel.");
          return;
        }

        setWorkbookData(parsed);
        handleSelectSheet(firstSheet, parsed);
      } catch (err: any) {
        setErrorMsg("Gagal membaca file Excel: " + (err?.message || String(err)));
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleResetInput = () => {
    setFileName(null);
    setWorkbookData(null);
    setSelectedSheet("");
    setPasteText("");
    setErrorMsg(null);
    setApplyResult(null);
    setFilterCat("ALL");
    setSearchTerm("");
    setCurrentPage(1);
  };

  // Uploaded ID Pel entries from active input mode
  const uploadedEntries = useMemo(() => {
    if (inputMode === "file") {
      if (!currentSheetRows.length) return [];
      return extractIdPelFromRows(currentSheetRows, selectedColIndex, startRowIndex);
    }
    return parsePastedIdPelText(pasteText);
  }, [inputMode, currentSheetRows, selectedColIndex, startRowIndex, pasteText]);

  // Live Match Analysis against Master Data
  const matchSummary = useMemo(() => {
    if (!uploadedEntries.length) return null;
    return analyzeIdPelMatch(uploadedEntries, meters);
  }, [uploadedEntries, meters]);

  // Filtered Preview Table Items
  const filteredItems = useMemo(() => {
    if (!matchSummary) return [];
    const q = searchTerm.trim().toLowerCase();
    return matchSummary.items.filter((item) => {
      if (filterCat !== "ALL" && item.category !== filterCat) return false;
      if (!q) return true;
      return (
        item.idPel.toLowerCase().includes(q) ||
        (item.sampleMeter?.namaPelanggan || "").toLowerCase().includes(q) ||
        (item.sampleMeter?.pnj || "").toLowerCase().includes(q)
      );
    });
  }, [matchSummary, filterCat, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const handleApplyMatches = async () => {
    if (!matchSummary || matchSummary.willCompleteIdSet.size === 0 || isApplying) return;

    setIsApplying(true);
    setErrorMsg(null);
    try {
      const snapshotAlreadyDone = matchSummary.alreadyCompletedRecordsCount;
      const snapshotNotFound = matchSummary.notFoundIdsCount;

      const { updatedMeters, newlyCompletedMeters } = applyIdPelMatchToMeters(
        meters,
        matchSummary.willCompleteIdSet
      );

      if (newlyCompletedMeters.length > 0) {
        await onApplyCompletedMeters(updatedMeters, newlyCompletedMeters);
      }

      setApplyResult({
        updatedCount: newlyCompletedMeters.length,
        alreadyDoneCount: snapshotAlreadyDone,
        notFoundCount: snapshotNotFound,
        timestamp: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      });
    } catch (err: any) {
      setErrorMsg("Gagal menerapkan perubahan ke master data: " + (err?.message || String(err)));
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
            <FileCheck2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <span>Filter &amp; Validasi ID Pel Excel</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Unggah file Excel berisi daftar ID Pelanggan untuk mencocokkan dan menandai titik lokasi kWh meter menjadi SELESAI (Hijau) secara otomatis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadIdPelFilterTemplate(meters)}
            className="flex items-center space-x-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer active:scale-95"
          >
            <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Unduh Template ID Pel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Rules Summary Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 p-3.5 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
              1. ID Pel Sama &amp; Belum Selesai
            </p>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400/90 mt-0.5 leading-relaxed">
              Titik lokasi kWh meter otomatis berubah menjadi <strong>SELESAI (Marker Hijau)</strong> di peta dan tabel master.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/20 p-3.5 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 shrink-0">
            <MinusCircle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-sky-900 dark:text-sky-300">
              2. ID Pel Sama &amp; Sudah Selesai
            </p>
            <p className="text-[11px] text-sky-700 dark:text-sky-400/90 mt-0.5 leading-relaxed">
              Tidak ada perubahan apa pun pada titik yang sudah selesai (data dan riwayat tetap seperti sebelumnya).
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
            <Ban className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              3. ID Pel Tidak Sama
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Jika ID Pel tidak ditemukan pada Master Data SIGAP METER, data diabaikan dan tidak terjadi perubahan apa pun.
            </p>
          </div>
        </div>
      </div>

      {/* Upload / Paste Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        {/* Input Mode Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-4 pt-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setInputMode("file");
                setCurrentPage(1);
                setApplyResult(null);
              }}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-t-xl border-t border-x transition-colors cursor-pointer ${
                inputMode === "file"
                  ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-emerald-600 dark:text-emerald-400"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload File Excel (.xlsx / .xls / .csv)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setInputMode("paste");
                setCurrentPage(1);
                setApplyResult(null);
              }}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-t-xl border-t border-x transition-colors cursor-pointer ${
                inputMode === "paste"
                  ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-emerald-600 dark:text-emerald-400"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Tempel Daftar ID Pel</span>
            </button>
          </div>

          {(fileName || pasteText.trim()) && (
            <button
              type="button"
              onClick={handleResetInput}
              className="mb-1.5 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="p-1 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-lg cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {inputMode === "file" ? (
            <div className="space-y-4">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                  isDragging
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                    : "border-slate-300 dark:border-slate-700 hover:border-emerald-500/60 bg-slate-50/70 dark:bg-slate-950/40 hover:bg-slate-100/70 dark:hover:bg-slate-950/70"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,.txt"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                <div className="mx-auto w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-2.5">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {fileName
                    ? `File Aktif: ${fileName}`
                    : "Klik atau Seret File Excel berisi ID Pel ke Sini"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-lg mx-auto">
                  Mendukung file <strong>.xlsx, .xls, .csv</strong> (satu kolom ID Pel atau tabel multi-kolom dengan header seperti <em>ID Pel / IDPEL / ID Pelanggan</em>).
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition-colors shadow-sm">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{fileName ? "Pilih File Excel Lain" : "Pilih File Excel"}</span>
                </span>
              </div>

              {/* Sheet & Column Controls once workbook is loaded */}
              {workbookData && detectedColumnsInfo && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Sheet Excel
                    </label>
                    <select
                      value={selectedSheet}
                      onChange={(e) => handleSelectSheet(e.target.value, workbookData)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {workbookData.sheetNames.map((name) => (
                        <option key={name} value={name}>
                          {name} ({(workbookData.sheets[name] || []).length} baris)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Kolom ID Pel (Otomatis Terdeteksi)
                    </label>
                    <select
                      value={selectedColIndex}
                      onChange={(e) => {
                        setSelectedColIndex(Number(e.target.value));
                        setCurrentPage(1);
                        setApplyResult(null);
                      }}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {detectedColumnsInfo.columns.map((col) => (
                        <option key={col.index} value={col.index}>
                          {col.label}
                          {col.sample ? ` — cth: ${col.sample}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Mulai Baca dari Baris
                    </label>
                    <select
                      value={startRowIndex}
                      onChange={(e) => {
                        setStartRowIndex(Number(e.target.value));
                        setCurrentPage(1);
                        setApplyResult(null);
                      }}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value={0}>Baris 1 (Tanpa Header)</option>
                      {[1, 2, 3, 4, 5].map((rIdx) =>
                        currentSheetRows.length > rIdx ? (
                          <option key={rIdx} value={rIdx}>
                            Baris {rIdx + 1} (Lewati {rIdx} baris header)
                          </option>
                        ) : null
                      )}
                    </select>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Tempelkan Daftar ID Pel (1 ID Pel per baris, atau pisahkan dengan koma/tab):
              </label>
              <textarea
                rows={6}
                value={pasteText}
                onChange={(e) => {
                  setPasteText(e.target.value);
                  setCurrentPage(1);
                  setApplyResult(null);
                }}
                placeholder={"411340318513\n411340318514\n411340318515"}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* Post-Apply Confirmation Banner */}
      {applyResult && (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0 shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                Pembaruan Selesai Diterapkan ({applyResult.timestamp})
              </h3>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                <strong>{applyResult.updatedCount} titik lokasi kWh meter</strong> berhasil diubah menjadi{" "}
                <strong>SELESAI (Hijau)</strong>. Sebanyak <strong>{applyResult.alreadyDoneCount} titik</strong> yang sebelumnya sudah selesai tetap tidak berubah, dan{" "}
                <strong>{applyResult.notFoundCount} ID Pel</strong> yang tidak cocok diabaikan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToMap}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-500 transition-all shrink-0 cursor-pointer active:scale-95"
          >
            <MapPin className="h-4 w-4" />
            <span>Lihat di Peta Lokasi</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Matching Analysis & Preview Table */}
      {matchSummary && (
        <div className="space-y-4">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total ID Pel Unik (Excel)
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                {matchSummary.totalUniqueIds.toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {matchSummary.duplicateCount > 0
                  ? `${matchSummary.totalRawRows} baris (${matchSummary.duplicateCount} duplikat)`
                  : `${matchSummary.totalRawRows} baris terbaca`}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Cocok &rarr; Jadi SELESAI (Hijau)
              </p>
              <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">
                {matchSummary.willCompleteRecordsCount.toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-1">
                {matchSummary.willCompleteIdsCount} ID Pel belum selesai akan di-update
              </p>
            </div>

            <div className="rounded-2xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/20 p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                Cocok &amp; Sudah SELESAI (Tetap)
              </p>
              <p className="text-2xl font-black text-sky-700 dark:text-sky-300 mt-1 font-mono">
                {matchSummary.alreadyCompletedRecordsCount.toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-sky-700/80 dark:text-sky-400/80 mt-1">
                {matchSummary.alreadyCompletedIdsCount} ID Pel sudah hijau (tidak berubah)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tidak Sama (Diabaikan)
              </p>
              <p className="text-2xl font-black text-slate-600 dark:text-slate-300 mt-1 font-mono">
                {matchSummary.notFoundIdsCount.toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Tidak ada di Master Data ({meters.length.toLocaleString("id-ID")} titik)
              </p>
            </div>
          </div>

          {/* Action Bar & Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFilterCat("ALL");
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    filterCat === "ALL"
                      ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  Semua ({matchSummary.totalUniqueIds})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterCat("WILL_COMPLETE");
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    filterCat === "WILL_COMPLETE"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                  }`}
                >
                  Akan Jadi SELESAI ({matchSummary.willCompleteIdsCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterCat("ALREADY_COMPLETED");
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    filterCat === "ALREADY_COMPLETED"
                      ? "bg-sky-600 text-white"
                      : "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900/50"
                  }`}
                >
                  Sudah SELESAI / Tetap ({matchSummary.alreadyCompletedIdsCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterCat("NOT_FOUND");
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    filterCat === "NOT_FOUND"
                      ? "bg-slate-700 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  Tidak Sama ({matchSummary.notFoundIdsCount})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari ID Pel / Nama..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 py-2 pl-8 pr-3 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => exportIdPelMatchReport(matchSummary.items)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Ekspor Hasil</span>
                </button>

                <button
                  type="button"
                  disabled={matchSummary.willCompleteRecordsCount === 0 || isApplying}
                  onClick={handleApplyMatches}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className={`h-4 w-4 ${isApplying ? "animate-spin" : ""}`} />
                  <span>
                    {isApplying
                      ? "Menyimpan..."
                      : matchSummary.willCompleteRecordsCount > 0
                      ? `Tandai SELESAI (${matchSummary.willCompleteRecordsCount} Titik)`
                      : "Tidak Ada Titik Baru untuk Diubah"}
                  </span>
                </button>
              </div>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 uppercase font-bold text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">ID Pel (Excel)</th>
                    <th className="py-3 px-4">Nama Pelanggan (Master)</th>
                    <th className="py-3 px-4">Tarif / Daya</th>
                    <th className="py-3 px-4">PNJ / Lokasi</th>
                    <th className="py-3 px-4 text-center">Status Saat Ini</th>
                    <th className="py-3 px-4">Hasil Pencocokan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-400 dark:text-slate-500"
                      >
                        Tidak ada data ID Pel yang sesuai dengan filter saat ini.
                      </td>
                    </tr>
                  ) : (
                    paginatedItems.map((item, idx) => {
                      const rowNum = (safePage - 1) * itemsPerPage + idx + 1;
                      const currentStatus = item.sampleMeter?.status;
                      return (
                        <tr
                          key={`${item.idPel}-${item.rowNumber}`}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-2.5 px-4 text-center text-slate-400 font-mono text-[11px]">
                            {rowNum}
                          </td>
                          <td className="py-2.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                            {item.idPel}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                            {item.sampleMeter ? (
                              item.sampleMeter.namaPelanggan
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500 italic">
                                Tidak terdaftar di Master Data
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400">
                            {item.sampleMeter
                              ? `${item.sampleMeter.tarif} / ${item.sampleMeter.daya} VA`
                              : "-"}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 max-w-[220px] truncate">
                            {item.sampleMeter?.pnj || "-"}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            {currentStatus === "SELESAI" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                                SELESAI
                              </span>
                            ) : currentStatus === "KENDALA" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                                KENDALA
                              </span>
                            ) : currentStatus === "BELUM" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                                BELUM
                              </span>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-600 text-[11px]">
                                -
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4">
                            {item.category === "WILL_COMPLETE" && (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>Cocok &rarr; Otomatis SELESAI (Hijau)</span>
                              </span>
                            )}
                            {item.category === "ALREADY_COMPLETED" && (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                                <MinusCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>Sudah SELESAI (Tetap / Tidak Berubah)</span>
                              </span>
                            )}
                            {item.category === "NOT_FOUND" && (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                <Ban className="h-3.5 w-3.5 shrink-0" />
                                <span>ID Pel Tidak Sama (Tidak Berubah)</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            {filteredItems.length > itemsPerPage && (
              <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>
                  Menampilkan {(safePage - 1) * itemsPerPage + 1} -{" "}
                  {Math.min(safePage * itemsPerPage, filteredItems.length)} dari{" "}
                  <strong>{filteredItems.length}</strong> ID Pel
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-mono font-bold">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
