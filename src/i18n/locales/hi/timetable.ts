import type { enTimetable } from '@/i18n/locales/en/timetable';

export const hiTimetable: Record<keyof typeof enTimetable, string> = {
  'timetable.page.heading': 'मेरी अध्ययन योजना',
  'timetable.page.subtitle': 'आइए आज की पढ़ाई को आसान और व्यवस्थित बनाएं!',
  'timetable.page.addSession': 'अध्ययन सत्र जोड़ें',
  'timetable.page.today': 'आज',
  'timetable.page.jumpToDate': 'तारीख चुनें',
  'timetable.page.prevPeriod': 'पिछली अवधि',
  'timetable.page.nextPeriod': 'अगली अवधि',
  'timetable.page.allSubjects': 'सभी विषय',
  'timetable.page.filterBySubject': 'विषय के अनुसार फ़िल्टर करें',
  'timetable.page.chooseSubjectHeading': 'आपके विषय',
  'timetable.page.chooseSubjectSubtitle':
    'योजना फ़िल्टर करने या नया सत्र जोड़ने के लिए किसी विषय पर टैप करें।',
  'timetable.page.quickAddForSubject': '{subject} शेड्यूल करें',
  'timetable.page.bottomAddHint':
    'क्या आज एक और रिवीजन या मॉक सत्र जोड़ना चाहते हैं?',

  // Views
  'timetable.views.day': 'दिन',
  'timetable.views.week': 'सप्ताह',
  'timetable.views.month': 'महीना',
  'timetable.views.switcherAria': 'कैलेंडर दृश्य मोड',

  // Summary bar
  'timetable.summary.plannedTime': 'आज की योजना',
  'timetable.summary.plannedForDate': '{date} की योजना',
  'timetable.summary.completed': 'पूर्ण सत्र',
  'timetable.summary.dailyGoal': 'दैनिक लक्ष्य',
  'timetable.summary.remainingQuota': 'शेष लक्ष्य',
  'timetable.summary.subjectBreakdown': 'विषयवार समय विभाजन',
  'timetable.summary.sessionsCount': '{total} में से {completed} पूर्ण',
  'timetable.summary.sessionsDone': '{count} सत्र पूरे हुए',
  'timetable.summary.noSessionsDone': '0 सत्र पूरे हुए',
  'timetable.summary.goalProgress': 'दैनिक लक्ष्य का {percent}% नियोजित',
  'timetable.summary.goalReached': 'दैनिक लक्ष्य पूरा हुआ!',
  'timetable.summary.ViewingSelectedDay': '{date} की समय-सारणी',
  'timetable.summary.minutesShort': '{minutes} मि',
  'timetable.summary.hoursMinutes': '{hours} घं {minutes} मि',
  'timetable.summary.hoursOnly': '{hours} घं',

  // Calendar grid & timeline
  'timetable.calendar.allDay': 'निश्चित प्रतिबद्धताएं',
  'timetable.calendar.clickSlotToCreate':
    'अध्ययन सत्र जोड़ने के लिए किसी भी समय स्लॉट पर टैप करें',
  'timetable.calendar.dragHint': 'बदलने या समय बढ़ाने के लिए खींचें',
  'timetable.calendar.moreSessions': '+{count} और',
  'timetable.calendar.noSessionsDay': 'आपका दिन खाली है!',
  'timetable.calendar.noSessionsDaySubtitle':
    'अपना पहला अध्ययन सत्र जोड़ें और अपनी समय-सारणी बनाएं।',
  'timetable.calendar.emptyWeek':
    'इस सप्ताह अभी कोई अध्ययन सत्र निर्धारित नहीं है।',
  'timetable.calendar.emptyWeekSubtitle':
    'ऊपर कोई विषय चुनें या अपना सप्ताह प्लान करने के लिए अध्ययन सत्र जोड़ें पर क्लिक करें।',
  'timetable.calendar.currentTime': 'वर्तमान समय',
  'timetable.calendar.commitmentBadge': 'प्रतिबद्धता',
  'timetable.calendar.recurringBadge': 'दोहराव',
  'timetable.calendar.breakLabel': '+{minutes} मि विराम',
  'timetable.calendar.timelineHeading': 'आज की अध्ययन समय-रेखा',
  'timetable.calendar.selectedDayTimelineHeading': '{date} की अध्ययन समय-रेखा',
  'timetable.calendar.sessionsScheduledCount': '{count} सत्र निर्धारित',
  'timetable.calendar.freeDayBadge': 'खाली दिन',
  'timetable.calendar.plannedBadge': '{duration} नियोजित',

  // Statuses
  'timetable.status.planned': 'नियोजित',
  'timetable.status.in_progress': 'जारी है',
  'timetable.status.completed': 'पूर्ण',
  'timetable.status.skipped': 'छोड़ा गया',
  'timetable.status.missed': 'छूट गया',
  'timetable.status.rescheduled': 'पुनर्निर्धारित',

  // Session Types
  'timetable.sessionType.study': 'अवधारणा अध्ययन',
  'timetable.sessionType.revision': 'पुनरावृत्ति (Revision)',
  'timetable.sessionType.practice': 'अभ्यास प्रश्न',
  'timetable.sessionType.mock_test': 'मॉक टेस्ट',
  'timetable.sessionType.college_work': 'कॉलेज / कक्षा कार्य',
  'timetable.sessionType.other': 'अन्य अध्ययन',
  'timetable.sessionType.break': 'विराम / बफ़र',

  // Priorities
  'timetable.priority.low': 'कम प्राथमिकता',
  'timetable.priority.medium': 'मध्यम प्राथमिकता',
  'timetable.priority.high': 'उच्च प्राथमिकता',
  'timetable.priority.critical': 'अति महत्वपूर्ण',

  // Recurrence
  'timetable.recurrence.none': 'दोहराया नहीं जाता',
  'timetable.recurrence.daily': 'प्रतिदिन',
  'timetable.recurrence.weekdays': 'सोमवार से शुक्रवार',
  'timetable.recurrence.weekly': 'साप्ताहिक',
  'timetable.recurrence.custom_weekdays': 'चयनित सप्ताह के दिन',
  'timetable.recurrence.monthly': 'मासिक (उसी तारीख को)',
  'timetable.recurrence.endNever': 'निरंतर (कोई अंतिम तिथि नहीं)',
  'timetable.recurrence.endOnDate': 'इस तिथि तक',
  'timetable.recurrence.endAfterCount': 'सत्रों की संख्या के बाद',
  'timetable.recurrence.occurrencesUnit': 'सत्र',
  'timetable.recurrence.summary.daily': 'प्रतिदिन दोहराया जाता है',
  'timetable.recurrence.summary.weekdays': 'सोमवार से शुक्रवार दोहराया जाता है',
  'timetable.recurrence.summary.weekly': 'साप्ताहिक दोहराया जाता है',
  'timetable.recurrence.summary.custom_weekdays':
    'चयनित दिनों पर दोहराया जाता है',
  'timetable.recurrence.summary.monthly': 'मासिक दोहराया जाता है',

  // Weekdays short
  'timetable.weekday.sun': 'रवि',
  'timetable.weekday.mon': 'सोम',
  'timetable.weekday.tue': 'मंगल',
  'timetable.weekday.wed': 'बुध',
  'timetable.weekday.thu': 'गुरु',
  'timetable.weekday.fri': 'शुक्र',
  'timetable.weekday.sat': 'शनि',

  // Create / Edit Dialog
  'timetable.dialog.createTitle': 'अध्ययन सत्र जोड़ें',
  'timetable.dialog.editTitle': 'अध्ययन सत्र संपादित करें',
  'timetable.dialog.subtitle': 'चुनें कि आप क्या और कब पढ़ना चाहते हैं।',
  'timetable.dialog.titleLabel': 'सत्र का शीर्षक',
  'timetable.dialog.titlePlaceholder':
    'उदा., मात्रात्मक अभियोग्यता अध्ययन सत्र',
  'timetable.dialog.defaultTitleTemplate': '{subject} अध्ययन सत्र',
  'timetable.dialog.defaultTitleWithTopic': '{subject}: {topic}',
  'timetable.dialog.subjectLabel': 'विषय',
  'timetable.dialog.selectSubject': 'विषय चुनें',
  'timetable.dialog.topicLabel': 'टॉपिक (वैकल्पिक)',
  'timetable.dialog.noTopic': 'कोई विशिष्ट टॉपिक नहीं',
  'timetable.dialog.chooseTopic': 'टॉपिक चुनें',
  'timetable.dialog.sessionTypeLabel': 'सत्र प्रकार',
  'timetable.dialog.priorityLabel': 'प्राथमिकता',
  'timetable.dialog.dateLabel': 'तारीख',
  'timetable.dialog.startTimeLabel': 'प्रारंभ समय',
  'timetable.dialog.endTimeLabel': 'समाप्ति समय',
  'timetable.dialog.durationLabel': 'अवधि',
  'timetable.dialog.durationCustom': 'कस्टम',
  'timetable.dialog.durationPreset30': '30 मि',
  'timetable.dialog.durationPreset45': '45 मि',
  'timetable.dialog.durationPreset60': '1 घं',
  'timetable.dialog.durationPreset90': '1.5 घं',
  'timetable.dialog.durationPreset120': '2 घं',
  'timetable.dialog.breakDurationLabel': 'सत्र के बाद विराम (मिनट)',
  'timetable.dialog.calculatedDuration': 'कुल अवधि',
  'timetable.dialog.colorLabel': 'रंग थीम',
  'timetable.dialog.recurrenceLabel': 'दोहराव अनुसूची',
  'timetable.dialog.recurrenceDaysLabel': 'इन दिनों पर दोहराएं',
  'timetable.dialog.recurrenceEndLabel': 'समाप्ति',
  'timetable.dialog.recurrenceUntilDate': 'अंतिम तिथि',
  'timetable.dialog.recurrenceCount': 'अधिकतम आवृत्तियां',
  'timetable.dialog.notesLabel': 'अध्ययन नोट्स / लक्ष्य',
  'timetable.dialog.notesPlaceholder':
    'अध्याय संख्या, प्रश्नों का लक्ष्य या मुख्य सूत्र...',
  'timetable.dialog.tagsLabel': 'टैग (अल्पविराम से अलग करें)',
  'timetable.dialog.tagsPlaceholder': 'उदा., high-weightage, pyq, सूत्र',
  'timetable.dialog.moreOptions': 'अधिक विकल्प',
  'timetable.dialog.hideOptions': 'कम विकल्प',
  'timetable.dialog.moreOptionsHint':
    'शीर्षक, दोहराव, सत्र प्रकार, नोट्स और प्राथमिकता',
  'timetable.dialog.suggestedSlotHint': 'अगला खाली समय स्लॉट स्वतः चुना गया है',
  'timetable.dialog.saveCreate': 'अध्ययन सत्र सहेजें',
  'timetable.dialog.saveChanges': 'अध्ययन सत्र सहेजें',
  'timetable.dialog.cancel': 'रद्द करें',

  // Legacy form keys
  'timetable.form.cancel': 'रद्द करें',
  'timetable.form.saveUpdate': 'बदलाव सहेजें',

  // Toasts
  'timetable.toast.created': 'अध्ययन सत्र आपकी योजना में जोड़ दिया गया।',
  'timetable.toast.updated': 'अध्ययन सत्र अपडेट किया गया।',
  'timetable.toast.deleted': 'अध्ययन सत्र हटाया गया।',
  'timetable.toast.duplicated': 'अध्ययन सत्र की कॉपी बनाई गई।',
  'timetable.toast.statusUpdated': 'सत्र की स्थिति अपडेट की गई।',

  // Validation & Conflicts
  'timetable.validation.titleRequired': 'कृपया सत्र का शीर्षक दर्ज करें।',
  'timetable.validation.subjectRequired': 'कृपया एक विषय चुनें।',
  'timetable.validation.dateRequired': 'कृपया एक मान्य तारीख चुनें।',
  'timetable.validation.invalidTimeRange':
    'समाप्ति समय प्रारंभ समय के बाद होना चाहिए (न्यूनतम 15 मिनट)।',
  'timetable.validation.SelectAtLeastOneWeekday':
    'कृपया सप्ताह का कम से कम एक दिन चुनें।',
  'timetable.conflict.warningTitle': 'समय टकराव मिला',
  'timetable.conflict.bannerTitleHard': 'समय टकराव मिला',
  'timetable.conflict.bannerTitleSoft': 'उपलब्धता अनुस्मारक',
  'timetable.conflict.sessionOverlap':
    '"{title}" ({start} – {end}) के साथ समय टकरा रहा है।',
  'timetable.conflict.commitmentOverlap':
    'आपकी निश्चित प्रतिबद्धता "{title}" ({start} – {end}) के साथ टकराव है।',
  'timetable.conflict.outsidePreferredWindow':
    'आपके पसंदीदा अध्ययन समय ({periods}) से बाहर है, फिर भी आप इसे शेड्यूल कर सकते हैं।',
  'timetable.conflict.exceedsDailyAvailable':
    'इस दिन कुल नियोजित समय ({planned} मि) आपकी दैनिक उपलब्ध क्षमता ({available} मि) से अधिक है।',

  // Detail Dialog & Quick Actions
  'timetable.detail.dialogTitle': 'अध्ययन सत्र विवरण',
  'timetable.detail.subjectLabel': 'विषय',
  'timetable.detail.dateLabel': 'तारीख',
  'timetable.detail.timeLabel': 'प्रारंभ और समाप्ति समय',
  'timetable.detail.statusLabel': 'वर्तमान स्थिति',
  'timetable.detail.scheduledTime': 'निर्धारित समय',
  'timetable.detail.duration': 'अवधि',
  'timetable.detail.breakAfter': '+{min} मि विराम',
  'timetable.detail.timeRange': '{start} – {end} ({duration})',
  'timetable.detail.actualTime': 'वास्तविक अध्ययन: {minutes} मि',
  'timetable.detail.topic': 'टॉपिक',
  'timetable.detail.notes': 'अध्ययन नोट्स',
  'timetable.detail.tags': 'टैग',
  'timetable.detail.recurrenceInfo': 'दोहराया जाने वाला सत्र ({frequency})',
  'timetable.detail.startStudying': 'पढ़ाई शुरू करें',
  'timetable.detail.startFocus': 'पढ़ाई शुरू करें',
  'timetable.detail.markCompleted': 'पूर्ण चिह्नित करें',
  'timetable.detail.markInProgress': 'जारी चिह्नित करें',
  'timetable.detail.markSkipped': 'सत्र छोड़ें',
  'timetable.detail.markPlanned': 'नियोजित पर रीसेट करें',
  'timetable.detail.editSession': 'संपादित करें',
  'timetable.detail.reschedule': 'समय बदलें (Reschedule)',
  'timetable.detail.rescheduleTitle': 'नई तारीख और समय चुनें',
  'timetable.detail.rescheduleSave': 'नया समय सहेजें',
  'timetable.detail.deleteSession': 'हटाएं',
  'timetable.detail.deleteConfirmPrompt':
    'क्या आप वाकई इस अध्ययन सत्र को हटाना चाहते हैं?',
  'timetable.detail.quickAdjustTitle': 'त्वरित समय समायोजन',
  'timetable.detail.nudgeEarlier': '15 मि पहले',
  'timetable.detail.nudgeLater': '15 मि बाद',
  'timetable.detail.shorten15': '-15 मि अवधि',
  'timetable.detail.extend15': '+15 मि अवधि',
  'timetable.detail.movePrevDay': 'पिछला दिन',
  'timetable.detail.moveNextDay': 'अगला दिन',
  'timetable.detail.moveToDateLabel': 'इस तारीख पर ले जाएं',
  'timetable.detail.moveApply': 'ले जाएं',
  'timetable.detail.confirmDelete': 'हटाने की पुष्टि करें',
  'timetable.detail.rescheduleNextSlot': '+1 घंटा आगे बढ़ाएं',
  'timetable.detail.rescheduleTomorrow': 'कल पर ले जाएं',
  'timetable.detail.duplicate': 'कॉपी बनाएं',
  'timetable.detail.edit': 'संपादित करें',
  'timetable.detail.delete': 'हटाएं',

  // Custom Subject Management
  'timetable.subject.addButton': '+ विषय जोड़ें',
  'timetable.subject.addDialogTitle': 'नया विषय जोड़ें',
  'timetable.subject.editDialogTitle': 'विषय संपादित करें',
  'timetable.subject.dialogSubtitle':
    'अपनी समय-सारणी और सत्र चयनकर्ता में एक कस्टम विषय जोड़ें।',
  'timetable.subject.nameLabel': 'विषय का नाम',
  'timetable.subject.namePlaceholder': 'उदा., वर्णनात्मक लेखन या स्टैटिक जीके',
  'timetable.subject.saveAdd': 'विषय जोड़ें',
  'timetable.subject.saveEdit': 'विषय सहेजें',
  'timetable.subject.editAction': '{subject} संपादित करें',
  'timetable.subject.removeAction': '{subject} हटाएं',
  'timetable.subject.deleteDialogTitle': 'विषय हटाएं?',
  'timetable.subject.deleteDialogSubtitle':
    'क्या आप वाकई "{subject}" को अपने विषयों से हटाना चाहते हैं?',
  'timetable.subject.deleteImpactNotice':
    '"{subject}" के {timetableCount} निर्धारित सत्र और {recordedCount} रिकॉर्ड किए गए अध्ययन सत्र आपके इतिहास में सुरक्षित रहेंगे।',
  'timetable.subject.deleteNoImpactNotice':
    'कोई भी निर्धारित या रिकॉर्ड किया गया अध्ययन सत्र समाप्त नहीं होगा।',
  'timetable.subject.confirmDelete': 'विषय हटाएं',
  'timetable.subject.toastCreated': 'विषय आपकी अध्ययन योजना में जोड़ दिया गया।',
  'timetable.subject.toastUpdated': 'विषय अपडेट किया गया।',
  'timetable.subject.toastDeleted': 'विषय सक्रिय सूची से हटाया गया।',
  'timetable.subject.errorEmpty': 'कृपया विषय का नाम दर्ज करें।',
  'timetable.subject.errorDuplicate':
    'इस नाम का विषय आपकी सूची में पहले से मौजूद है।',

  // Recurring Scope Dialog
  'timetable.scope.title': 'दोहराए जाने वाले सत्र को अपडेट करें',
  'timetable.scope.editTitle': 'दोहराए जाने वाले सत्र को अपडेट करें',
  'timetable.scope.deleteTitle': 'दोहराए जाने वाले सत्र को हटाएं',
  'timetable.scope.confirmDeleteSeries':
    'क्या आप वाकई इस श्रृंखला के सभी सत्रों को हटाना चाहते हैं?',
  'timetable.scope.description':
    'यह अध्ययन सत्र एक दोहराव श्रृंखला का हिस्सा है। आप यह बदलाव कैसे लागू करना चाहते हैं?',
  'timetable.scope.single': 'केवल यह सत्र',
  'timetable.scope.singleDesc':
    'केवल {date} के सत्र में बदलाव होगा। अन्य तिथियां अपरिवर्तित रहेंगी।',
  'timetable.scope.singleHint':
    'केवल {date} के सत्र में बदलाव होगा। अन्य तिथियां अपरिवर्तित रहेंगी।',
  'timetable.scope.following': 'यह और आगे के सभी सत्र',
  'timetable.scope.followingDesc':
    '{date} से आगे के सत्र अपडेट होंगे जबकि पिछला इतिहास सुरक्षित रहेगा।',
  'timetable.scope.future': 'यह और आगे के सभी सत्र',
  'timetable.scope.futureHint':
    '{date} से आगे के सत्र अपडेट होंगे जबकि पिछला इतिहास सुरक्षित रहेगा।',
  'timetable.scope.all': 'श्रृंखला के सभी सत्र',
  'timetable.scope.allDesc':
    'इस दोहराव अनुसूची के प्रत्येक सत्र पर लागू होगा।',
  'timetable.scope.allHint':
    'इस दोहराव अनुसूची के प्रत्येक सत्र पर लागू होगा।',
  'timetable.scope.confirm': 'बदलाव लागू करें',
};
