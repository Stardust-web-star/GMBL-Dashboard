import React, { useState } from "react";
import { Lock, Mail, Eye, EyeOff, Shield, ShieldCheck, KeyRound, Zap, Clock } from "lucide-react";
import { UserAccount } from "../types";
import { getStoredUsers, setCurrentSessionUser } from "../utils/storage";
import { GMBLLogo } from "./GMBLLogo";
import { ThemeToggle } from "./ThemeToggle";
import bgInspectionImage from "../assets/images/kwh_inspection_bg_1788312592374.jpg";

interface LoginProps {
  onLoginSuccess: (user: UserAccount) => void;
  logoutNotice?: string | null;
}

export const LoginScreen: React.FC<LoginProps> = ({ onLoginSuccess, logoutNotice }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    setTimeout(() => {
      const users = getStoredUsers();
      const trimmedEmail = email.trim().toLowerCase();

      // Check default admin or stored users
      const match = users.find((u) => u.email.toLowerCase() === trimmedEmail);

      let isPasswordValid = false;
      if (match) {
        if (match.password) {
          isPasswordValid = password === match.password;
        } else {
          isPasswordValid = password.length >= 4 || password === "admin" || password === "admin123" || password === "pw123!";
        }
      }

      if (
        (trimmedEmail === "fikiilham56@gmail.com" && password === "admin123") ||
        (trimmedEmail === "muhammadnurbella20@gmail.com" && password === "admin") ||
        (trimmedEmail === "petugasgm" && password === "pw123!") ||
        isPasswordValid
      ) {
        let userToLogin: UserAccount;
        if (match) {
          userToLogin = match;
        } else if (trimmedEmail === "petugasgm") {
          userToLogin = {
            id: "usr-petugas-01",
            email: "petugasgm",
            name: "PETUGAS GM",
            role: "petugas",
            status: "active",
            createdAt: "2026-09-03",
            password: "pw123!",
          };
        } else if (trimmedEmail === "muhammadnurbella20@gmail.com") {
          userToLogin = {
            id: "usr-admin-02",
            email: "muhammadnurbella20@gmail.com",
            name: "Acho",
            role: "super_admin",
            status: "active",
            createdAt: "2026-09-01",
          };
        } else {
          userToLogin = {
            id: `usr-${Date.now()}`,
            email: trimmedEmail,
            name: "Fiki Ilham (Admin GMBL)",
            role: "super_admin",
            status: "active",
            createdAt: "2026-09-01",
          };
        }

        setCurrentSessionUser(userToLogin);
        onLoginSuccess(userToLogin);
      } else {
        setErrorMsg("Email / User ID atau Password tidak sesuai. Silakan periksa kembali.");
      }
      setLoading(false);
    }, 400);
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center p-3 sm:p-6 font-['Plus_Jakarta_Sans',sans-serif] text-slate-800 dark:text-slate-100 bg-slate-950 overflow-y-auto scrollbar-thin">
      {/* Floating Theme Toggle in top right */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-50">
        <ThemeToggle variant="compact" />
      </div>

      {/* Background Image of Technicians inspecting kWh meter */}
      <img
        src={bgInspectionImage}
        alt="Petugas PLN Pengecekan kWh Meter"
        className="fixed inset-0 h-full w-full object-cover filter brightness-[0.55] contrast-[1.1] scale-105"
        referrerPolicy="no-referrer"
      />
      {/* Dark Vignette & Gradient Overlays */}
      <div className="fixed inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-slate-950/80 backdrop-blur-[2px]" />
      <div className="fixed inset-0 bg-teal-950/30 mix-blend-overlay" />

      {/* Outer Card Container */}
      <div className="relative z-10 w-full max-w-5xl my-auto rounded-2xl sm:rounded-3xl border border-teal-500/20 dark:border-teal-500/30 bg-slate-900/95 shadow-2xl shadow-black/90 backdrop-blur-md grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        
        {/* Left Column: Dark Teal/Cyan Branding Panel */}
        <div className="relative lg:col-span-5 bg-gradient-to-br from-teal-950 via-teal-900 to-slate-950 p-4 sm:p-8 lg:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-teal-800/40">
          {/* Background Subtle Glows */}
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Top PLN Branding Box & GM Mobile Logo */}
          <div className="relative z-10 space-y-3 sm:space-y-6">
            <div className="flex items-center justify-between lg:block">
              <div className="inline-flex items-center gap-3 px-3.5 py-2 sm:px-4 sm:py-2 rounded-full bg-[#072629]/90 backdrop-blur-md border border-teal-500/40 shadow-lg">
                {/* PLN Official Yellow Emblem */}
                <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE81A] overflow-hidden p-1 shadow-xs">
                  <svg viewBox="0 0 100 100" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M 16 33 Q 33 25 50 33 T 84 33" stroke="#1D9BF0" strokeWidth="7.5" fill="none" strokeLinecap="round" />
                    <path d="M 16 50 Q 33 42 50 50 T 84 50" stroke="#1D9BF0" strokeWidth="7.5" fill="none" strokeLinecap="round" />
                    <path d="M 16 67 Q 33 59 50 67 T 84 67" stroke="#1D9BF0" strokeWidth="7.5" fill="none" strokeLinecap="round" />
                    <path
                      d="M 57 10 L 34 52 L 50 52 L 40 90 L 68 44 L 52 44 Z"
                      fill="#E11D1D"
                    />
                  </svg>
                </div>

                <div className="flex flex-col pr-1">
                  <span className="text-[#00E5FF] font-black text-sm sm:text-base tracking-tight leading-none">
                    PLN
                  </span>
                  <span className="text-[10px] sm:text-xs font-extrabold text-[#A7F3D0] tracking-wide leading-none mt-1 uppercase">
                    ULP BAGUALA
                  </span>
                </div>
              </div>

              {/* Compact Logo for Mobile Header */}
              <div className="lg:hidden">
                <GMBLLogo className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl p-0.5" showGlow={false} />
              </div>
            </div>

            {/* GM Mobile Logo (Full view on desktop) */}
            <div className="hidden lg:block pt-1">
              <GMBLLogo className="h-28 w-28 rounded-2xl p-1.5" showGlow={true} />
            </div>

            {/* Middle Content Branding */}
            <div className="space-y-1.5 sm:space-y-3">
              <div className="space-y-0.5 sm:space-y-1">
                <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-none drop-shadow-sm">
                  GM <span className="text-amber-400">Mobile</span>
                </h1>
                <p className="text-[10px] sm:text-xs font-bold text-teal-300 tracking-wider uppercase">
                  GANTI METER MOBILE
                </p>
              </div>
            </div>
          </div>

          {/* Left Panel Footer decoration (Desktop) */}
          <div className="hidden lg:flex relative z-10 pt-4 mt-6 border-t border-teal-500/20 items-center justify-between text-xs leading-5">
            <span className="font-semibold text-teal-300/80">PLN ULP Baguala</span>
            <span className="font-mono font-semibold text-teal-300/80">2026 Edition</span>
          </div>
        </div>

        {/* Right Column: Clean Login Form */}
        <div className="relative lg:col-span-7 bg-white dark:bg-slate-900 p-4 sm:p-8 lg:p-9 flex flex-col justify-between transition-colors">
          
          {/* Form Header & Inputs */}
          <div>
            <div className="flex items-start justify-between gap-3 pb-3.5 sm:pb-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Login Sistem GM Mobile
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 font-medium">
                  Silakan masukkan akun terdaftar Anda
                </p>
              </div>

              {/* Secure Portal Badge */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300/70 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] sm:text-xs font-bold shadow-2xs shrink-0">
                <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">Secure Portal</span>
                <span className="sm:hidden">Secure</span>
              </div>
            </div>

            {/* Inactivity Logout Notification */}
            {logoutNotice && (
              <div className="mt-3 rounded-xl border border-amber-300/80 dark:border-amber-500/30 bg-amber-50/90 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-300 font-medium flex items-center gap-2 shadow-2xs animate-in fade-in duration-200">
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{logoutNotice}</span>
              </div>
            )}

            {/* Error Notification */}
            {errorMsg && (
              <div className="mt-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-600 dark:text-rose-300 font-semibold text-center animate-in fade-in duration-200">
                {errorMsg}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="mt-4 sm:mt-6 space-y-4 sm:space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email / User ID <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Masukkan Email / User ID (cth: petugasgm)..."
                    className="w-full text-xs p-3 pl-10 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/70 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white dark:focus:bg-slate-800 focus:border-transparent transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => alert("Silakan hubungi Super Admin untuk reset password.")}
                    className="text-[11px] sm:text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi..."
                    className="w-full text-xs p-3 pl-10 pr-10 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/70 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white dark:focus:bg-slate-800 focus:border-transparent transition-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 text-white font-extrabold py-3 sm:py-3.5 rounded-xl shadow-lg shadow-blue-500/25 hover:from-cyan-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2 text-xs sm:text-sm active:scale-[0.99] cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
                <span>{loading ? "Memverifikasi..." : "Masuk ke Dashboard GM Mobile"}</span>
              </button>
            </form>
          </div>

          {/* Footer Info Row */}
          <div className="pt-4 mt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs leading-5 font-medium text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Enkripsi Terproteksi</span>
            </div>
            <span className="text-slate-500 dark:text-slate-400">PT PLN (Persero) • 2026</span>
          </div>

        </div>

      </div>
    </div>
  );
};

