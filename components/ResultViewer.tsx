
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Download, Eye, EyeOff, Layout, ZoomIn, ZoomOut, Maximize, Type, Trash2, Palette, PlayCircle, SplitSquareHorizontal, Sliders, Sun, Move, Moon, Flame, Film, Play, Pause, Grid, Video, RotateCw, RotateCcw } from 'lucide-react';
import { Button } from './Button';
import { TextOverlay, ImageAdjustments, ShadowSettings } from '../types';
import { JPCoin } from './JPCoin';

interface ResultViewerProps {
  originalImage: string;
  processedImage: string;
  onDownloadAttempt: (performDownload: () => void) => void;
  userCoins?: number;
  adjustments: ImageAdjustments;
  onAdjustmentsChange: (adj: ImageAdjustments) => void;
  shadowSettings: ShadowSettings;
  onShadowChange: (shadow: ShadowSettings) => void;
  spriteSettings?: { action: string; frameCount: number };
}

export const ResultViewer: React.FC<ResultViewerProps> = ({ 
  originalImage, 
  processedImage, 
  onDownloadAttempt, 
  userCoins,
  adjustments,
  onAdjustmentsChange,
  shadowSettings,
  onShadowChange,
  spriteSettings
}) => {
  // View State
  const [viewMode, setViewMode] = useState<'side-by-side' | 'toggle' | 'slider'>('slider');
  const [activeTab, setActiveTab] = useState<'view' | 'adjust' | 'text' | 'shadow' | 'animate'>('view');
  const [isShowingOriginal, setIsShowingOriginal] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [sliderPosition, setSliderPosition] = useState(50);
  
  // Animation & Sprite State
  const [isPlaying, setIsPlaying] = useState(true);
  const [animationSpeed, setAnimationSpeed] = useState(100); // ms per frame
  const [framePreviews, setFramePreviews] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [manualFrameCount, setManualFrameCount] = useState<number>(0); // Override for slicing

  // Dragging State for Pan
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  
  // Dragging State for Slider
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Text Overlay State
  const [overlays, setOverlays] = useState<TextOverlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [isDraggingText, setIsDraggingText] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

  // Auto-switch to animate tab if sprite detected
  useEffect(() => {
    if (spriteSettings) {
      setActiveTab('animate');
      setManualFrameCount(spriteSettings.frameCount);
    }
  }, [spriteSettings]);

  // Generate Frame Previews for Sprite Sheet
  useEffect(() => {
    if (spriteSettings && processedImage) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = processedImage;
        img.onload = () => {
            const count = manualFrameCount > 0 ? manualFrameCount : spriteSettings.frameCount;
            const frameWidth = img.width / count;
            const height = img.height;
            const previews: string[] = [];
            
            const canvas = document.createElement('canvas');
            canvas.width = frameWidth;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            
            // Check rotation to render preview upright if needed (complex for preview, simplifying to just apply filter)
            // Note: We don't rotate individual frames in preview unless we apply global rotation.
            
            if (ctx) {
                // Apply rotation to preview frames? 
                // Since slicing happens on the raw horizontal strip, we slice FIRST, then rotate for display if needed.
                // But for the grid, we'll keep them raw but apply CSS rotation.
                
                for(let i=0; i<count; i++) {
                    ctx.clearRect(0, 0, frameWidth, height);
                    ctx.drawImage(img, i*frameWidth, 0, frameWidth, height, 0, 0, frameWidth, height);
                    previews.push(canvas.toDataURL());
                }
            }
            setFramePreviews(previews);
        };
    } else {
        setFramePreviews([]);
    }
  }, [processedImage, spriteSettings, manualFrameCount]);

  // Reset when image changes
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setVideoUrl(null); // Reset video on new image
  }, [processedImage]);

  // Track image dimensions
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageDimensions({ width: img.offsetWidth, height: img.offsetHeight });
  };
  
  useEffect(() => {
    if (!imageRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
         setImageDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(imageRef.current);
    return () => observer.disconnect();
  }, []);

  // --- Slider Logic ---
  const handleSliderMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    setIsDraggingSlider(true);
  };

  const handleSliderMouseMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDraggingSlider || !sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
    let pos = ((clientX - rect.left) / rect.width) * 100;
    pos = Math.max(0, Math.min(100, pos));
    setSliderPosition(pos);
  }, [isDraggingSlider]);

  const handleSliderMouseUp = useCallback(() => {
    setIsDraggingSlider(false);
  }, []);

  useEffect(() => {
    if (isDraggingSlider) {
      window.addEventListener('mousemove', handleSliderMouseMove);
      window.addEventListener('mouseup', handleSliderMouseUp);
      window.addEventListener('touchmove', handleSliderMouseMove);
      window.addEventListener('touchend', handleSliderMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleSliderMouseMove);
      window.removeEventListener('mouseup', handleSliderMouseUp);
      window.removeEventListener('touchmove', handleSliderMouseMove);
      window.removeEventListener('touchend', handleSliderMouseUp);
    };
  }, [isDraggingSlider, handleSliderMouseMove, handleSliderMouseUp]);


  // --- Text Overlay Logic ---

  const handleAddText = () => {
    const newOverlay: TextOverlay = {
      id: Date.now().toString(),
      text: 'Double click to edit',
      x: 50,
      y: 50,
      color: '#ffffff',
      fontSize: 5,
    };
    setOverlays([...overlays, newOverlay]);
    setSelectedOverlayId(newOverlay.id);
    setActiveTab('text');
  };

  const updateOverlay = (id: string, updates: Partial<TextOverlay>) => {
    setOverlays(overlays.map(o => o.id === id ? { ...o, ...updates } : o));
  };

  const deleteOverlay = (id: string) => {
    setOverlays(overlays.filter(o => o.id !== id));
    if (selectedOverlayId === id) setSelectedOverlayId(null);
  };

  const startDragText = (e: React.MouseEvent | React.TouchEvent, id: string) => {
    e.stopPropagation();
    setSelectedOverlayId(id);
    setIsDraggingText(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    lastMousePos.current = { x: clientX, y: clientY };
  };

  const doDragText = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDraggingText || !selectedOverlayId || !imageDimensions.width) return;
    e.preventDefault();
    e.stopPropagation();

    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    
    const deltaX = (clientX - lastMousePos.current.x) / zoom;
    const deltaY = (clientY - lastMousePos.current.y) / zoom;

    const deltaXPercent = (deltaX / imageDimensions.width) * 100;
    const deltaYPercent = (deltaY / imageDimensions.height) * 100;

    setOverlays(prev => prev.map(o => {
      if (o.id === selectedOverlayId) {
        return {
          ...o,
          x: Math.min(100, Math.max(0, o.x + deltaXPercent)),
          y: Math.min(100, Math.max(0, o.y + deltaYPercent))
        };
      }
      return o;
    }));

    lastMousePos.current = { x: clientX, y: clientY };
  }, [isDraggingText, selectedOverlayId, zoom, imageDimensions]);

  const endDragText = () => {
    setIsDraggingText(false);
  };

  // --- Pan Logic ---

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.005;
      const newZoom = Math.min(Math.max(1, zoom + delta), 5);
      setZoom(newZoom);
      if (newZoom === 1) setPan({ x: 0, y: 0 });
    }
  };

  const startPan = (e: React.MouseEvent | React.TouchEvent) => {
    if (zoom <= 1) return;
    setIsDraggingImage(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    lastMousePos.current = { x: clientX, y: clientY };
  };

  const doPan = (e: React.MouseEvent | React.TouchEvent) => {
    if (isDraggingText) {
      doDragText(e);
      return;
    }
    if (!isDraggingImage || zoom <= 1) return;
    e.preventDefault();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    
    const deltaX = clientX - lastMousePos.current.x;
    const deltaY = clientY - lastMousePos.current.y;
    
    setPan(prev => ({ x: prev.x + deltaX, y: prev.y + deltaY }));
    lastMousePos.current = { x: clientX, y: clientY };
  };

  const endPan = () => {
    setIsDraggingImage(false);
    endDragText();
  };

  // --- Style Generation ---
  
  const getFilterString = () => {
    return `brightness(${100 + adjustments.brightness}%) contrast(${100 + adjustments.contrast}%) saturate(${100 + adjustments.saturation}%) sepia(${adjustments.warmth > 0 ? adjustments.warmth * 0.5 : 0}%)`;
  };

  const getShadowStyle = (): React.CSSProperties => {
    if (!shadowSettings.enabled) return {};
    return {
      filter: `drop-shadow(${shadowSettings.offsetX}px ${shadowSettings.offsetY}px ${shadowSettings.blur}px ${shadowSettings.color}) opacity(${shadowSettings.opacity})`
    };
  };

  const applyCanvasRotation = (ctx: CanvasRenderingContext2D, width: number, height: number, rotation: number) => {
      // Move to center
      ctx.translate(width / 2, height / 2);
      // Rotate
      ctx.rotate((rotation * Math.PI) / 180);
      
      // If 90 or 270 degrees, we need to swap dimensions for the drawImage call to center it correctly?
      // Actually, if we swap canvas width/height before, we just need to draw the image centered.
      // Image is drawn at -imgWidth/2, -imgHeight/2 relative to the center.
      // But the context coordinates are now rotated.
      
      // Example: 90 deg. 
      // X axis points down. Y axis points left.
      // Drawing image at -w/2, -h/2 centers it.
  };

  // --- Download Logic ---

  const performActualDownload = async () => {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = processedImage;
      await new Promise((resolve) => { img.onload = resolve; });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isVertical = Math.abs(adjustments.rotation) % 180 !== 0;
      canvas.width = isVertical ? img.height : img.width;
      canvas.height = isVertical ? img.width : img.height;

      // Apply rotation
      ctx.save();
      applyCanvasRotation(ctx, canvas.width, canvas.height, adjustments.rotation);
      
      // We draw the image centered on the new origin
      const drawX = -img.width / 2;
      const drawY = -img.height / 2;

      // Draw with filters and shadows
      // 1. Draw "Shadow Layer" if enabled
      if (shadowSettings.enabled) {
         ctx.save();
         ctx.filter = getFilterString();
         ctx.shadowColor = shadowSettings.color;
         ctx.shadowBlur = shadowSettings.blur;
         ctx.shadowOffsetX = shadowSettings.offsetX;
         ctx.shadowOffsetY = shadowSettings.offsetY;
         ctx.globalAlpha = shadowSettings.opacity;
         ctx.drawImage(img, drawX, drawY);
         ctx.restore();
      }
      
      // 2. Draw "Main Layer"
      ctx.filter = getFilterString();
      ctx.globalAlpha = 1;
      ctx.drawImage(img, drawX, drawY);
      
      // Text Overlays (Need to be rotated too? Yes)
      // The context is rotated, so coordinates are relative to the rotated space.
      // However, our overlays store coordinates as % of the ORIGINAL image.
      // If rotated 90deg, 10% x becomes 10% y (roughly). 
      // It's tricky to map overlays on rotated image perfectly without re-calculating.
      // For simplicity, we assume user adds text AFTER rotation in a "real" tool, 
      // but here we just render them attached to the original image space.
      // Since we are drawing inside the rotated context, standard coordinates apply to the image frame.
      
      overlays.forEach(overlay => {
        const fontSizePx = (overlay.fontSize / 100) * img.height;
        ctx.font = `bold ${fontSizePx}px 'Inter', sans-serif`;
        ctx.fillStyle = overlay.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        const xPx = (overlay.x / 100) * img.width;
        const yPx = (overlay.y / 100) * img.height;
        ctx.fillText(overlay.text, xPx + drawX, yPx + drawY); // Offset by draw origin
      });

      ctx.restore(); // Restore from rotation

      const link = document.createElement('a');
      link.download = `background-be-gone-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("Download failed", e);
    }
  };

  const handleDownloadClick = () => {
    onDownloadAttempt(performActualDownload);
  };

  const performFrameDownload = (index: number) => {
    onDownloadAttempt(async () => {
        try {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = processedImage;
            await new Promise(r => { img.onload = r; });

            const count = manualFrameCount > 0 ? manualFrameCount : (spriteSettings?.frameCount || 1);
            const frameWidth = img.width / count;
            const height = img.height;

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            
            // Handle Rotation logic for frame
            const isVertical = Math.abs(adjustments.rotation) % 180 !== 0;
            canvas.width = isVertical ? height : frameWidth;
            canvas.height = isVertical ? frameWidth : height;

            ctx.save();
            applyCanvasRotation(ctx, canvas.width, canvas.height, adjustments.rotation);

            // Draw centered. 
            // The source image is the full strip. We slice a part of it.
            // drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
            const sx = index * frameWidth;
            const sy = 0;
            const sw = frameWidth;
            const sh = height;
            const dx = -frameWidth / 2;
            const dy = -height / 2;

            // 1. Shadow Layer
            if (shadowSettings.enabled) {
                ctx.save();
                ctx.filter = getFilterString();
                ctx.shadowColor = shadowSettings.color;
                ctx.shadowBlur = shadowSettings.blur;
                ctx.shadowOffsetX = shadowSettings.offsetX;
                ctx.shadowOffsetY = shadowSettings.offsetY;
                ctx.globalAlpha = shadowSettings.opacity;
                ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
                ctx.restore();
            }

            // 2. Main Layer
            ctx.save();
            ctx.filter = getFilterString();
            ctx.globalAlpha = 1;
            ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
            ctx.restore();

            ctx.restore(); // restore rotation

            const link = document.createElement('a');
            link.download = `${spriteSettings?.action || 'sprite'}-frame-${index + 1}.png`;
            link.href = canvas.toDataURL('image/png');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch(e) {
            console.error("Frame download failed", e);
        }
    });
  };

  // --- Video Generation Logic ---
  const handleGenerateVideo = async () => {
    if (!spriteSettings || !processedImage) return;
    setIsGeneratingVideo(true);
    
    try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = processedImage;
        await new Promise(r => { img.onload = r; });

        const count = manualFrameCount > 0 ? manualFrameCount : spriteSettings.frameCount;
        const frameWidth = img.width / count;
        const height = img.height;
        
        const canvas = document.createElement('canvas');
        const isVertical = Math.abs(adjustments.rotation) % 180 !== 0;
        canvas.width = isVertical ? height : frameWidth;
        canvas.height = isVertical ? frameWidth : height;

        const ctx = canvas.getContext('2d');
        if(!ctx) return;

        // Set up MediaRecorder
        const stream = canvas.captureStream(30); // 30 FPS stream
        const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' }); // Fallback to vp8/9 default
        const chunks: Blob[] = [];
        
        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
        };
        
        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            setVideoUrl(url);
            setIsGeneratingVideo(false);
        };
        
        recorder.start();
        
        // Record for 3 seconds to create a nice loop file
        const durationSeconds = 3; 
        const frameDuration = animationSpeed; // ms
        const startTime = Date.now();
        
        let frameIndex = 0;
        
        const drawFrame = () => {
            // Clear
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            ctx.save();
            applyCanvasRotation(ctx, canvas.width, canvas.height, adjustments.rotation);
            
            // Draw Parameters
            const sx = frameIndex * frameWidth;
            const sy = 0;
            const sw = frameWidth;
            const sh = height;
            const dx = -frameWidth / 2;
            const dy = -height / 2;

            ctx.filter = getFilterString();
            if (shadowSettings.enabled) {
                 ctx.shadowColor = shadowSettings.color;
                 ctx.shadowBlur = shadowSettings.blur;
                 ctx.shadowOffsetX = shadowSettings.offsetX;
                 ctx.shadowOffsetY = shadowSettings.offsetY;
                 ctx.globalAlpha = shadowSettings.opacity;
                 ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
                 ctx.globalAlpha = 1;
            }
            ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
            ctx.restore(); // Restore rotation
            
            frameIndex = (frameIndex + 1) % count;
            
            if (Date.now() - startTime < durationSeconds * 1000) {
                 setTimeout(() => requestAnimationFrame(drawFrame), frameDuration);
            } else {
                 recorder.stop();
            }
        };
        
        drawFrame();
        
    } catch (e) {
        console.error("Video generation failed", e);
        setIsGeneratingVideo(false);
    }
  };


  const combinedImageStyle: React.CSSProperties = {
    transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px) rotate(${adjustments.rotation}deg)`,
    transition: isDraggingImage || isDraggingText || isDraggingSlider ? 'none' : 'transform 0.1s ease-out',
    cursor: zoom > 1 ? (isDraggingImage ? 'grabbing' : 'grab') : 'default',
    transformOrigin: 'center',
    touchAction: 'none',
    filter: getFilterString()
  };

  const hasSufficientCoins = userCoins === undefined || userCoins >= 10;

  // Sprite Animation CSS
  const getSpriteStyle = () => {
    if (!spriteSettings || !imageDimensions.width) return {};
    
    const count = manualFrameCount > 0 ? manualFrameCount : spriteSettings.frameCount;
    
    return {
      backgroundImage: `url(${processedImage})`,
      backgroundSize: `${count * 100}% 100%`,
      width: `${imageDimensions.width / count}px`,
      height: `${imageDimensions.height}px`,
      animation: isPlaying ? `spriteAnimation ${(animationSpeed * count) / 1000}s steps(${count}) infinite` : 'none',
      filter: getFilterString(), // Apply adjustments to sprite too
      ...getShadowStyle(), // Apply shadow to sprite
      transform: `rotate(${adjustments.rotation}deg)` // Apply rotation
    };
  };

  // Add keyframes dynamically for sprite animation
  useEffect(() => {
    if (spriteSettings) {
      const styleSheet = document.createElement("style");
      styleSheet.innerHTML = `
        @keyframes spriteAnimation {
          from { background-position: 0 0; }
          to { background-position: 100% 0; }
        }
      `;
      document.head.appendChild(styleSheet);
      return () => {
        document.head.removeChild(styleSheet);
      };
    }
  }, [spriteSettings]);


  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col lg:flex-row gap-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
      
      {/* LEFT: Toolbar Panel (Mobile: Top) */}
      <div className="w-full lg:w-80 flex-shrink-0 space-y-4">
        <div className="bg-slate-800/80 backdrop-blur border border-slate-700 rounded-xl p-4 space-y-6 shadow-xl">
          
          {/* Tabs */}
          <div className="grid grid-cols-5 gap-1 bg-slate-900/50 p-1 rounded-lg">
             {[
               { id: 'view', icon: Eye, label: 'View' },
               { id: 'adjust', icon: Sliders, label: 'Tune' },
               { id: 'shadow', icon: Moon, label: 'Drop' },
               { id: 'text', icon: Type, label: 'Text' },
               ...(spriteSettings ? [{ id: 'animate', icon: Film, label: 'Anim' }] : [])
             ].map(tab => (
               <button
                 key={tab.id}
                 onClick={() => setActiveTab(tab.id as any)}
                 className={`flex flex-col items-center justify-center py-2 px-1 rounded-md text-[10px] font-medium transition-all ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`}
               >
                 <tab.icon className="w-4 h-4 mb-1" />
                 {tab.label}
               </button>
             ))}
          </div>

          {/* Tab Content */}
          <div className="min-h-[200px]">
            {activeTab === 'view' && (
              <div className="space-y-4 animate-in fade-in">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Compare Mode</label>
                  <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
                    <button onClick={() => setViewMode('slider')} className={`flex-1 p-2 rounded text-xs flex items-center justify-center gap-1 ${viewMode === 'slider' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
                      <SplitSquareHorizontal className="w-3 h-3"/> Slider
                    </button>
                    <button onClick={() => setViewMode('side-by-side')} className={`flex-1 p-2 rounded text-xs flex items-center justify-center gap-1 ${viewMode === 'side-by-side' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
                      <Layout className="w-3 h-3"/> Split
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase">Zoom</label>
                  <div className="flex items-center gap-2">
                    <ZoomOut className="w-4 h-4 text-slate-500" />
                    <input 
                      type="range" min="1" max="4" step="0.1" 
                      value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <ZoomIn className="w-4 h-4 text-slate-500" />
                  </div>
                </div>

                <Button 
                   onClick={handleDownloadClick} 
                   variant={hasSufficientCoins ? "primary" : "secondary"} 
                   className={`w-full mt-4 ${!hasSufficientCoins ? 'bg-amber-600 border-amber-500' : ''}`}
                >
                  {hasSufficientCoins ? (
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4" /> Download <span className="text-[10px] bg-black/20 px-1.5 rounded-full">10 JP</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                       <PlayCircle className="w-4 h-4" /> Watch Ad
                    </div>
                  )}
                </Button>
              </div>
            )}

            {activeTab === 'adjust' && (
              <div className="space-y-4 animate-in fade-in">
                 {[
                   { id: 'brightness', label: 'Brightness', icon: Sun, min: -100, max: 100 },
                   { id: 'contrast', label: 'Contrast', icon: Layout, min: -100, max: 100 },
                   { id: 'saturation', label: 'Saturation', icon: Palette, min: -100, max: 100 },
                   { id: 'warmth', label: 'Warmth', icon: Flame, min: -100, max: 100 },
                 ].map((adj) => (
                   <div key={adj.id} className="space-y-1">
                     <div className="flex justify-between text-xs text-slate-400">
                       <span className="flex items-center gap-1"><adj.icon className="w-3 h-3"/> {adj.label}</span>
                       <span>{(adjustments as any)[adj.id]}</span>
                     </div>
                     <input 
                       type="range" min={adj.min} max={adj.max}
                       value={(adjustments as any)[adj.id]}
                       onChange={(e) => onAdjustmentsChange({ ...adjustments, [adj.id]: parseFloat(e.target.value) })}
                       className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                     />
                   </div>
                 ))}
                 
                 {/* Rotation Controls */}
                 <div className="space-y-1 pt-2 border-t border-slate-700">
                    <label className="text-xs font-semibold text-slate-400 uppercase">Rotation</label>
                    <div className="flex items-center justify-between bg-slate-900 rounded p-1">
                       <button onClick={() => onAdjustmentsChange({...adjustments, rotation: adjustments.rotation - 90})} className="p-2 hover:bg-slate-700 rounded text-slate-300">
                          <RotateCcw className="w-4 h-4" />
                       </button>
                       <span className="text-xs font-mono">{adjustments.rotation}°</span>
                       <button onClick={() => onAdjustmentsChange({...adjustments, rotation: adjustments.rotation + 90})} className="p-2 hover:bg-slate-700 rounded text-slate-300">
                          <RotateCw className="w-4 h-4" />
                       </button>
                    </div>
                 </div>

                 <Button size="sm" variant="ghost" onClick={() => onAdjustmentsChange({ brightness:0, contrast:0, saturation:0, warmth:0, rotation: 0 })} className="w-full text-xs">
                   Reset Adjustments
                 </Button>
              </div>
            )}

            {activeTab === 'shadow' && (
              <div className="space-y-4 animate-in fade-in">
                 <div className="flex items-center justify-between">
                   <span className="text-sm font-medium text-white">Enable Shadow</span>
                   <div 
                     onClick={() => onShadowChange({...shadowSettings, enabled: !shadowSettings.enabled})}
                     className={`w-10 h-5 rounded-full cursor-pointer relative transition-colors ${shadowSettings.enabled ? 'bg-indigo-600' : 'bg-slate-700'}`}
                   >
                      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${shadowSettings.enabled ? 'left-6' : 'left-1'}`} />
                   </div>
                 </div>

                 {shadowSettings.enabled && (
                   <div className="space-y-3 pt-2 border-t border-slate-700">
                      <div className="space-y-1">
                        <label className="text-xs text-slate-400">Color & Opacity</label>
                        <div className="flex gap-2">
                           <input type="color" value={shadowSettings.color} onChange={e => onShadowChange({...shadowSettings, color: e.target.value})} className="h-8 w-12 bg-transparent border-none rounded cursor-pointer" />
                           <input type="range" min="0" max="1" step="0.1" value={shadowSettings.opacity} onChange={e => onShadowChange({...shadowSettings, opacity: parseFloat(e.target.value)})} className="flex-1" />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-slate-400">Blur Radius ({shadowSettings.blur}px)</label>
                        <input type="range" min="0" max="100" value={shadowSettings.blur} onChange={e => onShadowChange({...shadowSettings, blur: parseFloat(e.target.value)})} className="w-full" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-slate-400">Position (X / Y)</label>
                        <div className="grid grid-cols-2 gap-2">
                          <input type="number" value={shadowSettings.offsetX} onChange={e => onShadowChange({...shadowSettings, offsetX: parseFloat(e.target.value)})} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white" />
                          <input type="number" value={shadowSettings.offsetY} onChange={e => onShadowChange({...shadowSettings, offsetY: parseFloat(e.target.value)})} className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white" />
                        </div>
                      </div>
                   </div>
                 )}
              </div>
            )}
            
            {activeTab === 'animate' && spriteSettings && (
               <div className="space-y-4 animate-in fade-in">
                  <div className="flex justify-between items-center bg-slate-900/50 p-3 rounded-lg border border-slate-700">
                     <div className="text-xs">
                        <span className="block text-slate-400 uppercase font-bold">Action</span>
                        <span className="text-white text-lg font-bold capitalize">{spriteSettings.action}</span>
                     </div>
                     <div className="text-right text-xs">
                        <span className="block text-slate-400 uppercase font-bold">Frames</span>
                        <div className="flex items-center gap-1 justify-end">
                             <input 
                               type="number" 
                               min="1" 
                               max="30"
                               className="w-12 bg-slate-800 text-right text-indigo-400 font-bold border border-slate-700 rounded p-1"
                               value={manualFrameCount > 0 ? manualFrameCount : spriteSettings.frameCount}
                               onChange={(e) => setManualFrameCount(Number(e.target.value))}
                             />
                        </div>
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-xs font-semibold text-slate-400 uppercase">Playback Speed</label>
                     <input 
                       type="range" 
                       min="50" max="300" step="10" 
                       value={animationSpeed} 
                       onChange={(e) => setAnimationSpeed(Number(e.target.value))}
                       className="w-full"
                     />
                     <div className="flex justify-between text-xs text-slate-500">
                        <span>Fast</span>
                        <span>{animationSpeed}ms</span>
                        <span>Slow</span>
                     </div>
                  </div>

                  <Button 
                    onClick={() => setIsPlaying(!isPlaying)} 
                    variant={isPlaying ? 'secondary' : 'primary'}
                    className="w-full"
                  >
                    {isPlaying ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                    {isPlaying ? "Pause Animation" : "Play Animation"}
                  </Button>

                  {/* Individual Frames Grid */}
                  <div className="pt-4 border-t border-slate-700 animate-in fade-in">
                      <label className="text-xs font-semibold text-slate-400 uppercase mb-3 flex items-center gap-2">
                          <Grid className="w-3 h-3" /> Individual Frames
                      </label>
                      <div className="grid grid-cols-3 gap-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                          {framePreviews.map((src, i) => (
                              <div key={i} className="relative group bg-slate-900 rounded border border-slate-700 p-1 aspect-square flex items-center justify-center">
                                  <img 
                                    src={src} 
                                    className="max-w-full max-h-full object-contain" 
                                    style={{ 
                                        filter: getFilterString(),
                                        transform: `rotate(${adjustments.rotation}deg)` // Preview rotation here visually
                                    }} 
                                  />
                                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <button 
                                         onClick={() => performFrameDownload(i)}
                                         className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-500 shadow-lg scale-90 hover:scale-100 transition-all"
                                         title="Download Frame"
                                      >
                                          <Download className="w-4 h-4" />
                                      </button>
                                  </div>
                                  <span className="absolute bottom-1 right-1 text-[9px] text-white/50 font-mono pointer-events-none">
                                      #{i+1}
                                  </span>
                              </div>
                          ))}
                      </div>
                  </div>

                  {/* Preview Video Section */}
                  <div className="pt-4 border-t border-slate-700 animate-in fade-in">
                      <label className="text-xs font-semibold text-slate-400 uppercase mb-3 flex items-center gap-2">
                          <Video className="w-3 h-3" /> Preview Video
                      </label>
                      {videoUrl ? (
                          <div className="space-y-2">
                              <video src={videoUrl} autoPlay loop muted controls className="w-full rounded bg-slate-950 border border-slate-700" />
                              <div className="flex gap-2">
                                  <a href={videoUrl} download={`animation-${Date.now()}.webm`} className="flex-1">
                                      <Button size="sm" variant="primary" className="w-full text-xs h-8">
                                          <Download className="w-3 h-3 mr-2" /> Save Video
                                      </Button>
                                  </a>
                                  <Button size="sm" variant="ghost" onClick={() => setVideoUrl(null)} className="h-8 w-8 p-0">
                                      <Trash2 className="w-3 h-3" />
                                  </Button>
                              </div>
                          </div>
                      ) : (
                          <Button 
                             onClick={handleGenerateVideo} 
                             isLoading={isGeneratingVideo}
                             variant="outline"
                             className="w-full text-xs h-9 border-dashed"
                          >
                             Generate Downloadable Video
                          </Button>
                      )}
                  </div>
               </div>
            )}

            {activeTab === 'text' && (
              <div className="space-y-4 animate-in fade-in">
                <Button onClick={handleAddText} variant="secondary" className="w-full gap-2 text-sm">
                  <Type className="w-4 h-4" /> Add New Text
                </Button>
                
                {selectedOverlayId ? (
                   <div className="space-y-3 p-3 bg-slate-900/50 rounded-lg border border-slate-700">
                      <input
                        type="text"
                        value={overlays.find(o => o.id === selectedOverlayId)?.text || ''}
                        onChange={(e) => updateOverlay(selectedOverlayId, { text: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sm text-white"
                      />
                      <div className="flex gap-2">
                        <input type="color" value={overlays.find(o => o.id === selectedOverlayId)?.color} onChange={(e) => updateOverlay(selectedOverlayId, { color: e.target.value })} className="h-8 w-8 rounded bg-transparent cursor-pointer" />
                        <input type="range" min="1" max="20" step="0.5" value={overlays.find(o => o.id === selectedOverlayId)?.fontSize} onChange={(e) => updateOverlay(selectedOverlayId, { fontSize: parseFloat(e.target.value) })} className="flex-1" />
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => deleteOverlay(selectedOverlayId)} className="w-full text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs h-8">
                        <Trash2 className="w-3 h-3 mr-2" /> Delete Layer
                      </Button>
                   </div>
                ) : (
                  <p className="text-xs text-slate-500 text-center py-4">Click "Add New Text" or select text on image to edit.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT: Canvas Area */}
      <div className="flex-1 min-h-[500px] h-[70vh] relative bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-slate-800/30 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl select-none">
        
        {/* Canvas Controller wrappers */}
        <div 
           className="w-full h-full relative overflow-hidden"
           onWheel={handleWheel}
           onMouseLeave={endPan}
           onMouseUp={endPan}
           onTouchEnd={endPan}
        >
          {activeTab === 'animate' && spriteSettings ? (
             /* Animation Player View */
             <div className="w-full h-full flex items-center justify-center p-8 bg-slate-900/90 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-4">
                  <div 
                    style={getSpriteStyle()} 
                    className="image-rendering-pixelated shadow-2xl border-2 border-dashed border-slate-700" 
                  />
                  <span className="text-xs text-slate-500 font-mono">
                     {manualFrameCount > 0 ? manualFrameCount : spriteSettings.frameCount} Frames @ {Math.round(1000/animationSpeed)} FPS
                  </span>
                </div>
             </div>
          ) : (
             /* Normal Viewer Logic */
             <>
                {viewMode === 'slider' ? (
                   <div 
                     className="w-full h-full flex items-center justify-center relative p-8"
                     onMouseDown={startPan} onMouseMove={doPan} onTouchStart={startPan} onTouchMove={doPan}
                     onClick={() => setSelectedOverlayId(null)}
                   >
                     <div style={{...combinedImageStyle, filter: 'none' }} className="relative flex items-center justify-center">
                        
                        <div className="relative inline-block" ref={sliderRef}>
                           {/* Original */}
                           <img src={originalImage} className="block max-w-full max-h-[60vh] object-contain opacity-50 grayscale" alt="Reference" />
                           <div className="absolute inset-0 flex items-center justify-center">
                              <img src={originalImage} className="max-w-full max-h-full object-contain shadow-xl" alt="Original" />
                           </div>

                           {/* Processed (Clipped) */}
                           <div 
                             className="absolute inset-0 overflow-hidden"
                             style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
                           >
                             {shadowSettings.enabled && (
                                <div className="absolute inset-0" style={{ ...getShadowStyle(), zIndex: 10 }}>
                                  <img src={processedImage} className="w-full h-full object-contain" alt="" />
                                </div>
                             )}
                             <img 
                                src={processedImage} 
                                className="absolute inset-0 w-full h-full object-contain" 
                                style={{ filter: getFilterString(), zIndex: 20 }}
                                alt="Processed" 
                             />
                           </div>

                           {/* Slider Handle */}
                           <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_black] z-50 cursor-ew-resize" style={{ left: `${sliderPosition}%` }} onMouseDown={handleSliderMouseDown} onTouchStart={handleSliderMouseDown}>
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 bg-white rounded-full flex items-center justify-center text-indigo-600 shadow-lg">
                                 <SplitSquareHorizontal className="w-3 h-3" />
                              </div>
                           </div>
                        </div>
                     </div>
                   </div>
                ) : viewMode === 'toggle' ? (
                  <div 
                    className="w-full h-full flex items-center justify-center p-8"
                    onMouseDown={(e) => { if(!isDraggingText) { setIsShowingOriginal(true); startPan(e); } }} 
                    onMouseUp={() => { setIsShowingOriginal(false); endPan(); }}
                    onMouseMove={doPan}
                  >
                    <div style={combinedImageStyle} className="relative inline-block">
                       {isShowingOriginal ? (
                          <img src={originalImage} className="max-w-full max-h-[60vh] object-contain" />
                       ) : (
                          <div className="relative">
                             {shadowSettings.enabled && (
                                <img src={processedImage} className="absolute inset-0 w-full h-full object-contain" style={getShadowStyle()} />
                             )}
                             <img src={processedImage} className="relative max-w-full max-h-[60vh] object-contain" />
                          </div>
                       )}
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex">
                     <div className="flex-1 bg-slate-900/50 flex items-center justify-center p-4 overflow-hidden border-r border-slate-700">
                        <img src={originalImage} style={combinedImageStyle} className="max-w-full max-h-full object-contain" />
                     </div>
                     <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
                        <div style={combinedImageStyle} className="relative">
                             {shadowSettings.enabled && (
                                <img src={processedImage} className="absolute inset-0 w-full h-full object-contain" style={getShadowStyle()} />
                             )}
                             <img src={processedImage} className="relative max-w-full max-h-full object-contain" />
                        </div>
                     </div>
                  </div>
                )}
             </>
          )}

          {/* Overlays Layer */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center" style={{ transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px) rotate(${adjustments.rotation}deg)` }}>
             <div className="relative" style={{ width: imageDimensions.width, height: imageDimensions.height }}>
               {/* Hidden image to capture dimensions */}
               <img ref={imageRef} src={processedImage} className="opacity-0 absolute pointer-events-none" onLoad={handleImageLoad} />
               
               {activeTab !== 'animate' && overlays.map(overlay => (
                 <div
                   key={overlay.id}
                   onMouseDown={(e) => startDragText(e, overlay.id)}
                   onTouchStart={(e) => startDragText(e, overlay.id)}
                   onClick={(e) => { e.stopPropagation(); setSelectedOverlayId(overlay.id); setActiveTab('text'); }}
                   className={`absolute cursor-move whitespace-nowrap select-none font-bold font-sans leading-none pointer-events-auto
                     ${selectedOverlayId === overlay.id ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-transparent' : 'hover:ring-1 hover:ring-white/50'}`}
                   style={{
                     left: `${overlay.x}%`,
                     top: `${overlay.y}%`,
                     transform: 'translate(-50%, -50%)',
                     color: overlay.color,
                     fontSize: `${(overlay.fontSize / 100) * imageDimensions.height}px`,
                     textShadow: '0px 2px 4px rgba(0,0,0,0.5)',
                     zIndex: 100
                   }}
                 >
                   {overlay.text}
                 </div>
               ))}
             </div>
          </div>

        </div>
      </div>

    </div>
  );
};
