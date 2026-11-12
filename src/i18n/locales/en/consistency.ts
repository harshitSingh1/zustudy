export const enConsistency = {
  'nav.missions': 'Missions',
  'nav.consistency': 'Consistency',
  'routeMeta.missions.description':
    'Complete daily missions and weekly study challenges to build momentum.',
  'routeMeta.consistency.description':
    'Track your study streaks, rest days, qualifying thresholds, and recovery.',

  // Goals Centre (/app/goals)
  'consistency.goals.pageTitle': 'Goals Centre',
  'consistency.goals.pageSubtitle':
    'Set realistic study targets, track daily and weekly progress, and adjust your pace sustainably.',
  'consistency.goals.createGoalCta': 'Create Goal',
  'consistency.goals.openMissionsCta': 'Daily Missions',
  'consistency.goals.openConsistencyCta': 'Consistency Calendar',

  'consistency.goals.overview.title': 'Goals & Consistency Overview',
  'consistency.goals.overview.subtitle':
    'Derived directly from your recorded focus timer sessions and manual study logs.',
  'consistency.goals.overview.todayGoal': "Today's Study Goal",
  'consistency.goals.overview.todayActual': "Today's Actual Study",
  'consistency.goals.overview.todayRemaining': 'Remaining Today',
  'consistency.goals.overview.weeklyGoal': 'Weekly Study Target',
  'consistency.goals.overview.weeklyActual': 'Weekly Actual Study',
  'consistency.goals.overview.weeklyRemaining': 'Remaining This Week',
  'consistency.goals.overview.consistencyStatus': 'Current Consistency',
  'consistency.goals.overview.completedBadge': 'Target Reached',
  'consistency.goals.overview.unconfigured': 'Not Set',

  // Goal Types & Labels
  'consistency.goals.type.daily_study_time': 'Daily Study Goal',
  'consistency.goals.type.weekly_study_time': 'Weekly Study Goal',
  'consistency.goals.type.subject_study_time': 'Subject-Specific Goal',
  'consistency.goals.type.study_sessions': 'Study Session Goal',
  'consistency.goals.type.topic_completion': 'Topic Completion Goal',

  'consistency.goals.frequency.daily': 'Daily',
  'consistency.goals.frequency.weekly': 'Weekly',
  'consistency.goals.frequency.total': 'Overall Syllabus',

  'consistency.goals.status.active': 'Active',
  'consistency.goals.status.paused': 'Paused',
  'consistency.goals.status.archived': 'Archived',
  'consistency.goals.status.completed': 'Completed',

  'consistency.goals.filter.all': 'All Goals',
  'consistency.goals.filter.active': 'Active',
  'consistency.goals.filter.paused': 'Paused',
  'consistency.goals.filter.archived': 'Archived',

  'consistency.goals.card.progressLabel': 'Progress: {current} / {target}',
  'consistency.goals.card.remainingMinutes': '{min}m remaining',
  'consistency.goals.card.remainingSessions': '{count} sessions remaining',
  'consistency.goals.card.remainingTopics': '{count} topics remaining',
  'consistency.goals.card.completed': 'Completed for this period!',
  'consistency.goals.card.timerOnlyBadge': 'Timer Sessions Only',
  'consistency.goals.card.recentHistoryLabel': 'Recent Performance',
  'consistency.goals.card.edit': 'Edit',
  'consistency.goals.card.pause': 'Pause',
  'consistency.goals.card.resume': 'Resume',
  'consistency.goals.card.archive': 'Archive',
  'consistency.goals.card.history': 'History',
  'consistency.goals.card.delete': 'Delete',

  // Goal Form Dialog
  'consistency.goals.form.createTitle': 'Create Study Goal',
  'consistency.goals.form.editTitle': 'Edit Study Goal',
  'consistency.goals.form.subtitle':
    'Historical study records remain untouched when you create or update a goal.',
  'consistency.goals.form.typeLabel': 'Goal Type',
  'consistency.goals.form.titleLabel': 'Goal Title',
  'consistency.goals.form.titlePlaceholder': 'e.g., Daily Deep Focus Target',
  'consistency.goals.form.descriptionLabel': 'Motivation / Note (Optional)',
  'consistency.goals.form.descriptionPlaceholder':
    'Why is this goal meaningful to you?',
  'consistency.goals.form.frequencyLabel': 'Frequency',
  'consistency.goals.form.subjectLabel': 'Subject',
  'consistency.goals.form.selectSubjectPlaceholder': 'Choose a subject',
  'consistency.goals.form.targetMinutesLabel': 'Target Duration (Minutes)',
  'consistency.goals.form.targetSessionsLabel': 'Target Saved Sessions',
  'consistency.goals.form.targetTopicsLabel': 'Target Completed Topics',
  'consistency.goals.form.timerOnlyLabel':
    'Count only timer-recorded focus sessions (exclude manual logs)',
  'consistency.goals.form.startDateLabel': 'Start Date',
  'consistency.goals.form.endDateLabel': 'End Date (Optional)',
  'consistency.goals.form.changeNoteLabel': 'Reason for Change (Optional)',
  'consistency.goals.form.changeConfirmationNotice':
    'Changing this target updates current and future progress calculations. Your past recorded study sessions and historical logs will remain unchanged.',
  'consistency.goals.form.confirmChangeCheckbox':
    'I understand this change applies to current and future goal tracking.',
  'consistency.goals.form.save': 'Save Goal',
  'consistency.goals.form.cancel': 'Cancel',
  'consistency.goals.form.savedToast': 'Study goal saved.',
  'consistency.goals.form.statusUpdatedToast': 'Goal status updated.',

  // Goal History Dialog
  'consistency.goals.history.title': 'Goal History & Version Log',
  'consistency.goals.history.subtitle':
    'Audit trail of target changes and recent period performance.',
  'consistency.goals.history.recentPerformanceTitle':
    'Recent Period Performance',
  'consistency.goals.history.versionLogTitle': 'Change History',
  'consistency.goals.history.action.created': 'Created goal ({target})',
  'consistency.goals.history.action.updated':
    'Updated target from {prev} to {target}',
  'consistency.goals.history.action.paused': 'Paused goal',
  'consistency.goals.history.action.resumed': 'Resumed goal',
  'consistency.goals.history.action.archived': 'Archived goal',
  'consistency.goals.history.action.completed': 'Completed goal',

  // Goal Recommendations
  'consistency.goals.recommendations.sectionTitle':
    'Suggested Targets From Your Study History',
  'consistency.goals.recommendations.sectionSubtitle':
    'Optional recommendations calculated from your real study sessions over the last 7 days.',
  'consistency.goals.recommendations.dailyTitle':
    'Try a {suggestedMinutes}m daily study goal',
  'consistency.goals.recommendations.dailyReason':
    'Your average study time across {activeDays} active days over the last 7 days was {avgMinutes}m.',
  'consistency.goals.recommendations.dailyBasis':
    'Basis: 7-day active-day average ({avgMinutes}m/day)',
  'consistency.goals.recommendations.subjectTitle':
    'Set a weekly {subject} target of {suggestedMinutes}m',
  'consistency.goals.recommendations.subjectReason':
    'You studied {subject} for {recentMinutes}m over the last 7 days. A dedicated weekly goal helps maintain momentum.',
  'consistency.goals.recommendations.subjectBasis':
    'Basis: {recentMinutes}m studied in {subject} during the last 7 days',
  'consistency.goals.recommendations.sessionsTitle':
    'Aim for {suggestedSessions} focus sessions per day',
  'consistency.goals.recommendations.sessionsReason':
    'You completed {recentSessions} study sessions in the last 7 days.',
  'consistency.goals.recommendations.sessionsBasis':
    'Basis: {recentSessions} completed study sessions over the last 7 days',
  'consistency.goals.recommendations.acceptCta': 'Accept Target',
  'consistency.goals.recommendations.customizeCta': 'Customize',
  'consistency.goals.recommendations.dismissCta': 'Dismiss',
  'consistency.goals.recommendations.acceptedToast':
    'Recommended goal applied!',

  // Empty States for Goals
  'consistency.goals.empty.title': 'No study goals configured yet',
  'consistency.goals.empty.description':
    'Create a daily study goal, weekly target, or subject-specific goal to track your academic progress.',

  // Daily Missions & Weekly Challenges (/app/missions)
  'consistency.missions.pageTitle': 'Your Quests',
  'consistency.missions.pageSubtitle':
    'Every study session takes you further.',
  'consistency.missions.questBoard.title': 'Your Quests',
  'consistency.missions.questBoard.subtitle':
    'Every study session takes you further.',
  'consistency.missions.questBoard.levelBadge': 'Level {level}',
  'consistency.missions.questBoard.xpProgress':
    '{current} / {required} XP to Level {nextLevel}',
  'consistency.missions.questBoard.totalXpLabel': '{xp} Total XP',
  'consistency.missions.tabs.daily': 'Daily Quests',
  'consistency.missions.tabs.weekly': 'Weekly Challenges',
  'consistency.missions.dailyHeader.title': "Today's Adventure",
  'consistency.missions.dailyHeader.allCompletedTitle':
    'Daily quests completed!',
  'consistency.missions.dailyHeader.allCompletedSubtitle':
    'Great work today! Continue studying at your own pace—a fresh set of daily quests unlocks tomorrow.',
  'consistency.missions.weeklyHeader.title': 'Weekly Adventure',
  'consistency.missions.weeklyHeader.daysRemaining':
    '{days} days left this week',
  'consistency.missions.weeklyHeader.oneDayRemaining':
    '1 day left this week',
  'consistency.missions.weeklyHeader.lastDayRemaining':
    'Final day of this week',
  'consistency.missions.weeklyHeader.allCompletedTitle':
    'Weekly adventure complete!',
  'consistency.missions.weeklyHeader.allCompletedSubtitle':
    'You conquered every weekly challenge! Keep building your study momentum.',
  'consistency.missions.summary.dailyTitle': "Today's Adventure",
  'consistency.missions.summary.weeklyTitle': 'Weekly Challenges',
  'consistency.missions.summary.completedCount':
    '{completed} of {total} completed',
  'consistency.missions.summary.remainingCount': '{remaining} remaining',
  'consistency.missions.summary.allCompletedMessage':
    'Daily quests completed!',
  'consistency.missions.summary.encouragementMessage':
    'Every focused session counts. Progress updates automatically from your real study activity.',
  'consistency.missions.summary.nextActionLabel': 'Recommended Next Step',

  // Quest Rarity & Rewards
  'consistency.missions.rarity.common': 'Common Quest',
  'consistency.missions.rarity.rare': 'Rare Quest',
  'consistency.missions.rarity.epic': 'Epic Quest',
  'consistency.missions.rarity.special': 'Special Quest',
  'consistency.missions.xpReward': '+{xp} XP',
  'consistency.missions.xpAwarded': '+{xp} XP Earned',
  'consistency.missions.autoTrackedHint':
    'Updates automatically when you complete real study activity',
  'consistency.missions.loadingQuests':
    'Preparing your quest board...',

  // Progress Unit Labels
  'consistency.missions.units.minutes': 'min',
  'consistency.missions.units.sessions': 'sessions',
  'consistency.missions.units.subjects': 'subjects',
  'consistency.missions.units.topics': 'topics',
  'consistency.missions.units.days': 'days',
  'consistency.missions.units.questions': 'questions',
  'consistency.missions.units.reviews': 'reviews',

  // Daily Mission Titles & Descriptions
  'consistency.missions.daily.studyTime.title':
    'Study for {minutes} minutes today',
  'consistency.missions.daily.studyTime.description':
    'Accumulate {minutes} minutes of focused study via the Focus Timer or manual study log.',
  'consistency.missions.daily.focusSessions.title':
    'Complete {count} focus session(s) today',
  'consistency.missions.daily.focusSessions.description':
    'Save {count} completed study session(s) today (breaks and unsaved timers are excluded).',
  'consistency.missions.daily.subject.title':
    'Spend {minutes} minutes studying {subject}',
  'consistency.missions.daily.subject.description':
    'Record {minutes} minutes of focused study for {subject} today.',
  'consistency.missions.daily.timetable.title':
    'Complete your scheduled {subject} session',
  'consistency.missions.daily.timetable.description':
    'Complete "{title}" with recorded study time linked to your timetable.',
  'consistency.missions.daily.topic.title':
    'Advance topic: {topic} ({subject})',
  'consistency.missions.daily.topic.description':
    'Study or mark progress on "{topic}" inside your {subject} workspace.',
  'consistency.missions.daily.practice.title':
    'Attempt {count} practice questions today',
  'consistency.missions.daily.practice.description':
    'Complete a quiz with at least {count} answered questions in the Practice Arena.',
  'consistency.missions.daily.revision.title':
    'Review {count} revision item(s) today',
  'consistency.missions.daily.revision.description':
    'Complete {count} spaced-repetition recall review(s) in your Revision Centre.',
  'consistency.missions.daily.consistency.title':
    'Reach your {minutes}m daily consistency target',
  'consistency.missions.daily.consistency.description':
    'Meet your daily study threshold of {minutes} minutes to qualify today on your consistency calendar.',

  // Weekly Mission Titles & Descriptions
  'consistency.missions.weekly.studyTime.title':
    'Study for {minutes} minutes this week',
  'consistency.missions.weekly.studyTime.description':
    'Accumulate {minutes} minutes ({hours}h) of focused study between Monday and Sunday.',
  'consistency.missions.weekly.focusSessions.title':
    'Complete {count} study sessions this week',
  'consistency.missions.weekly.focusSessions.description':
    'Finish and save {count} study sessions across the week.',
  'consistency.missions.weekly.qualifyingDays.title':
    'Achieve {days} qualifying study days this week',
  'consistency.missions.weekly.qualifyingDays.description':
    'Meet your daily study threshold on at least {days} days this week.',
  'consistency.missions.weekly.multiSubject.title':
    'Study {count} different subjects this week',
  'consistency.missions.weekly.multiSubject.description':
    'Balance your preparation by recording study time across {count} subjects.',
  'consistency.missions.weekly.subjectTarget.title':
    'Reach {minutes}m in {subject} this week',
  'consistency.missions.weekly.subjectTarget.description':
    'Accumulate {minutes} minutes of focused study in {subject} this week.',
  'consistency.missions.weekly.practice.title':
    'Attempt {count} practice questions this week',
  'consistency.missions.weekly.practice.description':
    'Solve and submit at least {count} practice questions across the week.',

  // Mission Statuses & Actions
  'consistency.missions.status.available': 'Available',
  'consistency.missions.status.in_progress': 'In Progress',
  'consistency.missions.status.completed': 'Completed',
  'consistency.missions.status.expired': 'Expired',
  'consistency.missions.status.dismissed': 'Dismissed',

  'consistency.missions.action.startFocus': 'Start Focus Session',
  'consistency.missions.action.startPlannedSession': 'Start Scheduled Session',
  'consistency.missions.action.studySubject': 'Study Subject',
  'consistency.missions.action.openSubject': 'Open Subject Workspace',
  'consistency.missions.action.openSubjects': 'View Subjects',
  'consistency.missions.action.openTimetable': 'Open Timetable',
  'consistency.missions.action.openConsistency': 'Consistency Calendar',
  'consistency.missions.action.startPractice': 'Open Practice Arena',
  'consistency.missions.action.startRevision': 'Open Revision Centre',
  'consistency.missions.action.viewGoals': 'View Goals',
  'consistency.missions.action.dismiss': 'Dismiss',
  'consistency.missions.action.restore': 'Restore',
  'consistency.missions.showDismissed': 'Show Dismissed ({count})',
  'consistency.missions.hideDismissed': 'Hide Dismissed',

  // Authoritative Streak, Threshold, Rest Days & Consistency Calendar (/app/consistency)
  'consistency.calendar.pageTitle': 'Streak & Consistency Calendar',
  'consistency.calendar.pageSubtitle':
    'Your authoritative study habit history, rest-day schedule, streak milestones, and recovery controls.',

  'consistency.streak.currentLabel': 'Current Streak',
  'consistency.streak.longestLabel': 'Longest Streak',
  'consistency.streak.qualifyingMonthLabel': 'Qualifying Days (Month)',
  'consistency.streak.consistencyPctLabel': 'Consistency Rate',
  'consistency.streak.daysCount': '{count} days',
  'consistency.streak.singleDay': '1 day',
  'consistency.streak.zeroDays': '0 days',

  // Threshold Configuration Banner
  'consistency.threshold.unconfiguredTitle':
    'Define your qualifying study-day threshold',
  'consistency.threshold.unconfiguredDescription':
    'Choose how much focused study counts as a qualifying day for your streak. We suggest starting with {suggested} minutes per day, or using your daily study goal.',
  'consistency.threshold.acceptSuggestedCta': 'Accept {suggested}m Threshold',
  'consistency.threshold.useDailyGoalCta': 'Use Daily Study Goal',
  'consistency.threshold.configuredLabel':
    'Qualifying rule: At least {minutes}m of real recorded study',
  'consistency.threshold.modeLabel': 'Qualification Rule',
  'consistency.threshold.mode.custom_minutes': 'Custom Minimum Duration',
  'consistency.threshold.mode.daily_goal': 'Match Daily Study Goal',
  'consistency.threshold.mode.unconfigured': 'Any Recorded Session (Default)',
  'consistency.threshold.customMinutesLabel': 'Minimum Qualifying Minutes',
  'consistency.threshold.saveButton': 'Save Consistency Rules',
  'consistency.threshold.savedToast': 'Consistency rules updated.',

  // Rest Days & Schedule Configuration
  'consistency.schedule.title': 'Preferred Study Days & Rest Days',
  'consistency.schedule.subtitle':
    'Planned rest days bridge your streak without penalty so you can recharge sustainably.',
  'consistency.schedule.studyDayBadge': 'Study Day',
  'consistency.schedule.restDayBadge': 'Rest Day',
  'consistency.schedule.restDayExplanation':
    'If you rest on a configured Rest Day, your streak stays intact. If you choose to study and meet your threshold on a Rest Day, it counts as a bonus qualifying day.',

  // Streak Milestones
  'consistency.milestones.title': 'Streak Milestones',
  'consistency.milestones.subtitle':
    'Celebrate sustainable consistency milestones.',
  'consistency.milestones.daysLabel': '{days}-Day Streak',
  'consistency.milestones.reachedBadge': 'Active',
  'consistency.milestones.achievedEverBadge': 'Unlocked Previously',
  'consistency.milestones.remainingDays': '{remaining} qualifying days to go',

  // Missed-Day Recovery & Comeback Mode
  'consistency.recovery.bannerTitle':
    "Welcome back! One missed day doesn't erase your progress.",
  'consistency.recovery.bannerDescription':
    'You missed {missedCount} eligible study day(s) recently. Take a small, manageable step today, consistency is built by returning calmly.',
  'consistency.recovery.startShortFocusCta': 'Start 25m Focus Session',
  'consistency.recovery.reviewTimetableCta': "Review Today's Timetable",
  'consistency.recovery.openPlannerCta': 'Rebalance in Planner',
  'consistency.recovery.adjustGoalCta': 'Adjust Daily Target',
  'consistency.recovery.activateComebackCta':
    'Activate 3-Day Comeback Mode ({target}m/day)',
  'consistency.recovery.dismissPromptCta': 'Dismiss for Today',

  'consistency.comeback.activeTitle': 'Comeback Mode Active',
  'consistency.comeback.activeDescription':
    'Gentle restart in progress: Your temporary daily target is {comebackTarget}m (normal goal: {normalTarget}m) for 3 eligible study days. Historical records and normal goals are preserved.',
  'consistency.comeback.progressBadge':
    '{completed} of {total} comeback days completed',
  'consistency.comeback.exitCta': 'Exit Comeback Mode',
  'consistency.comeback.activatedToast':
    'Comeback Mode activated! Let us take a gentle step today.',
  'consistency.comeback.exitedToast':
    'Exited Comeback Mode. Returned to your normal study targets.',

  // Calendar Legend & Selected Day Details
  'consistency.calendar.legend.qualifying': 'Qualifying Day',
  'consistency.calendar.legend.partial_activity': 'Studied (< Threshold)',
  'consistency.calendar.legend.rest_day': 'Planned Rest Day',
  'consistency.calendar.legend.comeback_day': 'Comeback Window',
  'consistency.calendar.legend.today_pending': 'Today (In Progress)',
  'consistency.calendar.legend.missed_eligible': 'No Study Recorded',
  'consistency.calendar.legend.future': 'Future Day',
  'consistency.calendar.legend.unavailable': 'Before Tracking History',

  'consistency.calendar.dayDetail.title': 'Activity Details for {date}',
  'consistency.calendar.dayDetail.actualStudy': 'Actual Study Time',
  'consistency.calendar.dayDetail.thresholdRequired': 'Qualifying Threshold',
  'consistency.calendar.dayDetail.sessionsTitle': 'Recorded Study Sessions',
  'consistency.calendar.dayDetail.noSessions':
    'No study sessions were recorded on this date.',
  'consistency.calendar.dayDetail.unavailableNotice':
    'This date is prior to your earliest recorded study history and is not counted as inactivity.',
  'consistency.calendar.dayDetail.futureNotice':
    'This calendar date has not occurred yet.',
  'consistency.calendar.dayDetail.missionsCompleted':
    'Daily Missions Completed: {completed} / {total}',

  // Dashboard & Subject Workspace Integrations
  'consistency.dashboard.missionsPreviewTitle': "Today's Daily Missions",
  'consistency.dashboard.viewAllMissions': 'All Missions',
  'consistency.dashboard.openGoalsCentre': 'Goals Centre',
  'consistency.dashboard.openConsistency': 'Consistency Calendar',
  'consistency.dashboard.nextMilestoneLabel':
    'Next milestone: {days}-day streak ({remaining}d left)',

  'consistency.workspace.sectionTitle': 'Subject Goals & Active Missions',
  'consistency.workspace.sectionSubtitle':
    'Track your dedicated targets and today’s missions for this subject.',
  'consistency.workspace.manageSubjectGoals': 'Manage Goals',

  // Insights & Notifications
  'consistency.insights.streakMomentum.title':
    '{streak}-day study streak in motion',
  'consistency.insights.streakMomentum.description':
    'You are on a {streak}-day streak and approaching the {milestone}-day consistency milestone.',

  'consistency.notifications.dailyGoalComplete.title':
    'Your daily study goal is complete!',
  'consistency.notifications.dailyGoalComplete.description':
    'You reached your daily study target of {minutes}m today.',
  'consistency.notifications.weeklyGoalComplete.title':
    "You've reached your weekly target!",
  'consistency.notifications.weeklyGoalComplete.description':
    'Great consistency! You completed your {minutes}m weekly study goal.',
  'consistency.notifications.missionComplete.title': 'Daily mission completed!',
  'consistency.notifications.missionComplete.description':
    'You completed a study mission today. Keep up the steady pace!',
  'consistency.notifications.streakMilestone.title':
    '{days}-day study streak achieved!',
  'consistency.notifications.streakMilestone.description':
    'You have qualified on {days} study days in a row.',
} as const;
