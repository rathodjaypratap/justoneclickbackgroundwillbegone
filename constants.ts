export const GEMINI_MODEL_NAME = 'gemini-2.5-flash-image';

export const MAX_FILE_SIZE_MB = 5;
export const SUPPORTED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/heic'];

export const DEFAULT_PROMPT_PREFIX = "Edit this image to remove the background.";

export const PROMPTS = {
  TRANSPARENT: "Remove the background from this image completely. Isolate the main subject. The background should be transparent.",
  WHITE: "Remove the background from this image and replace it with a pure white background. Isolate the main subject.",
  BLACK: "Remove the background from this image and replace it with a pure black background. Isolate the main subject.",
  BLUR: "Remove the background from this image completely. Isolate the main subject. The background should be transparent.", // Same as transparent, we handle blur in post-processing
};
