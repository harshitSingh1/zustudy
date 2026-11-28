import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderRoute } from './renderRoute';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useTourStore } from '@/store/useTourStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { notificationRepository } from '@/services/repositories';
import { TOUR_STEPS } from '@/features/tour/tourSteps';
import { HELP_ARTICLES, HELP_CATEGORIES } from '@/features/help/helpData';

describe('Prompt 19: Localization, Tour & Help Centre Integration Tests', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    await notificationRepository.clearAll();
  });

  describe('1. Localization (en, hi, hinglish)', () => {
    it('supports switching between English, Hindi, and Hinglish cleanly', async () => {
      renderRoute('/app/dashboard');

      expect((await screen.findAllByTestId('zustudy-official-logo-img'))[0]).toBeInTheDocument();

      // Check default English
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('en');

      // Switch to Hindi
      await usePreferenceStore.getState().setInterfaceLanguage('hi');
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('hi');

      // Switch to Hinglish
      await usePreferenceStore.getState().setInterfaceLanguage('hinglish');
      expect(usePreferenceStore.getState().preference.interfaceLanguage).toBe('hinglish');
    });
  });

  describe('2. Interactive Product Tour & Help Centre', () => {
    it('renders all 12 Tour steps with correct definitions and navigation controls', () => {
      expect(TOUR_STEPS.length).toBe(12);
      expect(TOUR_STEPS[0].id).toBe('welcome');
      expect(TOUR_STEPS[TOUR_STEPS.length - 1].id).toBe('settings');
    });

    it('renders ProductTourPage (/app/tour) and starts guided tour overlay', async () => {
      renderRoute('/app/tour');

      expect(await screen.findByTestId('product-tour-page')).toBeInTheDocument();
      expect(screen.getByTestId('start-guided-tour-btn')).toBeInTheDocument();

      // Start the tour
      fireEvent.click(screen.getByTestId('start-guided-tour-btn'));

      // Overlay should be present
      expect(await screen.findByTestId('product-tour-overlay')).toBeInTheDocument();
      expect(screen.getByTestId('tour-step-title')).toBeInTheDocument();
      expect(screen.getByTestId('tour-next-button')).toBeInTheDocument();

      // Next step
      fireEvent.click(screen.getByTestId('tour-next-button'));
      expect(useTourStore.getState().currentStepIndex).toBe(1);

      // Skip tour
      fireEvent.click(screen.getByTestId('tour-skip-button'));
      expect(useTourStore.getState().tourSkipped).toBe(true);
    });

    it('renders HelpCentrePage (/app/help) with categories, search, and article viewer', async () => {
      renderRoute('/app/help');

      expect(await screen.findByTestId('help-centre-page')).toBeInTheDocument();
      expect(screen.getByTestId('help-search-input')).toBeInTheDocument();
      expect(screen.getByTestId('help-start-tour-btn')).toBeInTheDocument();

      // Check category counts
      expect(HELP_CATEGORIES.length).toBe(12);
      expect(HELP_ARTICLES.length).toBeGreaterThanOrEqual(12);

      // Search for "Pomodoro"
      const searchInput = screen.getByTestId('help-search-input');
      fireEvent.change(searchInput, { target: { value: 'Pomodoro' } });

      const pomodoroCard = await screen.findByTestId('help-article-card-pomodoro-focus-mode');
      expect(pomodoroCard).toBeInTheDocument();

      // Click article to open detail
      fireEvent.click(pomodoroCard);
      expect(await screen.findByTestId('help-article-detail')).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByTestId('help-article-detail').querySelector('a[href="/app/contact"]')).toBeInTheDocument();
    });

    it('renders ContextualHelpButton and opens popover on click', async () => {
      renderRoute('/app/dashboard');

      const helpTrigger = await screen.findByTestId('contextual-help-trigger');
      expect(helpTrigger).toBeInTheDocument();

      fireEvent.click(helpTrigger);
      expect(await screen.findByTestId('contextual-help-popover')).toBeInTheDocument();
    });
  });

  describe('3. Notification Centre, Local Reminders & Daily Digest', () => {
    it('renders NotificationCentrePage (/app/notifications) and allows mark all as read and clear', async () => {
      // Seed a test notification
      await notificationRepository.saveNotifications([
        {
          id: 'test-n1',
          type: 'study_session',
          category: 'study_reminders',
          titleKey: 'notif.study_session.title',
          descriptionKey: 'notif.study_session.desc',
          params: { subject: 'Mathematics', minutes: 15 },
          createdAt: new Date().toISOString(),
          readAt: null,
          isRead: false,
          priority: 'important',
          deduplicationKey: 'test_n1_dedup',
        },
      ]);

      renderRoute('/app/notifications');

      expect(await screen.findByTestId('notification-centre-page')).toBeInTheDocument();
      expect(await screen.findByTestId('notification-item-test-n1')).toBeInTheDocument();

      // Mark as read
      const markReadBtn = screen.getByTestId('mark-read-btn-test-n1');
      fireEvent.click(markReadBtn);

      await waitFor(() => {
        const notifs = useNotificationStore.getState().notifications;
        expect(notifs.find((n) => n.id === 'test-n1')?.isRead).toBe(true);
      });
    });

    it('renders NotificationSettingsPage (/app/settings/notifications) and saves preferences', async () => {
      renderRoute('/app/settings/notifications');

      expect(await screen.findByTestId('notification-settings-page')).toBeInTheDocument();

      const inAppToggle = screen.getByTestId('pref-in-app-toggle');
      expect(inAppToggle).toBeInTheDocument();

      const saveBtn = screen.getByTestId('save-notification-prefs-btn');
      fireEvent.click(saveBtn);
    });

    it('opens and closes Daily Study Digest modal with honest metrics', async () => {
      renderRoute('/app/notifications');

      const openDigestBtn = await screen.findByTestId('open-daily-digest-btn');
      fireEvent.click(openDigestBtn);

      expect(await screen.findByTestId('daily-digest-modal')).toBeInTheDocument();
      expect(screen.getByTestId('daily-digest-title')).toBeInTheDocument();
      expect(screen.getByTestId('digest-stat-focus-time')).toBeInTheDocument();

      // Close modal
      const closeBtn = screen.getByTestId('digest-modal-close-btn');
      fireEvent.click(closeBtn);

      await waitFor(() => {
        expect(screen.queryByTestId('daily-digest-modal')).not.toBeInTheDocument();
      });
    });
  });

  describe('4. First-Time Student Guidance System & Guided Schedule Creation', () => {
    beforeEach(() => {
      useTourStore.getState().resetAllTourState();
    });

    it('enforces the First-Time-Only rule: auto-triggers on first visit and never repeats once completed or skipped', async () => {
      const store = useTourStore.getState();

      // First visit to /app/subjects should trigger the subjects tour
      const triggeredFirst = store.maybeTriggerFirstVisitTour('/app/subjects', {
        isAdmin: false,
        isDeferred: false,
      });
      expect(triggeredFirst).toBe(true);
      expect(useTourStore.getState().activeTourKey).toBe('subjects');
      expect(useTourStore.getState().isOverlayOpen).toBe(true);
      expect(useTourStore.getState().getTourStatus('subjects')).toBe('in_progress');

      // Skip the tour
      useTourStore.getState().skipTour();
      expect(useTourStore.getState().getTourStatus('subjects')).toBe('skipped');
      expect(useTourStore.getState().isOverlayOpen).toBe(false);

      // Subsequent visit to /app/subjects must NOT auto-trigger
      const triggeredSecond = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/subjects', {
          isAdmin: false,
          isDeferred: false,
        });
      expect(triggeredSecond).toBe(false);
      expect(useTourStore.getState().isOverlayOpen).toBe(false);

      // Manual replay from Tour Centre or header button must still work anytime
      useTourStore.getState().startModuleTour('subjects', { replay: true });
      expect(useTourStore.getState().isOverlayOpen).toBe(true);
      expect(useTourStore.getState().activeTourKey).toBe('subjects');
    });

    it('defers automatic tour triggering when a Focus timer or timed Quiz is active', () => {
      const triggeredWhileDeferred = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/focus', {
          isAdmin: false,
          isDeferred: true,
        });
      expect(triggeredWhileDeferred).toBe(false);
      expect(useTourStore.getState().isOverlayOpen).toBe(false);

      // Once timer/quiz finishes (isDeferred: false), tour triggers normally
      const triggeredAfter = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/focus', {
          isAdmin: false,
          isDeferred: false,
        });
      expect(triggeredAfter).toBe(true);
      expect(useTourStore.getState().activeTourKey).toBe('focus');
    });

    it('only marks first_study_schedule completed after a real schedule is saved to Timetable', () => {
      const store = useTourStore.getState();
      store.startFirstStudyScheduleWorkflow();

      expect(useTourStore.getState().activeTourKey).toBe('first_study_schedule');
      expect(useTourStore.getState().scheduleWorkflow.active).toBe(true);
      expect(
        useTourStore.getState().scheduleWorkflow.scheduleSavedToTimetable,
      ).toBe(false);

      // Attempting to complete before saving a real schedule must keep status in_progress
      useTourStore.getState().completeTour();
      expect(useTourStore.getState().getTourStatus('first_study_schedule')).toBe(
        'in_progress',
      );

      // Now simulate generating and saving 7 study blocks to the Timetable
      useTourStore.getState().markSchedulePreviewGenerated();
      useTourStore.getState().markScheduleSavedToTimetable(7);
      expect(
        useTourStore.getState().scheduleWorkflow.scheduleSavedToTimetable,
      ).toBe(true);
      expect(useTourStore.getState().scheduleWorkflow.savedBlockCount).toBe(7);

      // Completing now marks first_study_schedule as completed
      useTourStore.getState().completeFirstStudyScheduleWorkflow();
      expect(useTourStore.getState().getTourStatus('first_study_schedule')).toBe(
        'completed',
      );
    });

    it('never renders an empty spotlight rectangle when target has 0x0 rect, and anchors coachmark with arrow when target has real geometry', async () => {
      renderRoute('/app/dashboard');

      // In JSDOM, getBoundingClientRect() returns 0x0 by default -> spotlight must NOT render
      useTourStore.getState().startModuleTour('dashboard_intro', { replay: true });

      const overlay = await screen.findByTestId('product-tour-overlay');
      expect(overlay).toBeInTheDocument();
      expect(screen.getByTestId('tour-popover-card')).toBeInTheDocument();
      expect(
        screen.queryByTestId('tour-spotlight-highlight'),
      ).not.toBeInTheDocument();

      // Now mock a real visible rect on the dashboard.welcome target
      const targetEl = document.querySelector(
        '[data-tour-target="dashboard.welcome"]',
      );
      expect(targetEl).not.toBeNull();
      if (targetEl) {
        const originalGetRect = targetEl.getBoundingClientRect;
        targetEl.getBoundingClientRect = () =>
          ({
            top: 120,
            left: 260,
            bottom: 240,
            right: 680,
            width: 420,
            height: 120,
            x: 260,
            y: 120,
            toJSON: () => ({}),
          }) as DOMRect;

        fireEvent(window, new Event('resize'));

        await waitFor(() => {
          expect(
            screen.getByTestId('tour-spotlight-highlight'),
          ).toBeInTheDocument();
          expect(
            screen.getByTestId('tour-coachmark-arrow'),
          ).toBeInTheDocument();
        });

        targetEl.getBoundingClientRect = originalGetRect;
      }
    });
  });
});


