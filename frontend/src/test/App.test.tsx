import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { clearDemoRoutePackage } from '../services/offlineCache';

describe('App integration', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await clearDemoRoutePackage();
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
    // Default fetch failure so App uses deterministic local demo fallback cleanly
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new Error('Backend offline in unit test'),
    );
  });

  it('renders demo route without physical GPS, shows simulated badge and safety disclaimer', async () => {
    render(<App />);

    expect(screen.getByTestId('gps-status')).toHaveTextContent(
      'Demo GPS (Simulated)',
    );
    await waitFor(() => {
      expect(screen.getByTestId('upcoming-segment-id')).toHaveTextContent(
        'SEG-A',
      );
    });
    expect(screen.getByTestId('safety-disclaimer')).toHaveTextContent(
      'does not physically detect vehicles in blind spots',
    );

    // Advance to SEG-C (sharp blind curve)
    const user = userEvent.setup();
    await user.click(screen.getByTestId('demo-next-btn'));
    await user.click(screen.getByTestId('demo-next-btn'));
    await user.click(screen.getByTestId('demo-next-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('upcoming-segment-id')).toHaveTextContent(
        'SEG-C',
      );
    });
    expect(screen.getByTestId('advisory-message')).toHaveTextContent(
      /Do not overtake/i,
    );
    expect(screen.getByTestId('speed-advisory-box')).toHaveTextContent(
      /No numeric speed recommendation/i,
    );
  });

  it('toggles voice mute state', async () => {
    render(<App />);
    const user = userEvent.setup();
    const toggle = screen.getByTestId('voice-toggle');

    expect(toggle).toHaveTextContent('Voice On');
    await user.click(toggle);
    expect(toggle).toHaveTextContent('Muted');
  });

  it('shows permission explanation before Live GPS and discloses permission denial', async () => {
    const watchMock = vi.fn((_success, error) => {
      error({
        code: 1,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
        message: 'User denied Geolocation',
      });
      return 1;
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: watchMock,
        clearWatch: vi.fn(),
      },
    });

    render(<App />);
    const user = userEvent.setup();

    await user.click(screen.getByTestId('mode-live-btn'));
    expect(screen.getByTestId('gps-permission-prompt')).toBeInTheDocument();
    expect(watchMock).not.toHaveBeenCalled();

    await user.click(screen.getByTestId('confirm-gps-btn'));
    expect(watchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('gps-status')).toHaveTextContent(
      'GPS Permission Denied',
    );
  });

  it('handles offline empty-cache state and offline cached package state', async () => {
    render(<App />);
    const user = userEvent.setup();

    // Go offline with empty cache
    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event('offline'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('offline-banner')).toHaveTextContent(
        'Offline — no cached route package available',
      );
    });

    // Go back online, download package, then go offline again
    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: true,
      });
      window.dispatchEvent(new Event('online'));
    });

    await user.click(screen.getByTestId('download-package-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('cached-timestamp')).toBeInTheDocument();
    });

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event('offline'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('offline-banner')).toHaveTextContent(
        'Offline — using downloaded road data',
      );
    });
  });
});
