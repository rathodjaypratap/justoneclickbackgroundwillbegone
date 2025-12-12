import React from 'react';
import { Sparkles } from 'lucide-react';

interface PromptSuggestionsProps {
  onSelect: (prompt: string) => void;
}

const SUGGESTIONS = [
  "Cyberpunk neon city street at night",
  "Professional office studio with soft lighting",
  "Tropical beach with golden sunset",
  "Minimalist white marble podium",
  "Enchanted forest with fireflies",
  "Cozy coffee shop interior",
  "Outer space with nebula background"
];

export const PromptSuggestions: React.FC<PromptSuggestionsProps> = ({ onSelect }) => {
  return (
    <div className="animate-in fade-in slide-in-from-top-2 pt-2">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
        <Sparkles className="w-3 h-3" />
        Inspiration
      </p>
      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            onClick={() => onSelect(suggestion)}
            className="text-xs px-3 py-1.5 rounded-full bg-slate-700/50 hover:bg-indigo-600/20 hover:text-indigo-300 text-slate-300 border border-slate-600 hover:border-indigo-500/50 transition-all text-left"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
};
