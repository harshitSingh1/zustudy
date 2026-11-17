import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { AppProviders } from '@/app/providers/AppProviders';

describe('Custom Cursor on Hover for Clickable Elements, Buttons and Links', () => {
  it('does not render any blue dot or circle follower DOM elements', () => {
    render(
      <AppProviders>
        <button type="button" data-testid="test-action-button">
          Clickable Action
        </button>
      </AppProviders>,
    );

    expect(screen.getByTestId('test-action-button')).toBeInTheDocument();
    // Confirms no follower, circle animation or blue dot overlay is mounted in DOM
    expect(screen.queryByTestId('custom-cursor-follower')).not.toBeInTheDocument();
  });

  it('defines the custom oceanic pointing hand cursor in globals.css for clickable elements', () => {
    const cssPath = path.resolve(process.cwd(), 'src/styles/globals.css');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');

    // Confirms pointing hand SVG geometry is defined
    expect(cssContent).toContain('M10 2a2 2 0 0 0-2 2v10.17');
    // Confirms oceanic water gradient is present
    expect(cssContent).toContain('id=\'oceanWater\'');
    // Confirms hotspot at index finger tip (10 2)
    expect(cssContent).toContain('10 2, pointer !important');
    // Confirms disabled controls have not-allowed cursor
    expect(cssContent).toContain('cursor: not-allowed !important');
  });
});
