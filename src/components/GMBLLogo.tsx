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
    sm: "h-8 w-8 rounded-lg p-0.5",
    md: "h-11 w-11 rounded-xl p-0.5",
    lg: "h-16 w-16 rounded-2xl p-1",
    xl: "h-28 w-28 sm:h-32 sm:w-32 rounded-2xl p-1.5",
  };

  const dim = size ? sizeMap[size] : "rounded-2xl p-1";

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${dim} ${className}`}>
      {showGlow && (
        <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-tr from-sky-400/50 via-blue-500/35 to-amber-400/50 blur-md animate-pulse pointer-events-none" />
      )}
      <div className="relative z-10 w-full h-full rounded-[inherit] bg-white shadow-md ring-1 ring-slate-200/90 dark:ring-white/20 overflow-hidden flex items-center justify-center">
        <img
          src="/assets/aistudio/GM_Mobile_Map_Meter_Logo_8a20f7a7.png"
          alt="Logo GM Mobile - Ganti Meter Mobile"
          className="w-full h-full object-contain select-none"
          draggable={false}
        />
      </div>
    </div>
  );
};
