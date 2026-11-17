export const enPlanner = {
  'nav.planner': 'Study Planner',
  'routeMeta.planner.description':
    'Generate balanced study schedules, optimize your timetable, and recover missed sessions.',

  // Page Header & Overview
  'planner.page.heading': 'Study Planner',
  'planner.page.subtitle': 'Your study week, sorted.',
  'planner.page.greeting': 'Ready to plan your study routine, {name}?',
  'planner.page.greetingDefault': 'Ready to plan your study routine?',
  'planner.page.viewTimetable': 'View My Progress',
  'planner.page.generateCta': 'Create My Study Plan',
  'planner.page.refreshCta': 'Refresh My Plan',
  'planner.page.optimizeCta': 'Optimize Existing Progress Plan',
  'planner.page.recoverCta': 'Recover Missed Sessions',
  'planner.page.previewCta': 'Review Plan Preview',

  // Weekly Plan Section (B)
  'planner.weekly.title': 'Your weekly plan',
  'planner.weekly.emptyTitle': 'Your week is waiting!',
  'planner.weekly.emptyDesc': 'Create a study plan that fits your routine.',
  'planner.weekly.noDaySessionsTitle': 'No sessions scheduled for this day',
  'planner.weekly.noDaySessionsDesc': 'Enjoy a lighter day or refresh your plan to add study blocks.',
  'planner.weekly.sessionsCount': '{count} session(s)',
  'planner.weekly.CustomizeSetup': 'Customize Plan',
  'planner.weekly.hideSetup': 'Hide Setup',
  'planner.weekly.moreTools': 'More Planner Tools',

  // Missed Session Banner
  'planner.missedBanner.message': 'You missed {count} study sessions. Reschedule them?',
  'planner.missedBanner.action': 'Reschedule',

  // Overview Metrics
  'planner.overview.planningPeriod': 'Planning Period',
  'planner.overview.availableTime': 'Available Study Time',
  'planner.overview.availableTimeSub': 'Open study time in period',
  'planner.overview.plannedTime': 'Planned Study Time',
  'planner.overview.plannedTimeSub': 'Scheduled across {sessions} sessions',
  'planner.overview.unallocatedTime': 'Remaining Goal Time',
  'planner.overview.unallocatedTimeSub': 'Remaining toward period goal',
  'planner.overview.subjectsIncluded': 'Subjects Included',
  'planner.overview.subjectsIncludedSub': '{active} active subjects',
  'planner.overview.targetsLabel': 'Daily: {daily} · Weekly: {weekly}',
  'planner.overview.warningsBadge': '{count} note(s)',

  // Tabs
  'planner.tabs.generate': 'Weekly Plan',
  'planner.tabs.optimize': 'Balance Schedule',
  'planner.tabs.recovery': 'Missed Sessions',
  'planner.tabs.settings': 'Preferences',

  // Empty States
  'planner.empty.noSubjectsTitle': 'Add subjects to start planning',
  'planner.empty.noSubjectsDesc':
    'Your study planner allocates time across your active subjects and topics. Add your subjects first or complete onboarding.',
  'planner.empty.goToSubjects': 'Manage Subjects',
  'planner.empty.goToOnboarding': 'Complete Academic Setup',

  // Plan Generation Form (C)
  'planner.generate.configTitle': 'Create Your Study Plan',
  'planner.generate.configSubtitle':
    'Pick your duration and subjects. Your study routine uses your saved profile defaults automatically.',
  'planner.generate.horizonLabel': 'Plan duration',
  'planner.generate.horizon.today': 'Today',
  'planner.generate.horizon.tomorrow': 'Tomorrow',
  'planner.generate.horizon.next_7_days': 'Next 7 days',
  'planner.generate.horizon.custom': 'Custom dates',
  'planner.generate.startDate': 'Start Date',
  'planner.generate.endDate': 'End Date',
  'planner.generate.customizeRoutine': 'Customize routine',
  'planner.generate.dailyTargetLabel': 'Daily study goal (minutes)',
  'planner.generate.sessionDurationLabel': 'Preferred session length (minutes)',
  'planner.generate.breakDurationLabel': 'Break between sessions (minutes)',
  'planner.generate.maxSubjectsPerDayLabel': 'Max subjects per day',
  'planner.generate.revisionFrequencyLabel': 'Revision frequency',
  'planner.generate.revisionFrequency.low': 'Light (Every 5th session)',
  'planner.generate.revisionFrequency.balanced': 'Balanced (Every 3rd session)',
  'planner.generate.revisionFrequency.high': 'Intensive (Every 2nd session)',
  'planner.generate.preferredPeriodsLabel': 'Preferred study times',
  'planner.generate.subjectsToIncludeLabel': 'Subjects to cover',
  'planner.generate.selectAllSubjects': 'Select All',
  'planner.generate.includeRevisionLabel': 'Include periodic revision sessions',
  'planner.generate.includeNeedsRevisionLabel':
    'Prioritize topics marked "Needs Revision"',
  'planner.generate.replaceGeneratedLabel':
    'Replace previous auto-planned sessions in this period',
  'planner.generate.protectManualLabel':
    'Always protect manually created sessions',
  'planner.generate.generateButton': 'Generate My Plan',
  'planner.generate.regenerateButton': 'Regenerate Plan',

  // Priority Breakdown Section
  'planner.priority.title': 'Subject Focus',
  'planner.priority.subtitle':
    'Balanced across your exams, syllabus topics, and revision needs.',
  'planner.priority.scoreBadge': 'Score: {score}',
  'planner.priority.primaryExamBadge': 'Primary Exam',
  'planner.priority.secondaryExamBadge': 'Target Exam',
  'planner.priority.incompleteTopics': '{count} topics to cover',
  'planner.priority.needsRevisionTopics': '{count} for revision',
  'planner.priority.targetVsPlanned': '{planned} / {target}',

  // Proposed Schedule Preview (D)
  'planner.preview.badge': 'Plan Preview',
  'planner.preview.title': 'Your study plan is ready!',
  'planner.preview.subtitle':
    'Review your daily sessions below and add them to your timetable when ready.',
  'planner.preview.acceptButton': 'Add to My Progress',
  'planner.preview.rejectButton': 'Discard Preview',
  'planner.preview.regenerateButton': 'Refresh Preview',
  'planner.preview.comparisonTitle': 'Plan Summary',
  'planner.preview.keptSessions': 'Protected Manual Sessions',
  'planner.preview.replacedSessions': 'Auto-Planned Sessions to Replace',
  'planner.preview.newProposedSessions': 'Planned Sessions',
  'planner.preview.totalStudyTime': 'Total Study Time',
  'planner.preview.subjectsCovered': 'Subjects Covered',
  'planner.preview.totalAfterSave': 'Total Planned After Save',
  'planner.preview.subjectAllocationTitle': 'Subject Distribution',
  'planner.preview.dailyScheduleTitle': 'Daily Schedule Preview',
  'planner.preview.whyScheduled': 'Why is this session scheduled?',
  'planner.preview.breakIndicator': '{min}m break after session',
  'planner.preview.preferredSlotBadge': 'Preferred Time',
  'planner.preview.lockedBadge': 'Locked',
  'planner.preview.lockAction': 'Lock Session',
  'planner.preview.unlockAction': 'Unlock Session',
  'planner.preview.removeAction': 'Remove',
  'planner.preview.excludeSubjectAction': 'Exclude {subject}',
  'planner.preview.editTimeLabel': 'Edit Time',
  'planner.preview.noProposedSessions':
    'No new study sessions could be placed in this period. Try expanding your date range or adjusting available study days.',
  'planner.preview.savedToast':
    'Your sessions have been added to your timetable.',
  'planner.preview.savedTitle': 'Your study plan is ready!',
  'planner.preview.savedSubtitle': 'Your sessions have been added to your timetable.',
  'planner.preview.replaceConfirmNotice':
    'Saving will replace {count} previously auto-planned session(s) in this period. Your manual and completed sessions stay untouched.',
  'planner.preview.discardedToast': 'Proposed study plan preview discarded.',

  // Optimize Existing Timetable (Part D)
  'planner.optimize.title': 'Smart Schedule Optimization',
  'planner.optimize.subtitle':
    'Check your timetable for overlaps, long study blocks, and neglected subjects.',
  'planner.optimize.runButton': 'Analyze & Balance Schedule',
  'planner.optimize.safeguardsNote':
    'Safeguards active: Completed sessions, locked sessions, and manual sessions are preserved by default.',
  'planner.optimize.issuesTitle': 'Schedule Suggestions ({count})',
  'planner.optimize.noIssuesTitle': 'Your schedule looks well-balanced!',
  'planner.optimize.noIssuesDesc':
    'No conflicts or major imbalances were detected in the current planning window.',
  'planner.optimize.changesTitle': 'Proposed Schedule Improvements ({count})',
  'planner.optimize.beforeLabel': 'Before',
  'planner.optimize.afterLabel': 'Proposed After',
  'planner.optimize.acceptSelectedButton': 'Apply Selected Improvements ({count})',
  'planner.optimize.discardButton': 'Discard Optimization Preview',
  'planner.optimize.preservedSummary':
    'Protected: {manual} manual · {completed} completed · {locked} locked',
  'planner.optimize.appliedToast':
    'Selected schedule optimizations applied to your timetable.',

  // Missed Session Recovery (Part E)
  'planner.recovery.bannerMessage':
    "Plans change. Let's find a better time for these sessions.",
  'planner.recovery.title': 'Missed Session Recovery',
  'planner.recovery.subtitle':
    'Reschedule overdue study sessions into open time slots while keeping your history intact.',
  'planner.recovery.metric.overdueCount': 'Missed Sessions',
  'planner.recovery.metric.outstandingTime': 'Time to Reschedule',
  'planner.recovery.metric.highPriority': 'High-Priority Missed',
  'planner.recovery.metric.completionRate': 'Recovery Completion',
  'planner.recovery.metric.completionRateSub':
    '{completed} of {total} recovered sessions completed',
  'planner.recovery.bulkRecoverButton': 'Reschedule All Missed ({count})',
  'planner.recovery.emptyTitle': 'No missed sessions right now',
  'planner.recovery.emptyDesc':
    'All past scheduled sessions have been completed, skipped, or already rescheduled.',
  'planner.recovery.daysOverdue': '{days}d ago',
  'planner.recovery.originalSlot': 'Originally {date} · {start}–{end}',
  'planner.recovery.alreadyRecoveredBadge': 'Rescheduled',
  'planner.recovery.dismissedBadge': 'Dismissed',
  'planner.recovery.strategy.next_available': 'Next Available Slot',
  'planner.recovery.strategy.preferred_period': 'Preferred Study Time',
  'planner.recovery.strategy.tomorrow': "Add to Tomorrow's Plan",
  'planner.recovery.strategy.next_week': 'Add to Next Weekly Plan',
  'planner.recovery.strategy.selected_date': 'Move to Selected Date',
  'planner.recovery.strategy.split_sessions': 'Split into 2 Smaller Sessions',
  'planner.recovery.skipIntentionally': 'Skip Session',
  'planner.recovery.dismissSuggestion': 'Dismiss',
  'planner.recovery.previewModalTitle': 'Confirm Rescheduled Sessions',
  'planner.recovery.previewModalDesc':
    'Review the open recovery slot(s) below. Your original session history stays preserved.',
  'planner.recovery.confirmRecoveryButton': 'Confirm & Reschedule',
  'planner.recovery.noSlotFoundToast':
    'Could not find an open slot for that option. Try another recovery option or date.',
  'planner.recovery.confirmedToast':
    'Rescheduled session(s) added to your timetable!',
  'planner.recovery.skippedToast': 'Session marked as skipped.',
  'planner.recovery.dismissedToast': 'Suggestion dismissed.',

  // Planner Settings (Part G)
  'planner.settings.title': 'Routine & Planner Defaults',
  'planner.settings.subtitle':
    'Customize your default study routine. Changing these settings will not alter your saved timetable until you create or refresh a plan.',
  'planner.settings.minGapLabel': 'Minimum gap between commitments (minutes)',
  'planner.settings.maxConsecutiveLabel':
    'Maximum back-to-back study time (minutes)',
  'planner.settings.autoRefreshLabel':
    'Default to replacing previous auto-planned sessions when refreshing',
  'planner.settings.protectManualLabel':
    'Always protect manually created sessions',
  'planner.settings.saveButton': 'Save Routine Defaults',
  'planner.settings.savedToast': 'Planner defaults saved.',

  // Dashboard & Subject Workspace Integration (Part F)
  'planner.dashboard.cardTitle': 'Study Planner & Routine',
  'planner.dashboard.cardSubtitle':
    "Today's recommended study focus and quick weekly planning.",
  'planner.dashboard.nextRecommended': 'Next Recommended Session',
  'planner.dashboard.noUpcomingRecommended':
    'No upcoming session scheduled for today yet.',
  'planner.dashboard.unallocatedToday': 'Remaining Goal Today',
  'planner.dashboard.overdueAttention': '{count} missed session(s) to reschedule',
  'planner.dashboard.noOverdue': '0 missed sessions',
  'planner.dashboard.openPlannerCta': 'Open Study Planner',
  'planner.dashboard.generateQuickCta': 'Create Study Plan',
  'planner.dashboard.recoverQuickCta': 'Reschedule ({count})',

  'planner.workspace.cardTitle': 'Study Planner Recommendations',
  'planner.workspace.cardSubtitle':
    'Next recommended topic, study pace, and planned sessions for this subject.',
  'planner.workspace.nextTopicLabel': 'Recommended Next Topic',
  'planner.workspace.generalStudyFallback': 'General Subject Study & Practice',
  'planner.workspace.suggestedDurationLabel': 'Suggested Session Duration',
  'planner.workspace.targetStatusLabel': 'Target Pace Status',
  'planner.workspace.behindDailyBadge': '{min}m behind daily target',
  'planner.workspace.behindWeeklyBadge': '{min}m behind weekly target',
  'planner.workspace.onTrackBadge': 'On track with target',
  'planner.workspace.revisionNeededLabel': 'Topics Needing Revision ({count})',
  'planner.workspace.includeInPlanToggle': 'Include in Next Generated Plan',
  'planner.workspace.includedBadge': 'Included in Planner',
  'planner.workspace.excludedBadge': 'Excluded from Planner',
  'planner.workspace.planSubjectCta': 'Plan in Study Planner',

  // Generation Source Badges
  'planner.source.manual': 'Manual',
  'planner.source.generated': 'Planned',
  'planner.source.optimized': 'Balanced',
  'planner.source.recovered': 'Rescheduled',
} as const;
