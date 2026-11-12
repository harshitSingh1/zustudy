import type { enPlanner } from '@/i18n/locales/en/planner';

export const hiPlanner: Record<keyof typeof enPlanner, string> = {
  'nav.planner': 'स्टडी प्लानर',
  'routeMeta.planner.description':
    'संतुलित अध्ययन योजना बनाएँ, टाइमटेबल व्यवस्थित करें और छूटे हुए सत्रों को री-शेड्यूल करें।',

  // Page Header & Overview
  'planner.page.heading': 'स्टडी प्लानर',
  'planner.page.subtitle': 'आपका अध्ययन सप्ताह, बिल्कुल व्यवस्थित।',
  'planner.page.greeting': 'अपनी पढ़ाई की योजना बनाने के लिए तैयार हैं, {name}?',
  'planner.page.greetingDefault': 'अपनी पढ़ाई की योजना बनाने के लिए तैयार हैं?',
  'planner.page.viewTimetable': 'मेरा टाइमटेबल देखें',
  'planner.page.generateCta': 'मेरा स्टडी प्लान बनाएँ',
  'planner.page.refreshCta': 'मेरा प्लान रीफ़्रेश करें',
  'planner.page.optimizeCta': 'मौजूदा टाइमटेबल सुधारें',
  'planner.page.recoverCta': 'छूटे सत्र री-शेड्यूल करें',
  'planner.page.previewCta': 'प्लान प्रीव्यू देखें',

  // Weekly Plan Section (B)
  'planner.weekly.title': 'आपका साप्ताहिक प्लान',
  'planner.weekly.emptyTitle': 'आपका सप्ताह तैयार है!',
  'planner.weekly.emptyDesc': 'अपनी दिनचर्या के अनुसार एक अध्ययन योजना बनाएँ।',
  'planner.weekly.noDaySessionsTitle': 'इस दिन के लिए कोई सत्र शेड्यूल नहीं है',
  'planner.weekly.noDaySessionsDesc': 'हल्के दिन का आनंद लें या अध्ययन सत्र जोड़ने के लिए अपना प्लान अपडेट करें।',
  'planner.weekly.sessionsCount': '{count} सत्र',
  'planner.weekly.CustomizeSetup': 'प्लान कस्टमाइज़ करें',
  'planner.weekly.hideSetup': 'सेटअप छुपाएँ',
  'planner.weekly.moreTools': 'अन्य प्लानर विकल्प',

  // Missed Session Banner
  'planner.missedBanner.message': 'आपके {count} अध्ययन सत्र छूट गए हैं। क्या उन्हें री-शेड्यूल करें?',
  'planner.missedBanner.action': 'री-शेड्यूल करें',

  // Overview Metrics
  'planner.overview.planningPeriod': 'योजना अवधि',
  'planner.overview.availableTime': 'उपलब्ध अध्ययन समय',
  'planner.overview.availableTimeSub': 'अवधि में खाली समय स्लॉट',
  'planner.overview.plannedTime': 'नियोजित अध्ययन समय',
  'planner.overview.plannedTimeSub': '{sessions} सत्रों में शेड्यूल किया गया',
  'planner.overview.unallocatedTime': 'शेष लक्ष्य समय',
  'planner.overview.unallocatedTimeSub': 'अवधि लक्ष्य के लिए शेष समय',
  'planner.overview.subjectsIncluded': 'शामिल विषय',
  'planner.overview.subjectsIncludedSub': '{active} सक्रिय विषय',
  'planner.overview.targetsLabel': 'दैनिक: {daily} · साप्ताहिक: {weekly}',
  'planner.overview.warningsBadge': '{count} सुझाव',

  // Tabs
  'planner.tabs.generate': 'साप्ताहिक प्लान',
  'planner.tabs.optimize': 'शेड्यूल संतुलन',
  'planner.tabs.recovery': 'छूटे सत्र',
  'planner.tabs.settings': 'प्राथमिकताएँ',

  // Empty States
  'planner.empty.noSubjectsTitle': 'योजना शुरू करने के लिए विषय जोड़ें',
  'planner.empty.noSubjectsDesc':
    'आपका स्टडी प्लानर आपके सक्रिय विषयों और टॉपिक्स के अनुसार समय बाँटता है। पहले अपने विषय जोड़ें।',
  'planner.empty.goToSubjects': 'विषय प्रबंधित करें',
  'planner.empty.goToOnboarding': 'अकादमिक प्रोफ़ाइल पूरी करें',

  // Plan Generation Form (C)
  'planner.generate.configTitle': 'अपना स्टडी प्लान बनाएँ',
  'planner.generate.configSubtitle':
    'अपनी अवधि और विषय चुनें। आपकी अध्ययन दिनचर्या आपकी प्रोफ़ाइल सेटिंग्स का स्वतः उपयोग करती है।',
  'planner.generate.horizonLabel': 'प्लान की अवधि',
  'planner.generate.horizon.today': 'आज',
  'planner.generate.horizon.tomorrow': 'कल',
  'planner.generate.horizon.next_7_days': 'अगले 7 दिन',
  'planner.generate.horizon.custom': 'कस्टम तारीख़',
  'planner.generate.startDate': 'प्रारंभ तिथि',
  'planner.generate.endDate': 'समाप्ति तिथि',
  'planner.generate.customizeRoutine': 'दिनचर्या कस्टमाइज़ करें',
  'planner.generate.dailyTargetLabel': 'दैनिक अध्ययन लक्ष्य (मिनट)',
  'planner.generate.sessionDurationLabel': 'पसंदीदा सत्र अवधि (मिनट)',
  'planner.generate.breakDurationLabel': 'सत्रों के बीच ब्रेक (मिनट)',
  'planner.generate.maxSubjectsPerDayLabel': 'प्रति दिन अधिकतम विषय',
  'planner.generate.revisionFrequencyLabel': 'रिवीजन आवृत्ति',
  'planner.generate.revisionFrequency.low': 'हल्का (हर 5वां सत्र)',
  'planner.generate.revisionFrequency.balanced': 'संतुलित (हर 3रा सत्र)',
  'planner.generate.revisionFrequency.high': 'सघन (हर 2रा सत्र)',
  'planner.generate.preferredPeriodsLabel': 'पसंदीदा अध्ययन समय',
  'planner.generate.subjectsToIncludeLabel': 'कवर किए जाने वाले विषय',
  'planner.generate.selectAllSubjects': 'सभी चुनें',
  'planner.generate.includeRevisionLabel': 'नियमित रिवीजन सत्र शामिल करें',
  'planner.generate.includeNeedsRevisionLabel':
    '"रिवीजन आवश्यक" टॉपिक्स को प्राथमिकता दें',
  'planner.generate.replaceGeneratedLabel':
    'इस अवधि के पुराने ऑटो-प्लान सत्रों को बदलें',
  'planner.generate.protectManualLabel':
    'मैन्युअल रूप से बनाए गए सत्रों को हमेशा सुरक्षित रखें',
  'planner.generate.generateButton': 'मेरा प्लान जनरेट करें',
  'planner.generate.regenerateButton': 'प्लान फिर से बनाएँ',

  // Priority Breakdown Section
  'planner.priority.title': 'विषय फ़ोकस',
  'planner.priority.subtitle':
    'आपकी परीक्षाओं, सिलेबस टॉपिक्स और रिवीजन के अनुसार संतुलित।',
  'planner.priority.scoreBadge': 'स्कोर: {score}',
  'planner.priority.primaryExamBadge': 'मुख्य परीक्षा',
  'planner.priority.secondaryExamBadge': 'लक्षित परीक्षा',
  'planner.priority.incompleteTopics': '{count} अधूरे टॉपिक्स',
  'planner.priority.needsRevisionTopics': '{count} रिवीजन आवश्यक',
  'planner.priority.targetVsPlanned': '{planned} / {target}',

  // Proposed Schedule Preview (D)
  'planner.preview.badge': 'प्लान प्रीव्यू',
  'planner.preview.title': 'आपका स्टडी प्लान तैयार है!',
  'planner.preview.subtitle':
    'नीचे अपने दैनिक सत्रों की समीक्षा करें और उन्हें अपने टाइमटेबल में जोड़ें।',
  'planner.preview.acceptButton': 'मेरे टाइमटेबल में जोड़ें',
  'planner.preview.rejectButton': 'प्रीव्यू हटाएँ',
  'planner.preview.regenerateButton': 'प्रीव्यू रीफ़्रेश करें',
  'planner.preview.comparisonTitle': 'प्लान सारांश',
  'planner.preview.keptSessions': 'सुरक्षित मैन्युअल सत्र',
  'planner.preview.replacedSessions': 'बदले जाने वाले ऑटो-प्लान सत्र',
  'planner.preview.newProposedSessions': 'नियोजित सत्र',
  'planner.preview.totalStudyTime': 'कुल अध्ययन समय',
  'planner.preview.subjectsCovered': 'शामिल विषय',
  'planner.preview.totalAfterSave': 'सेव करने के बाद कुल नियोजित समय',
  'planner.preview.subjectAllocationTitle': 'विषय समय वितरण',
  'planner.preview.dailyScheduleTitle': 'दैनिक शेड्यूल प्रीव्यू',
  'planner.preview.whyScheduled': 'यह सत्र क्यों शेड्यूल किया गया है?',
  'planner.preview.breakIndicator': 'सत्र के बाद {min} मि. का ब्रेक',
  'planner.preview.preferredSlotBadge': 'पसंदीदा समय',
  'planner.preview.lockedBadge': 'लॉक किया गया',
  'planner.preview.lockAction': 'सत्र लॉक करें',
  'planner.preview.unlockAction': 'अनलॉक करें',
  'planner.preview.removeAction': 'हटाएँ',
  'planner.preview.excludeSubjectAction': '{subject} को बाहर रखें',
  'planner.preview.editTimeLabel': 'समय बदलें',
  'planner.preview.noProposedSessions':
    'इस अवधि में कोई नया सत्र फिट नहीं हो सका। तारीख़ सीमा बढ़ाएँ या उपलब्ध अध्ययन दिन जाँचें।',
  'planner.preview.savedToast':
    'आपके सत्र आपके टाइमटेबल में जोड़ दिए गए हैं।',
  'planner.preview.savedTitle': 'आपका स्टडी प्लान तैयार है!',
  'planner.preview.savedSubtitle': 'आपके सत्र आपके टाइमटेबल में जोड़ दिए गए हैं।',
  'planner.preview.replaceConfirmNotice':
    'सेव करने पर इस अवधि के {count} पुराने ऑटो-प्लान सत्र बदल दिए जाएँगे। आपके मैन्युअल और पूर्ण सत्र सुरक्षित रहेंगे।',
  'planner.preview.discardedToast': 'प्रस्तावित स्टडी प्लान प्रीव्यू हटा दिया गया।',

  // Optimize Existing Timetable (Part D)
  'planner.optimize.title': 'स्मार्ट टाइमटेबल संतुलन',
  'planner.optimize.subtitle':
    'टकराव, लंबे लगातार सत्र और कम समय वाले विषयों के लिए अपने टाइमटेबल की जाँच करें।',
  'planner.optimize.runButton': 'शेड्यूल का विश्लेषण और सुधार करें',
  'planner.optimize.safeguardsNote':
    'सुरक्षा नियम सक्रिय: पूर्ण सत्र, लॉक किए गए सत्र और मैन्युअल सत्र डिफ़ॉल्ट रूप से सुरक्षित रहते हैं।',
  'planner.optimize.issuesTitle': 'शेड्यूल सुझाव ({count})',
  'planner.optimize.noIssuesTitle': 'आपका टाइमटेबल संतुलित दिख रहा है!',
  'planner.optimize.noIssuesDesc':
    'वर्तमान योजना अवधि में कोई टकराव या असंतुलन नहीं मिला।',
  'planner.optimize.changesTitle': 'प्रस्तावित शेड्यूल सुधार ({count})',
  'planner.optimize.beforeLabel': 'पहले',
  'planner.optimize.afterLabel': 'सुधार के बाद',
  'planner.optimize.acceptSelectedButton': 'चयनित सुधार लागू करें ({count})',
  'planner.optimize.discardButton': 'ऑप्टिमाइज़ेशन प्रीव्यू रद्द करें',
  'planner.optimize.preservedSummary':
    'सुरक्षित: {manual} मैन्युअल · {completed} पूर्ण · {locked} लॉक',
  'planner.optimize.appliedToast':
    'चयनित शेड्यूल सुधार आपके टाइमटेबल में लागू कर दिए गए।',

  // Missed Session Recovery (Part E)
  'planner.recovery.bannerMessage':
    'योजनाएँ बदल सकती हैं। आइए इन सत्रों के लिए एक बेहतर समय खोजें।',
  'planner.recovery.title': 'छूटे हुए सत्रों की रिकवरी',
  'planner.recovery.subtitle':
    'पुराने रिकॉर्ड को सुरक्षित रखते हुए छूटे हुए अध्ययन सत्रों को खाली समय स्लॉट में री-शेड्यूल करें।',
  'planner.recovery.metric.overdueCount': 'छूटे सत्र',
  'planner.recovery.metric.outstandingTime': 'री-शेड्यूल करने का समय',
  'planner.recovery.metric.highPriority': 'उच्च प्राथमिकता वाले सत्र',
  'planner.recovery.metric.completionRate': 'रिकवरी पूर्णता दर',
  'planner.recovery.metric.completionRateSub':
    '{total} में से {completed} रिकवर सत्र पूरे हुए',
  'planner.recovery.bulkRecoverButton': 'सभी छूटे सत्र री-शेड्यूल करें ({count})',
  'planner.recovery.emptyTitle': 'कोई छूटा हुआ सत्र बाकी नहीं है',
  'planner.recovery.emptyDesc':
    'पिछले सभी निर्धारित सत्र पूरे हो चुके हैं, स्किप किए गए हैं या री-शेड्यूल हो चुके हैं।',
  'planner.recovery.daysOverdue': '{days} दिन पहले',
  'planner.recovery.originalSlot': 'मूल समय: {date} · {start}–{end}',
  'planner.recovery.alreadyRecoveredBadge': 'री-शेड्यूल किया गया',
  'planner.recovery.dismissedBadge': 'खारिज किया गया',
  'planner.recovery.strategy.next_available': 'अगला उपलब्ध स्लॉट',
  'planner.recovery.strategy.preferred_period': 'पसंदीदा अध्ययन समय',
  'planner.recovery.strategy.tomorrow': 'कल के प्लान में जोड़ें',
  'planner.recovery.strategy.next_week': 'अगले सप्ताह के प्लान में जोड़ें',
  'planner.recovery.strategy.selected_date': 'चुनी गई तारीख़ पर ले जाएँ',
  'planner.recovery.strategy.split_sessions': '2 छोटे सत्रों में बाँटें',
  'planner.recovery.skipIntentionally': 'सत्र स्किप करें',
  'planner.recovery.dismissSuggestion': 'सुझाव हटाएँ',
  'planner.recovery.previewModalTitle': 'री-शेड्यूल सत्रों की पुष्टि करें',
  'planner.recovery.previewModalDesc':
    'नीचे दिए गए खाली स्लॉट की समीक्षा करें। आपका मूल ऐतिहासिक सत्र सुरक्षित रहेगा।',
  'planner.recovery.confirmRecoveryButton': 'पुष्टि करें और री-शेड्यूल करें',
  'planner.recovery.noSlotFoundToast':
    'उस विकल्प के लिए कोई खाली स्लॉट नहीं मिला। कृपया दूसरी तारीख़ या विकल्प चुनें।',
  'planner.recovery.confirmedToast':
    'री-शेड्यूल सत्र आपके टाइमटेबल में जोड़ दिए गए!',
  'planner.recovery.skippedToast': 'सत्र को स्किप के रूप में चिह्नित किया गया।',
  'planner.recovery.dismissedToast': 'सुझाव हटा दिया गया।',

  // Planner Settings (Part G)
  'planner.settings.title': 'दिनचर्या और प्लानर सेटिंग्स',
  'planner.settings.subtitle':
    'अपनी डिफ़ॉल्ट अध्ययन दिनचर्या सेट करें। जब तक आप नया प्लान जनरेट या रीफ़्रेश नहीं करते, आपका सेव किया गया टाइमटेबल नहीं बदलेगा।',
  'planner.settings.minGapLabel': 'प्रतिबद्धताओं के बीच न्यूनतम अंतराल (मिनट)',
  'planner.settings.maxConsecutiveLabel':
    'अधिकतम लगातार अध्ययन समय (मिनट)',
  'planner.settings.autoRefreshLabel':
    'रीफ़्रेश करते समय पुराने ऑटो-जनरेटेड सत्रों को बदलें',
  'planner.settings.protectManualLabel':
    'मैन्युअल सत्रों को हमेशा सुरक्षित रखें',
  'planner.settings.saveButton': 'दिनचर्या सेटिंग्स सेव करें',
  'planner.settings.savedToast': 'प्लानर सेटिंग्स सेव हो गईं।',

  // Dashboard & Subject Workspace Integration (Part F)
  'planner.dashboard.cardTitle': 'स्टडी प्लानर और दिनचर्या',
  'planner.dashboard.cardSubtitle':
    'आज की अनुशंसित अध्ययन योजना और त्वरित साप्ताहिक प्लानिंग।',
  'planner.dashboard.nextRecommended': 'अगला अनुशंसित सत्र',
  'planner.dashboard.noUpcomingRecommended':
    'आज के लिए अभी कोई आगामी सत्र शेड्यूल नहीं है।',
  'planner.dashboard.unallocatedToday': 'आज का शेष लक्ष्य',
  'planner.dashboard.overdueAttention': '{count} छूटे हुए सत्र री-शेड्यूल करें',
  'planner.dashboard.noOverdue': '0 छूटे हुए सत्र',
  'planner.dashboard.openPlannerCta': 'स्टडी प्लानर खोलें',
  'planner.dashboard.generateQuickCta': 'स्टडी प्लान बनाएँ',
  'planner.dashboard.recoverQuickCta': 'री-शेड्यूल करें ({count})',

  'planner.workspace.cardTitle': 'स्टडी प्लानर सुझाव',
  'planner.workspace.cardSubtitle':
    'इस विषय के लिए अगला अनुशंसित टॉपिक, लक्ष्य गति और नियोजित सत्र।',
  'planner.workspace.nextTopicLabel': 'अगला अनुशंसित टॉपिक',
  'planner.workspace.generalStudyFallback': 'सामान्य विषय अध्ययन और अभ्यास',
  'planner.workspace.suggestedDurationLabel': 'सुझाई गई सत्र अवधि',
  'planner.workspace.targetStatusLabel': 'लक्ष्य गति स्थिति',
  'planner.workspace.behindDailyBadge': 'दैनिक लक्ष्य से {min} मि. पीछे',
  'planner.workspace.behindWeeklyBadge': 'साप्ताहिक लक्ष्य से {min} मि. पीछे',
  'planner.workspace.onTrackBadge': 'लक्ष्य के अनुसार सही गति पर',
  'planner.workspace.revisionNeededLabel': 'रिवीजन आवश्यक टॉपिक्स ({count})',
  'planner.workspace.includeInPlanToggle': 'अगले जनरेटेड प्लान में शामिल करें',
  'planner.workspace.includedBadge': 'प्लानर में शामिल',
  'planner.workspace.excludedBadge': 'प्लानर से बाहर',
  'planner.workspace.planSubjectCta': 'स्टडी प्लानर में शेड्यूल करें',

  // Generation Source Badges
  'planner.source.manual': 'मैन्युअल',
  'planner.source.generated': 'नियोजित',
  'planner.source.optimized': 'संतुलित',
  'planner.source.recovered': 'री-शेड्यूल',
};
