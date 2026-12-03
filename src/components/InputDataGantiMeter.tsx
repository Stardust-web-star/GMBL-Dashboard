import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import {
  PlusCircle,
  CheckCircle2,
  MapPin,
  Calendar,
  Zap,
  User,
  Hash,
  FileCheck,
  ShieldAlert,
  Save,
  RotateCcw,
} from "lucide-react";
import {
  AlasanGanti,
  JenisMeter,
  MeterRecord,
  PETUGAS_LIST,
  PetugasName,
  StatusGanti,
} from "../types";
import { parseCoordinate, parseKordinatPair } from "../utils/csvParser";

interface Props {
  onSave: (data: Omit<MeterRecord, "id">) => void;
  editingMeter?: MeterRecord | null;
  onCancelEdit?: () => void;
}

export const InputDataGantiMeter: React.FC<Props> = ({
  onSave,
  editingMeter,
  onCancelEdit,
}) => {
  const [tanggal, setTanggal] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [idPelanggan, setIdPelanggan] = useState("");
  const [namaPelanggan, setNamaPelanggan] = useState("");
  const [tarif, setTarif] = useState("R1M");
  const [daya, setDaya] = useState<number>(900);
  const [noMeterLama, setNoMeterLama] = useState("");
  const [noMeterBaru, setNoMeterBaru] = useState("");
  const [noAgenda, setNoAgenda] = useState(`AGD-${Date.now().toString().slice(-6)}`);
  const [noSnMaterialKwhMeter, setNoSnMaterialKwhMeter] = useState("");
  const [noSnMaterialMcb, setNoSnMaterialMcb] = useState("");
  const [kabelTw, setKabelTw] = useState("10 Meter");
  const [segel, setSegel] = useState("TERPASANG 2 BUAH");
  const [standBongkar, setStandBongkar] = useState("0 kWh");
  const [jenis, setJenis] = useState<JenisMeter>("PASKA BAYAR");
  const [gantiMeter, setGantiMeter] = useState<AlasanGanti>("METER TUA");
  const [petugas, setPetugas] = useState<PetugasName>("ABDUL");
  const [status, setStatus] = useState<StatusGanti>("BELUM");
  const [kendala, setKendala] = useState<string>("Pelanggan menolak");
  const [pnj, setPnj] = useState("BAGUALA, PASSO");
  const [latitudeInput, setLatitudeInput] = useState<string>("-3.626");
  const [longitudeInput, setLongitudeInput] = useState<string>("128.25");
  const [kordinatCombinedInput, setKordinatCombinedInput] = useState<string>("-3.626,128.25");

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Populate form if editing
  useEffect(() => {
    if (editingMeter) {
      setTanggal(editingMeter.tanggal);
      setIdPelanggan(editingMeter.idPelanggan);
      setNamaPelanggan(editingMeter.namaPelanggan);
      setTarif(editingMeter.tarif);
      setDaya(editingMeter.daya);
      setNoMeterLama(editingMeter.noMeterLama);
      setNoMeterBaru(editingMeter.noMeterBaru);
      setNoAgenda(editingMeter.noAgenda);
      setNoSnMaterialKwhMeter(editingMeter.noSnMaterialKwhMeter);
      setNoSnMaterialMcb(editingMeter.noSnMaterialMcb);
      setKabelTw(editingMeter.kabelTw);
      setSegel(editingMeter.segel);
      setStandBongkar(editingMeter.standBongkar);
      setJenis(editingMeter.jenis);
      setGantiMeter(editingMeter.gantiMeter);
      setPetugas(editingMeter.petugas);
      setStatus(editingMeter.status);
      if (editingMeter.kendala) setKendala(editingMeter.kendala);
      setPnj(editingMeter.pnj);
      const latStr = String(editingMeter.latitude || -3.626).replace(/,/g, ".");
      const lngStr = String(editingMeter.longitude || 128.25).replace(/,/g, ".");
      setLatitudeInput(latStr);
      setLongitudeInput(lngStr);
      setKordinatCombinedInput(`${latStr},${lngStr}`);
    }
  }, [editingMeter]);

  const handleLatitudeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value.replace(/,/g, ".");
    setLatitudeInput(sanitized);
    setKordinatCombinedInput(`${sanitized},${longitudeInput}`);
  };

  const handleLongitudeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value.replace(/,/g, ".");
    setLongitudeInput(sanitized);
    setKordinatCombinedInput(`${latitudeInput},${sanitized}`);
  };

  const handleCombinedKordinatChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setKordinatCombinedInput(val);
    const parsed = parseKordinatPair(val);
    if (parsed.lat !== null) {
      setLatitudeInput(String(parsed.lat));
    }
    if (parsed.lng !== null) {
      setLongitudeInput(String(parsed.lng));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!idPelanggan || !namaPelanggan) {
      alert("ID Pelanggan dan Nama Pelanggan wajib diisi!");
      return;
    }

    const parsedLat = parseCoordinate(latitudeInput) ?? -3.626;
    const parsedLng = parseCoordinate(longitudeInput) ?? 128.25;

    const payload: Omit<MeterRecord, "id"> = {
      tanggal,
      idPelanggan,
      namaPelanggan,
      tarif,
      daya,
      noMeterLama,
      noMeterBaru,
      noAgenda,
      noSnMaterialKwhMeter,
      noSnMaterialMcb,
      kabelTw,
      segel,
      standBongkar,
      jenis,
      gantiMeter,
      petugas,
      status,
      kendala: status === "KENDALA" ? kendala : "",
      pnj,
      latitude: parsedLat,
      longitude: parsedLng,
    };

    onSave(payload);

    if (status === "SELESAI") {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    }

    setToastMsg(
      editingMeter
        ? "Data penggantian meter berhasil diperbarui!"
        : "Data penggantian meter baru berhasil disimpan!"
    );

    setTimeout(() => setToastMsg(null), 4000);

    if (!editingMeter) {
      // Reset form to default
      setIdPelanggan("");
      setNamaPelanggan("");
      setNoMeterLama("");
      setNoMeterBaru("");
      setNoSnMaterialKwhMeter("");
      setNoSnMaterialMcb("");
      setNoAgenda(`AGD-${Date.now().toString().slice(-6)}`);
    }
  };

  const handleGenerateRandomCoords = () => {
    // Random offsets within Baguala area (-3.58 to -3.71, 128.09 to 128.34)
    const lat = (-3.58 - Math.random() * 0.13).toFixed(6);
    const lng = (128.09 + Math.random() * 0.25).toFixed(6);
    setLatitudeInput(lat);
    setLongitudeInput(lng);
  };

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
            <PlusCircle className="h-6 w-6 text-sky-600 dark:text-sky-400" />
            <span>
              {editingMeter ? "Edit Data Ganti Meter" : "Input Data Ganti Meter (SIGAP METER)"}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Formulir registrasi & pembaruan data penggantian kWh meter tua PLN JTC Transaksi Energi
          </p>
        </div>

        {editingMeter && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Batal Edit
          </button>
        )}
      </div>

      {toastMsg && (
        <div className="flex items-center space-x-2 rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/60 p-4 text-xs font-bold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Informasi Pelanggan & Lokasi */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center space-x-2">
            <User className="h-4 w-4" />
            <span>1. Data Pelanggan & Tarif</span>
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">TANGGAL</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">ID PELANGGAN *</label>
              <input
                type="text"
                required
                placeholder="Contoh: 411340318513"
                value={idPelanggan}
                onChange={(e) => setIdPelanggan(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-sky-600 dark:text-sky-400 font-bold placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NAMA PELANGGAN *</label>
              <input
                type="text"
                required
                placeholder="Contoh: LA UMAR"
                value={namaPelanggan}
                onChange={(e) => setNamaPelanggan(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">TARIF</label>
              <select
                value={tarif}
                onChange={(e) => setTarif(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              >
                <option value="R1">R1 (Subsidi)</option>
                <option value="R1M">R1M (Mampu)</option>
                <option value="R1T">R1T (Prabayar)</option>
                <option value="R1MT">R1MT (Prabayar Mampu)</option>
                <option value="S1">S1 (Sosial)</option>
                <option value="B1">B1 (Bisnis)</option>
                <option value="I1">I1 (Industri)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">DAYA (VA)</label>
              <select
                value={daya}
                onChange={(e) => setDaya(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              >
                <option value={450}>450 VA</option>
                <option value={900}>900 VA</option>
                <option value={1300}>1300 VA</option>
                <option value={2200}>2200 VA</option>
                <option value={3500}>3500 VA</option>
                <option value={5500}>5500 VA</option>
                <option value={6600}>6600 VA</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">PNJ / ALAMAT LOKASI</label>
              <input
                type="text"
                placeholder="Contoh: KMP PISANG, BAGUALA"
                value={pnj}
                onChange={(e) => setPnj(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Spesifikasi kWh Meter & Material */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center space-x-2">
            <Zap className="h-4 w-4" />
            <span>2. Data Meter & Material KWh Meter</span>
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NO METER LAMA</label>
              <input
                type="text"
                placeholder="Contoh: 36000810071"
                value={noMeterLama}
                onChange={(e) => setNoMeterLama(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NO METER BARU</label>
              <input
                type="text"
                placeholder="Contoh: 37119200481"
                value={noMeterBaru}
                onChange={(e) => setNoMeterBaru(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-emerald-600 dark:text-emerald-400 font-bold placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NO AGENDA</label>
              <input
                type="text"
                value={noAgenda}
                onChange={(e) => setNoAgenda(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NO SN MATERIAL KWH METER</label>
              <input
                type="text"
                placeholder="Contoh: SN-KWH-99101"
                value={noSnMaterialKwhMeter}
                onChange={(e) => setNoSnMaterialKwhMeter(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">NO SN MATERIAL MCB</label>
              <input
                type="text"
                placeholder="Contoh: SN-MCB-4A-01"
                value={noSnMaterialMcb}
                onChange={(e) => setNoSnMaterialMcb(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">KABEL TW</label>
              <input
                type="text"
                placeholder="Contoh: 10 Meter / Standard 2x10mm"
                value={kabelTw}
                onChange={(e) => setKabelTw(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">SEGEL</label>
              <input
                type="text"
                placeholder="Contoh: TERPASANG 2 BUAH"
                value={segel}
                onChange={(e) => setSegel(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">STAND BONGKAR</label>
              <input
                type="text"
                placeholder="Contoh: 04891 kWh"
                value={standBongkar}
                onChange={(e) => setStandBongkar(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Klasifikasi & Pilihan Kategori Mandatori */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center space-x-2">
            <FileCheck className="h-4 w-4" />
            <span>3. Klasifikasi Penugasan & Status (Mandatori)</span>
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* JENIS Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                JENIS (Strict Choice) *
              </label>
              <select
                required
                value={jenis}
                onChange={(e) => setJenis(e.target.value as JenisMeter)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-bold focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              >
                <option value="PASKA BAYAR">PASKA BAYAR</option>
                <option value="PRA BAYAR">PRA BAYAR</option>
              </select>
            </div>

            {/* GANTI METER Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                GANTI METER (Strict Choice) *
              </label>
              <select
                required
                value={gantiMeter}
                onChange={(e) => setGantiMeter(e.target.value as AlasanGanti)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-bold focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              >
                <option value="METER TUA">METER TUA</option>
                <option value="METER GANGGUAN">METER GANGGUAN</option>
              </select>
            </div>

            {/* PETUGAS Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                PETUGAS LAPANGAN *
              </label>
              <select
                required
                value={petugas}
                onChange={(e) => setPetugas(e.target.value as PetugasName)}
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-sky-600 dark:text-sky-400 font-bold focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950"
              >
                {PETUGAS_LIST.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* STATUS Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                STATUS *
              </label>
              <select
                required
                value={status}
                onChange={(e) => setStatus(e.target.value as StatusGanti)}
                className={`w-full text-xs p-2.5 border rounded-xl font-bold focus:outline-none ${
                  status === "SELESAI"
                    ? "border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                    : status === "KENDALA"
                    ? "border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                    : "border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                }`}
              >
                <option value="BELUM">BELUM</option>
                <option value="SELESAI">SELESAI (HIJAU)</option>
                <option value="KENDALA">KENDALA (MERAH)</option>
              </select>
            </div>

            {status === "KENDALA" && (
              <div>
                <label className="block text-xs font-semibold text-rose-700 dark:text-rose-300 mb-1">
                  JENIS KENDALA *
                </label>
                <select
                  value={kendala}
                  onChange={(e) => setKendala(e.target.value)}
                  className="w-full text-xs p-2.5 border border-rose-300 dark:border-rose-500/50 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 font-bold focus:outline-none focus:ring-1 focus:ring-rose-500"
                >
                  <option value="Pelanggan menolak">Pelanggan menolak</option>
                  <option value="Rumah kosong">Rumah kosong</option>
                  <option value="Meter dalam bangunan">Meter dalam bangunan</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Section 4: GPS Tagging Coordinates */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 flex items-center space-x-2">
                <MapPin className="h-4 w-4" />
                <span>4. Tagging Koordinat GPS Peta (Baguala Area)</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Tanda koma (<span className="font-bold text-amber-600 dark:text-amber-400">,</span>) otomatis dikonversi menjadi titik (<span className="font-bold text-emerald-600 dark:text-emerald-400">.</span>) agar posisi peta 100% akurat.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateRandomCoords}
              className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 hover:underline shrink-0 cursor-pointer"
            >
              Set Koordinat Baguala Acak
            </button>
          </div>

          {/* Combined Kordinat Quick Input / Paste */}
          <div className="bg-sky-50 dark:bg-sky-950/30 p-3.5 rounded-xl border border-sky-200 dark:border-sky-500/30">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-sky-900 dark:text-sky-200">
                TITIK KORDINAT (Format: -3.60370479,128.3352123)
              </label>
              <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-900/60 px-2 py-0.5 rounded-full font-bold border border-sky-300 dark:border-sky-500/30">
                Master Data Baguala Standard
              </span>
            </div>
            <input
              type="text"
              value={kordinatCombinedInput}
              onChange={handleCombinedKordinatChange}
              placeholder="-3.6037047905949,128.335212307342"
              className="w-full text-xs p-2.5 border border-sky-300 dark:border-sky-500/40 rounded-xl bg-white dark:bg-slate-950 font-mono text-sky-900 dark:text-sky-200 font-bold focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all shadow-xs"
            />
            <p className="text-[10px] text-sky-600 dark:text-sky-400/80 mt-1">
              Tempelkan langsung titik kordinat lengkap di atas, atau edit nilai Latitude dan Longitude secara terpisah di bawah.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">LATITUDE</label>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-500/30">
                  Desimal: Titik (.)
                </span>
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={latitudeInput}
                onChange={handleLatitudeChange}
                placeholder="-3.626000"
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950 transition-all shadow-xs"
              />
              <p className="text-[10px] text-slate-500 mt-1">Contoh: -3.62966 atau -3.603704</p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">LONGITUDE</label>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-500/30">
                  Desimal: Titik (.)
                </span>
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={longitudeInput}
                onChange={handleLongitudeChange}
                placeholder="128.250000"
                className="w-full text-xs p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950 transition-all shadow-xs"
              />
              <p className="text-[10px] text-slate-500 mt-1">Contoh: 128.258574 atau 128.335212</p>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end space-x-3 pt-2">
          {editingMeter && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Batal
            </button>
          )}

          <button
            type="submit"
            className="flex items-center space-x-2 rounded-xl bg-sky-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-sky-600/30 hover:bg-sky-500 transition-all cursor-pointer active:scale-95"
          >
            <Save className="h-4 w-4" />
            <span>
              {editingMeter ? "Simpan Perubahan Meter" : "Simpan Data Ganti Meter"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
