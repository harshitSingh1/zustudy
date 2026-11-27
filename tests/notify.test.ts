import { describe, it, expect, vi, beforeEach } from 'vitest';
import { toast as sonnerToast } from 'sonner';
import { notify } from '@/components/ui/notify';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    dismiss: vi.fn(),
  },
}));

describe('notify popup durations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('auto-dismisses error popups after 4 seconds by default', () => {
    notify.error(
      'This cosmetic item is still locked. Earn the required XP, Level, or Achievement first. (Earn 250 Total XP)',
    );

    expect(sonnerToast.error).toHaveBeenCalledTimes(1);
    const [message, options] = vi.mocked(sonnerToast.error).mock.calls[0];
    expect(message).toContain('This cosmetic item is still locked.');
    expect(options?.duration).toBe(4000);
  });

  it('auto-dismisses warning, info, and success popups after 4 seconds by default', () => {
    notify.warning('Time expired');
    notify.info('Saved draft');
    notify.success('Equipped');

    expect(vi.mocked(sonnerToast.warning).mock.calls[0][1]?.duration).toBe(4000);
    expect(vi.mocked(sonnerToast.info).mock.calls[0][1]?.duration).toBe(4000);
    expect(vi.mocked(sonnerToast.success).mock.calls[0][1]?.duration).toBe(4000);
  });
});
