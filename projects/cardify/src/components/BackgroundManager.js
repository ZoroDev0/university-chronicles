// BackgroundManager now returns a subtle striped dark background using
// repeating linear gradients inspired by Aceternity UI. Each entry is
// a CSS background-image value (can be used as inline style).
const stripes = [
  // Thin vertical stripes, soft contrast
  `repeating-linear-gradient(90deg, rgba(255,255,255,0.012) 0px, rgba(255,255,255,0.012) 1px, transparent 1px, transparent 32px), linear-gradient(180deg,#0a0a0a 0%, #111111 100%)`,

  // Slightly wider subtle stripes with faint highlight
  `repeating-linear-gradient(90deg, rgba(255,255,255,0.01) 0px, rgba(255,255,255,0.01) 2px, transparent 2px, transparent 40px), linear-gradient(180deg,#070707 0%, #121212 100%)`,

  // Soft central vignette + stripes
  `radial-gradient(800px 300px at 50% 30%, rgba(255,255,255,0.02), transparent 40%), repeating-linear-gradient(90deg, rgba(255,255,255,0.009) 0px, rgba(255,255,255,0.009) 1px, transparent 1px, transparent 28px), linear-gradient(180deg,#080808 0%, #121212 100%)`,
];

export function getRandomBackground() {
  return stripes[Math.floor(Math.random() * stripes.length)];
}

export function getBackgrounds() {
  return stripes.slice();
}