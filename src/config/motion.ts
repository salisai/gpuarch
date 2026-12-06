// src/config/motion.ts — the ONLY place motion values are defined
export const motionTokens = {
  camera: { type: "spring", visualDuration: 0.7, bounce: 0 }, // zoom in/out
  cameraReduced: { duration: 0 }, // prefers-reduced-motion
  childrenEnter: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
  childrenStagger: 0.022, // seconds between siblings
  childrenEnterDelay: 0.28, // start when the camera is ~40% in
  childrenExit: { duration: 0.18, ease: [0.4, 0, 1, 1] },
  fade: { duration: 0.2, ease: "easeOut" },
  hover: { duration: 0.12, ease: "easeOut" },
  panel: { type: "spring", visualDuration: 0.35, bounce: 0 },
  sheet: { type: "spring", visualDuration: 0.4, bounce: 0.08 },
  number: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }, // count-up on variant/precision change
  variantSwap: { duration: 0.45, ease: [0.65, 0, 0.35, 1] }, // units enabling/disabling
  themeReveal: { durationMs: 550, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
} as const;

/** Supporting values that are not transitions but still belong to motion. */
export const motionConfig = {
  /** Opacity of siblings while a unit is focused (DESIGN_SYSTEM §5.1). */
  siblingDimOpacity: 0.35,
  /** Children translate in from this y offset, in screen px. */
  childrenEnterOffsetPx: 6,
  /** Fallback cross-fade for browsers without View Transitions. */
  themeFadeMs: 300,
  /** Camera fit padding as a fraction of the target rect. */
  cameraPadding: 0.08,
  /** Wheel zoom sensitivity. */
  wheelZoomFactor: 0.0015,
  /** Landing hero drift: scale 1 → 1.04 over 12 s, yoyo. */
  heroDrift: { scale: 1.04, duration: 12, ease: "easeInOut" },
  heroDrawIn: { duration: 1.2, ease: [0.65, 0, 0.35, 1] },
  heroStagger: 0.06,
  /** 3D hero orbit, radians per second. */
  heroOrbitSpeed: 0.08,
} as const;

/** CSS-side transition values, injected on <html> so stylesheets never hold motion literals. */
export function cssMotionVars(): Record<string, string> {
  return {
    "--motion-hover": `${motionTokens.hover.duration * 1000}ms`,
    "--motion-hover-ease": "ease-out",
    "--motion-theme-fade": `${motionConfig.themeFadeMs}ms`,
    "--motion-fade": `${motionTokens.fade.duration * 1000}ms`,
    "--motion-variant": `${motionTokens.variantSwap.duration * 1000}ms`,
    "--motion-variant-ease": `cubic-bezier(${motionTokens.variantSwap.ease.join(", ")})`,
  };
}
