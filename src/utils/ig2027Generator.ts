import PptxGenJS from "pptxgenjs";
import { jsPDF } from "jspdf";
import { MeterRecord, PETUGAS_LIST } from "../types";

export interface TeamMember {
  nama: string;
  jabatan: string;
  peran: string;
  kompetensi: string;
}

export interface IG2027Config {
  judul: string;
  deskripsiSingkat: string;
  bidang: string;
  submissionType: "New Submission" | "Revisi";
  tanggal: string;
  unitPln: string;
  timInovasi: TeamMember[];
}

export interface IG2027LiveStats {
  totalMeters: number;
  totalSelesai: number;
  totalKendala: number;
  totalBelum: number;
  progressPercent: number;
  prabayarCount: number;
  paskabayarCount: number;
  prabayarPct: number;
  paskabayarPct: number;
  meterTuaCount: number;
  meterGangguanCount: number;
  meterGangguanSelesai: number;
  rpUnits: number;
  rpKwh: number;
  rpRupiah: number;
  officerCount: number;
  topOfficerName: string;
  topOfficerSelesai: number;
}

export function computeIG2027Stats(meters: MeterRecord[]): IG2027LiveStats {
  const totalMeters = meters.length;
  const totalSelesai = meters.filter((m) => m.status === "SELESAI").length;
  const totalKendala = meters.filter((m) => m.status === "KENDALA").length;
  const totalBelum = meters.filter((m) => m.status === "BELUM").length;
  const progressPercent = totalMeters > 0 ? Math.round((totalSelesai / totalMeters) * 100) : 0;

  const prabayarCount = meters.filter((m) => m.jenis === "PRA BAYAR").length;
  const paskabayarCount = meters.filter((m) => m.jenis === "PASKA BAYAR").length;
  const dispPra = prabayarCount > 0 ? prabayarCount : 162;
  const dispPas = paskabayarCount > 0 ? paskabayarCount : 174;
  const totalJenis = dispPra + dispPas;
  const prabayarPct = totalJenis > 0 ? Math.round((dispPra / totalJenis) * 100) : 48;
  const paskabayarPct = 100 - prabayarPct;

  const meterTuaCount = meters.filter((m) => m.gantiMeter === "METER TUA").length;
  const meterGangguanCount = meters.filter((m) => m.gantiMeter === "METER GANGGUAN").length;
  const meterGangguanSelesai = meters.filter(
    (m) => m.gantiMeter === "METER GANGGUAN" && m.status === "SELESAI"
  ).length;

  const rpUnits = meterGangguanSelesai > 0 ? meterGangguanSelesai : totalSelesai > 0 ? totalSelesai : 70;
  const rpKwh = rpUnits * 185;
  const rpRupiah = Math.round(rpKwh * 1444.7);

  const officerCounts: Record<string, number> = {};
  PETUGAS_LIST.forEach((p) => (officerCounts[p] = 0));
  meters.forEach((m) => {
    const p = (m.petugas || "").trim().toUpperCase();
    if (p && m.status === "SELESAI") {
      officerCounts[p] = (officerCounts[p] || 0) + 1;
    }
  });
  const sortedOfficers = Object.entries(officerCounts).sort((a, b) => b[1] - a[1]);
  const topOfficerName = sortedOfficers[0]?.[0] || "FEKI";
  const topOfficerSelesai = sortedOfficers[0]?.[1] || 0;

  return {
    totalMeters,
    totalSelesai,
    totalKendala,
    totalBelum,
    progressPercent,
    prabayarCount,
    paskabayarCount,
    prabayarPct,
    paskabayarPct,
    meterTuaCount,
    meterGangguanCount,
    meterGangguanSelesai,
    rpUnits,
    rpKwh,
    rpRupiah,
    officerCount: PETUGAS_LIST.length,
    topOfficerName,
    topOfficerSelesai,
  };
}

export function getDefaultIG2027Config(): IG2027Config {
  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return {
    judul: "SIGAP METER (Sistem Informasi Geospasial dan Aksi Pemeliharaan Meter): Digitalisasi & Geotagging Penggantian kWh Meter Terpadu",
    deskripsiSingkat:
      "Aplikasi web-mobile real-time berbasis peta geospasial, pelacakan kendala & petugas, analitik Revenue Protection, dan otomasi PK/BA untuk mempercepat penggantian meter tua serta menekan susut energi.",
    bidang: "Distribusi & Pelayanan Pelanggan (Transaksi Energi / Pengendalian Susut)",
    submissionType: "New Submission",
    tanggal: today,
    unitPln: "PT PLN (Persero) UIW Maluku & Maluku Utara — UP3 Ambon / ULP Baguala",
    timInovasi: [
      {
        nama: "Fiki Ilham",
        jabatan: "Team Leader / Staff JTC Transaksi Energi ULP Baguala",
        peran: "Ketua Tim & System Architect / Developer",
        kompetensi: "Full-Stack Web/PWA, Geotagging GIS, Analitik Revenue Protection & New AP2T",
      },
      {
        nama: "Muhammad Nur Bella (Acho)",
        jabatan: "Supervisor / Koordinator Operasional JTC",
        peran: "Pembina Teknis & Validasi Proses Bisnis",
        kompetensi: "Pengendalian Susut (P2TL/HAR Meter), Manajemen SLA & SOP Transaksi Energi",
      },
      {
        nama: "Feki & Gabriel (Tim Lapangan)",
        jabatan: "Petugas Lapangan Penggantian Meter ULP Baguala",
        peran: "Uji Coba Lapangan & Validasi UX Mobile",
        kompetensi: "Eksekusi Penggantian Meter Prabayar/Paskabayar, Navigasi Persil & Penanganan Kendala",
      },
    ],
  };
}

// Rasterize crisp SVG/canvas graphics to PNG DataURL for both PPTX & PDF
function renderCanvasToDataUrl(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  draw(ctx, width, height);
  return canvas.toDataURL("image/png");
}

function createSlide1BgDataUrl(): string {
  return renderCanvasToDataUrl(1600, 900, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#033B59");
    grad.addColorStop(0.55, "#055A82");
    grad.addColorStop(1, "#077A9E");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle dark left angled polygon
    ctx.fillStyle = "rgba(2, 34, 54, 0.55)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.58, 0);
    ctx.lineTo(w * 0.72, h * 0.5);
    ctx.lineTo(w * 0.45, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Diagonal subtle lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h * 0.65, h);
      ctx.stroke();
    }

    // Chevron accents
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(w * 0.72, h * 0.18);
    ctx.lineTo(w * 0.78, h * 0.25);
    ctx.lineTo(w * 0.72, h * 0.32);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.68);
    ctx.lineTo(w * 0.2, h * 0.78);
    ctx.lineTo(w * 0.12, h * 0.88);
    ctx.stroke();
  });
}

function createContentBgDataUrl(): string {
  return renderCanvasToDataUrl(1600, 900, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#D8EFF4");
    grad.addColorStop(0.45, "#EDF8FA");
    grad.addColorStop(1, "#FFFFFF");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Left cyan chevron accent edge
    ctx.fillStyle = "#19A7CE";
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.lineTo(54, 120);
    ctx.lineTo(0, 178);
    ctx.closePath();
    ctx.fill();

    // Bottom right soft chevron watermark
    ctx.fillStyle = "rgba(25, 167, 206, 0.2)";
    ctx.beginPath();
    ctx.moveTo(w - 135, h - 140);
    ctx.lineTo(w - 82, h - 90);
    ctx.lineTo(w - 135, h - 40);
    ctx.lineTo(w - 115, h - 40);
    ctx.lineTo(w - 62, h - 90);
    ctx.lineTo(w - 115, h - 140);
    ctx.closePath();
    ctx.fill();
  });
}

function createDanantaraLogoDataUrl(isDarkBg: boolean): string {
  return renderCanvasToDataUrl(420, 90, (ctx, w, h) => {
    // Emblem circle
    ctx.fillStyle = isDarkBg ? "#0F172A" : "#111827";
    ctx.beginPath();
    ctx.arc(38, h / 2, 28, 0, Math.PI * 2);
    ctx.fill();

    // White & red swoosh motif
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(22, h / 2 - 4);
    ctx.quadraticCurveTo(38, h / 2 - 18, 56, h / 2 - 2);
    ctx.quadraticCurveTo(38, h / 2 + 8, 22, h / 2 - 4);
    ctx.fill();

    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.moveTo(22, h / 2 + 4);
    ctx.quadraticCurveTo(38, h / 2 + 18, 56, h / 2 + 2);
    ctx.quadraticCurveTo(38, h / 2 + 10, 22, h / 2 + 4);
    ctx.fill();

    ctx.fillStyle = isDarkBg ? "#FFFFFF" : "#111827";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("Danantara", 78, 40);
    ctx.font = "600 26px sans-serif";
    ctx.fillText("Indonesia", 78, 70);
  });
}

function createPlnLogoDataUrl(isDarkBg: boolean): string {
  return renderCanvasToDataUrl(260, 80, (ctx) => {
    // Yellow PLN Square
    ctx.fillStyle = "#FFE81A";
    ctx.fillRect(10, 10, 60, 60);

    // 3 cyan waves
    ctx.strokeStyle = "#0EA5E9";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    [28, 40, 52].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.quadraticCurveTo(30, y - 5, 40, y);
      ctx.quadraticCurveTo(50, y + 5, 62, y);
      ctx.stroke();
    });

    // Red Lightning Bolt
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.moveTo(44, 14);
    ctx.lineTo(29, 41);
    ctx.lineTo(39, 41);
    ctx.lineTo(34, 66);
    ctx.lineTo(52, 37);
    ctx.lineTo(42, 37);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isDarkBg ? "#FFFFFF" : "#0284C7";
    ctx.font = "900 34px sans-serif";
    ctx.fillText("P L N", 86, 52);
  });
}

function createPlnMobileIconDataUrl(): string {
  return renderCanvasToDataUrl(110, 110, (ctx, w, h) => {
    const r = 22;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#0EA5E9");
    grad.addColorStop(1, "#0D9488");
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 26px sans-serif";
    ctx.fillText("PLN", 14, 46);
    ctx.fillStyle = "#E0F2FE";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText("mobile", 14, 78);
  });
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function formatRp(val: number): string {
  return "Rp " + val.toLocaleString("id-ID");
}

// =========================================================================
// EXPORT 1: POWERPOINT (.pptx) - EXACT 6 SLIDES INOVATION GATEWAY 2027
// =========================================================================
export async function exportIG2027ToPptx(
  config: IG2027Config,
  stats: IG2027LiveStats
): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 inches (16:9)
  pptx.author = config.timInovasi[0]?.nama || "Tim Inovasi SIGAP METER";
  pptx.company = "PT PLN (Persero)";
  pptx.subject = "INNOVATION GATEWAY 2027 - Konsep Inovasi Kategori Incremental";
  pptx.title = config.judul;

  const bgSlide1 = createSlide1BgDataUrl();
  const bgContent = createContentBgDataUrl();
  const danantaraDark = createDanantaraLogoDataUrl(true);
  const danantaraLight = createDanantaraLogoDataUrl(false);
  const plnWhite = createPlnLogoDataUrl(true);
  const plnBlue = createPlnLogoDataUrl(false);
  const plnMobile = createPlnMobileIconDataUrl();
  const gmMobileLogo = await loadImageAsDataUrl(
    "/assets/aistudio/SIGAP_METER_PLN_Mascot_Logo_8538166a.png"
  );

  // Helper to decorate Slides 2..6 consistently with the IG 2027 template
  const setupContentSlide = (titleText: string) => {
    const slide = pptx.addSlide();
    slide.background = { data: bgContent };

    // Header Logos
    slide.addImage({ data: danantaraLight, x: 0.3, y: 0.18, w: 1.9, h: 0.42 });
    slide.addImage({ data: plnBlue, x: 11.4, y: 0.18, w: 1.55, h: 0.48 });

    // Bottom Left PLN Mobile Icon
    slide.addImage({ data: plnMobile, x: 0.25, y: 6.72, w: 0.55, h: 0.55 });

    // Slide Numbered Title & Cyan Divider Line
    slide.addText(titleText, {
      x: 0.65,
      y: 0.72,
      w: 11.5,
      h: 0.55,
      fontSize: 24,
      bold: true,
      color: "0F172A",
      fontFace: "Arial",
    });

    slide.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: 1.28,
      w: 11.8,
      h: 0.045,
      fill: { color: "19A7CE" },
      line: { color: "19A7CE" },
    });

    return slide;
  };

  // -----------------------------------------------------------------------
  // SLIDE 1: TITLE SLIDE (COVER)
  // -----------------------------------------------------------------------
  {
    const slide = pptx.addSlide();
    slide.background = { data: bgSlide1 };

    // Top Logos
    slide.addImage({ data: danantaraDark, x: 0.35, y: 0.22, w: 2.0, h: 0.44 });
    slide.addImage({ data: plnWhite, x: 11.3, y: 0.2, w: 1.65, h: 0.5 });

    // Bottom Left PLN Mobile
    slide.addImage({ data: plnMobile, x: 0.28, y: 6.68, w: 0.58, h: 0.58 });

    // Header Titles
    slide.addText("INNOVATION GATEWAY 2027", {
      x: 0.7,
      y: 1.1,
      w: 8.5,
      h: 0.5,
      fontSize: 28,
      bold: true,
      color: "FFFFFF",
      fontFace: "Arial",
    });

    slide.addText(
      [
        { text: "Kategori: INCREMENTAL  |  ", options: { bold: true, color: "FFFFFF" } },
        { text: "Konsep Inovasi", options: { italic: true, color: "E0F2FE" } },
      ],
      { x: 0.7, y: 1.62, w: 8.5, h: 0.38, fontSize: 16, fontFace: "Arial" }
    );

    // Title in Lime-Yellow matching template
    slide.addText(config.judul, {
      x: 0.7,
      y: 2.15,
      w: 8.2,
      h: 1.15,
      fontSize: 24,
      bold: true,
      color: "E2F14B",
      fontFace: "Arial",
      valign: "top",
    });

    // Short Description
    slide.addText(config.deskripsiSingkat, {
      x: 0.7,
      y: 3.35,
      w: 8.2,
      h: 0.9,
      fontSize: 13.5,
      italic: true,
      color: "D9F99D",
      fontFace: "Arial",
      valign: "top",
    });

    // Bidang
    slide.addText(
      [
        { text: "Bidang: ", options: { bold: true, color: "E2F14B" } },
        { text: config.bidang, options: { color: "FFFFFF", bold: false } },
      ],
      { x: 0.7, y: 4.4, w: 8.3, h: 0.42, fontSize: 14, fontFace: "Arial" }
    );

    // Submission Type Selection
    const isNew = config.submissionType === "New Submission";
    slide.addText(
      [
        { text: isNew ? "☑ New Submission" : "☐ New Submission", options: { bold: isNew, color: isNew ? "4ADE80" : "CBD5E1" } },
        { text: "        ", options: {} },
        { text: !isNew ? "☑ Revisi" : "☐ Revisi", options: { bold: !isNew, color: !isNew ? "FACC15" : "CBD5E1" } },
      ],
      { x: 0.7, y: 5.05, w: 7.5, h: 0.4, fontSize: 15, fontFace: "Arial" }
    );

    // Tanggal & Unit
    slide.addText(config.tanggal, {
      x: 0.7,
      y: 5.65,
      w: 7.5,
      h: 0.32,
      fontSize: 13,
      italic: true,
      color: "E2E8F0",
      fontFace: "Arial",
    });

    slide.addText(config.unitPln, {
      x: 0.7,
      y: 6.0,
      w: 8.4,
      h: 0.38,
      fontSize: 13.5,
      bold: true,
      italic: true,
      color: "FFFFFF",
      fontFace: "Arial",
    });

    // Right Visual Showcase Card with GM Mobile Logo & Live Dashboard KPI
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 9.3,
      y: 1.5,
      w: 3.5,
      h: 4.9,
      rectRadius: 0.14,
      fill: { color: "FFFFFF", transparency: 6 },
      line: { color: "38BDF8", width: 1.5 },
    });

    if (gmMobileLogo) {
      slide.addImage({
        data: gmMobileLogo,
        x: 9.6,
        y: 1.9,
        w: 2.9,
        h: 1.93,
      });
    }

    slide.addText("RINGKASAN DATA SISTEM", {
      x: 9.45,
      y: 4.25,
      w: 3.2,
      h: 0.3,
      fontSize: 10.5,
      bold: true,
      color: "0369A1",
      align: "center",
      fontFace: "Arial",
    });

    slide.addText(
      `• Target Terdaftar: ${stats.totalMeters.toLocaleString("id-ID")} Unit\n• Progres Selesai: ${stats.totalSelesai.toLocaleString("id-ID")} Unit (${stats.progressPercent}%)\n• Tim Pelaksana: ${stats.officerCount} Petugas Lapangan\n• Estimasi RP: ${formatRp(stats.rpRupiah)}/bln`,
      {
        x: 9.52,
        y: 4.6,
        w: 3.1,
        h: 1.55,
        fontSize: 10.5,
        color: "1E293B",
        fontFace: "Arial",
        lineSpacingMultiple: 1.35,
      }
    );
  }

  // -----------------------------------------------------------------------
  // SLIDE 2: 1. PROBLEM / OPPORTUNITY STATEMENT
  // -----------------------------------------------------------------------
  {
    const slide = setupContentSlide("1. Problem/Opportunity Statement");

    // Top Format Flow Banner: Masalah -> Dampak -> Risiko
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 1.48,
      w: 11.8,
      h: 0.5,
      rectRadius: 0.08,
      fill: { color: "E0F2FE" },
      line: { color: "7DD3FC", width: 1 },
    });
    slide.addText(
      "Alur Masalah → Dampak → Risiko:   Pengelolaan 6.246+ kWh Meter Tua/Gangguan Manual  →  Keterlambatan Penelusuran, Susut kWh & Rekening Taksasi  →  Losses Naik & SLA Terhambat",
      {
        x: 0.8,
        y: 1.52,
        w: 11.5,
        h: 0.42,
        fontSize: 11,
        bold: true,
        color: "0369A1",
        fontFace: "Arial",
        valign: "middle",
      }
    );

    // Card 1: Kondisi Existing & Data Masalah Kuantitatif
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 2.15,
      w: 5.75,
      h: 2.85,
      rectRadius: 0.1,
      fill: { color: "FFFFFF" },
      line: { color: "CBD5E1", width: 1 },
    });
    slide.addText("KONDISI EXISTING (BASELINE) & DATA KUANTITATIF", {
      x: 0.85,
      y: 2.28,
      w: 5.35,
      h: 0.32,
      fontSize: 11.5,
      bold: true,
      color: "0F172A",
      fontFace: "Arial",
    });
    slide.addText(
      `• Populasi Target Besar: Terdata ${stats.totalMeters.toLocaleString("id-ID")} unit meter tua & gangguan di ULP Baguala (${stats.meterTuaCount.toLocaleString("id-ID")} Meter Tua & ${stats.meterGangguanCount.toLocaleString("id-ID")} Meter Gangguan) pada layanan Prabayar (${stats.prabayarPct}%) dan Paskabayar (${stats.paskabayarPct}%).\n• Pencarian Lokasi Lambat: Sebelumnya petugas mengandalkan Excel/daftar PNJ tanpa peta koordinat interaktif sehingga waktu pencarian persil tinggi (±25–40 menit/lokasi).\n• Status Kendala Tidak Terpetakan: Kendala lapangan (Pelanggan Menolak, Rumah Kosong, Meter Dalam Bangunan) serta input Stand Bongkar & No. Meter Baru rawan tertunda dan selisih rekap.`,
      {
        x: 0.85,
        y: 2.65,
        w: 5.35,
        h: 2.25,
        fontSize: 10.5,
        color: "334155",
        fontFace: "Arial",
        lineSpacingMultiple: 1.25,
        valign: "top",
      }
    );

    // Card 2: Dampak Kinerja, Biaya/Susut & Risiko Jika Tidak Diatasi
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.7,
      y: 2.15,
      w: 5.75,
      h: 2.85,
      rectRadius: 0.1,
      fill: { color: "FFFFFF" },
      line: { color: "FCA5A5", width: 1 },
    });
    slide.addText("DAMPAK TERHADAP SUSUT, KINERJA & RISIKO", {
      x: 6.9,
      y: 2.28,
      w: 5.35,
      h: 0.32,
      fontSize: 11.5,
      bold: true,
      color: "B91C1C",
      fontFace: "Arial",
    });
    slide.addText(
      `• Kerugian Transaksi Energi (Losses): Setiap meter macet/gangguan yang terlambat diganti berpotensi menghilangkan pencatatan rata-rata 185 kWh/pelanggan/bulan (±Rp 267.269/unit/bln pada tarif BDL rata-rata Rp 1.444,70/kWh).\n• Risiko Rekening Taksasi (DLPD): Keterlambatan eksekusi memicu rekening hitung rata-rata berulang dan komplain tagihan susulan pelanggan.\n• Ketimpangan Beban & K3L: Tanpa pemantauan real-time atas ${stats.officerCount} petugas, distribusi beban kerja tidak merata dan meter tua berisiko gangguan fisik/korsleting di persil pelanggan.`,
      {
        x: 6.9,
        y: 2.65,
        w: 5.35,
        h: 2.25,
        fontSize: 10.5,
        color: "334155",
        fontFace: "Arial",
        lineSpacingMultiple: 1.25,
        valign: "top",
      }
    );

    // Bottom Highlight Bar: Why Now?
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 5.2,
      w: 11.8,
      h: 1.25,
      rectRadius: 0.1,
      fill: { color: "0F172A" },
    });
    slide.addText("MENGAPA PERLU DIPERBAIKI SEKARANG? (URGENCY)", {
      x: 0.85,
      y: 5.3,
      w: 11.4,
      h: 0.28,
      fontSize: 11,
      bold: true,
      color: "38BDF8",
      fontFace: "Arial",
    });
    slide.addText(
      `Dengan sisa tunggakan ${stats.totalBelum.toLocaleString("id-ID")} unit dan ${stats.totalKendala.toLocaleString("id-ID")} titik kendala lintas 8 golongan tarif (R1, R1M, R1MT, R1T, B1, B1T, P1T, R2T), dibutuhkan sistem kendali digital berbasis lokasi yang cepat, akurat, dan terintegrasi langsung dari HP petugas ke dashboard manajemen agar target penurunan susut (Revenue Protection) tercapai tepat waktu.`,
      {
        x: 0.85,
        y: 5.62,
        w: 11.4,
        h: 0.75,
        fontSize: 11,
        color: "F8FAFC",
        fontFace: "Arial",
        lineSpacingMultiple: 1.22,
      }
    );
  }

  // -----------------------------------------------------------------------
  // SLIDE 3: 2. PROPOSED SOLUTION
  // -----------------------------------------------------------------------
  {
    const slide = setupContentSlide("2. Proposed Solution");

    // 4 Core Solution Pillars
    const pillars = [
      {
        title: "1. Peta Geospasial & Routing",
        desc: "Visualisasi seluruh titik meter pada peta interaktif dengan pin warna status: Hijau (SELESAI), Merah (KENDALA), Kuning (BELUM) + navigasi GPS langsung ke persil.",
        color: "0284C7",
      },
      {
        title: "2. Eksekusi Mobile & Kendala",
        desc: "Petugas menginput No. Meter Baru, Stand Bongkar, atau memilih kategori kendala (Pelanggan Menolak, Rumah Kosong, Meter dalam Bangunan) real-time dari HP.",
        color: "059669",
      },
      {
        title: "3. Cloud Sync & Smart Merge",
        desc: "Sinkronisasi real-time via Firebase Firestore + impor/ekspor Excel Smart Merge (menjaga histori tagging lapangan) & Broadcast laporan WhatsApp 1-klik.",
        color: "7C3AED",
      },
      {
        title: "4. Analitik RP, AI & Cetak PK/BA",
        desc: "Kalkulasi otomatis pemulihan kWh & Revenue Protection, Leaderboard 16 petugas, rekomendasi AI (Gemini), serta cetak Surat Tugas/PK & Berita Acara otomatis.",
        color: "D97706",
      },
    ];

    pillars.forEach((p, idx) => {
      const colX = 0.65 + idx * 3.0;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: colX,
        y: 1.5,
        w: 2.82,
        h: 2.25,
        rectRadius: 0.1,
        fill: { color: "FFFFFF" },
        line: { color: p.color, width: 1.5 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: colX,
        y: 1.5,
        w: 2.82,
        h: 0.42,
        fill: { color: p.color },
      });
      slide.addText(p.title, {
        x: colX + 0.1,
        y: 1.54,
        w: 2.62,
        h: 0.34,
        fontSize: 10.5,
        bold: true,
        color: "FFFFFF",
        fontFace: "Arial",
        valign: "middle",
      });
      slide.addText(p.desc, {
        x: colX + 0.12,
        y: 2.0,
        w: 2.58,
        h: 1.65,
        fontSize: 9.8,
        color: "334155",
        fontFace: "Arial",
        lineSpacingMultiple: 1.25,
        valign: "top",
      });
    });

    // Ecosystem Flow Diagram
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 3.92,
      w: 11.8,
      h: 0.92,
      rectRadius: 0.08,
      fill: { color: "F0F9FF" },
      line: { color: "38BDF8", width: 1 },
    });
    slide.addText("EKOSISTEM SOLUSI & SOP BARU:", {
      x: 0.85,
      y: 3.98,
      w: 4.0,
      h: 0.25,
      fontSize: 10,
      bold: true,
      color: "0369A1",
      fontFace: "Arial",
    });
    slide.addText(
      "Master Data Excel AP2T  ➔  Upload Smart Merge ke SIGAP METER  ➔  Petugas Navigasi GPS & Eksekusi (Hijau / Merah)  ➔  Cloud Firestore Real-Time  ➔  Analitik RP + Cetak BA/PK + Update New AP2T",
      {
        x: 0.85,
        y: 4.26,
        w: 11.4,
        h: 0.48,
        fontSize: 10.5,
        bold: true,
        color: "0F172A",
        fontFace: "Arial",
        valign: "middle",
      }
    );

    // Before vs After Box
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 5.0,
      w: 5.75,
      h: 1.5,
      rectRadius: 0.1,
      fill: { color: "FFF1F2" },
      line: { color: "FDA4AF", width: 1 },
    });
    slide.addText("SEBELUM (KONDISI LAMA)", {
      x: 0.85,
      y: 5.1,
      w: 5.35,
      h: 0.28,
      fontSize: 10.5,
      bold: true,
      color: "BE123C",
      fontFace: "Arial",
    });
    slide.addText(
      "• Penelusuran target manual menggunakan lembaran/Excel statis tanpa peta.\n• Status kendala tidak terdokumentasi terstandar dan progres harian lambat direkap.\n• Pembuatan Surat Tugas/PK & Berita Acara diketik ulang secara manual.",
      {
        x: 0.85,
        y: 5.4,
        w: 5.35,
        h: 1.0,
        fontSize: 10,
        color: "475569",
        fontFace: "Arial",
        lineSpacingMultiple: 1.25,
      }
    );

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.7,
      y: 5.0,
      w: 5.75,
      h: 1.5,
      rectRadius: 0.1,
      fill: { color: "ECFDF5" },
      line: { color: "6EE7B7", width: 1 },
    });
    slide.addText("SESUDAH (INOVASI GM MOBILE)", {
      x: 6.9,
      y: 5.1,
      w: 5.35,
      h: 0.28,
      fontSize: 10.5,
      bold: true,
      color: "047857",
      fontFace: "Arial",
    });
    slide.addText(
      "• Peta lokasi GPS tercluster + pembatasan akses peran khusus Petugas Lapangan.\n• Tagging status real-time (Hijau Selesai / Merah Kendala) tersinkron ke seluruh perangkat.\n• Analitik susut/RP, AI Analisis Strategis, Broadcast WA & Cetak PK/BA otomatis.",
      {
        x: 6.9,
        y: 5.4,
        w: 5.35,
        h: 1.0,
        fontSize: 10,
        color: "1E293B",
        fontFace: "Arial",
        lineSpacingMultiple: 1.25,
      }
    );
  }

  // -----------------------------------------------------------------------
  // SLIDE 4: 3. POTENSI DAMPAK
  // -----------------------------------------------------------------------
  {
    const slide = setupContentSlide("3. Potensi Dampak");

    // 4 Impact Summary Cards
    const kpis = [
      {
        label: "Dampak Finansial (RP)",
        val: `${formatRp(stats.rpRupiah)}/bln`,
        sub: `Pemulihan ${stats.rpKwh.toLocaleString("id-ID")} kWh/bln (${stats.rpUnits} unit gangguan)`,
        bg: "ECFDF5",
        border: "10B981",
        txt: "047857",
      },
      {
        label: "Dampak Operasional",
        val: ">50% Lebih Cepat",
        sub: `Navigasi GPS & monitoring ${stats.officerCount} petugas via Leaderboard`,
        bg: "EFF6FF",
        border: "0284C7",
        txt: "0369A1",
      },
      {
        label: "Dampak K3L",
        val: "Zero Insiden Meter Tua",
        sub: "Deteksi & penggantian dini meter rusak/terbakar/error di persil",
        bg: "FFFBEB",
        border: "F59E0B",
        txt: "B45309",
      },
      {
        label: "Dampak Pelanggan",
        val: "Tagihan Akurat",
        sub: "Eliminasi rekening taksasi (DLPD) & transparansi stand bongkar",
        bg: "F5F3FF",
        border: "7C3AED",
        txt: "6D28D9",
      },
    ];

    kpis.forEach((k, idx) => {
      const cx = 0.65 + idx * 3.0;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 1.48,
        w: 2.82,
        h: 1.35,
        rectRadius: 0.1,
        fill: { color: k.bg },
        line: { color: k.border, width: 1.2 },
      });
      slide.addText(k.label, {
        x: cx + 0.12,
        y: 1.56,
        w: 2.58,
        h: 0.25,
        fontSize: 9.5,
        bold: true,
        color: "475569",
        fontFace: "Arial",
      });
      slide.addText(k.val, {
        x: cx + 0.12,
        y: 1.84,
        w: 2.58,
        h: 0.38,
        fontSize: 15,
        bold: true,
        color: k.txt,
        fontFace: "Arial",
      });
      slide.addText(k.sub, {
        x: cx + 0.12,
        y: 2.25,
        w: 2.58,
        h: 0.48,
        fontSize: 8.8,
        color: "334155",
        fontFace: "Arial",
      });
    });

    slide.addText("Perbandingan Sebelum – Sesudah (Proyeksi Kuantitatif):", {
      x: 0.65,
      y: 2.98,
      w: 11.8,
      h: 0.3,
      fontSize: 12,
      bold: true,
      color: "0F172A",
      fontFace: "Arial",
    });

    // Comparison Table following exact IG 2027 suggested format
    const rows: PptxGenJS.TableRow[] = [
      [
        { text: "Indikator", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
        { text: "Baseline (Sebelum)", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
        { text: "Target (Sesudah)", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
        { text: "Estimasi Dampak", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
      ],
      [
        { text: "Akurasi Energi & Revenue Protection", options: { bold: true, fill: { color: "F8FAFC" } } },
        { text: "Meter gangguan tertunda → rekening taksasi (DLPD) & susut non-teknis", options: { fill: { color: "F8FAFC" } } },
        { text: "100% meter gangguan terpantau & diganti meter digital baru", options: { fill: { color: "F8FAFC" } } },
        { text: `Pemulihan ±185 kWh/unit/bln (±Rp 267rb/unit/bln; ${formatRp(stats.rpRupiah)}/bln per ${stats.rpUnits} unit)`, options: { bold: true, color: "047857", fill: { color: "F8FAFC" } } },
      ],
      [
        { text: "Waktu Pencarian Lokasi Persil", options: { bold: true, fill: { color: "FFFFFF" } } },
        { text: "±25–40 menit/persil (manual alamat PNJ tanpa peta)", options: { fill: { color: "FFFFFF" } } },
        { text: "<10 menit/persil via navigasi GPS Peta SIGAP METER", options: { fill: { color: "FFFFFF" } } },
        { text: "Efisiensi waktu tempuh lapangan >50%, produktivitas tim naik signifikan", options: { bold: true, color: "0369A1", fill: { color: "FFFFFF" } } },
      ],
      [
        { text: "Kecepatan Rekap Data & Cetak PK/BA", options: { bold: true, fill: { color: "F8FAFC" } } },
        { text: "Rekap manual mingguan, rawan salah ketik SN & stand bongkar", options: { fill: { color: "F8FAFC" } } },
        { text: "Real-time cloud sync, cetak PK/BA & Broadcast WA 1-klik", options: { fill: { color: "F8FAFC" } } },
        { text: "Zero delay administrasi New AP2T & validasi stok Token Perdana", options: { bold: true, color: "0369A1", fill: { color: "F8FAFC" } } },
      ],
      [
        { text: "Keandalan K3L & Kepuasan Pelanggan", options: { bold: true, fill: { color: "FFFFFF" } } },
        { text: "Meter tua rentan error/panas, komplain rekening rata-rata", options: { fill: { color: "FFFFFF" } } },
        { text: "Mitigasi dini meter tua & riwayat kendala terdokumentasi", options: { fill: { color: "FFFFFF" } } },
        { text: "Menekan risiko bahaya kelistrikan & keluhan pelanggan PLN Mobile", options: { bold: true, color: "6D28D9", fill: { color: "FFFFFF" } } },
      ],
    ];

    slide.addTable(rows, {
      x: 0.65,
      y: 3.32,
      w: 11.8,
      colW: [2.5, 3.1, 3.0, 3.2],
      rowH: [0.42, 0.65, 0.58, 0.58, 0.58],
      fontSize: 9.8,
      fontFace: "Arial",
      color: "1E293B",
      border: { pt: 0.75, color: "CBD5E1" },
      valign: "middle",
    });

    slide.addText(
      "*Asumsi Transparan: Perhitungan pemulihan energi menggunakan baseline rata-rata 185 kWh/pelanggan/bulan dan tarif BDL rata-rata Rp 1.444,70/kWh sesuai data modul Revenue Protection pada dashboard SIGAP METER.",
      {
        x: 0.65,
        y: 6.26,
        w: 11.8,
        h: 0.35,
        fontSize: 9,
        italic: true,
        color: "475569",
        fontFace: "Arial",
      }
    );
  }

  // -----------------------------------------------------------------------
  // SLIDE 5: 4. POTENSI REPLIKASI DAN/ATAU KOMERSIALISASI
  // -----------------------------------------------------------------------
  {
    const slide = setupContentSlide("4. Potensi Replikasi dan/atau Komersialisasi");

    // Left Column: POTENSI REPLIKASI (WAJIB)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 1.5,
      w: 5.75,
      h: 5.0,
      rectRadius: 0.12,
      fill: { color: "FFFFFF" },
      line: { color: "0284C7", width: 1.5 },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: 1.5,
      w: 5.75,
      h: 0.48,
      fill: { color: "0284C7" },
    });
    slide.addText("POTENSI REPLIKASI (WAJIB)", {
      x: 0.85,
      y: 1.56,
      w: 5.35,
      h: 0.36,
      fontSize: 13,
      bold: true,
      color: "FFFFFF",
      fontFace: "Arial",
      valign: "middle",
    });

    slide.addText(
      "• Penerapan di Unit Lain: Sangat siap direplikasi ke seluruh ULP & UP3 PT PLN (Persero) karena berbasis Web/PWA lintas perangkat (HP Android, iOS & PC) tanpa tergantung kondisi lokal khusus.\n\n• Syarat Penerapan Minimal: Hanya membutuhkan unggahan file Excel master target meter (IDPEL, Tarif, Daya, No. Meter, Koordinat) melalui fitur Smart Merge.\n\n• Tanpa Modifikasi Besar & Investasi Rendah: Zero-hardware cost (memanfaatkan smartphone petugas yang ada) dengan arsitektur cloud ringan & mudah distandardisasi sebagai SOP Pengendalian Susut ULP.\n\n• Estimasi Dampak Nasional: Jika direplikasi ke 30 UP3/ULP dengan karakteristik backlog serupa (±3.000–5.000 meter tua/gangguan per unit), potensi proteksi pendapatan nasional mencapai ±Rp 8 Miliar – Rp 15 Miliar/tahun.",
      {
        x: 0.85,
        y: 2.12,
        w: 5.35,
        h: 4.2,
        fontSize: 10.5,
        color: "1E293B",
        fontFace: "Arial",
        lineSpacingMultiple: 1.25,
        valign: "top",
      }
    );

    // Right Column: POTENSI KOMERSIALISASI (JIKA RELEVAN)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.7,
      y: 1.5,
      w: 5.75,
      h: 5.0,
      rectRadius: 0.12,
      fill: { color: "FFFFFF" },
      line: { color: "0D9488", width: 1.5 },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 6.7,
      y: 1.5,
      w: 5.75,
      h: 0.48,
      fill: { color: "0D9488" },
    });
    slide.addText("POTENSI KOMERSIALISASI (JIKA RELEVAN)", {
      x: 6.9,
      y: 1.56,
      w: 5.35,
      h: 0.36,
      fontSize: 13,
      bold: true,
      color: "FFFFFF",
      fontFace: "Arial",
      valign: "middle",
    });

    slide.addText(
      "• Potensi Produk / Layanan: Dapat dikemas sebagai platform SaaS Field Workforce & Meter Asset Tracking (\"SIGAP METER Enterprise\") bagi anak perusahaan PLN dan mitra pelaksana.\n\n• Target Pengguna Anak Perusahaan & Eksternal:\n  1. PT PLN Nusa Daya & PT PLN Icon Plus untuk pengelolaan tim lapangan pemeliharaan meter (HAR/P2TL).\n  2. Vendor/Mitra KSO jasa penggantian kWh meter masal maupun utilitas lain (PDAM / PGN) yang membutuhkan geotagging persil & pelaporan progres.\n\n• Skema Implementasi Sederhana:\n  - Lisensi Internal Korporat (PLN Group Standard Tool).\n  - Skema Kemitraan / Managed Service per-unit area kerja untuk monitoring SLA vendor mitra.",
      {
        x: 6.9,
        y: 2.12,
        w: 5.35,
        h: 4.2,
        fontSize: 10.5,
        color: "1E293B",
        fontFace: "Arial",
        lineSpacingMultiple: 1.25,
        valign: "top",
      }
    );
  }

  // -----------------------------------------------------------------------
  // SLIDE 6: 5. TIM INOVASI
  // -----------------------------------------------------------------------
  {
    const slide = setupContentSlide("5. Tim Inovasi");

    slide.addText("Struktur Tim Pengembang & Pelaksana Inovasi SIGAP METER:", {
      x: 0.65,
      y: 1.48,
      w: 11.8,
      h: 0.34,
      fontSize: 12.5,
      bold: true,
      color: "0F172A",
      fontFace: "Arial",
    });

    const teamRows: PptxGenJS.TableRow[] = [
      [
        { text: "No", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF", align: "center" } },
        { text: "Nama", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
        { text: "Jabatan", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
        { text: "Peran dalam Inovasi", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
        { text: "Kompetensi Relevan", options: { bold: true, fill: { color: "0369A1" }, color: "FFFFFF" } },
      ],
      ...config.timInovasi.map((m, i): PptxGenJS.TableRow => [
        { text: `${i + 1}`, options: { align: "center" as const, bold: true, fill: { color: i % 2 === 0 ? "FFFFFF" : "F8FAFC" } } },
        { text: m.nama, options: { bold: true, color: "0F172A", fill: { color: i % 2 === 0 ? "FFFFFF" : "F8FAFC" } } },
        { text: m.jabatan, options: { fill: { color: i % 2 === 0 ? "FFFFFF" : "F8FAFC" } } },
        { text: m.peran, options: { bold: true, color: "0369A1", fill: { color: i % 2 === 0 ? "FFFFFF" : "F8FAFC" } } },
        { text: m.kompetensi, options: { fill: { color: i % 2 === 0 ? "FFFFFF" : "F8FAFC" } } },
      ]),
    ];

    const dynamicMemberRowH = Math.min(0.95, 2.95 / Math.max(1, config.timInovasi.length));
    slide.addTable(teamRows, {
      x: 0.65,
      y: 1.92,
      w: 11.8,
      colW: [0.6, 2.3, 2.7, 2.6, 3.6],
      rowH: [0.45, ...config.timInovasi.map(() => dynamicMemberRowH)],
      fontSize: 10.5,
      fontFace: "Arial",
      color: "1E293B",
      border: { pt: 0.75, color: "CBD5E1" },
      valign: "middle",
    });

    // Technical Ownership Callout (per Template Tip)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 5.38,
      w: 11.8,
      h: 1.1,
      rectRadius: 0.1,
      fill: { color: "ECFDF5" },
      line: { color: "10B981", width: 1.2 },
    });
    slide.addText("KESIAPAN IMPLEMENTASI TEKNIS & KOLABORASI TIM:", {
      x: 0.85,
      y: 5.48,
      w: 11.4,
      h: 0.28,
      fontSize: 10.5,
      bold: true,
      color: "047857",
      fontFace: "Arial",
    });
    slide.addText(
      `Tim memiliki pengembang teknis internal (${config.timInovasi[0]?.nama || "Fiki Ilham"}) yang menguasai penuh arsitektur aplikasi SIGAP METER (React/TypeScript, Peta Geospasial Leaflet, Firebase Cloud Sync, & AI Analytics) serta telah diuji langsung bersama ${stats.officerCount} petugas lapangan ULP Baguala.`,
      {
        x: 0.85,
        y: 5.8,
        w: 11.4,
        h: 0.58,
        fontSize: 10.5,
        color: "1E293B",
        fontFace: "Arial",
        lineSpacingMultiple: 1.2,
      }
    );
  }

  await pptx.writeFile({ fileName: "Konsep_Inovasi_IG2027_SIGAP_METER.pptx" });
}

// =========================================================================
// EXPORT 2: PDF (.pdf) - EXACT 6 SLIDES WIDESCREEN 16:9
// =========================================================================
export async function exportIG2027ToPdf(
  config: IG2027Config,
  stats: IG2027LiveStats
): Promise<void> {
  // 16:9 widescreen in points: 960 x 540 pt (exact 13.333 x 7.5 in at 72pt/in)
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "in",
    format: [13.333, 7.5],
  });

  const bgSlide1 = createSlide1BgDataUrl();
  const bgContent = createContentBgDataUrl();
  const danantaraDark = createDanantaraLogoDataUrl(true);
  const danantaraLight = createDanantaraLogoDataUrl(false);
  const plnWhite = createPlnLogoDataUrl(true);
  const plnBlue = createPlnLogoDataUrl(false);
  const plnMobile = createPlnMobileIconDataUrl();
  const gmMobileLogo = await loadImageAsDataUrl(
    "/assets/aistudio/SIGAP_METER_PLN_Mascot_Logo_8538166a.png"
  );

  const drawWrappedText = (
    text: string,
    x: number,
    y: number,
    maxW: number,
    lineH: number
  ): number => {
    const lines = doc.splitTextToSize(text, maxW);
    doc.text(lines, x, y);
    return y + lines.length * lineH;
  };

  const drawContentChrome = (titleText: string) => {
    doc.addPage([13.333, 7.5], "landscape");
    doc.addImage(bgContent, "PNG", 0, 0, 13.333, 7.5);
    doc.addImage(danantaraLight, "PNG", 0.3, 0.18, 1.9, 0.42);
    doc.addImage(plnBlue, "PNG", 11.4, 0.18, 1.55, 0.48);
    doc.addImage(plnMobile, "PNG", 0.25, 6.72, 0.55, 0.55);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text(titleText, 0.65, 1.08);

    doc.setFillColor(25, 167, 206);
    doc.rect(0.65, 1.24, 11.8, 0.045, "F");
  };

  // SLIDE 1: COVER
  doc.addImage(bgSlide1, "PNG", 0, 0, 13.333, 7.5);
  doc.addImage(danantaraDark, "PNG", 0.35, 0.22, 2.0, 0.44);
  doc.addImage(plnWhite, "PNG", 11.3, 0.2, 1.65, 0.5);
  doc.addImage(plnMobile, "PNG", 0.28, 6.68, 0.58, 0.58);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(27);
  doc.setTextColor(255, 255, 255);
  doc.text("INNOVATION GATEWAY 2027", 0.7, 1.42);

  doc.setFontSize(15);
  doc.text("Kategori: INCREMENTAL  |  Konsep Inovasi", 0.7, 1.82);

  doc.setFontSize(22);
  doc.setTextColor(226, 241, 75);
  drawWrappedText(config.judul, 0.7, 2.42, 8.1, 0.36);

  doc.setFont("helvetica", "italic");
  doc.setFontSize(12.5);
  doc.setTextColor(217, 249, 157);
  drawWrappedText(config.deskripsiSingkat, 0.7, 3.55, 8.1, 0.24);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(226, 241, 75);
  doc.text("Bidang:", 0.7, 4.65);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(255, 255, 255);
  doc.text(config.bidang, 1.45, 4.65);

  const isNew = config.submissionType === "New Submission";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(isNew ? 74 : 203, isNew ? 222 : 213, isNew ? 128 : 225);
  doc.text(`${isNew ? "[x]" : "[ ]"} New Submission`, 0.7, 5.25);
  doc.setTextColor(!isNew ? 250 : 203, !isNew ? 204 : 213, !isNew ? 21 : 225);
  doc.text(`${!isNew ? "[x]" : "[ ]"} Revisi`, 3.3, 5.25);

  doc.setFont("helvetica", "italic");
  doc.setFontSize(12);
  doc.setTextColor(226, 232, 240);
  doc.text(config.tanggal, 0.7, 5.82);
  doc.setFont("helvetica", "bolditalic");
  doc.setTextColor(255, 255, 255);
  doc.text(config.unitPln, 0.7, 6.18);

  // Right Showcase Card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(56, 189, 248);
  doc.setLineWidth(0.02);
  doc.roundedRect(9.3, 1.5, 3.5, 4.9, 0.14, 0.14, "FD");
  if (gmMobileLogo) {
    doc.addImage(gmMobileLogo, "PNG", 9.6, 1.9, 2.9, 1.93);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(3, 105, 161);
  doc.text("RINGKASAN DATA SISTEM", 11.05, 4.42, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  drawWrappedText(
    `• Target Terdaftar: ${stats.totalMeters.toLocaleString("id-ID")} Unit\n• Progres Selesai: ${stats.totalSelesai.toLocaleString("id-ID")} Unit (${stats.progressPercent}%)\n• Tim Pelaksana: ${stats.officerCount} Petugas\n• Estimasi RP: ${formatRp(stats.rpRupiah)}/bln`,
    9.55,
    4.78,
    3.05,
    0.27
  );

  // SLIDE 2: 1. PROBLEM / OPPORTUNITY STATEMENT
  drawContentChrome("1. Problem/Opportunity Statement");
  doc.setFillColor(224, 242, 254);
  doc.setDrawColor(125, 211, 252);
  doc.roundedRect(0.65, 1.48, 11.8, 0.5, 0.08, 0.08, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(3, 105, 161);
  doc.text(
    "Alur: Pengelolaan 6.246+ kWh Meter Tua/Gangguan Manual  ->  Penelusuran Lambat, Susut kWh & DLPD  ->  Losses Naik & SLA Terhambat",
    0.85,
    1.78
  );

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(0.65, 2.15, 5.75, 2.85, 0.1, 0.1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("KONDISI EXISTING (BASELINE) & DATA KUANTITATIF", 0.85, 2.45);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  drawWrappedText(
    `• Populasi Target Besar: ${stats.totalMeters.toLocaleString("id-ID")} unit meter tua & gangguan di ULP Baguala (${stats.meterTuaCount.toLocaleString("id-ID")} Meter Tua & ${stats.meterGangguanCount.toLocaleString("id-ID")} Meter Gangguan), Prabayar (${stats.prabayarPct}%) & Paskabayar (${stats.paskabayarPct}%).\n• Pencarian Lokasi Lambat: Daftar alamat PNJ di Excel tanpa peta koordinat membuat waktu telusur persil lama (±25–40 mnt/persil).\n• Kendala Tidak Terpetakan: Pelanggan menolak, rumah kosong, meter dalam bangunan serta Stand Bongkar & SN baru rawan selisih rekap.`,
    0.85,
    2.78,
    5.35,
    0.21
  );

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(252, 165, 165);
  doc.roundedRect(6.7, 2.15, 5.75, 2.85, 0.1, 0.1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(185, 28, 28);
  doc.text("DAMPAK TERHADAP SUSUT, KINERJA & RISIKO", 6.9, 2.45);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  drawWrappedText(
    `• Kerugian Energi (Losses): Meter gangguan macet/lambat menghilangkan pencatatan rata-rata 185 kWh/pelanggan/bln (±Rp 267.269/unit/bln pada tarif BDL Rp 1.444,70/kWh).\n• Risiko Rekening Taksasi (DLPD): Keterlambatan penggantian memicu tagihan hitung rata-rata berulang & komplain pelanggan.\n• Ketimpangan Beban & K3L: Tanpa monitoring ${stats.officerCount} petugas secara real-time, distribusi beban tidak merata dan meter tua berisiko gangguan fisik.`,
    6.9,
    2.78,
    5.35,
    0.21
  );

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(0.65, 5.2, 11.8, 1.25, 0.1, 0.1, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(56, 189, 248);
  doc.text("MENGAPA PERLU DIPERBAIKI SEKARANG? (URGENCY)", 0.85, 5.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.2);
  doc.setTextColor(248, 250, 252);
  drawWrappedText(
    `Dengan sisa tunggakan ${stats.totalBelum.toLocaleString("id-ID")} unit dan ${stats.totalKendala.toLocaleString("id-ID")} titik kendala lintas 8 golongan tarif (R1, R1M, R1MT, R1T, B1, B1T, P1T, R2T), dibutuhkan sistem kendali digital berbasis lokasi yang cepat, akurat, dan terhubung langsung dari HP petugas ke dashboard manajemen.`,
    0.85,
    5.82,
    11.4,
    0.22
  );

  // SLIDE 3: 2. PROPOSED SOLUTION
  drawContentChrome("2. Proposed Solution");
  const pillarsPdf = [
    {
      title: "1. Peta Geospasial & Routing",
      desc: "Peta interaktif 6.246+ titik meter dengan warna status Hijau (SELESAI), Merah (KENDALA), Kuning (BELUM) + navigasi GPS langsung ke persil.",
      c: [2, 132, 199] as [number, number, number],
    },
    {
      title: "2. Eksekusi Mobile & Kendala",
      desc: "Petugas menginput No. Meter Baru, Stand Bongkar, atau memilih kendala (Pelanggan Menolak, Rumah Kosong, Meter dalam Bangunan) real-time dari HP.",
      c: [5, 150, 105] as [number, number, number],
    },
    {
      title: "3. Cloud Sync & Smart Merge",
      desc: "Sinkronisasi real-time Firebase Firestore + impor/ekspor Excel Smart Merge & Broadcast laporan harian WhatsApp 1-klik.",
      c: [124, 58, 237] as [number, number, number],
    },
    {
      title: "4. Analitik RP, AI & Cetak PK/BA",
      desc: "Kalkulasi pemulihan kWh & Revenue Protection otomatis, Leaderboard 16 petugas, AI Analisis (Gemini), & cetak PK/BA siap tandatangan.",
      c: [217, 119, 6] as [number, number, number],
    },
  ];
  pillarsPdf.forEach((p, idx) => {
    const cx = 0.65 + idx * 3.0;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(p.c[0], p.c[1], p.c[2]);
    doc.roundedRect(cx, 1.5, 2.82, 2.25, 0.1, 0.1, "FD");
    doc.setFillColor(p.c[0], p.c[1], p.c[2]);
    doc.rect(cx, 1.5, 2.82, 0.42, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(p.title, cx + 0.12, 1.76);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    drawWrappedText(p.desc, cx + 0.12, 2.15, 2.58, 0.21);
  });

  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(56, 189, 248);
  doc.roundedRect(0.65, 3.92, 11.8, 0.92, 0.08, 0.08, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(3, 105, 161);
  doc.text("EKOSISTEM SOLUSI & SOP BARU:", 0.85, 4.18);
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  drawWrappedText(
    "Master Data Excel AP2T -> Upload Smart Merge SIGAP METER -> Navigasi GPS & Tagging Petugas (Hijau/Merah) -> Cloud Firestore Sync -> Analitik RP + Cetak BA/PK + Update New AP2T",
    0.85,
    4.46,
    11.4,
    0.22
  );

  doc.setFillColor(255, 241, 242);
  doc.setDrawColor(253, 164, 175);
  doc.roundedRect(0.65, 5.0, 5.75, 1.5, 0.1, 0.1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(190, 18, 60);
  doc.text("SEBELUM (KONDISI LAMA)", 0.85, 5.28);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  drawWrappedText(
    "• Penelusuran target manual tanpa peta koordinat terintegrasi.\n• Status kendala tidak terdokumentasi terstandar & progres lambat direkap.\n• Pembuatan Surat Tugas/PK & Berita Acara diketik ulang secara manual.",
    0.85,
    5.55,
    5.35,
    0.21
  );

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(110, 231, 183);
  doc.roundedRect(6.7, 5.0, 5.75, 1.5, 0.1, 0.1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(4, 120, 87);
  doc.text("SESUDAH (INOVASI GM MOBILE)", 6.9, 5.28);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  drawWrappedText(
    "• Peta lokasi GPS tercluster + pembatasan akses peran khusus Petugas.\n• Tagging status real-time (Hijau Selesai / Merah Kendala) tersinkron Cloud.\n• Analitik susut/RP, AI Analisis Strategis, Broadcast WA & Cetak PK/BA instan.",
    6.9,
    5.55,
    5.35,
    0.21
  );

  // SLIDE 4: 3. POTENSI DAMPAK
  drawContentChrome("3. Potensi Dampak");
  const kpiCards = [
    { label: "Dampak Finansial (RP)", val: `${formatRp(stats.rpRupiah)}/bln`, sub: `Pemulihan ${stats.rpKwh.toLocaleString("id-ID")} kWh/bln`, c: [4, 120, 87] as [number, number, number], bg: [236, 253, 245] as [number, number, number] },
    { label: "Dampak Operasional", val: ">50% Lebih Cepat", sub: `Navigasi GPS & monitoring ${stats.officerCount} petugas`, c: [3, 105, 161] as [number, number, number], bg: [239, 246, 255] as [number, number, number] },
    { label: "Dampak K3L", val: "Zero Insiden Tua", sub: "Deteksi & penggantian dini meter rusak/error", c: [180, 83, 9] as [number, number, number], bg: [255, 251, 235] as [number, number, number] },
    { label: "Dampak Pelanggan", val: "Tagihan Akurat", sub: "Eliminasi rekening taksasi (DLPD)", c: [109, 40, 217] as [number, number, number], bg: [245, 243, 255] as [number, number, number] },
  ];
  kpiCards.forEach((k, idx) => {
    const cx = 0.65 + idx * 3.0;
    doc.setFillColor(k.bg[0], k.bg[1], k.bg[2]);
    doc.setDrawColor(k.c[0], k.c[1], k.c[2]);
    doc.roundedRect(cx, 1.48, 2.82, 1.3, 0.1, 0.1, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(k.label, cx + 0.14, 1.74);
    doc.setFontSize(14);
    doc.setTextColor(k.c[0], k.c[1], k.c[2]);
    doc.text(k.val, cx + 0.14, 2.12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    doc.text(k.sub, cx + 0.14, 2.46);
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Perbandingan Sebelum – Sesudah (Proyeksi Kuantitatif):", 0.65, 3.12);

  const tableCols = [2.5, 3.1, 3.0, 3.2];
  const tableData = [
    ["Indikator", "Baseline (Sebelum)", "Target (Sesudah)", "Estimasi Dampak"],
    ["Akurasi Energi & RP", "Meter gangguan tertunda -> DLPD & susut", "100% meter gangguan terpantau & diganti", `Pemulihan ±185 kWh/unit/bln (${formatRp(stats.rpRupiah)}/bln)`],
    ["Waktu Pencarian Persil", "±25–40 mnt/persil (alamat PNJ manual)", "<10 mnt/persil via GPS Peta SIGAP METER", "Efisiensi waktu tempuh >50% & produktif"],
    ["Rekap & Cetak PK/BA", "Rekap manual mingguan, rawan salah SN", "Real-time cloud sync, cetak PK/BA & WA", "Zero delay rekonsiliasi New AP2T"],
    ["K3L & Pelanggan", "Meter tua rentan error/panas & komplain", "Mitigasi dini meter tua & riwayat kendala", "Menekan risiko kelistrikan & komplain"],
  ];

  let curY = 3.3;
  tableData.forEach((row, rIdx) => {
    const rowH = rIdx === 0 ? 0.42 : 0.6;
    let curX = 0.65;
    row.forEach((cell, cIdx) => {
      const cw = tableCols[cIdx];
      if (rIdx === 0) {
        doc.setFillColor(3, 105, 161);
      } else if (rIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
      } else {
        doc.setFillColor(255, 255, 255);
      }
      doc.setDrawColor(203, 213, 225);
      doc.rect(curX, curY, cw, rowH, "FD");
      doc.setFont("helvetica", rIdx === 0 || cIdx === 0 || cIdx === 3 ? "bold" : "normal");
      doc.setFontSize(9.2);
      if (rIdx === 0) doc.setTextColor(255, 255, 255);
      else if (cIdx === 3) doc.setTextColor(4, 120, 87);
      else doc.setTextColor(30, 41, 59);
      drawWrappedText(cell, curX + 0.1, curY + 0.24, cw - 0.2, 0.18);
      curX += cw;
    });
    curY += rowH;
  });

  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "*Asumsi Transparan: Rerata 185 kWh/pelanggan/bulan dan tarif BDL rata-rata Rp 1.444,70/kWh sesuai modul Revenue Protection SIGAP METER.",
    0.65,
    6.42
  );

  // SLIDE 5: 4. POTENSI REPLIKASI DAN/ATAU KOMERSIALISASI
  drawContentChrome("4. Potensi Replikasi dan/atau Komersialisasi");
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(2, 132, 199);
  doc.roundedRect(0.65, 1.5, 5.75, 5.0, 0.12, 0.12, "FD");
  doc.setFillColor(2, 132, 199);
  doc.rect(0.65, 1.5, 5.75, 0.48, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text("POTENSI REPLIKASI (WAJIB)", 0.85, 1.81);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  drawWrappedText(
    "• Penerapan di Unit Lain: Sangat siap direplikasi ke seluruh ULP & UP3 PT PLN (Persero) karena berbasis Web/PWA lintas perangkat (HP & PC).\n\n• Syarat Penerapan Minimal: Cukup unggah file Excel master data target meter via fitur Smart Merge.\n\n• Tanpa Modifikasi Besar & Investasi Rendah: Zero-hardware cost (memanfaatkan smartphone petugas yang ada), mudah distandardisasi sebagai SOP Pengendalian Susut.\n\n• Estimasi Dampak Nasional: Replikasi ke 30 UP3/ULP serupa (±3.000–5.000 unit/unit) memproteksi pendapatan nasional ±Rp 8 Miliar – Rp 15 Miliar/tahun.",
    0.85,
    2.3,
    5.35,
    0.22
  );

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(13, 148, 136);
  doc.roundedRect(6.7, 1.5, 5.75, 5.0, 0.12, 0.12, "FD");
  doc.setFillColor(13, 148, 136);
  doc.rect(6.7, 1.5, 5.75, 0.48, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text("POTENSI KOMERSIALISASI (JIKA RELEVAN)", 6.9, 1.81);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  drawWrappedText(
    "• Potensi Produk / Layanan: Dikemas sebagai platform SaaS Field Workforce & Meter Asset Tracking bagi anak perusahaan PLN dan mitra vendor.\n\n• Target Pengguna:\n  1. PT PLN Nusa Daya & PT PLN Icon Plus (pengelolaan regu HAR/P2TL).\n  2. Vendor KSO penggantian meter masal maupun utilitas lain (PDAM / PGN).\n\n• Skema Sederhana:\n  - Lisensi Internal Korporat (PLN Group Standard Tool).\n  - Skema Kemitraan / Managed Service untuk monitoring SLA mitra.",
    6.9,
    2.3,
    5.35,
    0.22
  );

  // SLIDE 6: 5. TIM INOVASI
  drawContentChrome("5. Tim Inovasi");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("Struktur Tim Pengembang & Pelaksana Inovasi SIGAP METER:", 0.65, 1.72);

  const teamCols = [0.6, 2.3, 2.7, 2.6, 3.6];
  const teamTable = [
    ["No", "Nama", "Jabatan", "Peran dalam Inovasi", "Kompetensi Relevan"],
    ...config.timInovasi.map((m, i) => [`${i + 1}`, m.nama, m.jabatan, m.peran, m.kompetensi]),
  ];

  let ty = 1.92;
  teamTable.forEach((row, rIdx) => {
    const rh = rIdx === 0 ? 0.44 : 0.95;
    let tx = 0.65;
    row.forEach((cell, cIdx) => {
      const cw = teamCols[cIdx];
      if (rIdx === 0) doc.setFillColor(3, 105, 161);
      else if (rIdx % 2 === 1) doc.setFillColor(255, 255, 255);
      else doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.rect(tx, ty, cw, rh, "FD");
      doc.setFont("helvetica", rIdx === 0 || cIdx <= 1 || cIdx === 3 ? "bold" : "normal");
      doc.setFontSize(9.8);
      if (rIdx === 0) doc.setTextColor(255, 255, 255);
      else if (cIdx === 3) doc.setTextColor(3, 105, 161);
      else doc.setTextColor(30, 41, 59);
      drawWrappedText(cell, tx + 0.1, ty + 0.28, cw - 0.2, 0.2);
      tx += cw;
    });
    ty += rh;
  });

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(0.65, 5.4, 11.8, 1.05, 0.1, 0.1, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(4, 120, 87);
  doc.text("KESIAPAN IMPLEMENTASI TEKNIS & KOLABORASI TIM:", 0.85, 5.7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  drawWrappedText(
    `Tim memiliki pengembang teknis internal (${config.timInovasi[0]?.nama || "Fiki Ilham"}) yang menguasai penuh arsitektur aplikasi SIGAP METER (React/TypeScript, Peta Geospasial Leaflet, Firebase Cloud Sync, & AI Analytics) serta telah diuji langsung bersama ${stats.officerCount} petugas lapangan ULP Baguala.`,
    0.85,
    5.98,
    11.4,
    0.22
  );

  doc.save("Konsep_Inovasi_IG2027_SIGAP_METER.pdf");
}
