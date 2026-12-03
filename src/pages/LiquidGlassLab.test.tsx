import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { LiquidGlassLab } from './LiquidGlassLab';

describe('LiquidGlassLab', () => {
  it('renders the optical evaluation workbench with embedded filament cards and interactive controls', () => {
    render(<LiquidGlassLab />);

    expect(screen.getByText(/Liquid Glass & Embedded Filament Workbench/i)).toBeInTheDocument();
    expect(screen.getByText('Crystal Optical Slab')).toBeInTheDocument();
    expect(screen.getByText('Control Plane Inspector')).toBeInTheDocument();
    expect(screen.getByText('Live Optical Controls')).toBeInTheDocument();
    expect(screen.getByText(/Mode: clear/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /03.*Embedded Filaments/i }));
    expect(screen.getByText(/Mode: filaments/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Refract Clear/i }));
    expect(screen.getByText(/Mode: clear/i)).toBeInTheDocument();
  });
});
