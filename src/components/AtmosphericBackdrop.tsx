import React from 'react';

export interface AtmosphericBackdropProps {
  variant?: 'hero' | 'page' | 'dashboard' | 'storefront' | 'auth' | string;
}

/**
 * Clean architectural canvas (no decorative neon glows or blurs).
 * Preserves component contract across App, Dashboard, Auth, and Lab routes.
 */
export const AtmosphericBackdrop: React.FC<AtmosphericBackdropProps> = () => {
  return null;
};
