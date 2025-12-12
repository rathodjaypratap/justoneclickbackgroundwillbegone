import React, { useState, useRef } from 'react';
import { Ad } from '../types';
import { X, PlayCircle } from 'lucide-react';
import { Button } from './Button';
import { JPCoin } from './JPCoin';

// Mock Ads List - Configurable by "Creator"
const ADS_LIST: Ad[] = [
  {
    id: 'ad_1',
    title: 'Epic Gaming Laptop',
    duration: '15s',
    reward: 10,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnailColor: 'bg-red-500'
  },
  {
    id: 'ad_2',
    title: 'Ocean Documentary',
    duration: '10s',
    reward: 10,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnailColor: 'bg-blue-500'
  },
  {
    id: 'ad_3',
    title: 'Mountain Adventure',
    duration: '12s',
    reward: 10,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    thumbnailColor: 'bg-green-500'
  }
];

interface AdSystemProps {
  isOpen: boolean;
  onClose: () => void;
  onAdComplete: (reward: number) => void;
}

export const AdSystem: React.FC<AdSystemProps> = ({ isOpen, onClose, onAdComplete }) => {
  const [activeAd, setActiveAd] = useState<Ad | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handlePlayAd = (ad: Ad) => {
    setActiveAd(ad);
  };

  const handleVideoEnded = () => {
    if (activeAd) {
      onAdComplete(activeAd.reward);
      setActiveAd(null);
    }
  };

  if (activeAd) {
    return (
      <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center">
        <div className="absolute top-4 right-4 bg-black/50 px-4 py-2 rounded-full text-white font-mono z-[101]">
          Watching Ad: Earn {activeAd.reward} Coins
        </div>
        <video 
          ref={videoRef}
          src={activeAd.videoUrl}
          autoPlay
          controls={false} // Force watch without skipping
          className="w-full h-full object-contain"
          onEnded={handleVideoEnded}
        />
        <div className="absolute bottom-10 text-white/50 text-sm">
          Video must finish to claim reward
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Overlay Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" 
          onClick={onClose}
        />
      )}

      {/* Side Panel */}
      <div className={`fixed top-0 right-0 h-full w-80 bg-slate-900 border-l border-slate-700 shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
          <div className="flex items-center gap-2">
            <JPCoin className="w-6 h-6" />
            <h3 className="font-bold text-white">Earn JP Coins</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto h-[calc(100vh-64px)] space-y-4">
          <p className="text-sm text-slate-400 mb-4">
            Watch videos to earn coins. Each completed video grants <span className="text-yellow-400 font-bold">10 JP Coins</span>.
          </p>

          {ADS_LIST.map((ad) => (
            <div key={ad.id} className="bg-slate-800 rounded-xl overflow-hidden group hover:ring-1 hover:ring-indigo-500 transition-all">
              <div className={`h-32 ${ad.thumbnailColor} relative flex items-center justify-center`}>
                 <PlayCircle className="w-12 h-12 text-white/80 group-hover:scale-110 transition-transform" />
                 <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded">
                   {ad.duration}
                 </span>
              </div>
              <div className="p-3">
                <h4 className="font-semibold text-white text-sm">{ad.title}</h4>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-yellow-400 text-xs font-bold flex items-center gap-1">
                    +{ad.reward} Coins
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => handlePlayAd(ad)} className="py-1 px-3 text-xs h-auto">
                    Watch
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
