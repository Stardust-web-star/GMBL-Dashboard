import React, { useState, useMemo } from "react";
import {
  X,
  FileDown,
  Presentation,
  FileText,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
} from "lucide-react";
import { MeterRecord } from "../types";
import {
  IG2027Config,
  computeIG2027Stats,
  getDefaultIG2027Config,
  exportIG2027ToPptx,
  exportIG2027ToPdf,
} from "../utils/ig2027Generator";

interface IG2027ModalProps {
  isOpen: boolean;
  onClose: () => void;
  meters: MeterRecord[];
}

export const IG2027Modal: React.FC<IG2027ModalProps> = ({
  isOpen,
  onClose,
  meters,
}) => {
  const [config, setConfig] = useState<IG2027Config>(() => getDefaultIG2027Config());
  const [activeSlide, setActiveSlide] = useState<number>(1);
  const [showEditor, setShowEditor] = useState<boolean>(false);
  const [downloadingType, setDownloadingType] = useState<"pptx" | "pdf" | null>(null);

  const stats = useMemo(() => computeIG2027Stats(meters), [meters]);

  if (!isOpen) return null;

  const slideLabels = [
    "Cover: Konsep Inovasi",
    "1. Problem/Opportunity Statement",
    "2. Proposed Solution",
    "3. Potensi Dampak",
    "4. Potensi Replikasi & Komersialisasi",
    "5. Tim Inovasi",
  ];

  const handleDownloadPptx = async () => {
    setDownloadingType("pptx");
    try {
      await exportIG2027ToPptx(config, stats);
    } finally {
      setDownloadingType(null);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingType("pdf");
    try {
      await exportIG2027ToPdf(config, stats);
    } finally {
      setDownloadingType(null);
    }
  };

  const formatRp = (v: number) => "Rp " + v.toLocaleString("id-ID");

  const updateTeamMember = (
    idx: number,
    field: "nama" | "jabatan" | "peran" | "kompetensi",
    val: string
  ) => {
    setConfig((prev) => {
      const updated = [...prev.timInovasi];
      updated[idx] = { ...updated[idx], [field]: val };
      return { ...prev, timInovasi: updated };
    });
  };

  const addTeamMember = () => {
    setConfig((prev) => ({
      ...prev,
      timInovasi: [
        ...prev.timInovasi,
        {
          nama: "Anggota Baru",
          jabatan: "Staff / Petugas",
          peran: "Anggota Tim Inovasi",
          kompetensi: "Operasional & Validasi Data",
        },
      ],
    }));
  };

  const removeTeamMember = (idx: number) => {
    if (config.timInovasi.length <= 1) return;
    setConfig((prev) => ({
      ...prev,
      timInovasi: prev.timInovasi.filter((_, i) => i !== idx),
    }));
  };

  // Shared Header/Footer Chrome for Slides 2..6 Preview
  const ContentSlideHeader = ({ title }: { title: string }) => (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="h-5 w-5 rounded-full bg-slate-900 flex items-center justify-center">
            <span className="text-[9px] font-black text-rose-500">D</span>
          </div>
          <span className="text-[11px] font-extrabold text-slate-900 tracking-tight leading-none">
            Danantara <span className="font-semibold">Indonesia</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-5 w-5 rounded bg-[#FFE81A] flex items-center justify-center text-[8px] font-black text-red-600">
            ⚡
          </div>
          <span className="text-xs font-black text-sky-600 tracking-widest">PLN</span>
        </div>
      </div>
      <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
        {title}
      </h2>
      <div className="h-0.5 w-full bg-[#19A7CE] mt-1" />
    </div>
  );

  return (
    <div className="fixed inset-0 z-[3500] flex items-center justify-center bg-slate-950/85 p-2 sm:p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative flex flex-col w-full max-w-6xl max-h-[94vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-600 to-teal-500 text-white shadow-md">
              <Presentation className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  Generator Konsep Inovasi IG 2027 (Kategori: Incremental)
                </h3>
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  6 Slide Sesuai Template
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Otomatis terhubung dengan data real-time SIGAP METER ({stats.totalMeters.toLocaleString("id-ID")} unit meter, RP {formatRp(stats.rpRupiah)}/bln)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEditor((s) => !s)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                showEditor
                  ? "border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                  : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{showEditor ? "Tutup Editor" : "Edit Teks & Tim"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPptx}
              disabled={downloadingType !== null}
              className="flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-amber-900/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" />
              <span>{downloadingType === "pptx" ? "Membuat PPTX..." : "Download PPT (.pptx)"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingType !== null}
              className="flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-rose-900/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              <span>{downloadingType === "pdf" ? "Membuat PDF..." : "Download PDF (.pdf)"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Main Body: Optional Left Editor + 16:9 Slide Preview */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {showEditor && (
            <div className="w-full lg:w-80 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 overflow-y-auto space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                  Kustomisasi Konsep
                </span>
                <button
                  type="button"
                  onClick={() => setConfig(getDefaultIG2027Config())}
                  className="text-[10px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Reset Default
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Konsep Inovasi
                </label>
                <textarea
                  rows={2}
                  value={config.judul}
                  onChange={(e) => setConfig({ ...config, judul: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi Singkat (Value Proposition)
                </label>
                <textarea
                  rows={3}
                  value={config.deskripsiSingkat}
                  onChange={(e) =>
                    setConfig({ ...config, deskripsiSingkat: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bidang
                </label>
                <input
                  type="text"
                  value={config.bidang}
                  onChange={(e) => setConfig({ ...config, bidang: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Pengajuan
                  </label>
                  <select
                    value={config.submissionType}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        submissionType: e.target.value as "New Submission" | "Revisi",
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="New Submission">New Submission</option>
                    <option value="Revisi">Revisi</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="text"
                    value={config.tanggal}
                    onChange={(e) => setConfig({ ...config, tanggal: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Unit PLN (Holding/Subholding/Unit)
                </label>
                <input
                  type="text"
                  value={config.unitPln}
                  onChange={(e) => setConfig({ ...config, unitPln: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Tim Inovasi ({config.timInovasi.length})
                  </span>
                  <button
                    type="button"
                    onClick={addTeamMember}
                    className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-sky-500 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    Tambah
                  </button>
                </div>

                {config.timInovasi.map((member, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                        Anggota #{idx + 1}
                      </span>
                      {config.timInovasi.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTeamMember(idx)}
                          className="text-rose-500 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={member.nama}
                      onChange={(e) => updateTeamMember(idx, "nama", e.target.value)}
                      placeholder="Nama"
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px]"
                    />
                    <input
                      type="text"
                      value={member.jabatan}
                      onChange={(e) => updateTeamMember(idx, "jabatan", e.target.value)}
                      placeholder="Jabatan"
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px]"
                    />
                    <input
                      type="text"
                      value={member.peran}
                      onChange={(e) => updateTeamMember(idx, "peran", e.target.value)}
                      placeholder="Peran dalam Inovasi"
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px]"
                    />
                    <input
                      type="text"
                      value={member.kompetensi}
                      onChange={(e) => updateTeamMember(idx, "kompetensi", e.target.value)}
                      placeholder="Kompetensi Relevan"
                      className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Right Slide Preview Canvas */}
          <div className="flex-1 flex flex-col bg-slate-100 dark:bg-slate-950 p-3 sm:p-5 overflow-y-auto">
            {/* Slide Selector Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-3 shrink-0 scrollbar-none">
              {slideLabels.map((lbl, idx) => {
                const sNum = idx + 1;
                const active = activeSlide === sNum;
                return (
                  <button
                    key={sNum}
                    type="button"
                    onClick={() => setActiveSlide(sNum)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                      active
                        ? "bg-sky-600 text-white border-sky-500 shadow-xs"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    Slide {sNum}: {lbl.replace(/^\d+\.\s*/, "")}
                  </button>
                );
              })}
            </div>

            {/* 16:9 Slide Canvas Container */}
            <div className="flex-1 flex items-center justify-center min-h-[340px]">
              {activeSlide === 1 && (
                <div className="w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl border border-sky-500/30 bg-gradient-to-br from-[#033B59] via-[#055A82] to-[#077A9E] text-white p-6 sm:p-8 relative">
                  {/* Top Bar */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-slate-950 flex items-center justify-center border border-white/20">
                        <span className="text-[10px] font-black text-rose-500">D</span>
                      </div>
                      <span className="text-xs font-extrabold tracking-tight">
                        Danantara Indonesia
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-6 w-6 rounded bg-[#FFE81A] flex items-center justify-center text-xs font-black text-red-600">
                        ⚡
                      </div>
                      <span className="text-sm font-black tracking-widest">PLN</span>
                    </div>
                  </div>

                  {/* Two-Column Cover Body */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-8 space-y-3">
                      <div>
                        <p className="text-xl sm:text-2xl font-black tracking-tight">
                          INNOVATION GATEWAY 2027
                        </p>
                        <p className="text-sm font-semibold text-sky-100">
                          Kategori: INCREMENTAL | <span className="italic font-normal">Konsep Inovasi</span>
                        </p>
                      </div>

                      <h1 className="text-lg sm:text-xl font-extrabold text-[#E2F14B] leading-snug">
                        {config.judul}
                      </h1>

                      <p className="text-xs sm:text-sm italic text-lime-200 leading-relaxed">
                        {config.deskripsiSingkat}
                      </p>

                      <p className="text-xs sm:text-sm">
                        <span className="font-bold text-[#E2F14B]">Bidang: </span>
                        <span className="text-white">{config.bidang}</span>
                      </p>

                      <div className="flex items-center gap-6 text-xs sm:text-sm font-bold pt-1">
                        <span className={config.submissionType === "New Submission" ? "text-emerald-300" : "text-slate-300"}>
                          {config.submissionType === "New Submission" ? "☑" : "☐"} New Submission
                        </span>
                        <span className={config.submissionType === "Revisi" ? "text-amber-300" : "text-slate-300"}>
                          {config.submissionType === "Revisi" ? "☑" : "☐"} Revisi
                        </span>
                      </div>

                      <div className="pt-2 text-xs space-y-0.5 text-slate-200 italic">
                        <p>{config.tanggal}</p>
                        <p className="font-bold text-white">{config.unitPln}</p>
                      </div>
                    </div>

                    <div className="md:col-span-4 rounded-2xl bg-white text-slate-900 p-4 shadow-xl border border-sky-300 space-y-3">
                      <div className="flex justify-center">
                        <img
                          src="/assets/aistudio/SIGAP_METER_PLN_Mascot_Logo_8538166a.png"
                          alt="SIGAP METER"
                          className="h-24 w-36 object-contain"
                        />
                      </div>
                      <div className="border-t border-slate-200 pt-2.5 text-[11px] space-y-1">
                        <p className="font-extrabold text-sky-700 text-center uppercase tracking-wider">
                          Ringkasan Data Sistem
                        </p>
                        <p>• Target Terdaftar: <strong>{stats.totalMeters.toLocaleString("id-ID")} Unit</strong></p>
                        <p>• Progres Selesai: <strong>{stats.totalSelesai.toLocaleString("id-ID")} ({stats.progressPercent}%)</strong></p>
                        <p>• Tim Pelaksana: <strong>{stats.officerCount} Petugas</strong></p>
                        <p>• Estimasi RP: <strong className="text-emerald-700">{formatRp(stats.rpRupiah)}/bln</strong></p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSlide === 2 && (
                <div className="w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-gradient-to-r from-[#D8EFF4] via-[#EDF8FA] to-white text-slate-900 p-6 sm:p-7">
                  <ContentSlideHeader title="1. Problem/Opportunity Statement" />
                  <div className="rounded-xl bg-sky-100/90 border border-sky-300 px-3.5 py-2 text-[11px] font-bold text-sky-800 mb-3">
                    Alur Masalah → Dampak → Risiko: Pengelolaan {stats.totalMeters.toLocaleString("id-ID")}+ kWh Meter Manual → Penelusuran Lambat, Susut kWh & DLPD → Losses Naik & SLA Terhambat
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                    <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-[11px] space-y-1.5 shadow-2xs">
                      <p className="font-extrabold text-slate-900">KONDISI EXISTING & DATA KUANTITATIF</p>
                      <p>• Populasi target besar: <strong>{stats.totalMeters.toLocaleString("id-ID")} unit</strong> ({stats.meterTuaCount.toLocaleString("id-ID")} Meter Tua & {stats.meterGangguanCount.toLocaleString("id-ID")} Meter Gangguan) pada Prabayar ({stats.prabayarPct}%) & Paskabayar ({stats.paskabayarPct}%).</p>
                      <p>• Pencarian persil berbasis daftar alamat Excel tanpa peta koordinat memakan waktu ±25–40 menit/lokasi.</p>
                      <p>• Kendala lapangan (Pelanggan Menolak, Rumah Kosong, Meter dalam Bangunan) dan stand bongkar rawan selisih rekap.</p>
                    </div>
                    <div className="rounded-xl bg-white border border-rose-200 p-3.5 text-[11px] space-y-1.5 shadow-2xs">
                      <p className="font-extrabold text-rose-700">DAMPAK TERHADAP SUSUT, KINERJA & RISIKO</p>
                      <p>• <strong>Losses Energi:</strong> Setiap meter macet/lambat menghilangkan rerata <strong>185 kWh/pelanggan/bln</strong> (±Rp 267.269/unit/bln pada tarif BDL Rp 1.444,70/kWh).</p>
                      <p>• <strong>Rekening Taksasi (DLPD):</strong> Memicu tagihan hitung rata-rata berulang & komplain pelanggan.</p>
                      <p>• <strong>Beban Kerja & K3L:</strong> Distribusi beban {stats.officerCount} petugas tidak merata dan meter tua berisiko gangguan fisik di persil.</p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900 text-white p-3.5 text-[11px]">
                    <p className="font-extrabold text-sky-400 mb-1">MENGAPA PERLU DIPERBAIKI SEKARANG? (URGENCY)</p>
                    <p className="text-slate-100 leading-relaxed">
                      Dengan sisa tunggakan <strong>{stats.totalBelum.toLocaleString("id-ID")} unit</strong> dan <strong>{stats.totalKendala.toLocaleString("id-ID")} titik kendala</strong> lintas 8 golongan tarif (R1, R1M, R1MT, R1T, B1, B1T, P1T, R2T), diperlukan kendali digital berbasis lokasi real-time dari HP petugas ke dashboard manajemen.
                    </p>
                  </div>
                </div>
              )}

              {activeSlide === 3 && (
                <div className="w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-gradient-to-r from-[#D8EFF4] via-[#EDF8FA] to-white text-slate-900 p-6 sm:p-7">
                  <ContentSlideHeader title="2. Proposed Solution" />
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-3">
                    {[
                      { t: "1. Peta Geospasial", d: "Pin status Hijau (Selesai), Merah (Kendala), Kuning (Belum) + rute GPS ke persil.", h: "bg-sky-600" },
                      { t: "2. Eksekusi Mobile", d: "Input No. Meter Baru, Stand Bongkar, & pilihan kendala terstandar langsung dari HP.", h: "bg-emerald-600" },
                      { t: "3. Cloud & Smart Merge", d: "Sync Firebase Firestore real-time + impor/ekspor Excel & Broadcast WA 1-klik.", h: "bg-purple-600" },
                      { t: "4. Analitik RP, AI & PK", d: "Kalkulasi RP kWh/Rp, Leaderboard 16 petugas, Analisis AI & cetak PK/BA otomatis.", h: "bg-amber-600" },
                    ].map((p, i) => (
                      <div key={i} className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
                        <div className={`${p.h} px-2.5 py-1.5 text-[10.5px] font-bold text-white`}>{p.t}</div>
                        <p className="p-2.5 text-[10.5px] text-slate-600 leading-relaxed">{p.d}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl bg-sky-50 border border-sky-300 px-3.5 py-2 text-[10.5px] mb-3">
                    <span className="font-extrabold text-sky-700 block">EKOSISTEM SOLUSI & SOP BARU:</span>
                    <span className="font-bold text-slate-800">
                      Master Excel AP2T ➔ Upload Smart Merge SIGAP METER ➔ Navigasi GPS & Tagging Petugas (Hijau/Merah) ➔ Cloud Firestore Sync ➔ Analitik RP + Cetak PK/BA + New AP2T
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10.5px]">
                    <div className="rounded-xl bg-rose-50 border border-rose-200 p-3">
                      <p className="font-extrabold text-rose-700 mb-1">SEBELUM (KONDISI LAMA)</p>
                      <p>• Penelusuran alamat manual berbasis Excel tanpa peta.</p>
                      <p>• Kendala lapangan tidak terdokumentasi terstandar.</p>
                      <p>• Pembuatan Surat Tugas/PK & BA diketik ulang manual.</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                      <p className="font-extrabold text-emerald-700 mb-1">SESUDAH (INOVASI GM MOBILE)</p>
                      <p>• Peta lokasi tercluster + mode akses khusus Petugas Lapangan.</p>
                      <p>• Tagging status real-time tersinkron ke seluruh perangkat.</p>
                      <p>• Analitik susut/RP, AI Strategis, WA & Cetak PK/BA instan.</p>
                    </div>
                  </div>
                </div>
              )}

              {activeSlide === 4 && (
                <div className="w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-gradient-to-r from-[#D8EFF4] via-[#EDF8FA] to-white text-slate-900 p-6 sm:p-7">
                  <ContentSlideHeader title="3. Potensi Dampak" />
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-3">
                    <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-2.5">
                      <span className="text-[10px] font-bold text-slate-600">Finansial (RP)</span>
                      <p className="text-sm font-black text-emerald-700 mt-0.5">{formatRp(stats.rpRupiah)}/bln</p>
                      <span className="text-[9.5px] text-slate-500">Pemulihan {stats.rpKwh.toLocaleString("id-ID")} kWh/bln</span>
                    </div>
                    <div className="rounded-xl bg-sky-50 border border-sky-300 p-2.5">
                      <span className="text-[10px] font-bold text-slate-600">Operasional</span>
                      <p className="text-sm font-black text-sky-700 mt-0.5">&gt;50% Lebih Cepat</p>
                      <span className="text-[9.5px] text-slate-500">Navigasi GPS & {stats.officerCount} Petugas</span>
                    </div>
                    <div className="rounded-xl bg-amber-50 border border-amber-300 p-2.5">
                      <span className="text-[10px] font-bold text-slate-600">K3L</span>
                      <p className="text-sm font-black text-amber-700 mt-0.5">Zero Insiden Tua</p>
                      <span className="text-[9.5px] text-slate-500">Mitigasi meter rusak/error</span>
                    </div>
                    <div className="rounded-xl bg-purple-50 border border-purple-300 p-2.5">
                      <span className="text-[10px] font-bold text-slate-600">Pelanggan</span>
                      <p className="text-sm font-black text-purple-700 mt-0.5">Tagihan Akurat</p>
                      <span className="text-[9.5px] text-slate-500">Eliminasi taksasi (DLPD)</span>
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white">
                    <table className="w-full text-left text-[10.5px] border-collapse">
                      <thead>
                        <tr className="bg-sky-700 text-white">
                          <th className="p-2 border border-sky-600">Indikator</th>
                          <th className="p-2 border border-sky-600">Baseline (Sebelum)</th>
                          <th className="p-2 border border-sky-600">Target (Sesudah)</th>
                          <th className="p-2 border border-sky-600">Estimasi Dampak</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="bg-slate-50">
                          <td className="p-2 font-bold border border-slate-200">Akurasi Energi & RP</td>
                          <td className="p-2 border border-slate-200">Meter gangguan tertunda → DLPD & susut</td>
                          <td className="p-2 border border-slate-200">100% meter gangguan terpantau & diganti</td>
                          <td className="p-2 font-bold text-emerald-700 border border-slate-200">Pulih ±185 kWh/unit/bln ({formatRp(stats.rpRupiah)}/bln)</td>
                        </tr>
                        <tr>
                          <td className="p-2 font-bold border border-slate-200">Pencarian Persil</td>
                          <td className="p-2 border border-slate-200">±25–40 mnt/persil (alamat manual)</td>
                          <td className="p-2 border border-slate-200">&lt;10 mnt/persil via GPS Peta SIGAP METER</td>
                          <td className="p-2 font-bold text-sky-700 border border-slate-200">Efisiensi waktu tempuh &gt;50%</td>
                        </tr>
                        <tr className="bg-slate-50">
                          <td className="p-2 font-bold border border-slate-200">Rekap & Cetak PK/BA</td>
                          <td className="p-2 border border-slate-200">Manual mingguan, rawan salah SN</td>
                          <td className="p-2 border border-slate-200">Real-time cloud sync, cetak PK/BA instan</td>
                          <td className="p-2 font-bold text-sky-700 border border-slate-200">Zero delay rekonsiliasi New AP2T</td>
                        </tr>
                        <tr>
                          <td className="p-2 font-bold border border-slate-200">K3L & Pelanggan</td>
                          <td className="p-2 border border-slate-200">Meter tua rentan error & komplain</td>
                          <td className="p-2 border border-slate-200">Mitigasi dini & bukti stand transparan</td>
                          <td className="p-2 font-bold text-purple-700 border border-slate-200">Risiko kelistrikan & komplain turun</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeSlide === 5 && (
                <div className="w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-gradient-to-r from-[#D8EFF4] via-[#EDF8FA] to-white text-slate-900 p-6 sm:p-7">
                  <ContentSlideHeader title="4. Potensi Replikasi dan/atau Komersialisasi" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px]">
                    <div className="rounded-xl bg-white border border-sky-500 overflow-hidden shadow-2xs">
                      <div className="bg-sky-600 px-3.5 py-2 font-extrabold text-white text-xs">
                        POTENSI REPLIKASI (WAJIB)
                      </div>
                      <div className="p-3.5 space-y-2 text-slate-700 leading-relaxed">
                        <p>• <strong>Penerapan di Unit Lain:</strong> Siap direplikasi ke seluruh ULP & UP3 PT PLN (Persero) karena berbasis Web/PWA lintas perangkat (HP & PC).</p>
                        <p>• <strong>Syarat Minimal:</strong> Hanya membutuhkan unggahan file Excel master target meter melalui fitur Smart Merge.</p>
                        <p>• <strong>Investasi & Standardisasi:</strong> Zero-hardware cost (memanfaatkan HP petugas) & mudah distandardisasi sebagai SOP Pengendalian Susut.</p>
                        <p>• <strong>Estimasi Dampak Nasional:</strong> Replikasi ke 30 UP3/ULP serupa (±3.000–5.000 unit/unit) memproteksi pendapatan nasional <strong>±Rp 8 M – Rp 15 M/tahun</strong>.</p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-teal-500 overflow-hidden shadow-2xs">
                      <div className="bg-teal-600 px-3.5 py-2 font-extrabold text-white text-xs">
                        POTENSI KOMERSIALISASI (JIKA RELEVAN)
                      </div>
                      <div className="p-3.5 space-y-2 text-slate-700 leading-relaxed">
                        <p>• <strong>Produk / Layanan:</strong> Platform SaaS <em>Field Workforce & Meter Asset Tracking</em> (&quot;SIGAP METER Enterprise&quot;).</p>
                        <p>• <strong>Target Pengguna:</strong> PT PLN Nusa Daya & PLN Icon Plus (regu HAR/P2TL) serta vendor KSO penggantian meter atau utilitas lain (PDAM / PGN).</p>
                        <p>• <strong>Skema Sederhana:</strong> Lisensi internal korporat PLN Group atau paket <em>Managed Service</em> monitoring SLA mitra pelaksana lapangan.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSlide === 6 && (
                <div className="w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-gradient-to-r from-[#D8EFF4] via-[#EDF8FA] to-white text-slate-900 p-6 sm:p-7">
                  <ContentSlideHeader title="5. Tim Inovasi" />
                  <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white mb-3">
                    <table className="w-full text-left text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-sky-700 text-white">
                          <th className="p-2.5 text-center w-10">No</th>
                          <th className="p-2.5">Nama</th>
                          <th className="p-2.5">Jabatan</th>
                          <th className="p-2.5">Peran dalam Inovasi</th>
                          <th className="p-2.5">Kompetensi Relevan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {config.timInovasi.map((m, i) => (
                          <tr key={i} className={i % 2 === 1 ? "bg-slate-50" : "bg-white"}>
                            <td className="p-2.5 text-center font-bold">{i + 1}</td>
                            <td className="p-2.5 font-extrabold text-slate-900">{m.nama}</td>
                            <td className="p-2.5 text-slate-700">{m.jabatan}</td>
                            <td className="p-2.5 font-bold text-sky-700">{m.peran}</td>
                            <td className="p-2.5 text-slate-600">{m.kompetensi}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3.5 text-[11px] flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold text-emerald-800">KESIAPAN IMPLEMENTASI TEKNIS & KOLABORASI TIM</p>
                      <p className="text-slate-700 mt-0.5">
                        Tim memiliki pengembang teknis internal (<strong>{config.timInovasi[0]?.nama}</strong>) yang menguasai penuh arsitektur aplikasi SIGAP METER (React/TypeScript, Peta Geospasial, Firebase Cloud Sync, & AI Analytics) serta telah diuji langsung bersama {stats.officerCount} petugas lapangan ULP Baguala.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Slide Navigation Bar */}
            <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                <span>Maksimum 6 slide (termasuk cover) tanpa lampiran — sesuai ketentuan IG 2027</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeSlide === 1}
                  onClick={() => setActiveSlide((s) => Math.max(1, s - 1))}
                  className="flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Sebelumnya</span>
                </button>
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 px-1">
                  {activeSlide} / 6
                </span>
                <button
                  type="button"
                  disabled={activeSlide === 6}
                  onClick={() => setActiveSlide((s) => Math.min(6, s + 1))}
                  className="flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
