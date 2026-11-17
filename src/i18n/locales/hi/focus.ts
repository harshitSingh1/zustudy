import type { enFocus } from '@/i18n/locales/en/focus';

export const hiFocus: Record<keyof typeof enFocus, string> = {
  'focus.pageTitle': 'फ़ोकस मोड',
  'focus.pageSubtitle':
    'स्टॉपवॉच, काउंटडाउन और पोमोडोरो फ़ोकस चक्रों के साथ सटीक अध्ययन टाइमर।',
  'focus.nav.timer': 'फ़ोकस टाइमर',
  'focus.nav.history': 'सेशन इतिहास',
  'focus.action.exitFocus': 'बाहर निकलें',
  'focus.action.distractionFreeOn': 'डिस्ट्रैक्शन-फ़्री दृश्य',
  'focus.action.distractionFreeOff': 'पूरा वर्कस्पेस दिखाएँ',
  'focus.action.openSettings': 'टाइमर सेटिंग्स',
  'focus.action.openHistory': 'सेशन इतिहास',
  'focus.action.logManual': 'मैनुअल पढ़ाई दर्ज करें',

  // Modes
  'focus.mode.stopwatch': 'स्टॉपवॉच',
  'focus.mode.stopwatchDesc': 'केंद्रित अध्ययन समय को स्वतंत्र रूप से ट्रैक करें।',
  'focus.mode.countdown': 'काउंटडाउन',
  'focus.mode.countdownDesc': 'लक्षित समय अवधि के लिए अलर्ट के साथ पढ़ाई करें।',
  'focus.mode.pomodoro': 'पोमोडोरो',
  'focus.mode.pomodoroDesc': 'आरामदायक ब्रेक के साथ संरचित फ़ोकस अंतराल।',

  // Status labels
  'focus.status.idle': 'फ़ोकस के लिए तैयार',
  'focus.status.running': 'फ़ोकस जारी है',
  'focus.status.paused': 'रोका गया',
  'focus.status.break_running': 'ब्रेक समय',
  'focus.status.break_paused': 'ब्रेक रोका गया',
  'focus.status.completed': 'सेशन पूरा हुआ',
  'focus.status.interrupted': 'अधूरा सेशन मिला',

  // Setup panel
  'focus.setup.title': 'सेशन सेटअप',
  'focus.setup.subjectLabel': 'विषय',
  'focus.setup.topicLabel': 'टॉपिक (वैकल्पिक)',
  'focus.setup.noTopic': 'सामान्य विषय अध्ययन',
  'focus.setup.sessionTitleLabel': 'सेशन शीर्षक',
  'focus.setup.sessionTitlePlaceholder': 'उदा., इलेक्ट्रोस्टैटिक्स प्रश्न अभ्यास',
  'focus.setup.sessionTypeLabel': 'सेशन प्रकार',
  'focus.setup.durationLabel': 'अवधि',
  'focus.setup.customDurationLabel': 'कस्टम (मिनट)',
  'focus.setup.customDurationError': 'कृपया 1 से 360 मिनट के बीच मान्य समय दर्ज करें।',
  'focus.setup.linkedTimetableBadge': 'टाइमटेबल सेशन से जुड़ा',
  'focus.setup.unlinkTimetable': 'अलग करें',
  'focus.setup.pomodoroSummary':
    '{focus}मि फ़ोकस · {short}मि ब्रेक · {cycles} चक्र',

  // Controls
  'focus.controls.start': 'फ़ोकस शुरू करें',
  'focus.controls.pause': 'रोकें',
  'focus.controls.resume': 'जारी रखें',
  'focus.controls.finish': 'समाप्त करें',
  'focus.controls.reset': 'रीसेट करें',
  'focus.controls.confirmResetTitle': 'वर्तमान टाइमर रीसेट करें?',
  'focus.controls.confirmResetDesc':
    'रीसेट करने पर {time} का अनसेव्ड फ़ोकस समय हट जाएगा।',
  'focus.controls.confirmResetAction': 'हटाएँ और रीसेट करें',
  'focus.controls.cancelReset': 'पढ़ाई जारी रखें',
  'focus.controls.takeBreak': 'ब्रेक लें',
  'focus.controls.pauseBreak': 'ब्रेक रोकें',
  'focus.controls.resumeBreak': 'ब्रेक जारी रखें',
  'focus.controls.finishBreakEarly': 'ब्रेक छोड़ें',
  'focus.controls.startNextCycle': 'अगला फ़ोकस चक्र शुरू करें',
  'focus.controls.keyboardHint': 'Space: रोकें / जारी रखें · Esc: बाहर निकलें',

  // Dial & live metrics
  'focus.dial.elapsedLabel': 'फ़ोकस समय',
  'focus.dial.remainingLabel': 'शेष समय',
  'focus.dial.breakRemainingLabel': 'ब्रेक शेष समय',
  'focus.dial.targetLabel': 'लक्ष्य: {min}मि',
  'focus.dial.pomodoroCycleLabel': 'चक्र {current} / {total}',
  'focus.dial.pausedCountLabel': '{count} बार रुका',
  'focus.dial.breakTimeLabel': 'ब्रेक: {min}मि',
  'focus.dial.todayFocusedLabel': 'आज का टाइमर फ़ोकस: {min}मि',
  'focus.dial.notesLabel': 'त्वरित सेशन नोट्स',
  'focus.dial.notesPlaceholder':
    'इस सेशन के दौरान महत्वपूर्ण सूत्र, पेज नंबर या रिविज़न बिंदु लिखें...',

  // Break mode wellness suggestions
  'focus.break.shortBadge': 'छोटा ताज़गी ब्रेक',
  'focus.break.longBadge': 'लंबा रिचार्ज ब्रेक',
  'focus.break.subtitle':
    'अगले फ़ोकस चक्र से पहले थोड़ा आराम करें।',
  'focus.break.tip1': 'आँखों को आराम देने के लिए 20 सेकंड तक 20 फीट दूर किसी वस्तु को देखें।',
  'focus.break.tip2': 'खड़े हों, कंधों को घुमाएँ और गर्दन को हल्का स्ट्रेच करें।',
  'focus.break.tip3': 'एक गिलास पानी पिएँ और तीन गहरी साँसें लें।',

  // Recovery banner
  'focus.recovery.title': 'अधूरा फ़ोकस सेशन रिकवर किया गया',
  'focus.recovery.subtitle':
    'हमने आपकी पिछली विज़िट से सक्रिय अध्ययन टाइमर को सुरक्षित रूप से पुनर्स्थापित किया है।',
  'focus.recovery.anomalyWarning':
    'हमने असामान्य रूप से लंबा अंतराल या सिस्टम घड़ी में बदलाव देखा है। कृपया सेव करने से पहले फ़ोकस मिनटों की जाँच करें।',
  'focus.recovery.startedAtLabel': 'प्रारंभ समय',
  'focus.recovery.lastStateLabel': 'अंतिम स्थिति',
  'focus.recovery.reconstructedFocusLabel': 'रिकॉर्डेड फ़ोकस समय',
  'focus.recovery.adjustMinutesLabel': 'सत्यापित फ़ोकस मिनट',
  'focus.recovery.resumeAction': 'सेशन जारी रखें',
  'focus.recovery.finishAndSaveAction': 'समाप्त और सेव करें',
  'focus.recovery.discardAction': 'सेशन हटाएँ',
  'focus.recovery.confirmDiscard': 'हटाने की पुष्टि करें',

  // Multi-tab warning
  'focus.multiTab.banner':
    'यह फ़ोकस सेशन किसी अन्य ZUSTUDY टैब में चल रहा है। सभी टैब स्वचालित रूप से सिंक रहते हैं।',

  // Completion dialog / state
  'focus.completion.title': 'सेशन पूरा हुआ!',
  'focus.completion.sessionCompleted': 'सेशन पूरा हुआ!',
  'focus.completion.done': 'पूर्ण',
  'focus.completion.subtitle':
    'शानदार एकाग्रता। आपका अध्ययन सेशन सुरक्षित हो गया है।',
  'focus.completion.feedbackComplete':
    'आपने अनुशासन के साथ अपनी निर्धारित फ़ोकस अवधि पूरी की।',
  'focus.completion.feedbackPartial':
    'एकाग्रता का हर मिनट आपकी शैक्षणिक तैयारी को मज़बूत बनाता है।',
  'focus.completion.actualFocused': 'फ़ोकस समय',
  'focus.completion.plannedDuration': 'निर्धारित समय',
  'focus.completion.difference': 'योजना से तुलना',
  'focus.completion.diffExact': 'बिल्कुल लक्ष्य के बराबर',
  'focus.completion.diffOver': 'योजना से +{min}मि अधिक',
  'focus.completion.diffUnder': 'योजना में {min}मि शेष',
  'focus.completion.pauseCount': 'पॉज़ की संख्या',
  'focus.completion.breakDuration': 'ब्रेक समय (अलग)',
  'focus.completion.timeWindow': 'समय अंतराल',
  'focus.completion.notesLabel': 'सेशन नोट्स और मुख्य बिंदु',
  'focus.completion.markTimetableCompleted':
    'जुड़े हुए टाइमटेबल सेशन को पूर्ण (Completed) चिह्नित करें',
  'focus.completion.keepTimetableInProgress':
    'यदि आप बाद में जारी रखना चाहते हैं तो इसे अनचेक रखें।',
  'focus.completion.saveAndFinish': 'पूर्ण',
  'focus.completion.continueSameSubject': 'सेव करें और {subject} जारी रखें',
  'focus.completion.startAnotherSubject': 'सेव करें और दूसरा विषय चुनें',
  'focus.completion.returnDashboard': 'सेव करें और डैशबोर्ड पर जाएँ',
  'focus.completion.returnTimetable': 'सेव करें और टाइमटेबल पर जाएँ',
  'focus.completion.toastSaved': 'फ़ोकस सेशन सेव हो गया ({min}मि रिकॉर्ड किए गए)।',

  // Sound & Audio popover
  'focus.sound.buttonLabel': 'ध्वनि',
  'focus.sound.title': 'ध्वनि और वातावरण',
  'focus.sound.ambientTitle': 'परिवेश ध्वनि (Ambient)',
  'focus.sound.effectsTitle': 'टाइमर साउंड इफ़ेक्ट्स',
  'focus.sound.effectsDesc': 'शुरू, पॉज़ और पूरा होने पर हल्की ध्वनि',
  'focus.sound.volumeLabel': 'आवाज़ (Volume)',
  'focus.sound.mute': 'म्यूट करें',
  'focus.sound.unmute': 'अनम्यूट करें',

  // Exit confirmation
  'focus.exitConfirm.title': 'सक्रिय फ़ोकस सेशन से बाहर निकलें?',
  'focus.exitConfirm.desc': 'आप अभी सेशन समाप्त करके सेव कर सकते हैं, या टाइमर को बैकग्राउंड में चालू रख सकते हैं।',
  'focus.exitConfirm.descRunning': 'आप अभी सेशन समाप्त करके सेव कर सकते हैं, या टाइमर को बैकग्राउंड में चालू रख सकते हैं।',
  'focus.exitConfirm.descPaused': 'आप अभी सेशन समाप्त करके सेव कर सकते हैं, या टाइमर को बैकग्राउंड में रुका रख सकते हैं।',
  'focus.exitConfirm.keepRunning': 'टाइमर चालू रखें',
  'focus.exitConfirm.keepPaused': 'टाइमर रुका रहने दें',
  'focus.exitConfirm.finishAndExit': 'समाप्त और सेव करें',
  'focus.exitConfirm.stay': 'यहीं रहें',

  // Settings dialog
  'focus.settings.title': 'फ़ोकस टाइमर प्राथमिकताएँ',
  'focus.settings.subtitle':
    'डिफ़ॉल्ट टाइमर मोड और पोमोडोरो अंतराल कस्टमाइज़ करें। बदलाव चालू टाइमर को बाधित नहीं करेंगे।',
  'focus.settings.defaultModeLabel': 'डिफ़ॉल्ट टाइमर मोड',
  'focus.settings.defaultCountdownLabel': 'डिफ़ॉल्ट काउंटडाउन अवधि (मिनट)',
  'focus.settings.pomodoroFocusLabel': 'पोमोडोरो फ़ोकस अवधि (मिनट)',
  'focus.settings.pomodoroShortBreakLabel': 'छोटा ब्रेक अवधि (मिनट)',
  'focus.settings.pomodoroLongBreakLabel': 'लंबा ब्रेक अवधि (मिनट)',
  'focus.settings.pomodoroCyclesLabel': 'लंबे ब्रेक से पहले फ़ोकस चक्र',
  'focus.settings.autoStartBreaksLabel': 'फ़ोकस चक्र समाप्त होने पर ब्रेक स्वतः शुरू करें',
  'focus.settings.autoStartFocusLabel': 'ब्रेक समाप्त होने पर अगला फ़ोकस चक्र स्वतः शुरू करें',
  'focus.settings.soundEnabledLabel': 'टाइमर पूरा होने पर हल्की ध्वनि बजाएँ',
  'focus.settings.browserNotificationsLabel':
    'टाइमर पूरा होने पर ब्राउज़र नोटिफ़िकेशन दिखाएँ',
  'focus.settings.requestNotificationPermission': 'ब्राउज़र नोटिफ़िकेशन सक्षम करें',
  'focus.settings.distractionFreeDefaultLabel':
    'डिफ़ॉल्ट रूप से डिस्ट्रैक्शन-फ़्री लेआउट में खोलें',
  'focus.settings.save': 'प्राथमिकताएँ सेव करें',
  'focus.settings.cancel': 'रद्द करें',
  'focus.settings.savedToast': 'फ़ोकस टाइमर प्राथमिकताएँ अपडेट हो गईं।',

  // Session History & Manual Logging
  'focus.history.pageTitle': 'अध्ययन सेशन इतिहास और लॉग',
  'focus.history.pageSubtitle':
    'टाइमर-रिकॉर्डेड फ़ोकस सेशन और मैनुअल रूप से दर्ज अध्ययन समय देखें।',
  'focus.history.backToTimer': 'फ़ोकस टाइमर पर वापस जाएँ',
  'focus.history.metric.todayTimer': 'आज का टाइमर फ़ोकस',
  'focus.history.metric.todayManual': 'आज का मैनुअल लॉग',
  'focus.history.metric.weeklyTotal': 'पिछले 7 दिनों का कुल समय',
  'focus.history.metric.filteredTotal': 'फ़िल्टर किए गए सेशन कुल',
  'focus.history.metric.sessionsCount': '{count} सेशन',
  'focus.history.filter.subject': 'विषय के अनुसार फ़िल्टर करें',
  'focus.history.filter.allSubjects': 'सभी विषय',
  'focus.history.filter.method': 'रिकॉर्डिंग माध्यम',
  'focus.history.filter.allMethods': 'सभी माध्यम',
  'focus.history.filter.methodTimer': 'टाइमर रिकॉर्डेड',
  'focus.history.filter.methodManual': 'मैनुअल लॉग',
  'focus.history.filter.dateFrom': 'प्रारंभ तिथि',
  'focus.history.filter.dateTo': 'अंतिम तिथि',
  'focus.history.filter.searchPlaceholder': 'शीर्षक, विषय, टॉपिक या नोट्स खोजें...',
  'focus.history.filter.reset': 'फ़िल्टर रीसेट करें',
  'focus.history.emptyTitle': 'अभी तक कोई अध्ययन सेशन रिकॉर्ड नहीं हुआ',
  'focus.history.emptyDesc':
    'अपना सत्यापित अध्ययन इतिहास बनाने के लिए फ़ोकस टाइमर शुरू करें या मैनुअल लॉग जोड़ें।',
  'focus.history.badge.timer': 'टाइमर फ़ोकस',
  'focus.history.badge.manual': 'मैनुअल लॉग',
  'focus.history.badge.completed': 'पूर्ण',
  'focus.history.badge.interrupted': 'आंशिक / अधूरा',
  'focus.history.editAction': 'सेशन संपादित करें',
  'focus.history.deleteAction': 'सेशन हटाएँ',
  'focus.history.confirmDeleteTitle': 'क्या आप यह अध्ययन सेशन हटाना चाहते हैं?',
  'focus.history.confirmDeleteDesc':
    'इसे हटाने से आपके विषय और दैनिक अध्ययन आँकड़े अपडेट हो जाएँगे।',
  'focus.history.confirmDeleteBtn': 'सेशन हटाएँ',
  'focus.history.deletedToast': 'अध्ययन सेशन हटा दिया गया।',
  'focus.history.updatedToast': 'अध्ययन सेशन अपडेट हो गया।',
  'focus.history.editDialogTitle': 'रिकॉर्डेड अध्ययन सेशन संपादित करें',
  'focus.history.editDurationMinutes': 'फ़ोकस अवधि (मिनट)',
  'focus.history.manualDialogTitle': 'मैनुअल अध्ययन सेशन दर्ज करें',
  'focus.history.manualDialogSubtitle':
    'ऑफ़लाइन पढ़ाई के समय को टाइमर फ़ोकस सेशन से अलग दर्ज करें।',
  'focus.history.manualSave': 'मैनुअल लॉग सेव करें',
  'focus.history.manualSavedToast': 'मैनुअल अध्ययन सेशन सेव हो गया।',

  // Active banner across app
  'focus.banner.activeLabel': 'सक्रिय फ़ोकस टाइमर',
  'focus.banner.returnToFocus': 'टाइमर खोलें',

  // Cross-module labels
  'focus.timetable.actualRecorded': 'रिकॉर्डेड फ़ोकस समय',
  'focus.timetable.remainingDuration': 'योजना बनाम शेष समय',
  'focus.timetable.sessionsLinked': '{count} फ़ोकस सेशन जुड़े हैं',
  'focus.topic.startFocus': 'इस टॉपिक पर फ़ोकस करें',
};
