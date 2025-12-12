import React from 'react';

export const Logo: React.FC<{ className?: string }> = ({ className = "w-12 h-12" }) => {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg" 
        className="w-full h-full drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]"
      >
        <defs>
          <linearGradient id="logo-gradient" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6366f1" />
            <stop offset="0.5" stopColor="#8b5cf6" />
            <stop offset="1" stopColor="#ec4899" />
          </linearGradient>
          <pattern id="checkerboard" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="10" height="10" fill="#334155" fillOpacity="0.4"/>
            <rect x="10" y="10" width="10" height="10" fill="#334155" fillOpacity="0.4"/>
          </pattern>
        </defs>
        
        {/* Background container */}
        <rect x="10" y="10" width="80" height="80" rx="20" fill="#0f172a" stroke="url(#logo-gradient)" strokeWidth="4" />
        
        {/* Transparency effect inside */}
        <rect x="14" y="14" width="72" height="72" rx="18" fill="url(#checkerboard)" />

        {/* Central Silhouette / Cutout Effect */}
        <path 
          d="M50 28C39 28 32 38 32 50C32 68 50 78 50 78C50 78 68 68 68 50C68 38 61 28 50 28ZM50 35C55 35 58 39 58 45C58 50 50 55 50 55C50 55 42 50 42 45C42 39 45 35 50 35Z" 
          fill="url(#logo-gradient)" 
          stroke="#0f172a" 
          strokeWidth="2"
        />

        {/* Magic Sparkles */}
        <path d="M78 22L80 26L84 28L80 30L78 34L76 30L72 28L76 26L78 22Z" fill="#fbbf24"/>
        <path d="M22 70L23.5 73L26.5 74.5L23.5 76L22 79L20.5 76L17.5 74.5L20.5 73L22 70Z" fill="#38bdf8"/>
      </svg>
    </div>
  );
};
