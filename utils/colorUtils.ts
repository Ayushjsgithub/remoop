/**
 * Converts a hex color string to an RGBA string with the given alpha.
 * @param hex - Hex color string (e.g., #FFFFFF)
 * @param alpha - Alpha value (0 to 1)
 */
export function hexToRgba(hex: string, alpha: number): string {
  // Remove the hash if it exists
  const sanitizedHex = hex.replace('#', '');
  
  // Parse the r, g, b values
  const r = parseInt(sanitizedHex.slice(0, 2), 16);
  const g = parseInt(sanitizedHex.slice(2, 4), 16);
  const b = parseInt(sanitizedHex.slice(4, 6), 16);
  
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
