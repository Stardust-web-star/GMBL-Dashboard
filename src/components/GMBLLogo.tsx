import React from "react";

interface GMBLLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showGlow?: boolean;
}

export const GMBLLogo: React.FC<GMBLLogoProps> = ({
  className = "",
  size,
  showGlow = true,
}) => {
  const sizeMap: Record<"sm" | "md" | "lg" | "xl", string> = {
    sm: "h-10 w-14",
    md: "h-12 w-[72px]",
    lg: "h-20 w-[120px]",
    xl: "w-64 h-44 sm:w-72 sm:h-48",
  };

  const dim = size ? sizeMap[size] : "";

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${dim} ${className}`}>
      {showGlow && (
        <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-sky-400/30 via-cyan-400/20 to-amber-400/25 blur-2xl pointer-events-none" />
      )}
      <img
        src="/assets/aistudio/SIGAP_METER_PLN_Mascot_Logo_8538166a.png"
        alt="Logo SIGAP METER - Sistem Informasi Geospasial dan Aksi Pemeliharaan Meter"
        className="relative z-10 w-full h-full object-contain select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.28)]"
        draggable={false}
      />
    </div>
  );
};
