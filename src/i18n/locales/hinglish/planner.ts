import type { enPlanner } from '@/i18n/locales/en/planner';

export const hinglishPlanner: Record<keyof typeof enPlanner, string> = {
  'nav.planner': 'Study Planner',
  'routeMeta.planner.description':
    'Balanced study schedule banayein, timetable optimize karein aur missed sessions recover karein.',

  // Page Header & Overview
  'planner.page.heading': 'Study Planner',
  'planner.page.subtitle': 'Aapka study week, bilkul sorted.',
  'planner.page.greeting': 'Apna study routine plan karne ke liye taiyar hain, {name}?',
  'planner.page.greetingDefault': 'Apna study routine plan karne ke liye taiyar hain?',
  'planner.page.viewTimetable': 'Mera Timetable Dekhein',
  'planner.page.generateCta': 'Mera Study Plan Banayein',
  'planner.page.refreshCta': 'Mera Plan Refresh Karein',
  'planner.page.optimizeCta': 'Timetable Optimize Karein',
  'planner.page.recoverCta': 'Missed Sessions Reschedule Karein',
  'planner.page.previewCta': 'Plan Preview Dekhein',

  // Weekly Plan Section (B)
  'planner.weekly.title': 'Aapka weekly plan',
  'planner.weekly.emptyTitle': 'Aapka week intezaar kar raha hai!',
  'planner.weekly.emptyDesc': 'Apne routine ke hisaab se ek smart study plan banayein.',
  'planner.weekly.noDaySessionsTitle': 'Is din ke liye koi session scheduled nahi hai',
  'planner.weekly.noDaySessionsDesc': 'Light day enjoy karein ya study blocks jodne ke liye plan refresh karein.',
  'planner.weekly.sessionsCount': '{count} session(s)',
  'planner.weekly.CustomizeSetup': 'Plan Customize Karein',
  'planner.weekly.hideSetup': 'Setup Chhupayein',
  'planner.weekly.moreTools': 'Aur Planner Tools',

  // Missed Session Banner
  'planner.missedBanner.message': 'Aapke {count} study sessions miss ho gaye. Reschedule karein?',
  'planner.missedBanner.action': 'Reschedule',

  // Overview Metrics
  'planner.overview.planningPeriod': 'Planning Period',
  'planner.overview.availableTime': 'Available Study Time',
  'planner.overview.availableTimeSub': 'Is period mein open study slots',
  'planner.overview.plannedTime': 'Planned Study Time',
  'planner.overview.plannedTimeSub': '{sessions} sessions mein scheduled',
  'planner.overview.unallocatedTime': 'Remaining Goal Time',
  'planner.overview.unallocatedTimeSub': 'Period goal ke liye bacha time',
  'planner.overview.subjectsIncluded': 'Subjects Included',
  'planner.overview.subjectsIncludedSub': '{active} active subjects',
  'planner.overview.targetsLabel': 'Daily: {daily} · Weekly: {weekly}',
  'planner.overview.warningsBadge': '{count} note(s)',

  // Tabs
  'planner.tabs.generate': 'Weekly Plan',
  'planner.tabs.optimize': 'Schedule Balance',
  'planner.tabs.recovery': 'Missed Sessions',
  'planner.tabs.settings': 'Preferences',

  // Empty States
  'planner.empty.noSubjectsTitle': 'Planning shuru karne ke liye subjects jodein',
  'planner.empty.noSubjectsDesc':
    'Aapka study planner active subjects aur topics mein time allocate karta hai. Pehle subjects jodein ya onboarding poori karein.',
  'planner.empty.goToSubjects': 'Subjects Manage Karein',
  'planner.empty.goToOnboarding': 'Academic Setup Poora Karein',

  // Plan Generation Form (C)
  'planner.generate.configTitle': 'Apna Study Plan Banayein',
  'planner.generate.configSubtitle':
    'Apna duration aur subjects chunein. Study routine aapke profile defaults automatically use karta hai.',
  'planner.generate.horizonLabel': 'Plan duration',
  'planner.generate.horizon.today': 'Today (Aaj)',
  'planner.generate.horizon.tomorrow': 'Tomorrow (Kal)',
  'planner.generate.horizon.next_7_days': 'Next 7 days',
  'planner.generate.horizon.custom': 'Custom dates',
  'planner.generate.startDate': 'Start Date',
  'planner.generate.endDate': 'End Date',
  'planner.generate.customizeRoutine': 'Customize routine',
  'planner.generate.dailyTargetLabel': 'Daily study goal (minutes)',
  'planner.generate.sessionDurationLabel': 'Preferred session length (minutes)',
  'planner.generate.breakDurationLabel': 'Sessions ke beech break (minutes)',
  'planner.generate.maxSubjectsPerDayLabel': 'Roz ke max subjects',
  'planner.generate.revisionFrequencyLabel': 'Revision frequency',
  'planner.generate.revisionFrequency.low': 'Light (Har 5th session)',
  'planner.generate.revisionFrequency.balanced': 'Balanced (Har 3rd session)',
  'planner.generate.revisionFrequency.high': 'Intensive (Har 2nd session)',
  'planner.generate.preferredPeriodsLabel': 'Preferred study times',
  'planner.generate.subjectsToIncludeLabel': 'Subjects to cover',
  'planner.generate.selectAllSubjects': 'Sabhi Chunein',
  'planner.generate.includeRevisionLabel': 'Periodic revision sessions shamil karein',
  'planner.generate.includeNeedsRevisionLabel':
    '"Needs Revision" wale topics ko priority dein',
  'planner.generate.replaceGeneratedLabel':
    'Is period ke purane auto-planned sessions ko replace karein',
  'planner.generate.protectManualLabel':
    'Manually banaye sessions ko hamesha protect karein',
  'planner.generate.generateButton': 'Generate My Plan',
  'planner.generate.regenerateButton': 'Plan Dobara Banayein',

  // Priority Breakdown Section
  'planner.priority.title': 'Subject Focus',
  'planner.priority.subtitle':
    'Aapke exams, syllabus topics aur revision need ke hisaab se balanced.',
  'planner.priority.scoreBadge': 'Score: {score}',
  'planner.priority.primaryExamBadge': 'Primary Exam',
  'planner.priority.secondaryExamBadge': 'Target Exam',
  'planner.priority.incompleteTopics': '{count} baki topics',
  'planner.priority.needsRevisionTopics': '{count} ko revision chahiye',
  'planner.priority.targetVsPlanned': '{planned} / {target}',

  // Proposed Schedule Preview (D)
  'planner.preview.badge': 'Plan Preview',
  'planner.preview.title': 'Aapka study plan taiyar hai!',
  'planner.preview.subtitle':
    'Neeche apne daily sessions dekhein aur taiyar hone par timetable mein jodein.',
  'planner.preview.acceptButton': 'Add to My Timetable',
  'planner.preview.rejectButton': 'Preview Hatayein',
  'planner.preview.regenerateButton': 'Preview Refresh Karein',
  'planner.preview.comparisonTitle': 'Plan Summary',
  'planner.preview.keptSessions': 'Protected Manual Sessions',
  'planner.preview.replacedSessions': 'Replace Hone Wale Sessions',
  'planner.preview.newProposedSessions': 'Planned Sessions',
  'planner.preview.totalStudyTime': 'Total Study Time',
  'planner.preview.subjectsCovered': 'Subjects Covered',
  'planner.preview.totalAfterSave': 'Save Ke Baad Total Planned',
  'planner.preview.subjectAllocationTitle': 'Subject Distribution',
  'planner.preview.dailyScheduleTitle': 'Daily Schedule Preview',
  'planner.preview.whyScheduled': 'Yeh session kyun schedule kiya gaya hai?',
  'planner.preview.breakIndicator': 'Session ke baad {min}m break',
  'planner.preview.preferredSlotBadge': 'Preferred Time',
  'planner.preview.lockedBadge': 'Locked',
  'planner.preview.lockAction': 'Session Lock Karein',
  'planner.preview.unlockAction': 'Session Unlock Karein',
  'planner.preview.removeAction': 'Hatayein',
  'planner.preview.excludeSubjectAction': '{subject} ko hatayein',
  'planner.preview.editTimeLabel': 'Time Edit Karein',
  'planner.preview.noProposedSessions':
    'Is period mein naye sessions place nahi kiye ja sake. Date range badhakar ya available days adjust karke try karein.',
  'planner.preview.savedToast':
    'Aapke sessions aapke timetable mein jod diye gaye hain.',
  'planner.preview.savedTitle': 'Aapka study plan taiyar hai!',
  'planner.preview.savedSubtitle': 'Aapke sessions aapke timetable mein jod diye gaye hain.',
  'planner.preview.replaceConfirmNotice':
    'Save karne par is period ke {count} purane auto-planned session(s) replace ho jayenge. Aapke manual aur completed sessions safe rahenge.',
  'planner.preview.discardedToast': 'Proposed study plan preview discard kar diya gaya.',

  // Optimize Existing Timetable
  'planner.optimize.title': 'Smart Schedule Optimization',
  'planner.optimize.subtitle':
    'Apne current timetable ko overlaps, lambe study blocks aur neglected subjects ke liye check karein.',
  'planner.optimize.runButton': 'Schedule Analyze & Balance Karein',
  'planner.optimize.safeguardsNote':
    'Safeguards active: Completed, locked aur manual sessions default roop se protect kiye jate hain.',
  'planner.optimize.issuesTitle': 'Schedule Suggestions ({count})',
  'planner.optimize.noIssuesTitle': 'Aapka schedule balanced lag raha hai!',
  'planner.optimize.noIssuesDesc':
    'Current planning window mein koi conflicts ya bade imbalance nahi mile.',
  'planner.optimize.changesTitle': 'Proposed Improvements ({count})',
  'planner.optimize.beforeLabel': 'Pehle',
  'planner.optimize.afterLabel': 'Proposed Badlav',
  'planner.optimize.acceptSelectedButton': 'Selected Improvements Apply Karein ({count})',
  'planner.optimize.discardButton': 'Optimization Preview Discard Karein',
  'planner.optimize.preservedSummary':
    'Protected: {manual} manual · {completed} completed · {locked} locked',
  'planner.optimize.appliedToast':
    'Selected schedule optimizations aapke timetable par apply ho gaye.',

  // Missed Session Recovery
  'planner.recovery.bannerMessage':
    'Plans badal jate hain. Chaliye in sessions ke liye behtar time dhoondhte hain.',
  'planner.recovery.title': 'Missed Session Recovery',
  'planner.recovery.subtitle':
    'Past records ko barkarar rakhte hue missed study sessions ko open slots mein reschedule karein.',
  'planner.recovery.metric.overdueCount': 'Missed Sessions',
  'planner.recovery.metric.outstandingTime': 'Time to Reschedule',
  'planner.recovery.metric.highPriority': 'High-Priority Missed',
  'planner.recovery.metric.completionRate': 'Recovery Completion',
  'planner.recovery.metric.completionRateSub':
    '{total} mein se {completed} recovered sessions poore hue',
  'planner.recovery.bulkRecoverButton': 'Sabhi Missed Reschedule Karein ({count})',
  'planner.recovery.emptyTitle': 'Abhi koi missed session nahi hai',
  'planner.recovery.emptyDesc':
    'Pichhle sabhi scheduled sessions poore ho chuke hain, skip kiye gaye hain ya reschedule ho chuke hain.',
  'planner.recovery.daysOverdue': '{days}d pehle',
  'planner.recovery.originalSlot': 'Pehle {date} · {start}–{end}',
  'planner.recovery.alreadyRecoveredBadge': 'Rescheduled',
  'planner.recovery.dismissedBadge': 'Dismissed',
  'planner.recovery.strategy.next_available': 'Agla Available Slot',
  'planner.recovery.strategy.preferred_period': 'Preferred Study Time',
  'planner.recovery.strategy.tomorrow': "Kal Ke Plan Mein Jodein",
  'planner.recovery.strategy.next_week': 'Agle Weekly Plan Mein Jodein',
  'planner.recovery.strategy.selected_date': 'Chuni Gayi Date Par Shift Karein',
  'planner.recovery.strategy.split_sessions': '2 Chhote Sessions Mein Baantein',
  'planner.recovery.skipIntentionally': 'Session Skip Karein',
  'planner.recovery.dismissSuggestion': 'Dismiss',
  'planner.recovery.previewModalTitle': 'Rescheduled Sessions Confirm Karein',
  'planner.recovery.previewModalDesc':
    'Neeche open recovery slot(s) review karein. Aapka original session record safe rahega.',
  'planner.recovery.confirmRecoveryButton': 'Confirm & Reschedule Karein',
  'planner.recovery.noSlotFoundToast':
    'Is option ke liye open slot nahi mila. Doosra option ya date try karein.',
  'planner.recovery.confirmedToast':
    'Rescheduled session(s) aapke timetable mein jod diye gaye!',
  'planner.recovery.skippedToast': 'Session ko skipped mark kar diya gaya.',
  'planner.recovery.dismissedToast': 'Suggestion dismiss kar di gayi.',

  // Planner Settings
  'planner.settings.title': 'Routine & Planner Defaults',
  'planner.settings.subtitle':
    'Apne default study routine ko customize karein. Jab tak aap naya plan generate ya refresh nahi karte, aapka timetable change nahi hoga.',
  'planner.settings.minGapLabel': 'Commitments ke beech minimum gap (minutes)',
  'planner.settings.maxConsecutiveLabel': 'Max back-to-back study time (minutes)',
  'planner.settings.autoRefreshLabel': 'Refresh karte waqt purane auto-planned sessions replace karein',
  'planner.settings.protectManualLabel': 'Manual sessions ko hamesha protect karein',
  'planner.settings.saveButton': 'Routine Defaults Save Karein',
  'planner.settings.savedToast': 'Planner defaults save ho gaye.',

  // Dashboard & Subject Workspace Integration
  'planner.dashboard.cardTitle': 'Study Planner & Routine',
  'planner.dashboard.cardSubtitle':
    'Aaj ka recommended study focus aur quick weekly planning.',
  'planner.dashboard.nextRecommended': 'Agla Recommended Session',
  'planner.dashboard.noUpcomingRecommended':
    'Aaj ke liye abhi koi upcoming session schedule nahi hai.',
  'planner.dashboard.unallocatedToday': 'Aaj Ka Bacha Hua Goal',
  'planner.dashboard.overdueAttention': '{count} missed session(s) reschedule karein',
  'planner.dashboard.noOverdue': '0 missed sessions',
  'planner.dashboard.openPlannerCta': 'Study Planner Kholein',
  'planner.dashboard.generateQuickCta': 'Study Plan Banayein',
  'planner.dashboard.recoverQuickCta': 'Reschedule ({count})',

  'planner.workspace.cardTitle': 'Study Planner Recommendations',
  'planner.workspace.cardSubtitle':
    'Is subject ke liye next topic, study pace aur planned sessions.',
  'planner.workspace.nextTopicLabel': 'Recommended Agla Topic',
  'planner.workspace.generalStudyFallback': 'General Subject Study & Practice',
  'planner.workspace.suggestedDurationLabel': 'Suggested Session Duration',
  'planner.workspace.targetStatusLabel': 'Target Pace Status',
  'planner.workspace.behindDailyBadge': 'Daily target se {min}m peechhe',
  'planner.workspace.behindWeeklyBadge': 'Weekly target se {min}m peechhe',
  'planner.workspace.onTrackBadge': 'Target ke mutabiq chal raha hai',
  'planner.workspace.revisionNeededLabel': 'Revision Ki Zaroorat Wale Topics ({count})',
  'planner.workspace.includeInPlanToggle': 'Agle Generated Plan Mein Shamil Karein',
  'planner.workspace.includedBadge': 'Planner Mein Included',
  'planner.workspace.excludedBadge': 'Planner Se Excluded',
  'planner.workspace.planSubjectCta': 'Study Planner Mein Plan Karein',

  // Generation Source Badges
  'planner.source.manual': 'Manual',
  'planner.source.generated': 'Planned',
  'planner.source.optimized': 'Balanced',
  'planner.source.recovered': 'Rescheduled',
};
