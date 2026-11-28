import type { HelpArticleDefinition, HelpCategoryDefinition } from '@/types/help';
import { ROUTES } from '@/lib/constants/routes';

export const HELP_CATEGORIES: HelpCategoryDefinition[] = [
  {
    id: 'getting_started',
    titleKey: 'help.cat.getting_started.title',
    descriptionKey: 'help.cat.getting_started.desc',
    iconName: 'Compass',
  },
  {
    id: 'study_planning',
    titleKey: 'help.cat.study_planning.title',
    descriptionKey: 'help.cat.study_planning.desc',
    iconName: 'CalendarCheck',
  },
  {
    id: 'timetable_scheduling',
    titleKey: 'help.cat.timetable_scheduling.title',
    descriptionKey: 'help.cat.timetable_scheduling.desc',
    iconName: 'Calendar',
  },
  {
    id: 'focus_productivity',
    titleKey: 'help.cat.focus_productivity.title',
    descriptionKey: 'help.cat.focus_productivity.desc',
    iconName: 'Clock',
  },
  {
    id: 'practice_quizzes',
    titleKey: 'help.cat.practice_quizzes.title',
    descriptionKey: 'help.cat.practice_quizzes.desc',
    iconName: 'Sparkles',
  },
  {
    id: 'revision_mistakes',
    titleKey: 'help.cat.revision_mistakes.title',
    descriptionKey: 'help.cat.revision_mistakes.desc',
    iconName: 'RotateCcw',
  },
  {
    id: 'goals_consistency',
    titleKey: 'help.cat.goals_consistency.title',
    descriptionKey: 'help.cat.goals_consistency.desc',
    iconName: 'Target',
  },
  {
    id: 'xp_gamification',
    titleKey: 'help.cat.xp_gamification.title',
    descriptionKey: 'help.cat.xp_gamification.desc',
    iconName: 'Trophy',
  },
  {
    id: 'profile_personalization',
    titleKey: 'help.cat.profile_personalization.title',
    descriptionKey: 'help.cat.profile_personalization.desc',
    iconName: 'User',
  },
  {
    id: 'notifications_reminders',
    titleKey: 'help.cat.notifications_reminders.title',
    descriptionKey: 'help.cat.notifications_reminders.desc',
    iconName: 'Bell',
  },
  {
    id: 'language_accessibility',
    titleKey: 'help.cat.language_accessibility.title',
    descriptionKey: 'help.cat.language_accessibility.desc',
    iconName: 'Languages',
  },
  {
    id: 'troubleshooting',
    titleKey: 'help.cat.troubleshooting.title',
    descriptionKey: 'help.cat.troubleshooting.desc',
    iconName: 'Wrench',
  },
];

export const HELP_ARTICLES: HelpArticleDefinition[] = [
  // 1. Getting Started
  {
    id: 'onboarding-basics',
    categoryId: 'getting_started',
    titleKey: 'help.guide.onboarding-basics.title',
    summaryKey: 'tour.step.welcome.description',
    contentKey: 'help.guide.onboarding-basics.content',
    relatedRoute: ROUTES.dashboard,
    relatedTourStepId: 'welcome',
    keywords: ['start', 'setup', 'onboarding', 'new', 'shuru'],
  },
  {
    id: 'navigation-walkthrough',
    categoryId: 'getting_started',
    titleKey: 'help.guide.navigation-walkthrough.title',
    summaryKey: 'tour.banner.description',
    contentKey: 'help.guide.navigation-walkthrough.content',
    relatedRoute: ROUTES.tour,
    relatedTourStepId: 'welcome',
    keywords: ['navigation', 'sidebar', 'menu', 'tour', 'explore'],
  },

  // 2. Study Planning
  {
    id: 'daily-planner-usage',
    categoryId: 'study_planning',
    titleKey: 'help.guide.daily-planner-usage.title',
    summaryKey: 'tour.step.planner.description',
    contentKey: 'help.guide.daily-planner-usage.content',
    relatedRoute: ROUTES.planner,
    relatedTourStepId: 'planner',
    keywords: ['planner', 'daily', 'adherence', 'plan', 'checklist'],
  },
  {
    id: 'managing-subjects',
    categoryId: 'study_planning',
    titleKey: 'help.guide.managing-subjects.title',
    summaryKey: 'tour.step.profile.description',
    contentKey: 'help.guide.managing-subjects.content',
    relatedRoute: ROUTES.subjects,
    relatedTourStepId: 'profile',
    keywords: ['subjects', 'syllabus', 'topics', 'subtopics', 'vishay'],
  },

  // 3. Timetable & Scheduling
  {
    id: 'building-timetable',
    categoryId: 'timetable_scheduling',
    titleKey: 'help.guide.building-timetable.title',
    summaryKey: 'tour.step.timetable.description',
    contentKey: 'help.guide.building-timetable.content',
    relatedRoute: ROUTES.timetable,
    relatedTourStepId: 'timetable',
    keywords: ['timetable', 'slots', 'calendar', 'recurring', 'schedule'],
  },
  {
    id: 'protecting-rest-days',
    categoryId: 'timetable_scheduling',
    titleKey: 'help.guide.protecting-rest-days.title',
    summaryKey: 'tour.step.timetable.description',
    contentKey: 'help.guide.protecting-rest-days.content',
    relatedRoute: ROUTES.timetable,
    relatedTourStepId: 'timetable',
    keywords: ['rest', 'burnout', 'break', 'sunday', 'chhutti'],
  },

  // 4. Focus & Productivity
  {
    id: 'pomodoro-focus-mode',
    categoryId: 'focus_productivity',
    titleKey: 'help.guide.pomodoro-focus-mode.title',
    summaryKey: 'tour.step.focus.description',
    contentKey: 'help.guide.pomodoro-focus-mode.content',
    relatedRoute: ROUTES.focus,
    relatedTourStepId: 'focus',
    keywords: ['focus', 'pomodoro', 'timer', 'dhyan', 'productivity'],
  },
  {
    id: 'soundscapes-ambient',
    categoryId: 'focus_productivity',
    titleKey: 'help.guide.soundscapes-ambient.title',
    summaryKey: 'tour.step.focus.description',
    contentKey: 'help.guide.soundscapes-ambient.content',
    relatedRoute: ROUTES.focus,
    relatedTourStepId: 'focus',
    keywords: ['ambient', 'sounds', 'rain', 'whitenoise', 'audio'],
  },

  // 5. Practice & Quizzes
  {
    id: 'custom-practice-tests',
    categoryId: 'practice_quizzes',
    titleKey: 'help.guide.custom-practice-tests.title',
    summaryKey: 'tour.step.practice.description',
    contentKey: 'help.guide.custom-practice-tests.content',
    relatedRoute: ROUTES.practice,
    relatedTourStepId: 'practice',
    keywords: ['quiz', 'test', 'exam', 'practice', 'arena', 'abhyas'],
  },
  {
    id: 'topic-difficulty-filtering',
    categoryId: 'practice_quizzes',
    titleKey: 'help.guide.topic-difficulty-filtering.title',
    summaryKey: 'tour.step.practice.description',
    contentKey: 'help.guide.topic-difficulty-filtering.content',
    relatedRoute: ROUTES.practice,
    relatedTourStepId: 'practice',
    keywords: ['filtering', 'difficulty', 'topic', 'hard', 'medium', 'easy'],
  },

  // 6. Revision & Mistakes
  {
    id: 'mistake-notebook-srs',
    categoryId: 'revision_mistakes',
    titleKey: 'help.guide.mistake-notebook-srs.title',
    summaryKey: 'tour.step.revision.description',
    contentKey: 'help.guide.mistake-notebook-srs.content',
    relatedRoute: ROUTES.revision,
    relatedTourStepId: 'revision',
    keywords: ['revision', 'mistakes', 'notebook', 'srs', 'spaced repetition', 'dohraai'],
  },
  {
    id: 'spaced-intervals-mastery',
    categoryId: 'revision_mistakes',
    titleKey: 'help.guide.spaced-intervals-mastery.title',
    summaryKey: 'tour.step.revision.description',
    contentKey: 'help.guide.spaced-intervals-mastery.content',
    relatedRoute: ROUTES.revisionDue,
    relatedTourStepId: 'revision',
    keywords: ['spaced', 'intervals', 'mastery', 'due', 'overdue'],
  },

  // 7. Goals & Consistency
  {
    id: 'streaks-and-habits',
    categoryId: 'goals_consistency',
    titleKey: 'help.guide.streaks-and-habits.title',
    summaryKey: 'tour.step.goals.description',
    contentKey: 'help.guide.streaks-and-habits.content',
    relatedRoute: ROUTES.progress,
    relatedTourStepId: 'goals',
    keywords: ['streak', 'goals', 'consistency', 'habits', 'daily'],
  },
  {
    id: 'comeback-mode-guide',
    categoryId: 'goals_consistency',
    titleKey: 'help.guide.comeback-mode-guide.title',
    summaryKey: 'tour.step.goals.description',
    contentKey: 'help.guide.comeback-mode-guide.content',
    relatedRoute: ROUTES.progress,
    relatedTourStepId: 'goals',
    keywords: ['comeback', 'recover', 'missed', 'stress-free', 'wapas'],
  },

  // 8. XP & Gamification
  {
    id: 'honest-xp-system',
    categoryId: 'xp_gamification',
    titleKey: 'help.guide.honest-xp-system.title',
    summaryKey: 'tour.step.gamification.description',
    contentKey: 'help.guide.honest-xp-system.content',
    relatedRoute: ROUTES.gamification,
    relatedTourStepId: 'gamification',
    keywords: ['xp', 'levels', 'ranks', 'points', 'rewards', 'gamification'],
  },
  {
    id: 'unlocking-badges-spaces',
    categoryId: 'xp_gamification',
    titleKey: 'help.guide.unlocking-badges-spaces.title',
    summaryKey: 'tour.step.gamification.description',
    contentKey: 'help.guide.unlocking-badges-spaces.content',
    relatedRoute: ROUTES.gamificationBadges,
    relatedTourStepId: 'gamification',
    keywords: ['badges', 'spaces', 'showcase', 'cosmetics', 'milestone'],
  },

  // 9. Profile & Personalization
  {
    id: 'avatar-studio-guide',
    categoryId: 'profile_personalization',
    titleKey: 'help.guide.avatar-studio-guide.title',
    summaryKey: 'tour.step.profile.description',
    contentKey: 'help.guide.avatar-studio-guide.content',
    relatedRoute: ROUTES.gamificationAvatar,
    relatedTourStepId: 'profile',
    keywords: ['avatar', 'profile', 'customization', 'skins', 'name'],
  },
  {
    id: 'study-spaces-theme',
    categoryId: 'profile_personalization',
    titleKey: 'help.guide.study-spaces-theme.title',
    summaryKey: 'tour.step.gamification.description',
    contentKey: 'help.guide.study-spaces-theme.content',
    relatedRoute: ROUTES.gamificationRewards,
    relatedTourStepId: 'gamification',
    keywords: ['theme', 'rewards', 'cosmetics', 'banner'],
  },

  // 10. Notifications & Reminders
  {
    id: 'setting-up-reminders',
    categoryId: 'notifications_reminders',
    titleKey: 'help.guide.setting-up-reminders.title',
    summaryKey: 'tour.step.notifications.description',
    contentKey: 'help.guide.setting-up-reminders.content',
    relatedRoute: ROUTES.notifications,
    relatedTourStepId: 'notifications',
    keywords: ['notifications', 'reminders', 'alerts', 'quiet hours', 'sound'],
  },
  {
    id: 'daily-weekly-digest',
    categoryId: 'notifications_reminders',
    titleKey: 'help.guide.daily-weekly-digest.title',
    summaryKey: 'tour.step.notifications.description',
    contentKey: 'help.guide.daily-weekly-digest.content',
    relatedRoute: ROUTES.settingsNotifications,
    relatedTourStepId: 'notifications',
    keywords: ['digest', 'summary', 'daily digest', 'weekly recap'],
  },

  // 11. Language & Accessibility
  {
    id: 'language-switching-guide',
    categoryId: 'language_accessibility',
    titleKey: 'help.guide.language-switching-guide.title',
    summaryKey: 'tour.step.settings.description',
    contentKey: 'help.guide.language-switching-guide.content',
    relatedRoute: ROUTES.settings,
    relatedTourStepId: 'settings',
    keywords: ['language', 'hindi', 'hinglish', 'english', 'bhasha'],
  },
  {
    id: 'dark-light-mode',
    categoryId: 'language_accessibility',
    titleKey: 'help.guide.dark-light-mode.title',
    summaryKey: 'tour.step.settings.description',
    contentKey: 'help.guide.dark-light-mode.content',
    relatedRoute: ROUTES.settings,
    relatedTourStepId: 'settings',
    keywords: ['dark mode', 'light mode', 'contrast', 'theme'],
  },

  // 12. Troubleshooting
  {
    id: 'offline-and-storage',
    categoryId: 'troubleshooting',
    titleKey: 'help.guide.offline-and-storage.title',
    summaryKey: 'tour.step.settings.description',
    contentKey: 'help.guide.offline-and-storage.content',
    relatedRoute: ROUTES.settings,
    relatedTourStepId: 'settings',
    keywords: ['offline', 'storage', 'data', 'backup', 'reset', 'clear'],
  },
];
