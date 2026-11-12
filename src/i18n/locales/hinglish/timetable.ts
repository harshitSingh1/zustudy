import type { enTimetable } from '@/i18n/locales/en/timetable';

export const hinglishTimetable: Record<keyof typeof enTimetable, string> = {
  'timetable.page.heading': 'Mera Study Plan',
  'timetable.page.subtitle': 'Chalo aaj ka study day organize karein!',
  'timetable.page.addSession': 'Add Study Session',
  'timetable.page.today': 'Aaj',
  'timetable.page.jumpToDate': 'Date chunein',
  'timetable.page.prevPeriod': 'Pichhla period',
  'timetable.page.nextPeriod': 'Agla period',
  'timetable.page.allSubjects': 'Saare subjects',
  'timetable.page.filterBySubject': 'Subject se filter karein',
  'timetable.page.chooseSubjectHeading': 'Aapke Subjects',
  'timetable.page.chooseSubjectSubtitle':
    'Plan filter karne ya naya session add karne ke liye subject par tap karein.',
  'timetable.page.quickAddForSubject': '{subject} schedule karein',
  'timetable.page.bottomAddHint':
    'Kya aaj ek aur revision ya mock session add karna hai?',

  // Views
  'timetable.views.day': 'Day',
  'timetable.views.week': 'Week',
  'timetable.views.month': 'Month',
  'timetable.views.switcherAria': 'Calendar view mode',

  // Summary bar
  'timetable.summary.plannedTime': 'Planned Today',
  'timetable.summary.plannedForDate': '{date} ka Plan',
  'timetable.summary.completed': 'Completed',
  'timetable.summary.dailyGoal': 'Daily Goal',
  'timetable.summary.remainingQuota': 'Baaki Goal',
  'timetable.summary.subjectBreakdown': 'Subject Breakdown',
  'timetable.summary.sessionsCount': '{total} mein se {completed} done',
  'timetable.summary.sessionsDone': '{count} sessions done',
  'timetable.summary.noSessionsDone': '0 sessions done',
  'timetable.summary.goalProgress': 'Daily goal ka {percent}% planned hai',
  'timetable.summary.goalReached': 'Daily goal poora ho gaya!',
  'timetable.summary.ViewingSelectedDay': '{date} ka plan dikh raha hai',
  'timetable.summary.minutesShort': '{minutes}m',
  'timetable.summary.hoursMinutes': '{hours}h {minutes}m',
  'timetable.summary.hoursOnly': '{hours}h',

  // Calendar grid & timeline
  'timetable.calendar.allDay': 'Fixed Commitments',
  'timetable.calendar.clickSlotToCreate':
    'Study session add karne ke liye kisi bhi time slot par tap karein',
  'timetable.calendar.dragHint': 'Move ya resize karne ke liye drag karein',
  'timetable.calendar.moreSessions': '+{count} aur',
  'timetable.calendar.noSessionsDay': 'Aapka din free hai!',
  'timetable.calendar.noSessionsDaySubtitle':
    'Apna pehla study session add karein aur apna timetable banayein.',
  'timetable.calendar.emptyWeek':
    'Is week abhi koi study session scheduled nahi hai.',
  'timetable.calendar.emptyWeekSubtitle':
    'Upar subject chunein ya Add Study Session par click karke apna week plan karein.',
  'timetable.calendar.currentTime': 'Abhi ka time',
  'timetable.calendar.commitmentBadge': 'Commitment',
  'timetable.calendar.recurringBadge': 'Repeats',
  'timetable.calendar.breakLabel': '+{minutes}m break',
  'timetable.calendar.timelineHeading': 'Aaj ka Study Timeline',
  'timetable.calendar.selectedDayTimelineHeading': '{date} ka Study Timeline',
  'timetable.calendar.sessionsScheduledCount': '{count} sessions scheduled',
  'timetable.calendar.freeDayBadge': 'Free Day',
  'timetable.calendar.plannedBadge': '{duration} planned',

  // Statuses
  'timetable.status.planned': 'Planned',
  'timetable.status.in_progress': 'In Progress',
  'timetable.status.completed': 'Completed',
  'timetable.status.skipped': 'Skipped',
  'timetable.status.missed': 'Missed',
  'timetable.status.rescheduled': 'Rescheduled',

  // Session Types
  'timetable.sessionType.study': 'Concept Study',
  'timetable.sessionType.revision': 'Revision',
  'timetable.sessionType.practice': 'Practice Questions',
  'timetable.sessionType.mock_test': 'Mock Test',
  'timetable.sessionType.college_work': 'College / Class Work',
  'timetable.sessionType.other': 'Other Study',
  'timetable.sessionType.break': 'Break / Buffer',

  // Priorities
  'timetable.priority.low': 'Low Priority',
  'timetable.priority.medium': 'Medium Priority',
  'timetable.priority.high': 'High Priority',
  'timetable.priority.critical': 'Critical Priority',

  // Recurrence
  'timetable.recurrence.none': 'Repeat nahi hota',
  'timetable.recurrence.daily': 'Rozana (Daily)',
  'timetable.recurrence.weekdays': 'Weekdays (Mon se Fri)',
  'timetable.recurrence.weekly': 'Weekly',
  'timetable.recurrence.custom_weekdays': 'Chune hue weekdays',
  'timetable.recurrence.monthly': 'Monthly usi date par',
  'timetable.recurrence.endNever': 'Chalta rahega (no end date)',
  'timetable.recurrence.endOnDate': 'Is date tak',
  'timetable.recurrence.endAfterCount': 'Itne sessions ke baad',
  'timetable.recurrence.occurrencesUnit': 'sessions',
  'timetable.recurrence.summary.daily': 'Rozana repeat hota hai',
  'timetable.recurrence.summary.weekdays':
    'Weekdays (Mon se Fri) repeat hota hai',
  'timetable.recurrence.summary.weekly': 'Weekly repeat hota hai',
  'timetable.recurrence.summary.custom_weekdays':
    'Chune hue weekdays par repeat hota hai',
  'timetable.recurrence.summary.monthly': 'Monthly repeat hota hai',

  // Weekdays short
  'timetable.weekday.sun': 'Sun',
  'timetable.weekday.mon': 'Mon',
  'timetable.weekday.tue': 'Tue',
  'timetable.weekday.wed': 'Wed',
  'timetable.weekday.thu': 'Thu',
  'timetable.weekday.fri': 'Fri',
  'timetable.weekday.sat': 'Sat',

  // Create / Edit Dialog
  'timetable.dialog.createTitle': 'Add Study Session',
  'timetable.dialog.editTitle': 'Edit Study Session',
  'timetable.dialog.subtitle': 'Chunein aap kya aur kab padhna chahte hain.',
  'timetable.dialog.titleLabel': 'Session Title',
  'timetable.dialog.titlePlaceholder':
    'e.g., Quantitative Aptitude Study Session',
  'timetable.dialog.defaultTitleTemplate': '{subject} Study Session',
  'timetable.dialog.defaultTitleWithTopic': '{subject}: {topic}',
  'timetable.dialog.subjectLabel': 'Subject',
  'timetable.dialog.selectSubject': 'Subject chunein',
  'timetable.dialog.topicLabel': 'Topic (Optional)',
  'timetable.dialog.noTopic': 'Koi specific topic nahi',
  'timetable.dialog.chooseTopic': 'Topic chunein',
  'timetable.dialog.sessionTypeLabel': 'Session Type',
  'timetable.dialog.priorityLabel': 'Priority',
  'timetable.dialog.dateLabel': 'Date',
  'timetable.dialog.startTimeLabel': 'Start Time',
  'timetable.dialog.endTimeLabel': 'End Time',
  'timetable.dialog.durationLabel': 'Duration',
  'timetable.dialog.durationCustom': 'Custom',
  'timetable.dialog.durationPreset30': '30m',
  'timetable.dialog.durationPreset45': '45m',
  'timetable.dialog.durationPreset60': '1h',
  'timetable.dialog.durationPreset90': '1.5h',
  'timetable.dialog.durationPreset120': '2h',
  'timetable.dialog.breakDurationLabel': 'Break After (minutes)',
  'timetable.dialog.calculatedDuration': 'Calculated Duration',
  'timetable.dialog.colorLabel': 'Color Accent',
  'timetable.dialog.recurrenceLabel': 'Repeat Schedule',
  'timetable.dialog.recurrenceDaysLabel': 'In dinon par repeat karein',
  'timetable.dialog.recurrenceEndLabel': 'Ends',
  'timetable.dialog.recurrenceUntilDate': 'End date',
  'timetable.dialog.recurrenceCount': 'Max occurrences',
  'timetable.dialog.notesLabel': 'Study Notes / Target',
  'timetable.dialog.notesPlaceholder':
    'Chapter numbers, question targets ya key formulas jo cover karne hain...',
  'timetable.dialog.tagsLabel': 'Tags (comma se alag karein)',
  'timetable.dialog.tagsPlaceholder':
    'e.g., high-weightage, pyq, formula-sheet',
  'timetable.dialog.moreOptions': 'More Options',
  'timetable.dialog.hideOptions': 'Fewer Options',
  'timetable.dialog.moreOptionsHint':
    'Title, repeat schedule, session type, notes aur priority',
  'timetable.dialog.suggestedSlotHint':
    'Next free study slot automatically select kiya gaya hai',
  'timetable.dialog.saveCreate': 'Save Study Session',
  'timetable.dialog.saveChanges': 'Save Study Session',
  'timetable.dialog.cancel': 'Cancel',

  // Legacy form keys
  'timetable.form.cancel': 'Cancel',
  'timetable.form.saveUpdate': 'Save Changes',

  // Toasts
  'timetable.toast.created': 'Study session aapke plan mein add ho gaya.',
  'timetable.toast.updated': 'Study session update ho gaya.',
  'timetable.toast.deleted': 'Study session hata diya gaya.',
  'timetable.toast.duplicated': 'Study session duplicate ho gaya.',
  'timetable.toast.statusUpdated': 'Session status update ho gaya.',

  // Validation & Conflicts
  'timetable.validation.titleRequired': 'Please session ka title enter karein.',
  'timetable.validation.subjectRequired': 'Please ek subject select karein.',
  'timetable.validation.dateRequired': 'Please ek valid date chunein.',
  'timetable.validation.invalidTimeRange':
    'End time start time ke baad hona chahiye (minimum 15 minutes).',
  'timetable.validation.SelectAtLeastOneWeekday':
    'Please week ka kam se kam ek din select karein.',
  'timetable.conflict.warningTitle': 'Schedule Overlap Mila Hai',
  'timetable.conflict.bannerTitleHard': 'Schedule overlap mila hai',
  'timetable.conflict.bannerTitleSoft': 'Availability reminder',
  'timetable.conflict.sessionOverlap':
    '"{title}" ({start} to {end}) ke saath overlap ho raha hai.',
  'timetable.conflict.commitmentOverlap':
    'Aapke fixed commitment "{title}" ({start} to {end}) ke saath overlap hai.',
  'timetable.conflict.outsidePreferredWindow':
    'Aapke preferred study windows ({periods}) ke bahar hai, par aap phir bhi ise schedule kar sakte hain.',
  'timetable.conflict.exceedsDailyAvailable':
    'Is din ka total planned study ({planned}m) aapki daily available capacity ({available}m) se zyada hai.',

  // Detail Dialog & Quick Actions
  'timetable.detail.dialogTitle': 'Study Session Details',
  'timetable.detail.subjectLabel': 'Subject',
  'timetable.detail.dateLabel': 'Date',
  'timetable.detail.timeLabel': 'Start & End Time',
  'timetable.detail.statusLabel': 'Current Status',
  'timetable.detail.scheduledTime': 'Scheduled Time',
  'timetable.detail.duration': 'Duration',
  'timetable.detail.breakAfter': '+{min}m break',
  'timetable.detail.timeRange': '{start} to {end} ({duration})',
  'timetable.detail.actualTime': 'Actual padhai: {minutes}m',
  'timetable.detail.topic': 'Topic',
  'timetable.detail.notes': 'Study Notes',
  'timetable.detail.tags': 'Tags',
  'timetable.detail.recurrenceInfo': 'Recurring session ({frequency})',
  'timetable.detail.startStudying': 'Start Studying',
  'timetable.detail.startFocus': 'Start Studying',
  'timetable.detail.markCompleted': 'Mark Completed',
  'timetable.detail.markInProgress': 'Mark In Progress',
  'timetable.detail.markSkipped': 'Skip Session',
  'timetable.detail.markPlanned': 'Reset to Planned',
  'timetable.detail.editSession': 'Edit',
  'timetable.detail.reschedule': 'Reschedule',
  'timetable.detail.rescheduleTitle': 'Nayi date aur time chunein',
  'timetable.detail.rescheduleSave': 'Save New Time',
  'timetable.detail.deleteSession': 'Delete',
  'timetable.detail.deleteConfirmPrompt':
    'Kya aap sach mein is study session ko delete karna chahte hain?',
  'timetable.detail.quickAdjustTitle': 'Quick Schedule Adjustments',
  'timetable.detail.nudgeEarlier': '15m Earlier',
  'timetable.detail.nudgeLater': '15m Later',
  'timetable.detail.shorten15': '-15m Duration',
  'timetable.detail.extend15': '+15m Duration',
  'timetable.detail.movePrevDay': 'Previous Day',
  'timetable.detail.moveNextDay': 'Next Day',
  'timetable.detail.moveToDateLabel': 'Is date par shift karein',
  'timetable.detail.moveApply': 'Move',
  'timetable.detail.confirmDelete': 'Confirm Delete',
  'timetable.detail.rescheduleNextSlot': '+1 Hour aage karein',
  'timetable.detail.rescheduleTomorrow': 'Kal par shift karein',
  'timetable.detail.duplicate': 'Duplicate',
  'timetable.detail.edit': 'Edit',
  'timetable.detail.delete': 'Delete',

  // Custom Subject Management
  'timetable.subject.addButton': '+ Add Subject',
  'timetable.subject.addDialogTitle': 'Add Custom Subject',
  'timetable.subject.editDialogTitle': 'Edit Subject',
  'timetable.subject.dialogSubtitle':
    'Apne timetable aur session selector mein naya subject add karein.',
  'timetable.subject.nameLabel': 'Subject Name',
  'timetable.subject.namePlaceholder': 'e.g., Descriptive Writing ya Static GK',
  'timetable.subject.saveAdd': 'Add Subject',
  'timetable.subject.saveEdit': 'Save Subject',
  'timetable.subject.editAction': 'Edit {subject}',
  'timetable.subject.removeAction': 'Remove {subject}',
  'timetable.subject.deleteDialogTitle': 'Subject Remove Karein?',
  'timetable.subject.deleteDialogSubtitle':
    'Kya aap "{subject}" ko Your Subjects se hatana chahte hain?',
  'timetable.subject.deleteImpactNotice':
    '"{subject}" ke {timetableCount} scheduled timetable sessions aur {recordedCount} recorded study sessions aapki study history mein safe rahenge.',
  'timetable.subject.deleteNoImpactNotice':
    'Koi bhi scheduled ya recorded study session delete nahi hoga.',
  'timetable.subject.confirmDelete': 'Remove Subject',
  'timetable.subject.toastCreated': 'Subject aapke study plan mein add ho gaya.',
  'timetable.subject.toastUpdated': 'Subject update ho gaya.',
  'timetable.subject.toastDeleted': 'Subject active list se hata diya gaya.',
  'timetable.subject.errorEmpty': 'Please ek subject name enter karein.',
  'timetable.subject.errorDuplicate':
    'Is naam ka subject aapki list mein pehle se hai.',

  // Recurring Scope Dialog
  'timetable.scope.title': 'Recurring Session Update Karein',
  'timetable.scope.editTitle': 'Recurring Session Update Karein',
  'timetable.scope.deleteTitle': 'Recurring Session Delete Karein',
  'timetable.scope.confirmDeleteSeries':
    'Kya aap sach mein is repeating series ke saare sessions delete karna chahte hain?',
  'timetable.scope.description':
    'Yeh study session ek repeating schedule ka hissa hai. Aap yeh change kaise apply karna chahte hain?',
  'timetable.scope.single': 'Sirf yeh session',
  'timetable.scope.singleDesc':
    'Sirf {date} wala session badlega. Baaki dates waise hi rahengi.',
  'timetable.scope.singleHint':
    'Sirf {date} wala session badlega. Baaki dates waise hi rahengi.',
  'timetable.scope.following': 'Yeh aur aage ke saare sessions',
  'timetable.scope.followingDesc':
    '{date} aur uske aage ke sessions update honge, purana record safe rahega.',
  'timetable.scope.future': 'Yeh aur aage ke saare sessions',
  'timetable.scope.futureHint':
    '{date} aur uske aage ke sessions update honge, purana record safe rahega.',
  'timetable.scope.all': 'Series ke saare sessions',
  'timetable.scope.allDesc':
    'Is repeating schedule ke har occurrence ko update karega.',
  'timetable.scope.allHint':
    'Is repeating schedule ke har occurrence ko update karega.',
  'timetable.scope.confirm': 'Apply Change',
};
