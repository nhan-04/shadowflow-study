'use client';

export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Flowing Aurora Silk Wave (SVG) so clear Liquid Glass cards refract real cool-left / warm-right color bands */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-55 dark:opacity-95"
      >
        <defs>
          <radialGradient id="sf-aurora-indigo" cx="18%" cy="32%" r="52%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.42" />
            <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sf-aurora-amber" cx="82%" cy="36%" r="50%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.34" />
            <stop offset="48%" stopColor="#fbbf24" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sf-aurora-teal" cx="50%" cy="82%" r="48%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#818cf8" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sf-silk-ribbon-a" x1="0%" y1="45%" x2="100%" y2="55%">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="0" />
            <stop offset="22%" stopColor="#818cf8" stopOpacity="0.36" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.3" />
            <stop offset="78%" stopColor="#fbbf24" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sf-silk-ribbon-b" x1="0%" y1="60%" x2="100%" y2="40%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="30%" stopColor="#6366f1" stopOpacity="0.24" />
            <stop offset="66%" stopColor="#fcd34d" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
          <filter id="sf-silk-blur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="34" />
          </filter>
        </defs>

        <rect width="1440" height="900" fill="url(#sf-aurora-indigo)" />
        <rect width="1440" height="900" fill="url(#sf-aurora-amber)" />
        <rect width="1440" height="900" fill="url(#sf-aurora-teal)" />

        <g filter="url(#sf-silk-blur)">
          <path
            d="M-80 420 C 240 240, 520 560, 860 360 C 1100 220, 1290 300, 1520 220 L 1520 390 C 1260 470, 1070 380, 830 510 C 490 690, 210 410, -80 560 Z"
            fill="url(#sf-silk-ribbon-a)"
          />
          <path
            d="M-60 560 C 280 440, 580 260, 920 430 C 1140 540, 1320 460, 1520 360 L 1520 470 C 1300 590, 1110 640, 880 520 C 560 360, 260 560, -60 660 Z"
            fill="url(#sf-silk-ribbon-b)"
          />
        </g>
      </svg>
    </div>
  );
}
