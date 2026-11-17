import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FocusModeButton } from '@/components/ui/FocusModeButton';
import { usePreferenceStore } from '@/store/usePreferenceStore';

describe('FocusModeButton Dark Mode & Hindi Localization', () => {
  it('prevents dark mode hover whiteout and enforces rounded clipping without rectangular artifacts', () => {
    render(
      <MemoryRouter>
        <FocusModeButton dataTestId="dark-mode-test-btn" size="sm" />
      </MemoryRouter>,
    );

    const btn = screen.getByTestId('dark-mode-test-btn');
    expect(btn).toBeInTheDocument();

    // Verify outer clipping style
    expect(btn.style.borderRadius).toBe('12px');
    expect(btn.style.clipPath).toBe('inset(0 round 12px)');

    // Verify dedicated clipping layer exists
    const clippingSpan = btn.firstElementChild as HTMLElement;
    expect(clippingSpan).toBeInTheDocument();
    expect(clippingSpan.style.borderRadius).toBe('12px');
    expect(clippingSpan.style.clipPath).toBe('inset(0 round 12px)');

    // Verify inner frame contains dark hover class with !important to prevent white-out
    const innerFrame = btn.querySelector('span.relative.z-10');
    expect(innerFrame).toBeInTheDocument();
    expect(innerFrame?.className).toContain('dark:group-hover:!bg-[#15233c]');
    expect(innerFrame?.className).toContain('dark:group-hover:!text-white');
  });

  it('correctly translates to फ़ोकस मोड in Hindi mode and Focus Mode in English mode', async () => {
    // English mode
    usePreferenceStore.setState({
      preference: {
        ...usePreferenceStore.getState().preference,
        interfaceLanguage: 'en',
      },
    });

    const { rerender } = render(
      <MemoryRouter>
        <FocusModeButton dataTestId="i18n-focus-btn" />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('i18n-focus-btn')).toHaveTextContent('Focus Mode');

    // Switch to Hindi mode
    usePreferenceStore.setState({
      preference: {
        ...usePreferenceStore.getState().preference,
        interfaceLanguage: 'hi',
      },
    });

    rerender(
      <MemoryRouter>
        <FocusModeButton dataTestId="i18n-focus-btn" />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('i18n-focus-btn')).toHaveTextContent('फ़ोकस मोड');

    // Reset back to English
    usePreferenceStore.setState({
      preference: {
        ...usePreferenceStore.getState().preference,
        interfaceLanguage: 'en',
      },
    });
  });
});
