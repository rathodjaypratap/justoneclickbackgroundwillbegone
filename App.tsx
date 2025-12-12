
import React, { useState, useEffect } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ResultViewer } from './components/ResultViewer';
import { Button } from './components/Button';
import { ImageCropper } from './components/ImageCropper';
import { PromptSuggestions } from './components/PromptSuggestions';
import { Logo } from './components/Logo';
import { processImage } from './services/geminiService';
import { BackgroundMode, ImageState, ProcessingStatus, User, ImageAdjustments, ShadowSettings } from './types';
import { Wand2, Image as ImageIcon, Sparkles, RefreshCcw, X, Undo2, Redo2, Eraser, User as UserIcon, History, Aperture } from 'lucide-react';
import { Spinner } from './components/Spinner';
import { AuthModal } from './components/AuthModal';
import { AdSystem } from './components/AdSystem';
import { JPCoin } from './components/JPCoin';
import { Features } from './components/Features';
import { saveSession, loadSession, clearSession } from './services/storageService';

const App: React.FC = () => {
  // State for the temporary image upload before cropping
  const [tempImage, setTempImage] = useState<{ url: string, mimeType: string } | null>(null);
  
  // History management
  const [history, setHistory] = useState<(string | null)[]>([]); // Stores processed images
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  // Main app state
  const [imageState, setImageState] = useState<ImageState>({
    original: null,
    processed: null,
    mimeType: '',
  });
  
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<BackgroundMode>(BackgroundMode.TRANSPARENT);
  const [customPrompt, setCustomPrompt] = useState<string>('');

  // Post-Processing State
  const [adjustments, setAdjustments] = useState<ImageAdjustments>({
    brightness: 0, contrast: 0, saturation: 0, warmth: 0, rotation: 0
  });
  const [shadowSettings, setShadowSettings] = useState<ShadowSettings>({
    enabled: false, color: '#000000', blur: 20, offsetX: 10, offsetY: 10, opacity: 0.5
  });

  // Authentication & Economy State
  const [user, setUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAdPanel, setShowAdPanel] = useState(false);

  // Persistence State
  const [hasSavedSession, setHasSavedSession] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [savedSessionImage, setSavedSessionImage] = useState<string | null>(null);

  // Security: Disable Right Click and Inspect Element
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.keyCode === 123 || // F12
        (e.ctrlKey && e.shiftKey && e.keyCode === 73) || // Ctrl+Shift+I
        (e.ctrlKey && e.shiftKey && e.keyCode === 74) || // Ctrl+Shift+J
        (e.ctrlKey && e.keyCode === 85) // Ctrl+U
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // --- Persistence Logic ---

  // 1. Load User from LocalStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('bbg_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("Failed to parse user", e);
      }
    }
  }, []);

  // 2. Save User to LocalStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem('bbg_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('bbg_user');
    }
  }, [user]);

  // 3. Check for Saved Session (IndexedDB)
  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await loadSession();
        if (session && session.imageState && session.imageState.original) {
          setHasSavedSession(true);
          setSavedSessionImage(session.imageState.original);
        }
      } catch (e) {
        console.error("Error checking session", e);
      } finally {
        setIsLoadingSession(false);
      }
    };
    checkSession();
  }, []);

  // 4. Auto-save Session
  useEffect(() => {
    // Only save if we have an original image
    if (imageState.original) {
      const saveData = async () => {
        try {
          await saveSession({
            imageState,
            history,
            historyIndex,
            mode,
            customPrompt,
            adjustments,
            shadowSettings
          });
          setHasSavedSession(true);
          setSavedSessionImage(imageState.original);
        } catch (e) {
          console.error("Failed to auto-save session", e);
        }
      };
      // Debounce slightly to avoid hammering DB
      const timeout = setTimeout(saveData, 1000);
      return () => clearTimeout(timeout);
    }
  }, [imageState, history, historyIndex, mode, customPrompt, adjustments, shadowSettings]);


  const handleResumeSession = async () => {
    setIsLoadingSession(true);
    try {
      const session = await loadSession();
      if (session) {
        setImageState(session.imageState);
        setHistory(session.history || []);
        setHistoryIndex(session.historyIndex ?? -1);
        setMode(session.mode || BackgroundMode.TRANSPARENT);
        setCustomPrompt(session.customPrompt || '');
        if (session.adjustments) setAdjustments(session.adjustments);
        if (session.shadowSettings) setShadowSettings(session.shadowSettings);
        if (session.imageState.processed) {
          setStatus(ProcessingStatus.SUCCESS);
        }
      }
    } catch (e) {
      setError("Failed to restore previous session.");
    } finally {
      setIsLoadingSession(false);
    }
  };


  // --- Auth Handlers ---
  const handleLogin = (newUser: User) => {
    setUser(newUser);
    setShowAuthModal(false);
  };

  // --- Ad Handlers ---
  const handleAdComplete = (reward: number) => {
    if (user) {
      setUser({ ...user, coins: user.coins + reward });
    }
  };

  // --- Download Payment Logic ---
  const handleDownloadAttempt = (performDownload: () => void) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (user.coins >= 10) {
      // Deduct coins
      setUser({ ...user, coins: user.coins - 10 });
      performDownload();
    } else {
      // Insufficient coins - open ad panel directly
      setShowAdPanel(true);
    }
  };


  // --- Core Image Logic ---

  // Step 1: User picks file -> goes to temp state for cropper
  const handleImageSelected = (base64: string, mimeType: string) => {
    setTempImage({ url: base64, mimeType });
    setError(null);
  };

  // Step 2: User confirms crop -> sets original image
  const handleCropComplete = (croppedBase64: string) => {
    setImageState({
      original: croppedBase64,
      processed: null,
      mimeType: tempImage?.mimeType || 'image/png',
    });
    setTempImage(null);
    setHistory([]);
    setHistoryIndex(-1);
    setStatus(ProcessingStatus.IDLE);
    // Reset adjustments for new image
    setAdjustments({ brightness: 0, contrast: 0, saturation: 0, warmth: 0, rotation: 0 });
    setShadowSettings({ enabled: false, color: '#000000', blur: 20, offsetX: 10, offsetY: 10, opacity: 0.5 });
  };

  // Step 2b: User cancels crop -> resets everything
  const handleCropCancel = () => {
    setTempImage(null);
  };

  // Step 3: Processing
  const handleProcess = async () => {
    if (!imageState.original) return;

    setStatus(ProcessingStatus.PROCESSING);
    setError(null);

    // Sprite Generation Parsing Logic
    let spriteSettings = undefined;
    if (mode === BackgroundMode.CUSTOM && customPrompt) {
       const spriteMatch = customPrompt.match(/^#\s*([a-zA-Z\s]+?)\s*(\d+)$/);
       if (spriteMatch) {
          const action = spriteMatch[1].trim();
          let count = parseInt(spriteMatch[2], 10);
          count = Math.min(Math.max(count, 1), 20); // Clamp between 1 and 20
          
          spriteSettings = {
             action,
             frameCount: count
          };
       }
    }

    try {
      const resultBase64 = await processImage(
        imageState.original,
        imageState.mimeType,
        mode,
        customPrompt,
        spriteSettings
      );
      
      // Update history
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(resultBase64);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);

      setImageState(prev => ({ 
         ...prev, 
         processed: resultBase64,
         spriteSettings // Store sprite metadata in state
      }));
      setStatus(ProcessingStatus.SUCCESS);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong while processing the image.");
      setStatus(ProcessingStatus.ERROR);
    }
  };

  // History Navigation
  const handleUndo = () => {
    if (historyIndex >= 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      if (newIndex === -1) {
        setImageState(prev => ({ ...prev, processed: null }));
        setStatus(ProcessingStatus.IDLE);
      } else {
        setImageState(prev => ({ ...prev, processed: history[newIndex] }));
      }
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setImageState(prev => ({ ...prev, processed: history[newIndex] }));
      setStatus(ProcessingStatus.SUCCESS);
    }
  };

  const handleReset = async () => {
    setImageState({ original: null, processed: null, mimeType: '' });
    setHistory([]);
    setHistoryIndex(-1);
    setStatus(ProcessingStatus.IDLE);
    setError(null);
    setCustomPrompt('');
    setTempImage(null);
    setSavedSessionImage(null);
    setAdjustments({ brightness: 0, contrast: 0, saturation: 0, warmth: 0, rotation: 0 });
    
    // Clear session from storage
    try {
      await clearSession();
      setHasSavedSession(false);
    } catch (e) {
      console.error("Failed to clear session", e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Modals */}
      {tempImage && (
        <ImageCropper 
          imageSrc={tempImage.url} 
          onCropComplete={handleCropComplete} 
          onCancel={handleCropCancel} 
        />
      )}
      {showAuthModal && (
        <AuthModal onLogin={handleLogin} onClose={() => setShowAuthModal(false)} />
      )}
      <AdSystem 
        isOpen={showAdPanel} 
        onClose={() => setShowAdPanel(false)} 
        onAdComplete={handleAdComplete} 
      />

      {/* Top Bar: Auth & Coins */}
      <div className="absolute top-4 right-4 flex items-center gap-3 z-30">
        {user ? (
          <>
             <button 
               onClick={() => setShowAdPanel(true)}
               className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-yellow-400 font-bold px-4 py-2 rounded-full border border-yellow-500/30 transition-all shadow-lg shadow-yellow-500/10 cursor-pointer"
             >
               <JPCoin className="w-6 h-6" />
               <span>{user.coins} JP</span>
             </button>
             <div className="flex items-center gap-2 text-slate-300 bg-slate-800/50 px-3 py-2 rounded-full border border-slate-700">
               <UserIcon className="w-4 h-4" />
               <span className="text-sm">{user.username}</span>
             </div>
          </>
        ) : (
          <Button size="sm" onClick={() => setShowAuthModal(true)} className="gap-2">
            <UserIcon className="w-4 h-4" />
            Login / Free 100 Coins
          </Button>
        )}
      </div>

      {/* Header */}
      <header className="text-center mb-12 space-y-4 max-w-3xl flex flex-col items-center">
        <div className="flex items-center justify-center mb-2">
          <Logo className="w-16 h-16 mr-3" />
          <h1 className="text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 tracking-tight">
            BackgroundBeGone
          </h1>
        </div>
        <p className="text-slate-400 text-lg max-w-2xl">
          Upload an image and let AI handle the rest. Instantly remove backgrounds, replace them with colors, or generate custom environments.
        </p>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-6xl space-y-8 flex flex-col items-center">
        
        {/* Step 1: Upload & Features */}
        {!imageState.original && !tempImage && (
          <div className="w-full flex flex-col gap-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {hasSavedSession && !isLoadingSession && (
              <div className="max-w-xl mx-auto w-full bg-slate-800/50 border border-indigo-500/30 p-4 rounded-xl flex items-center justify-between shadow-lg shadow-indigo-500/10 backdrop-blur-sm group hover:bg-slate-800/80 transition-all">
                 <div className="flex items-center gap-4">
                   <div className="relative w-16 h-16 bg-slate-900 rounded-lg overflow-hidden border border-slate-700">
                     {savedSessionImage ? (
                       <img src={savedSessionImage} alt="Last Session" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                     ) : (
                       <div className="flex items-center justify-center h-full">
                         <History className="w-6 h-6 text-indigo-400" />
                       </div>
                     )}
                   </div>
                   <div>
                     <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                       Resume Last Project
                       <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded-full uppercase tracking-wider">Unsaved</span>
                     </h3>
                     <p className="text-xs text-slate-400 mt-1">Continue editing where you left off</p>
                   </div>
                 </div>
                 <Button onClick={handleResumeSession} size="sm" className="gap-2">
                   Resume
                 </Button>
              </div>
            )}

            <ImageUploader onImageSelected={handleImageSelected} />
            <Features />
          </div>
        )}

        {/* Step 2: Editor & Processing */}
        {imageState.original && (
          <div className="w-full max-w-4xl space-y-8 animate-in fade-in zoom-in-95 duration-300">
            
            {!imageState.processed && (
              <div className="relative group rounded-xl overflow-hidden shadow-2xl ring-1 ring-slate-700 bg-slate-900/50">
                 <img 
                   src={imageState.original} 
                   alt="Preview" 
                   className="w-full max-h-[500px] object-contain" 
                 />
                 <button 
                   onClick={handleReset}
                   className="absolute top-4 right-4 p-2 bg-slate-900/80 hover:bg-red-500/80 text-white rounded-full transition-colors backdrop-blur-sm"
                   title="Remove image"
                 >
                   <X className="w-5 h-5" />
                 </button>
              </div>
            )}

            {/* Controls */}
            <div className="bg-slate-800/60 p-6 rounded-2xl border border-slate-700 backdrop-blur-xl space-y-6">
              <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
                <div className="space-y-3 w-full md:w-auto">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Processing Mode</h3>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: BackgroundMode.TRANSPARENT, label: 'Transparent', icon: Eraser },
                      { id: BackgroundMode.BLUR, label: 'Blur', icon: Aperture },
                      { id: BackgroundMode.WHITE, label: 'White', icon: ImageIcon },
                      { id: BackgroundMode.BLACK, label: 'Black', icon: ImageIcon },
                      { id: BackgroundMode.CUSTOM, label: 'Custom AI', icon: Sparkles },
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setMode(m.id as BackgroundMode)}
                        className={`
                          flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all
                          ${mode === m.id 
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 ring-1 ring-indigo-400' 
                            : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700 hover:text-white ring-1 ring-transparent hover:ring-slate-500'}
                        `}
                      >
                        <m.icon className="w-4 h-4" />
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {status === ProcessingStatus.PROCESSING ? (
                    <div className="flex items-center gap-3 px-6 py-3 bg-indigo-900/20 rounded-lg border border-indigo-500/20">
                      <Spinner />
                      <span className="text-indigo-300 animate-pulse">Processing...</span>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      {/* Undo / Redo Buttons */}
                      <div className="flex bg-slate-700/50 rounded-lg p-1 mr-2">
                         <button 
                            onClick={handleUndo} 
                            disabled={historyIndex < 0}
                            className="p-2 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed rounded transition-colors"
                            title="Undo"
                         >
                           <Undo2 className="w-5 h-5" />
                         </button>
                         <button 
                            onClick={handleRedo}
                            disabled={historyIndex >= history.length - 1} 
                            className="p-2 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed rounded transition-colors"
                            title="Redo"
                         >
                           <Redo2 className="w-5 h-5" />
                         </button>
                      </div>

                      <Button 
                        onClick={handleProcess} 
                        className="w-full md:w-auto min-w-[160px] py-3 text-base"
                        disabled={mode === BackgroundMode.CUSTOM && !customPrompt.trim()}
                      >
                        <Wand2 className="w-5 h-5 mr-2" />
                        {historyIndex >= 0 ? "Generate Again" : "Generate Result"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Custom Prompt Input */}
              {mode === BackgroundMode.CUSTOM && (
                <div className="pt-4 border-t border-slate-700/50 animate-in fade-in slide-in-from-top-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Describe the new background <span className="text-slate-500 font-normal ml-2">or type <span className="text-indigo-400 font-mono">#run4</span> to generate sprite animations</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      placeholder="e.g., A futuristic neon city street at night..."
                      className="w-full bg-slate-900/80 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <PromptSuggestions onSelect={setCustomPrompt} />
                </div>
              )}
            </div>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-center animate-in fade-in">
                {error}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Result */}
        {imageState.processed && (
          <div className="w-full flex flex-col items-center gap-8">
             <ResultViewer 
               originalImage={imageState.original!} 
               processedImage={imageState.processed} 
               onDownloadAttempt={handleDownloadAttempt}
               userCoins={user?.coins}
               adjustments={adjustments}
               onAdjustmentsChange={setAdjustments}
               shadowSettings={shadowSettings}
               onShadowChange={setShadowSettings}
               spriteSettings={imageState.spriteSettings}
             />
             
             <div className="flex gap-4">
               <Button onClick={handleReset} variant="outline" className="px-8">
                 <RefreshCcw className="w-4 h-4 mr-2" />
                 Start Over
               </Button>
             </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;
