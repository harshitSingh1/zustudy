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
    titleKey: 'tour.step.welcome.title',
    summaryKey: 'tour.step.welcome.description',
    contentKey: 'contextHelp.dashboard.content',
    relatedRoute: ROUTES.dashboard,
    relatedTourStepId: 'welcome',
    keywords: ['start', 'setup', 'onboarding', 'new', 'shuru'],
  },
  {
    id: 'navigation-walkthrough',
    categoryId: 'getting_started',
    titleKey: 'tour.banner.title',
    summaryKey: 'tour.banner.description',
    contentKey: 'contextHelp.dashboard.content',
    relatedRoute: ROUTES.tour,
    relatedTourStepId: 'welcome',
    keywords: ['navigation', 'sidebar', 'menu', 'tour', 'explore'],
  },

  // 2. Study Planning
  {
    id: 'daily-planner-usage',
    categoryId: 'study_planning',
    titleKey: 'contextHelp.planner.title',
    summaryKey: 'tour.step.planner.description',
    contentKey: 'contextHelp.planner.content',
    relatedRoute: ROUTES.planner,
    relatedTourStepId: 'planner',
    keywords: ['planner', 'daily', 'adherence', 'plan', 'checklist'],
  },
  {
    id: 'managing-subjects',
    categoryId: 'study_planning',
    titleKey: 'tour.step.profile.title',
    summaryKey: 'tour.step.profile.description',
    contentKey: 'contextHelp.dashboard.content',
    relatedRoute: ROUTES.subjects,
    relatedTourStepId: 'profile',
    keywords: ['subjects', 'syllabus', 'topics', 'subtopics', 'vishay'],
  },

  // 3. Timetable & Scheduling
  {
    id: 'building-timetable',
    categoryId: 'timetable_scheduling',
    titleKey: 'contextHelp.timetable.title',
    summaryKey: 'tour.step.timetable.description',
    contentKey: 'contextHelp.timetable.content',
    relatedRoute: ROUTES.timetable,
    relatedTourStepId: 'timetable',
    keywords: ['timetable', 'slots', 'calendar', 'recurring', 'schedule'],
  },
  {
    id: 'protecting-rest-days',
    categoryId: 'timetable_scheduling',
    titleKey: 'tour.step.timetable.title',
    summaryKey: 'tour.step.timetable.description',
    contentKey: 'contextHelp.timetable.content',
    relatedRoute: ROUTES.timetable,
    relatedTourStepId: 'timetable',
    keywords: ['rest', 'burnout', 'break', 'sunday', 'chhutti'],
  },

  // 4. Focus & Productivity
  {
    id: 'pomodoro-focus-mode',
    categoryId: 'focus_productivity',
    titleKey: 'contextHelp.focus.title',
    summaryKey: 'tour.step.focus.description',
    contentKey: 'contextHelp.focus.content',
    relatedRoute: ROUTES.focus,
    relatedTourStepId: 'focus',
    keywords: ['focus', 'pomodoro', 'timer', 'dhyan', 'productivity'],
  },
  {
    id: 'soundscapes-ambient',
    categoryId: 'focus_productivity',
    titleKey: 'tour.step.focus.title',
    summaryKey: 'tour.step.focus.description',
    contentKey: 'contextHelp.focus.content',
    relatedRoute: ROUTES.focus,
    relatedTourStepId: 'focus',
    keywords: ['ambient', 'sounds', 'rain', 'whitenoise', 'audio'],
  },

  // 5. Practice & Quizzes
  {
    id: 'custom-practice-tests',
    categoryId: 'practice_quizzes',
    titleKey: 'contextHelp.practice.title',
    summaryKey: 'tour.step.practice.description',
    contentKey: 'contextHelp.practice.content',
    relatedRoute: ROUTES.practice,
    relatedTourStepId: 'practice',
    keywords: ['quiz', 'test', 'exam', 'practice', 'arena', 'abhyas'],
  },
  {
    id: 'topic-difficulty-filtering',
    categoryId: 'practice_quizzes',
    titleKey: 'tour.step.practice.title',
    summaryKey: 'tour.step.practice.description',
    contentKey: 'contextHelp.practice.content',
    relatedRoute: ROUTES.practice,
    relatedTourStepId: 'practice',
    keywords: ['filtering', 'difficulty', 'topic', 'hard', 'medium', 'easy'],
  },

  // 6. Revision & Mistakes
  {
    id: 'mistake-notebook-srs',
    categoryId: 'revision_mistakes',
    titleKey: 'contextHelp.revision.title',
    summaryKey: 'tour.step.revision.description',
    contentKey: 'contextHelp.revision.content',
    relatedRoute: ROUTES.revision,
    relatedTourStepId: 'revision',
    keywords: ['revision', 'mistakes', 'notebook', 'srs', 'spaced repetition', 'dohraai'],
  },
  {
    id: 'spaced-intervals-mastery',
    categoryId: 'revision_mistakes',
    titleKey: 'tour.step.revision.title',
    summaryKey: 'tour.step.revision.description',
    contentKey: 'contextHelp.revision.content',
    relatedRoute: ROUTES.revisionDue,
    relatedTourStepId: 'revision',
    keywords: ['spaced', 'intervals', 'mastery', 'due', 'overdue'],
  },

  // 7. Goals & Consistency
  {
    id: 'streaks-and-habits',
    categoryId: 'goals_consistency',
    titleKey: 'contextHelp.goals.title',
    summaryKey: 'tour.step.goals.description',
    contentKey: 'contextHelp.goals.content',
    relatedRoute: ROUTES.goals,
    relatedTourStepId: 'goals',
    keywords: ['streak', 'goals', 'consistency', 'habits', 'daily'],
  },
  {
    id: 'comeback-mode-guide',
    categoryId: 'goals_consistency',
    titleKey: 'tour.step.goals.title',
    summaryKey: 'tour.step.goals.description',
    contentKey: 'contextHelp.goals.content',
    relatedRoute: ROUTES.consistency,
    relatedTourStepId: 'goals',
    keywords: ['comeback', 'recover', 'missed', 'stress-free', 'wapas'],
  },

  // 8. XP & Gamification
  {
    id: 'honest-xp-system',
    categoryId: 'xp_gamification',
    titleKey: 'contextHelp.gamification.title',
    summaryKey: 'tour.step.gamification.description',
    contentKey: 'contextHelp.gamification.content',
    relatedRoute: ROUTES.gamification,
    relatedTourStepId: 'gamification',
    keywords: ['xp', 'levels', 'ranks', 'points', 'rewards', 'gamification'],
  },
  {
    id: 'unlocking-badges-spaces',
    categoryId: 'xp_gamification',
    titleKey: 'tour.step.gamification.title',
    summaryKey: 'tour.step.gamification.description',
    contentKey: 'contextHelp.gamification.content',
    relatedRoute: ROUTES.gamificationBadges,
    relatedTourStepId: 'gamification',
    keywords: ['badges', 'spaces', 'showcase', 'cosmetics', 'milestone'],
  },

  // 9. Profile & Personalization
  {
    id: 'avatar-studio-guide',
    categoryId: 'profile_personalization',
    titleKey: 'tour.step.profile.title',
    summaryKey: 'tour.step.profile.description',
    contentKey: 'contextHelp.dashboard.content',
    relatedRoute: ROUTES.gamificationAvatar,
    relatedTourStepId: 'profile',
    keywords: ['avatar', 'profile', 'customization', 'skins', 'name'],
  },
  {
    id: 'study-spaces-theme',
    categoryId: 'profile_personalization',
    titleKey: 'tour.step.gamification.title',
    summaryKey: 'tour.step.gamification.description',
    contentKey: 'contextHelp.gamification.content',
    relatedRoute: ROUTES.gamificationEnvironments,
    relatedTourStepId: 'gamification',
    keywords: ['study space', 'environment', 'decor', 'theme'],
  },

  // 10. Notifications & Reminders
  {
    id: 'setting-up-reminders',
    categoryId: 'notifications_reminders',
    titleKey: 'contextHelp.notifications.title',
    summaryKey: 'tour.step.notifications.description',
    contentKey: 'contextHelp.notifications.content',
    relatedRoute: ROUTES.notifications,
    relatedTourStepId: 'notifications',
    keywords: ['notifications', 'reminders', 'alerts', 'quiet hours', 'sound'],
  },
  {
    id: 'daily-weekly-digest',
    categoryId: 'notifications_reminders',
    titleKey: 'tour.step.notifications.title',
    summaryKey: 'tour.step.notifications.description',
    contentKey: 'contextHelp.notifications.content',
    relatedRoute: ROUTES.settingsNotifications,
    relatedTourStepId: 'notifications',
    keywords: ['digest', 'summary', 'daily digest', 'weekly recap'],
  },

  // 11. Language & Accessibility
  {
    id: 'language-switching-guide',
    categoryId: 'language_accessibility',
    titleKey: 'tour.step.settings.title',
    summaryKey: 'tour.step.settings.description',
    contentKey: 'contextHelp.dashboard.content',
    relatedRoute: ROUTES.settings,
    relatedTourStepId: 'settings',
    keywords: ['language', 'hindi', 'hinglish', 'english', 'bhasha'],
  },
  {
    id: 'dark-light-mode',
    categoryId: 'language_accessibility',
    titleKey: 'tour.step.settings.title',
    summaryKey: 'tour.step.settings.description',
    contentKey: 'contextHelp.dashboard.content',
    relatedRoute: ROUTES.settings,
    relatedTourStepId: 'settings',
    keywords: ['dark mode', 'light mode', 'contrast', 'theme'],
  },

  // 12. Troubleshooting
  {
    id: 'offline-and-storage',
    categoryId: 'troubleshooting',
    titleKey: 'tour.step.settings.title',
    summaryKey: 'tour.step.settings.description',
    contentKey: 'contextHelp.dashboard.content',
    relatedRoute: ROUTES.settings,
    relatedTourStepId: 'settings',
    keywords: ['offline', 'storage', 'data', 'backup', 'reset', 'clear'],
  },
];
