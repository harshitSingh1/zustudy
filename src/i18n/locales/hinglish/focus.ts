import type { enFocus } from '@/i18n/locales/en/focus';

export const hinglishFocus: Record<keyof typeof enFocus, string> = {
  'focus.pageTitle': 'Focus Mode',
  'focus.pageSubtitle':
    'Stopwatch, countdown aur Pomodoro focus cycles ke sath accurate study timer.',
  'focus.nav.timer': 'Focus Timer',
  'focus.nav.history': 'Session History',
  'focus.action.exitFocus': 'Exit Focus',
  'focus.action.distractionFreeOn': 'Distraction-Free View',
  'focus.action.distractionFreeOff': 'Full Workspace dikhayein',
  'focus.action.openSettings': 'Timer Settings',
  'focus.action.openHistory': 'Session History',
  'focus.action.logManual': 'Manual Study log karein',

  // Modes
  'focus.mode.stopwatch': 'Stopwatch',
  'focus.mode.stopwatchDesc': 'Focused study time ko freely track karein.',
  'focus.mode.countdown': 'Countdown',
  'focus.mode.countdownDesc': 'Target time duration aur alert ke sath padhai karein.',
  'focus.mode.pomodoro': 'Pomodoro',
  'focus.mode.pomodoroDesc': 'Structured focus intervals aur relaxing breaks ke sath study karein.',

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
  'focus.setup.customDurationError': 'Please 1 se 360 minutes ke beech valid duration enter karein.',
  'focus.setup.linkedTimetableBadge': 'Linked Timetable Session',
  'focus.setup.unlinkTimetable': 'Unlink karein',
  'focus.setup.pomodoroSummary':
    '{focus}m focus · {short}m break · {cycles} cycles',

  // Controls
  'focus.controls.start': 'Start Focusing',
  'focus.controls.pause': 'Pause',
  'focus.controls.resume': 'Resume',
  'focus.controls.finish': 'Finish',
  'focus.controls.reset': 'Reset',
  'focus.controls.confirmResetTitle': 'Current timer reset karein?',
  'focus.controls.confirmResetDesc':
    'Reset karne par {time} ka unrecorded focus time clear ho jayega.',
  'focus.controls.confirmResetAction': 'Discard & Reset',
  'focus.controls.cancelReset': 'Padhai continue rakhein',
  'focus.controls.takeBreak': 'Break lein',
  'focus.controls.pauseBreak': 'Pause Break',
  'focus.controls.resumeBreak': 'Resume Break',
  'focus.controls.finishBreakEarly': 'Skip Break',
  'focus.controls.startNextCycle': 'Next Focus Cycle shuru karein',
  'focus.controls.keyboardHint': 'Space: Pause / Resume · Esc: Exit',

  // Dial & live metrics
  'focus.dial.elapsedLabel': 'Focused Time',
  'focus.dial.remainingLabel': 'Remaining',
  'focus.dial.breakRemainingLabel': 'Break Remaining',
  'focus.dial.targetLabel': 'Target: {min}m',
  'focus.dial.pomodoroCycleLabel': 'Cycle {current} of {total}',
  'focus.dial.pausedCountLabel': '{count} pauses',
  'focus.dial.breakTimeLabel': 'Break: {min}m',
  'focus.dial.todayFocusedLabel': "Aaj ka Timer Focus: {min}m",
  'focus.dial.notesLabel': 'Quick Session Notes',
  'focus.dial.notesPlaceholder':
    'Is session ke dauran key formulas, page numbers ya follow-up questions note karein...',

  // Break mode wellness suggestions
  'focus.break.shortBadge': 'Short Restorative Break',
  'focus.break.longBadge': 'Long Recharge Break',
  'focus.break.subtitle':
    'Next focus cycle se pehle thoda relax karein.',
  'focus.break.tip1': 'Aankhon ko relax karne ke liye 20 feet door 20 seconds tak dekhein.',
  'focus.break.tip2': 'Khade hokar shoulders roll karein aur neck stretch karein.',
  'focus.break.tip3': 'Ek glass paani piyein aur teen gehri saans lein.',

  // Recovery banner
  'focus.recovery.title': 'Unfinished Focus Session Restore hua',
  'focus.recovery.subtitle':
    'Humne aapke pichhle session ka active study timer recover kar liya hai.',
  'focus.recovery.anomalyWarning':
    'Ek unusually long unpaused interval detect hua hai. Please save karne se pehle focused minutes check karein.',
  'focus.recovery.startedAtLabel': 'Original Start',
  'focus.recovery.lastStateLabel': 'Last State',
  'focus.recovery.reconstructedFocusLabel': 'Recorded Focus Time',
  'focus.recovery.adjustMinutesLabel': 'Verified Focused Minutes',
  'focus.recovery.resumeAction': 'Session resume karein',
  'focus.recovery.finishAndSaveAction': 'Finish & Save Time',
  'focus.recovery.discardAction': 'Session discard karein',
  'focus.recovery.confirmDiscard': 'Discard confirm karein',

  // Multi-tab warning
  'focus.multiTab.banner':
    'Yeh focus session dusre ZUSTUDY tab mein active hai. Actions dono tabs mein synchronized rehte hain.',

  // Completion dialog / state
  'focus.completion.title': 'Session completed!',
  'focus.completion.sessionCompleted': 'Session completed!',
  'focus.completion.done': 'Done',
  'focus.completion.subtitle':
    'Great concentration! Aapka study session save ho gaya hai.',
  'focus.completion.feedbackComplete':
    'Aapne apna planned focus time steady discipline ke sath complete kiya.',
  'focus.completion.feedbackPartial':
    'Har focused minute aapki academic preparation ko strong banata hai.',
  'focus.completion.actualFocused': 'Focused Time',
  'focus.completion.plannedDuration': 'Planned Duration',
  'focus.completion.difference': 'Comparison vs Plan',
  'focus.completion.diffExact': 'Exact on target',
  'focus.completion.diffOver': '+{min}m plan se zyada',
  'focus.completion.diffUnder': '{min}m plan mein baaki',
  'focus.completion.pauseCount': 'Pauses Taken',
  'focus.completion.breakDuration': 'Break Duration (Alag)',
  'focus.completion.timeWindow': 'Session Window',
  'focus.completion.notesLabel': 'Session Notes & Reflection',
  'focus.completion.markTimetableCompleted':
    'Linked timetable session ko Completed mark karein',
  'focus.completion.keepTimetableInProgress':
    'Agar baad mein continue karna hai toh In Progress rehne ke liye uncheck karein.',
  'focus.completion.saveAndFinish': 'Done',
  'focus.completion.continueSameSubject': 'Save & Study {subject} Again',
  'focus.completion.startAnotherSubject': 'Save & Switch Subject',
  'focus.completion.returnDashboard': 'Save & Go to Dashboard',
  'focus.completion.returnTimetable': 'Save & Go to Timetable',
  'focus.completion.toastSaved': 'Focus session save ho gaya ({min}m recorded).',

  // Sound & Audio popover
  'focus.sound.buttonLabel': 'Sound',
  'focus.sound.title': 'Sound & Ambience',
  'focus.sound.ambientTitle': 'Ambient Environment',
  'focus.sound.effectsTitle': 'Timer Sound Cues',
  'focus.sound.effectsDesc': 'Start, pause aur completion par subtle chimes',
  'focus.sound.volumeLabel': 'Volume',
  'focus.sound.mute': 'Mute',
  'focus.sound.unmute': 'Unmute',

  // Exit confirmation
  'focus.exitConfirm.title': 'Active focus session se exit karein?',
  'focus.exitConfirm.desc': 'Aap abhi session finish karke save kar sakte hain, ya background mein timer running rakh sakte hain.',
  'focus.exitConfirm.descRunning': 'Aap abhi session finish karke save kar sakte hain, ya background mein timer running rakh sakte hain.',
  'focus.exitConfirm.descPaused': 'Aap abhi session finish karke save kar sakte hain, ya background mein timer paused rakh sakte hain.',
  'focus.exitConfirm.keepRunning': 'Keep Timer Running',
  'focus.exitConfirm.keepPaused': 'Keep Timer Paused',
  'focus.exitConfirm.finishAndExit': 'Finish & Save',
  'focus.exitConfirm.stay': 'Stay Here',

  // Settings dialog
  'focus.settings.title': 'Focus Timer Preferences',
  'focus.settings.subtitle':
    'Default timer modes aur Pomodoro intervals customize karein. Active timer interrupt nahi hoga.',
  'focus.settings.defaultModeLabel': 'Default Timer Mode',
  'focus.settings.defaultCountdownLabel': 'Default Countdown Duration (Minutes)',
  'focus.settings.pomodoroFocusLabel': 'Pomodoro Focus Duration (Minutes)',
  'focus.settings.pomodoroShortBreakLabel': 'Short Break Duration (Minutes)',
  'focus.settings.pomodoroLongBreakLabel': 'Long Break Duration (Minutes)',
  'focus.settings.pomodoroCyclesLabel': 'Long Break se pehle Focus Cycles',
  'focus.settings.autoStartBreaksLabel': 'Focus cycle khatam hone par auto-start break',
  'focus.settings.autoStartFocusLabel': 'Break khatam hone par auto-start next focus cycle',
  'focus.settings.soundEnabledLabel': 'Timer complete hone par gentle chime play karein',
  'focus.settings.browserNotificationsLabel':
    'Timer complete hone par browser notification',
  'focus.settings.requestNotificationPermission': 'Browser Notifications enable karein',
  'focus.settings.distractionFreeDefaultLabel':
    'By default distraction-free view mein Focus Mode kholein',
  'focus.settings.save': 'Preferences save karein',
  'focus.settings.cancel': 'Cancel',
  'focus.settings.savedToast': 'Focus timer preferences update ho gayi.',

  // Session History & Manual Logging
  'focus.history.pageTitle': 'Study Session History & Logs',
  'focus.history.pageSubtitle':
    'Timer se recorded focus sessions aur manually logged study blocks dekhein.',
  'focus.history.backToTimer': 'Focus Timer par wapas',
  'focus.history.metric.todayTimer': "Aaj ka Timer Focus",
  'focus.history.metric.todayManual': "Aaj ke Manual Logs",
  'focus.history.metric.weeklyTotal': 'Pichhle 7 Dino ka Total',
  'focus.history.metric.filteredTotal': 'Filtered Sessions ka Total',
  'focus.history.metric.sessionsCount': '{count} sessions',
  'focus.history.filter.subject': 'Subject ke anusar filter',
  'focus.history.filter.allSubjects': 'Sabhi Subjects',
  'focus.history.filter.method': 'Recording Method',
  'focus.history.filter.allMethods': 'Sabhi Methods',
  'focus.history.filter.methodTimer': 'Timer Recorded',
  'focus.history.filter.methodManual': 'Manually Logged',
  'focus.history.filter.dateFrom': 'From Date',
  'focus.history.filter.dateTo': 'To Date',
  'focus.history.filter.searchPlaceholder': 'Title, subject, topic ya notes se search karein...',
  'focus.history.filter.reset': 'Filters reset karein',
  'focus.history.emptyTitle': 'Abhi tak koi study session record nahi hua',
  'focus.history.emptyDesc':
    'Apna verified study record build karne ke liye focus timer start karein ya study block log karein.',
  'focus.history.badge.timer': 'Timer Focus',
  'focus.history.badge.manual': 'Manual Log',
  'focus.history.badge.completed': 'Completed',
  'focus.history.badge.interrupted': 'Partial / Interrupted',
  'focus.history.editAction': 'Session edit karein',
  'focus.history.deleteAction': 'Session delete karein',
  'focus.history.confirmDeleteTitle': 'Yeh study session delete karein?',
  'focus.history.confirmDeleteDesc':
    'Is session ko delete karne par subject aur daily study totals update ho jayenge.',
  'focus.history.confirmDeleteBtn': 'Session delete karein',
  'focus.history.deletedToast': 'Study session delete ho gaya.',
  'focus.history.updatedToast': 'Study session update ho gaya.',
  'focus.history.editDialogTitle': 'Recorded Study Session edit karein',
  'focus.history.editDurationMinutes': 'Focused Duration (Minutes)',
  'focus.history.manualDialogTitle': 'Manual Study Session log karein',
  'focus.history.manualDialogSubtitle':
    'Offline study time ko timer-verified focus sessions se alag record karein.',
  'focus.history.manualSave': 'Manual Log save karein',
  'focus.history.manualSavedToast': 'Manual study session log ho gaya.',

  // Active banner across app
  'focus.banner.activeLabel': 'Active Focus Timer',
  'focus.banner.returnToFocus': 'Timer kholein',

  // Cross-module labels
  'focus.timetable.actualRecorded': 'Recorded Focus Time',
  'focus.timetable.remainingDuration': 'Remaining vs Plan',
  'focus.timetable.sessionsLinked': '{count} focus sessions linked',
  'focus.topic.startFocus': 'Topic par focus karein',
};
