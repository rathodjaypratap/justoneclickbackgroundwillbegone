
import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { Button } from './Button';
import { Check, X, ZoomIn, RotateCw, RotateCcw, LayoutTemplate, FastForward, Maximize } from 'lucide-react';
import getCroppedImg, { PixelCrop } from '../utils/cropUtils';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedImage: string) => void;
  onCancel: () => void;
}

export const ImageCropper: React.FC<ImageCropperProps> = ({ imageSrc, onCropComplete, onCancel }) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState<number | undefined>(undefined);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<PixelCrop | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropChange = (crop: { x: number; y: number }) => {
    setCrop(crop);
  };

  const onCropCompleteCallback = useCallback((croppedArea: any, croppedAreaPixels: PixelCrop) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    setIsProcessing(true);
    try {
      const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels, rotation);
      if (croppedImage) {
        onCropComplete(croppedImage);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSkip = () => {
    onCropComplete(imageSrc);
  };

  const rotateLeft = () => setRotation((prev) => (prev - 90));
  const rotateRight = () => setRotation((prev) => (prev + 90));
  const fitImage = () => {
    setZoom(1);
    setCrop({ x: 0, y: 0 });
  };

  const aspects = [
    { label: 'Free', value: undefined },
    { label: '1:1', value: 1 / 1 },
    { label: '16:9', value: 16 / 9 },
    { label: '4:3', value: 4 / 3 },
    { label: '9:16', value: 9 / 16 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 w-full max-w-4xl h-[90vh] rounded-2xl border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
          <h3 className="text-lg font-semibold text-white">Crop & Rotate</h3>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={handleSkip} className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-900/20">
              <FastForward className="w-4 h-4 mr-1" /> Skip Crop
            </Button>
            <button onClick={onCancel} className="text-slate-400 hover:text-white transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Cropper Area */}
        <div className="relative flex-1 bg-slate-950">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={aspect}
            onCropChange={onCropChange}
            onCropComplete={onCropCompleteCallback}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            showGrid={true}
          />
          <button 
             onClick={fitImage} 
             className="absolute top-4 right-4 bg-slate-800/80 text-white p-2 rounded-lg hover:bg-slate-700 backdrop-blur"
             title="Fit Image (Manual View)"
          >
             <Maximize className="w-5 h-5" />
          </button>
        </div>

        {/* Controls */}
        <div className="px-6 py-6 bg-slate-900 border-t border-slate-800 space-y-6">
          
          {/* Aspect Ratios */}
          <div className="flex flex-wrap gap-2 justify-center">
             {aspects.map((a) => (
               <button
                 key={a.label}
                 onClick={() => setAspect(a.value)}
                 className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all
                   ${aspect === a.value 
                     ? 'bg-indigo-600 border-indigo-500 text-white' 
                     : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
               >
                 {a.label}
               </button>
             ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex-1 space-y-2">
              <div className="flex justify-between text-xs text-slate-400 uppercase font-semibold tracking-wider">
                <span className="flex items-center gap-1"><ZoomIn className="w-3 h-3"/> Zoom</span>
                <span>{zoom.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                value={zoom}
                min={1}
                max={3}
                step={0.1}
                aria-labelledby="Zoom"
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full"
              />
            </div>
            
            <div className="flex-1 space-y-2">
              <div className="flex justify-between text-xs text-slate-400 uppercase font-semibold tracking-wider">
                <span className="flex items-center gap-1"><RotateCw className="w-3 h-3"/> Rotate</span>
                <span>{rotation}°</span>
              </div>
              <div className="flex items-center gap-2">
                 <button onClick={rotateLeft} className="p-1 text-slate-400 hover:text-white bg-slate-800 rounded">
                    <RotateCcw className="w-4 h-4"/>
                 </button>
                 <input
                    type="range"
                    value={rotation}
                    min={0}
                    max={360}
                    step={1}
                    aria-labelledby="Rotation"
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="flex-1"
                 />
                 <button onClick={rotateRight} className="p-1 text-slate-400 hover:text-white bg-slate-800 rounded">
                    <RotateCw className="w-4 h-4"/>
                 </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave} isLoading={isProcessing} className="w-32">
              <Check className="w-4 h-4 mr-2" />
              Apply
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
