export const enPlanner = {
  'nav.planner': 'Study Planner',
  'routeMeta.planner.description':
    'Generate balanced study schedules, optimize your timetable, and recover missed sessions.',

  // Page Header & Overview
  'planner.page.heading': 'Intelligent Study Planner',
  'planner.page.subtitle':
    'Deterministic, explainable schedule generation and missed-session recovery tailored to your goals.',
  'planner.page.greeting': 'Ready to plan your study routine, {name}?',
  'planner.page.greetingDefault': 'Ready to plan your study routine?',
  'planner.page.viewTimetable': 'View Timetable',
  'planner.page.generateCta': 'Generate My Study Plan',
  'planner.page.optimizeCta': 'Optimize Existing Timetable',
  'planner.page.recoverCta': 'Recover Missed Sessions',
  'planner.page.previewCta': 'Preview Proposed Changes',

  // Overview Metrics
  'planner.overview.planningPeriod': 'Current Planning Period',
  'planner.overview.availableTime': 'Available Study Time',
  'planner.overview.availableTimeSub': 'Conflict-free windows in period',
  'planner.overview.plannedTime': 'Planned Study Time',
  'planner.overview.plannedTimeSub': 'Scheduled across {sessions} sessions',
  'planner.overview.unallocatedTime': 'Unallocated Target Time',
  'planner.overview.unallocatedTimeSub': 'Remaining toward period goal',
  'planner.overview.subjectsIncluded': 'Subjects Included',
  'planner.overview.subjectsIncludedSub': '{active} active subjects',
  'planner.overview.targetsLabel': 'Daily: {daily} · Weekly: {weekly}',
  'planner.overview.warningsBadge': '{count} scheduling note(s)',

  // Tabs
  'planner.tabs.generate': 'Generate Study Plan',
  'planner.tabs.optimize': 'Optimize Timetable',
  'planner.tabs.recovery': 'Missed Session Recovery',
  'planner.tabs.settings': 'Planner Settings',

  // Empty States
  'planner.empty.noSubjectsTitle': 'Add subjects to start planning',
  'planner.empty.noSubjectsDesc':
    'Your study planner allocates time across your active subjects and topics. Add your subjects first or complete onboarding.',
  'planner.empty.goToSubjects': 'Manage Subjects',
  'planner.empty.goToOnboarding': 'Complete Academic Setup',

  // Plan Generation Form
  'planner.generate.configTitle': 'Plan Generation Setup',
  'planner.generate.configSubtitle':
    'Prepopulated from your academic profile and preferences. Adjust any setting before generating your preview.',
  'planner.generate.horizonLabel': 'Planning Horizon',
  'planner.generate.horizon.today': 'Today',
  'planner.generate.horizon.tomorrow': 'Tomorrow',
  'planner.generate.horizon.next_7_days': 'Next 7 Days',
  'planner.generate.horizon.custom': 'Custom Date Range',
  'planner.generate.startDate': 'Start Date',
  'planner.generate.endDate': 'End Date',
  'planner.generate.dailyTargetLabel': 'Daily Study Target (minutes)',
  'planner.generate.sessionDurationLabel': 'Preferred Session Duration (minutes)',
  'planner.generate.breakDurationLabel': 'Break Between Sessions (minutes)',
  'planner.generate.maxSubjectsPerDayLabel': 'Max Subjects Per Day',
  'planner.generate.revisionFrequencyLabel': 'Revision Frequency',
  'planner.generate.revisionFrequency.low': 'Light (Every 5th session)',
  'planner.generate.revisionFrequency.balanced': 'Balanced (Every 3rd session)',
  'planner.generate.revisionFrequency.high': 'Intensive (Every 2nd session)',
  'planner.generate.preferredPeriodsLabel': 'Preferred Study Periods',
  'planner.generate.subjectsToIncludeLabel': 'Subjects to Include',
  'planner.generate.selectAllSubjects': 'Select All',
  'planner.generate.includeRevisionLabel': 'Include periodic revision sessions',
  'planner.generate.includeNeedsRevisionLabel':
    'Prioritize topics marked "Needs Revision"',
  'planner.generate.replaceGeneratedLabel':
    'Replace previously generated sessions in this period',
  'planner.generate.protectManualLabel':
    'Always protect manually created sessions',
  'planner.generate.generateButton': 'Generate Proposed Plan Preview',
  'planner.generate.regenerateButton': 'Regenerate Preview',

  // Priority Breakdown Section
  'planner.priority.title': 'Subject Priority & Scoring Breakdown',
  'planner.priority.subtitle':
    'Deterministic priority scores calculated from exam importance, priority level, syllabus status, revision need, and target deficit.',
  'planner.priority.scoreBadge': 'Score: {score}',
  'planner.priority.primaryExamBadge': 'Primary Exam',
  'planner.priority.secondaryExamBadge': 'Target Exam',
  'planner.priority.incompleteTopics': '{count} incomplete topics',
  'planner.priority.needsRevisionTopics': '{count} need revision',
  'planner.priority.targetVsPlanned': 'Planned: {planned} / Target: {target}',

  // Proposed Schedule Preview
  'planner.preview.badge': 'Preview Mode — Not Saved Yet',
  'planner.preview.title': 'Proposed Study Plan Preview',
  'planner.preview.subtitle':
    'Review the proposed sessions, inspect why each block was scheduled, edit times or lock sessions, and confirm to save to your timetable.',
  'planner.preview.acceptButton': 'Accept & Save to Timetable',
  'planner.preview.rejectButton': 'Discard Preview',
  'planner.preview.regenerateButton': 'Regenerate Plan',
  'planner.preview.comparisonTitle': 'Existing vs. Proposed Schedule Comparison',
  'planner.preview.keptSessions': 'Protected Existing Sessions',
  'planner.preview.replacedSessions': 'Generated Sessions to Replace',
  'planner.preview.newProposedSessions': 'New Proposed Sessions',
  'planner.preview.totalAfterSave': 'Total Planned After Save',
  'planner.preview.subjectAllocationTitle': 'Subject & Topic Allocation Summary',
  'planner.preview.dailyScheduleTitle': 'Proposed Daily Schedule',
  'planner.preview.breakIndicator': '{min}m recovery break after session',
  'planner.preview.preferredSlotBadge': 'Preferred Window',
  'planner.preview.lockedBadge': 'Locked',
  'planner.preview.lockAction': 'Lock Session',
  'planner.preview.unlockAction': 'Unlock Session',
  'planner.preview.removeAction': 'Remove',
  'planner.preview.excludeSubjectAction': 'Exclude {subject}',
  'planner.preview.editTimeLabel': 'Adjust Time',
  'planner.preview.noProposedSessions':
    'No new study sessions could be placed in this period. Try expanding your date range or adjusting available study days.',
  'planner.preview.savedToast':
    'Study plan saved to your timetable! Your manual and completed sessions were preserved.',
  'planner.preview.discardedToast': 'Proposed study plan preview discarded.',

  // Optimize Existing Timetable (Part D)
  'planner.optimize.title': 'Smart Schedule Optimization',
  'planner.optimize.subtitle':
    'Analyze your current timetable for conflicts, long uninterrupted blocks, neglected high-priority subjects, and missed revision opportunities.',
  'planner.optimize.runButton': 'Analyze & Optimize Schedule',
  'planner.optimize.safeguardsNote':
    'Safeguards active: Completed sessions, locked sessions, and manual sessions are preserved by default.',
  'planner.optimize.issuesTitle': 'Detected Schedule Insights ({count})',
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
    'Reschedule overdue study sessions into conflict-free windows while preserving your historical timetable records.',
  'planner.recovery.metric.overdueCount': 'Overdue Sessions',
  'planner.recovery.metric.outstandingTime': 'Outstanding Planned Time',
  'planner.recovery.metric.highPriority': 'High-Priority Overdue',
  'planner.recovery.metric.completionRate': 'Recovery Completion Rate',
  'planner.recovery.metric.completionRateSub':
    '{completed} of {total} recovered sessions completed',
  'planner.recovery.bulkRecoverButton': 'Preview Bulk Recovery for All ({count})',
  'planner.recovery.emptyTitle': 'No overdue sessions right now',
  'planner.recovery.emptyDesc':
    'All past scheduled sessions have been completed, intentionally skipped, or already recovered.',
  'planner.recovery.daysOverdue': '{days}d overdue',
  'planner.recovery.originalSlot': 'Originally {date} · {start}–{end}',
  'planner.recovery.alreadyRecoveredBadge': 'Recovery Scheduled',
  'planner.recovery.dismissedBadge': 'Dismissed',
  'planner.recovery.strategy.next_available': 'Next Available Slot',
  'planner.recovery.strategy.preferred_period': 'Preferred Study Period',
  'planner.recovery.strategy.tomorrow': "Add to Tomorrow's Plan",
  'planner.recovery.strategy.next_week': 'Add to Next Weekly Plan',
  'planner.recovery.strategy.selected_date': 'Move to Selected Date',
  'planner.recovery.strategy.split_sessions': 'Split into 2 Smaller Sessions',
  'planner.recovery.skipIntentionally': 'Skip Intentionally',
  'planner.recovery.dismissSuggestion': 'Dismiss Suggestion',
  'planner.recovery.previewModalTitle': 'Confirm Missed Session Recovery Preview',
  'planner.recovery.previewModalDesc':
    'Review the conflict-free recovery slot(s) below. Your original past session record will be preserved and linked to this recovery session.',
  'planner.recovery.confirmRecoveryButton': 'Confirm & Schedule Recovery',
  'planner.recovery.noSlotFoundToast':
    'Could not find a conflict-free slot for that strategy. Try another recovery option or date.',
  'planner.recovery.confirmedToast':
    'Recovery session(s) scheduled in your timetable!',
  'planner.recovery.skippedToast': 'Session marked as intentionally skipped.',
  'planner.recovery.dismissedToast': 'Recovery suggestion dismissed.',

  // Planner Settings (Part G)
  'planner.settings.title': 'Planner Preferences & Personalization',
  'planner.settings.subtitle':
    'Customize your default scheduling rules. Changing these settings will not alter your existing timetable until you explicitly generate or optimize a plan.',
  'planner.settings.minGapLabel': 'Minimum Gap Between Commitments (minutes)',
  'planner.settings.maxConsecutiveLabel':
    'Maximum Consecutive Study Time (minutes)',
  'planner.settings.autoRefreshLabel':
    'Default to replacing previous generated sessions in preview',
  'planner.settings.protectManualLabel':
    'Always protect manually created sessions during generation & optimization',
  'planner.settings.saveButton': 'Save Planner Preferences',
  'planner.settings.savedToast': 'Planner preferences saved.',

  // Dashboard & Subject Workspace Integration (Part F)
  'planner.dashboard.cardTitle': 'Intelligent Study Planner & Recovery',
  'planner.dashboard.cardSubtitle':
    "Today's recommended study focus, unallocated time, and overdue session recovery.",
  'planner.dashboard.nextRecommended': 'Next Recommended Session',
  'planner.dashboard.noUpcomingRecommended':
    'No upcoming session scheduled for today yet.',
  'planner.dashboard.unallocatedToday': 'Unallocated Target Today',
  'planner.dashboard.overdueAttention': '{count} overdue session(s) need attention',
  'planner.dashboard.noOverdue': '0 overdue sessions',
  'planner.dashboard.openPlannerCta': 'Open Study Planner',
  'planner.dashboard.generateQuickCta': 'Generate Study Plan',
  'planner.dashboard.recoverQuickCta': 'Recover Overdue ({count})',

  'planner.workspace.cardTitle': 'Study Planner Recommendations',
  'planner.workspace.cardSubtitle':
    'Topic allocation, target pace status, and generated sessions for this subject.',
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
  'planner.source.generated': 'Auto-Planned',
  'planner.source.optimized': 'Optimized',
  'planner.source.recovered': 'Recovered',
} as const;
