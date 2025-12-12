import React from 'react';

export const JPCoin: React.FC<{ className?: string }> = ({ className = "w-6 h-6" }) => {
  return (
    <svg 
      viewBox="0 0 16 16" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
      role="img"
      aria-label="JP Coin"
    >
      {/* Pixel Art Construction */}
      
      {/* 1. Dark Outline/Border */}
      <path 
        fillRule="evenodd" 
        clipRule="evenodd" 
        d="M5 1H11V2H13V4H14V5H15V11H14V12H13V14H11V15H5V14H3V12H2V11H1V5H2V4H3V2H5V1ZM5 2V3H3V5H2V11H3V13H5V14H11V13H13V11H14V5H13V3H11V2H5Z" 
        fill="#3F2E16"
      />
      
      {/* 2. Main Gold Body */}
      <rect x="2" y="5" width="12" height="6" fill="#FACC15" />
      <rect x="3" y="3" width="10" height="10" fill="#FACC15" />
      <rect x="5" y="2" width="6" height="12" fill="#FACC15" />
      
      {/* 3. Shine/Highlight (Top Left) */}
      <rect x="3" y="4" width="2" height="1" fill="#FEF08A" />
      <rect x="4" y="3" width="1" height="1" fill="#FEF08A" />
      <rect x="5" y="2" width="2" height="1" fill="#FEF08A" />

      {/* 4. Shadow/Shading (Bottom Right) */}
      <rect x="11" y="13" width="2" height="1" fill="#CA8A04" />
      <rect x="13" y="11" width="1" height="2" fill="#CA8A04" />
      <rect x="9" y="14" width="2" height="1" fill="#CA8A04" />

      {/* 5. Text 'JP' - Pixel Block Style */}
      
      {/* J */}
      {/* Stem */}
      <rect x="5" y="5" width="2" height="4" fill="#3F2E16" />
      {/* Bottom hook */}
      <rect x="4" y="8" width="1" height="2" fill="#3F2E16" />
      <rect x="5" y="9" width="2" height="1" fill="#3F2E16" />
      
      {/* P */}
      {/* Stem */}
      <rect x="9" y="5" width="2" height="5" fill="#3F2E16" />
      {/* Loop Top */}
      <rect x="11" y="5" width="1" height="1" fill="#3F2E16" />
      {/* Loop Side */}
      <rect x="11" y="6" width="2" height="1" fill="#3F2E16" />
      {/* Loop Bottom */}
      <rect x="11" y="7" width="1" height="1" fill="#3F2E16" />

    </svg>
  );
};
