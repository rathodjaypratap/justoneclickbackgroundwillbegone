
import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_NAME, PROMPTS } from "../constants";
import { BackgroundMode } from "../types";

// Helper to load image for canvas operations
const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export const processImage = async (
  base64Image: string,
  mimeType: string,
  mode: BackgroundMode,
  customPrompt?: string,
  spriteSettings?: { action: string; frameCount: number }
): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please set the API_KEY environment variable.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Determine the prompt based on the mode
  let textPrompt = "";
  // For BLUR, we first need a transparent image, then we composite it over the blurred original
  const effectiveMode = mode === BackgroundMode.BLUR ? BackgroundMode.TRANSPARENT : mode;

  switch (effectiveMode) {
    case BackgroundMode.TRANSPARENT:
      textPrompt = PROMPTS.TRANSPARENT;
      break;
    case BackgroundMode.WHITE:
      textPrompt = PROMPTS.WHITE;
      break;
    case BackgroundMode.BLACK:
      textPrompt = PROMPTS.BLACK;
      break;
    case BackgroundMode.CUSTOM:
      if (spriteSettings) {
        // Specialized prompt for sprite sheet generation
        textPrompt = `Create a high-quality sprite sheet with exactly ${spriteSettings.frameCount} frames of the character performing a "${spriteSettings.action}" animation.
        
        STRICT LAYOUT RULES:
        1. Single Horizontal Strip: All frames must be in one straight horizontal row. No grid, no multiple rows.
        2. Exact Count: There must be exactly ${spriteSettings.frameCount} distinct character sprites.
        3. Spacing: Distribute the sprites evenly across the width of the image.
        4. Isolation: Leave ample empty transparent space between each character to ensure they do not touch or overlap. Each character must be clearly isolated.
        5. Consistency: Keep character proportions and details identical.
        6. Background: Transparent.`;
      } else {
        textPrompt = customPrompt ? `Remove the background and ${customPrompt}` : PROMPTS.TRANSPARENT;
      }
      break;
    default:
      textPrompt = PROMPTS.TRANSPARENT;
  }

  // Ensure the base64 string is clean (remove data:image/png;base64, prefix if present)
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: textPrompt,
          },
        ],
      },
    });

    let resultBase64 = "";

    // Parse response to find the image part
    if (response.candidates && response.candidates.length > 0) {
      const parts = response.candidates[0].content.parts;
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          const resultMime = part.inlineData.mimeType || 'image/png';
          resultBase64 = `data:${resultMime};base64,${part.inlineData.data}`;
          break;
        }
      }
    }
    
    if (!resultBase64) {
      const textOutput = response.text;
      if (textOutput) {
         throw new Error(`The model returned text instead of an image: "${textOutput.slice(0, 100)}..."`);
      }
      throw new Error("No image data found in the response.");
    }

    // If mode is BLUR, perform composition
    if (mode === BackgroundMode.BLUR) {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("Could not initialize canvas for blur effect");

      const originalImg = await loadImage(base64Image);
      const subjectImg = await loadImage(resultBase64);

      canvas.width = originalImg.width;
      canvas.height = originalImg.height;

      // 1. Draw Blurred Background
      ctx.filter = 'blur(15px)';
      // Scale up slightly to prevent white edges from blur
      ctx.drawImage(originalImg, -10, -10, canvas.width + 20, canvas.height + 20);
      
      // 2. Draw Sharp Subject on top
      ctx.filter = 'none';
      ctx.drawImage(subjectImg, 0, 0, canvas.width, canvas.height);

      return canvas.toDataURL(mimeType);
    }

    return resultBase64;

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to process image with Gemini.");
  }
};
