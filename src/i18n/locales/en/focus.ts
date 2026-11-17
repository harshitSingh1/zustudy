export const enFocus = {
  'focus.pageTitle': 'Focus Mode',
  'focus.pageSubtitle':
    'Precision study timer with stopwatch, countdown, and Pomodoro focus cycles.',
  'focus.nav.timer': 'Focus Timer',
  'focus.nav.history': 'Session History',
  'focus.action.exitFocus': 'Exit Focus',
  'focus.action.distractionFreeOn': 'Distraction-Free View',
  'focus.action.distractionFreeOff': 'Show Full Workspace',
  'focus.action.openSettings': 'Timer Settings',
  'focus.action.openHistory': 'Session History',
  'focus.action.logManual': 'Log Manual Study',

  // Modes
  'focus.mode.stopwatch': 'Stopwatch',
  'focus.mode.stopwatchDesc': 'Count up freely while tracking focused study time.',
  'focus.mode.countdown': 'Countdown',
  'focus.mode.countdownDesc': 'Study toward a target duration with completion alert.',
  'focus.mode.pomodoro': 'Pomodoro',
  'focus.mode.pomodoroDesc': 'Structured focus intervals paired with restorative breaks.',

  // Status labels
  'focus.status.idle': 'Ready to Focus',
  'focus.status.running': 'Focusing',
  'focus.status.paused': 'Paused',
  'focus.status.break_running': 'Break Time',
  'focus.status.break_paused': 'Break Paused',
  'focus.status.completed': 'Session Completed',
  'focus.status.interrupted': 'Session Interrupted',

  // Setup panel
  'focus.setup.title': 'Session Configuration',
  'focus.setup.subjectLabel': 'Subject',
  'focus.setup.topicLabel': 'Topic (Optional)',
  'focus.setup.noTopic': 'General Subject Study',
  'focus.setup.sessionTitleLabel': 'Session Title',
  'focus.setup.sessionTitlePlaceholder': 'e.g., Electrostatics Problem Set',
  'focus.setup.sessionTypeLabel': 'Session Type',
  'focus.setup.durationLabel': 'Duration',
  'focus.setup.customDurationLabel': 'Custom (min)',
  'focus.setup.customDurationError': 'Please enter a valid duration between 1 and 360 minutes.',
  'focus.setup.linkedTimetableBadge': 'Linked Timetable Session',
  'focus.setup.unlinkTimetable': 'Unlink',
  'focus.setup.pomodoroSummary':
    '{focus}m focus · {short}m break · {cycles} cycles',

  // Controls
  'focus.controls.start': 'Start Focusing',
  'focus.controls.pause': 'Pause',
  'focus.controls.resume': 'Resume',
  'focus.controls.finish': 'Finish',
  'focus.controls.reset': 'Reset',
  'focus.controls.confirmResetTitle': 'Reset current timer?',
  'focus.controls.confirmResetDesc':
    'Discarding this timer will clear {time} of unrecorded focus time.',
  'focus.controls.confirmResetAction': 'Discard & Reset',
  'focus.controls.cancelReset': 'Keep Studying',
  'focus.controls.takeBreak': 'Take Break',
  'focus.controls.pauseBreak': 'Pause Break',
  'focus.controls.resumeBreak': 'Resume Break',
  'focus.controls.finishBreakEarly': 'Skip Break',
  'focus.controls.startNextCycle': 'Start Next Focus Cycle',
  'focus.controls.keyboardHint': 'Space: Pause / Resume · Esc: Exit',

  // Dial & live metrics
  'focus.dial.elapsedLabel': 'Focused Time',
  'focus.dial.remainingLabel': 'Remaining',
  'focus.dial.breakRemainingLabel': 'Break Remaining',
  'focus.dial.targetLabel': 'Target: {min}m',
  'focus.dial.pomodoroCycleLabel': 'Cycle {current} of {total}',
  'focus.dial.pausedCountLabel': '{count} pauses',
  'focus.dial.breakTimeLabel': 'Break: {min}m',
  'focus.dial.todayFocusedLabel': "Today's Timer Focus: {min}m",
  'focus.dial.notesLabel': 'Quick Session Notes',
  'focus.dial.notesPlaceholder':
    'Jot down key formulas, page numbers, or follow-up questions during this session...',

  // Break mode wellness suggestions
  'focus.break.shortBadge': 'Short Restorative Break',
  'focus.break.longBadge': 'Long Recharge Break',
  'focus.break.subtitle':
    'Take a breath and recharge before the next focus cycle.',
  'focus.break.tip1': 'Look at something 20 feet away for 20 seconds to relax your eyes.',
  'focus.break.tip2': 'Stand up, roll your shoulders, and stretch your neck gently.',
  'focus.break.tip3': 'Drink a glass of water and take three slow, deep breaths.',

  // Recovery banner
  'focus.recovery.title': 'Unfinished Focus Session Restored',
  'focus.recovery.subtitle':
    'We recovered your active study timer from your previous visit.',
  'focus.recovery.anomalyWarning':
    'We detected an unusually long unpaused interval or system clock change. Please review or adjust the focused minutes before saving.',
  'focus.recovery.startedAtLabel': 'Original Start',
  'focus.recovery.lastStateLabel': 'Last State',
  'focus.recovery.reconstructedFocusLabel': 'Recorded Focus Time',
  'focus.recovery.adjustMinutesLabel': 'Verified Focused Minutes',
  'focus.recovery.resumeAction': 'Resume Session',
  'focus.recovery.finishAndSaveAction': 'Finish & Save Time',
  'focus.recovery.discardAction': 'Discard Session',
  'focus.recovery.confirmDiscard': 'Confirm Discard',

  // Multi-tab warning
  'focus.multiTab.banner':
    'This focus session is currently active in another ZUSTUDY tab. Actions stay synchronized across tabs.',

  // Completion dialog / state
  'focus.completion.title': 'Session completed!',
  'focus.completion.sessionCompleted': 'Session completed!',
  'focus.completion.done': 'Done',
  'focus.completion.subtitle':
    'Great concentration. Your study session has been recorded.',
  'focus.completion.feedbackComplete':
    'You completed your planned focus duration with steady discipline.',
  'focus.completion.feedbackPartial':
    'Every focused minute counts toward your academic mastery.',
  'focus.completion.actualFocused': 'Focused Time',
  'focus.completion.plannedDuration': 'Planned Duration',
  'focus.completion.difference': 'Comparison vs Plan',
  'focus.completion.diffExact': 'Right on target',
  'focus.completion.diffOver': '+{min}m above plan',
  'focus.completion.diffUnder': '{min}m remaining in plan',
  'focus.completion.pauseCount': 'Pauses Taken',
  'focus.completion.breakDuration': 'Break Duration (Separate)',
  'focus.completion.timeWindow': 'Session Window',
  'focus.completion.notesLabel': 'Session Reflection & Notes',
  'focus.completion.markTimetableCompleted':
    'Mark linked timetable session as Completed',
  'focus.completion.keepTimetableInProgress':
    'Uncheck to keep the timetable session In Progress if you plan to continue later.',
  'focus.completion.saveAndFinish': 'Done',
  'focus.completion.continueSameSubject': 'Save & Study {subject} Again',
  'focus.completion.startAnotherSubject': 'Save & Switch Subject',
  'focus.completion.returnDashboard': 'Save & Go to Dashboard',
  'focus.completion.returnTimetable': 'Save & Go to Progress',
  'focus.completion.toastSaved': 'Focus session saved ({min}m recorded).',

  // Sound & Audio popover
  'focus.sound.buttonLabel': 'Sound',
  'focus.sound.title': 'Sound & Ambience',
  'focus.sound.ambientTitle': 'Ambient Environment',
  'focus.sound.effectsTitle': 'Timer Sound Cues',
  'focus.sound.effectsDesc': 'Gentle chimes on start, pause & completion',
  'focus.sound.volumeLabel': 'Volume',
  'focus.sound.mute': 'Mute',
  'focus.sound.unmute': 'Unmute',

  // Exit confirmation
  'focus.exitConfirm.title': 'Leave active focus session?',
  'focus.exitConfirm.desc': 'You can finish and save your progress now, or keep the timer running in the background.',
  'focus.exitConfirm.descRunning': 'You can finish and save your progress now, or keep the timer running in the background.',
  'focus.exitConfirm.descPaused': 'You can finish and save your progress now, or keep the timer paused in the background.',
  'focus.exitConfirm.keepRunning': 'Keep Timer Running',
  'focus.exitConfirm.keepPaused': 'Keep Timer Paused',
  'focus.exitConfirm.finishAndExit': 'Finish & Save',
  'focus.exitConfirm.stay': 'Stay Here',

  // Settings dialog
  'focus.settings.title': 'Focus Timer Preferences',
  'focus.settings.subtitle':
    'Customize default timer modes and Pomodoro intervals. Changes apply to new sessions without interrupting an active timer.',
  'focus.settings.defaultModeLabel': 'Default Timer Mode',
  'focus.settings.defaultCountdownLabel': 'Default Countdown Duration (Minutes)',
  'focus.settings.pomodoroFocusLabel': 'Pomodoro Focus Duration (Minutes)',
  'focus.settings.pomodoroShortBreakLabel': 'Short Break Duration (Minutes)',
  'focus.settings.pomodoroLongBreakLabel': 'Long Break Duration (Minutes)',
  'focus.settings.pomodoroCyclesLabel': 'Focus Cycles Before Long Break',
  'focus.settings.autoStartBreaksLabel': 'Auto-start breaks when focus cycle ends',
  'focus.settings.autoStartFocusLabel': 'Auto-start next focus cycle when break ends',
  'focus.settings.soundEnabledLabel': 'Play gentle chime when timer completes',
  'focus.settings.browserNotificationsLabel':
    'Browser notification on timer completion',
  'focus.settings.requestNotificationPermission': 'Enable Browser Notifications',
  'focus.settings.distractionFreeDefaultLabel':
    'Open Focus Mode in distraction-free layout by default',
  'focus.settings.save': 'Save Preferences',
  'focus.settings.cancel': 'Cancel',
  'focus.settings.savedToast': 'Focus timer preferences updated.',

  // Session History & Manual Logging
  'focus.history.pageTitle': 'Study Session History & Logs',
  'focus.history.pageSubtitle':
    'Inspect timer-recorded focus sessions and manually logged study blocks.',
  'focus.history.backToTimer': 'Back to Focus Timer',
  'focus.history.metric.todayTimer': "Today's Timer Focus",
  'focus.history.metric.todayManual': "Today's Manual Logs",
  'focus.history.metric.weeklyTotal': 'Last 7 Days Total',
  'focus.history.metric.filteredTotal': 'Filtered Sessions Total',
  'focus.history.metric.sessionsCount': '{count} sessions',
  'focus.history.filter.subject': 'Filter by Subject',
  'focus.history.filter.allSubjects': 'All Subjects',
  'focus.history.filter.method': 'Recording Method',
  'focus.history.filter.allMethods': 'All Methods',
  'focus.history.filter.methodTimer': 'Timer Recorded',
  'focus.history.filter.methodManual': 'Manually Logged',
  'focus.history.filter.dateFrom': 'From Date',
  'focus.history.filter.dateTo': 'To Date',
  'focus.history.filter.searchPlaceholder': 'Search by title, subject, topic, or notes...',
  'focus.history.filter.reset': 'Reset Filters',
  'focus.history.emptyTitle': 'No study sessions recorded yet',
  'focus.history.emptyDesc':
    'Start a focus timer session or log a completed study block to build your verified study history.',
  'focus.history.badge.timer': 'Timer Focus',
  'focus.history.badge.manual': 'Manual Log',
  'focus.history.badge.completed': 'Completed',
  'focus.history.badge.interrupted': 'Partial / Interrupted',
  'focus.history.editAction': 'Edit Session',
  'focus.history.deleteAction': 'Delete Session',
  'focus.history.confirmDeleteTitle': 'Delete this study session?',
  'focus.history.confirmDeleteDesc':
    'Removing this session will update your subject and daily study totals.',
  'focus.history.confirmDeleteBtn': 'Delete Session',
  'focus.history.deletedToast': 'Study session deleted.',
  'focus.history.updatedToast': 'Study session updated.',
  'focus.history.editDialogTitle': 'Edit Recorded Study Session',
  'focus.history.editDurationMinutes': 'Focused Duration (Minutes)',
  'focus.history.manualDialogTitle': 'Log Manual Study Session',
  'focus.history.manualDialogSubtitle':
    'Record offline study time separately from timer-verified focus sessions.',
  'focus.history.manualSave': 'Save Manual Log',
  'focus.history.manualSavedToast': 'Manual study session logged.',

  // Active banner across app
  'focus.banner.activeLabel': 'Active Focus Timer',
  'focus.banner.returnToFocus': 'Open Timer',

  // Cross-module labels
  'focus.timetable.actualRecorded': 'Recorded Focus Time',
  'focus.timetable.remainingDuration': 'Remaining vs Plan',
  'focus.timetable.sessionsLinked': '{count} focus sessions linked',
  'focus.topic.startFocus': 'Focus on Topic',
} as const;
