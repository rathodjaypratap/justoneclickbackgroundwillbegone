import React from 'react';
import { Eraser, Image as ImageIcon, Sparkles, Type, Download, SplitSquareHorizontal, Aperture } from 'lucide-react';

export const Features: React.FC = () => {
  const features = [
    {
      icon: <Eraser className="w-6 h-6 text-indigo-400" />,
      title: "Instant Removal",
      description: "Remove backgrounds automatically in seconds with high precision."
    },
    {
      icon: <Aperture className="w-6 h-6 text-indigo-400" />,
      title: "Portrait Blur",
      description: "Create professional depth-of-field effects by blurring the background."
    },
    {
      icon: <Sparkles className="w-6 h-6 text-indigo-400" />,
      title: "AI Generation",
      description: "Describe any scene and let AI generate a custom background for you."
    },
    {
      icon: <SplitSquareHorizontal className="w-6 h-6 text-indigo-400" />,
      title: "Smart Compare",
      description: "Interactive slider to visualize the exact difference in real-time."
    },
    {
      icon: <Type className="w-6 h-6 text-indigo-400" />,
      title: "Text Editor",
      description: "Add professional text overlays with custom positioning and colors."
    },
    {
      icon: <Download className="w-6 h-6 text-indigo-400" />,
      title: "Easy Export",
      description: "Download transparent PNGs ready for e-commerce or social media."
    }
  ];

  return (
    <div className="w-full max-w-6xl mx-auto mt-12 px-4">
      <div className="text-center mb-10">
        <h2 className="text-2xl font-bold text-white mb-2">Powerful Features</h2>
        <p className="text-slate-400">Everything you need to create perfect product shots and profile pictures.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature, index) => (
          <div 
            key={index}
            className="bg-slate-800/40 border border-slate-700/50 p-6 rounded-xl hover:bg-slate-800/60 transition-colors"
          >
            <div className="bg-slate-900 w-12 h-12 rounded-lg flex items-center justify-center mb-4 border border-slate-700">
              {feature.icon}
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
