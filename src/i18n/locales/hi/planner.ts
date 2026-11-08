import type { enPlanner } from '@/i18n/locales/en/planner';

export const hiPlanner: Record<keyof typeof enPlanner, string> = {
  'nav.planner': 'स्टडी प्लानर',
  'routeMeta.planner.description':
    'संतुलित अध्ययन योजना बनाएँ, टाइमटेबल को अनुकूलित करें और छूटे हुए सत्रों को री-शेड्यूल करें।',

  // Page Header & Overview
  'planner.page.heading': 'इंटेलिजेंट स्टडी प्लानर',
  'planner.page.subtitle':
    'आपके लक्ष्यों के अनुसार पारदर्शी अध्ययन शेड्यूल निर्माण और छूटे हुए सत्रों की रिकवरी।',
  'planner.page.greeting': 'अपनी पढ़ाई की योजना बनाने के लिए तैयार हैं, {name}?',
  'planner.page.greetingDefault': 'अपनी पढ़ाई की योजना बनाने के लिए तैयार हैं?',
  'planner.page.viewTimetable': 'टाइमटेबल देखें',
  'planner.page.generateCta': 'मेरा स्टडी प्लान बनाएँ',
  'planner.page.optimizeCta': 'मौजूदा टाइमटेबल सुधारें',
  'planner.page.recoverCta': 'छूटे सत्र री-शेड्यूल करें',
  'planner.page.previewCta': 'प्रस्तावित बदलाव देखें',

  // Overview Metrics
  'planner.overview.planningPeriod': 'वर्तमान योजना अवधि',
  'planner.overview.availableTime': 'उपलब्ध अध्ययन समय',
  'planner.overview.availableTimeSub': 'अवधि में खाली समय स्लॉट',
  'planner.overview.plannedTime': 'नियोजित अध्ययन समय',
  'planner.overview.plannedTimeSub': '{sessions} सत्रों में शेड्यूल किया गया',
  'planner.overview.unallocatedTime': 'शेष लक्ष्य समय',
  'planner.overview.unallocatedTimeSub': 'अवधि लक्ष्य के लिए शेष समय',
  'planner.overview.subjectsIncluded': 'शामिल विषय',
  'planner.overview.subjectsIncludedSub': '{active} सक्रिय विषय',
  'planner.overview.targetsLabel': 'दैनिक: {daily} · साप्ताहिक: {weekly}',
  'planner.overview.warningsBadge': '{count} शेड्यूल सुझाव',

  // Tabs
  'planner.tabs.generate': 'स्टडी प्लान बनाएँ',
  'planner.tabs.optimize': 'टाइमटेबल ऑप्टिमाइज़ करें',
  'planner.tabs.recovery': 'छूटे सत्र रिकवरी',
  'planner.tabs.settings': 'प्लानर सेटिंग्स',

  // Empty States
  'planner.empty.noSubjectsTitle': 'योजना शुरू करने के लिए विषय जोड़ें',
  'planner.empty.noSubjectsDesc':
    'आपका स्टडी प्लानर आपके सक्रिय विषयों और टॉपिक्स के अनुसार समय बाँटता है। पहले अपने विषय जोड़ें।',
  'planner.empty.goToSubjects': 'विषय प्रबंधित करें',
  'planner.empty.goToOnboarding': 'अकादमिक प्रोफ़ाइल पूरी करें',

  // Plan Generation Form
  'planner.generate.configTitle': 'स्टडी प्लान सेटअप',
  'planner.generate.configSubtitle':
    'आपकी प्रोफ़ाइल और प्राथमिकताओं से स्वतः भरा गया। प्रीव्यू बनाने से पहले किसी भी विकल्प को समायोजित करें।',
  'planner.generate.horizonLabel': 'योजना अवधि',
  'planner.generate.horizon.today': 'आज',
  'planner.generate.horizon.tomorrow': 'कल',
  'planner.generate.horizon.next_7_days': 'अगले 7 दिन',
  'planner.generate.horizon.custom': 'कस्टम तारीख़ सीमा',
  'planner.generate.startDate': 'प्रारंभ तिथि',
  'planner.generate.endDate': 'समाप्ति तिथि',
  'planner.generate.dailyTargetLabel': 'दैनिक अध्ययन लक्ष्य (मिनट)',
  'planner.generate.sessionDurationLabel': 'पसंदीदा सत्र अवधि (मिनट)',
  'planner.generate.breakDurationLabel': 'सत्रों के बीच ब्रेक (मिनट)',
  'planner.generate.maxSubjectsPerDayLabel': 'प्रति दिन अधिकतम विषय',
  'planner.generate.revisionFrequencyLabel': 'रिवीजन आवृत्ति',
  'planner.generate.revisionFrequency.low': 'हल्का (हर 5वां सत्र)',
  'planner.generate.revisionFrequency.balanced': 'संतुलित (हर 3रा सत्र)',
  'planner.generate.revisionFrequency.high': 'सघन (हर 2रा सत्र)',
  'planner.generate.preferredPeriodsLabel': 'पसंदीदा अध्ययन समय',
  'planner.generate.subjectsToIncludeLabel': 'शामिल किए जाने वाले विषय',
  'planner.generate.selectAllSubjects': 'सभी चुनें',
  'planner.generate.includeRevisionLabel': 'नियमित रिवीजन सत्र शामिल करें',
  'planner.generate.includeNeedsRevisionLabel':
    '"रिवीजन आवश्यक" टॉपिक्स को प्राथमिकता दें',
  'planner.generate.replaceGeneratedLabel':
    'इस अवधि के पुराने ऑटो-प्लान सत्रों को बदलें',
  'planner.generate.protectManualLabel':
    'मैन्युअल रूप से बनाए गए सत्रों को हमेशा सुरक्षित रखें',
  'planner.generate.generateButton': 'प्रस्तावित प्लान प्रीव्यू बनाएँ',
  'planner.generate.regenerateButton': 'प्रीव्यू फिर से बनाएँ',

  // Priority Breakdown Section
  'planner.priority.title': 'विषय प्राथमिकता और स्कोरिंग विवरण',
  'planner.priority.subtitle':
    'परीक्षा महत्व, विषय प्राथमिकता, अधूरे टॉपिक्स, रिवीजन आवश्यकता और लक्ष्य अंतर के आधार पर गणना।',
  'planner.priority.scoreBadge': 'स्कोर: {score}',
  'planner.priority.primaryExamBadge': 'मुख्य परीक्षा',
  'planner.priority.secondaryExamBadge': 'लक्षित परीक्षा',
  'planner.priority.incompleteTopics': '{count} अधूरे टॉपिक्स',
  'planner.priority.needsRevisionTopics': '{count} रिवीजन आवश्यक',
  'planner.priority.targetVsPlanned': 'नियोजित: {planned} / लक्ष्य: {target}',

  // Proposed Schedule Preview
  'planner.preview.badge': 'प्रीव्यू मोड — अभी सेव नहीं हुआ',
  'planner.preview.title': 'प्रस्तावित स्टडी प्लान प्रीव्यू',
  'planner.preview.subtitle':
    'प्रस्तावित सत्रों की जाँच करें, प्रत्येक सत्र का कारण देखें, समय बदलें या लॉक करें, और टाइमटेबल में सेव करें।',
  'planner.preview.acceptButton': 'स्वीकार करें और टाइमटेबल में सेव करें',
  'planner.preview.rejectButton': 'प्रीव्यू रद्द करें',
  'planner.preview.regenerateButton': 'फिर से जनरेट करें',
  'planner.preview.comparisonTitle': 'मौजूदा बनाम प्रस्तावित शेड्यूल तुलना',
  'planner.preview.keptSessions': 'सुरक्षित मौजूदा सत्र',
  'planner.preview.replacedSessions': 'बदले जाने वाले ऑटो-प्लान सत्र',
  'planner.preview.newProposedSessions': 'नए प्रस्तावित सत्र',
  'planner.preview.totalAfterSave': 'सेव करने के बाद कुल नियोजित समय',
  'planner.preview.subjectAllocationTitle': 'विषय और टॉपिक समय वितरण',
  'planner.preview.dailyScheduleTitle': 'प्रस्तावित दैनिक शेड्यूल',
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
    'स्टडी प्लान आपके टाइमटेबल में सेव हो गया! आपके मैन्युअल और पूर्ण सत्र सुरक्षित रखे गए।',
  'planner.preview.discardedToast': 'प्रस्तावित स्टडी प्लान प्रीव्यू हटा दिया गया।',

  // Optimize Existing Timetable (Part D)
  'planner.optimize.title': 'स्मार्ट टाइमटेबल ऑप्टिमाइज़ेशन',
  'planner.optimize.subtitle':
    'टकराव, लंबे लगातार सत्र, कम समय वाले मुख्य विषयों और छूटी हुई दोहराई के लिए अपने टाइमटेबल का विश्लेषण करें।',
  'planner.optimize.runButton': 'शेड्यूल का विश्लेषण और सुधार करें',
  'planner.optimize.safeguardsNote':
    'सुरक्षा नियम सक्रिय: पूर्ण सत्र, लॉक किए गए सत्र और मैन्युअल सत्र डिफ़ॉल्ट रूप से सुरक्षित रहते हैं।',
  'planner.optimize.issuesTitle': 'पहचाने गए शेड्यूल बिंदु ({count})',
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
  'planner.recovery.metric.overdueCount': 'लंबित छूटे सत्र',
  'planner.recovery.metric.outstandingTime': 'बकाया नियोजित समय',
  'planner.recovery.metric.highPriority': 'उच्च प्राथमिकता वाले सत्र',
  'planner.recovery.metric.completionRate': 'रिकवरी पूर्णता दर',
  'planner.recovery.metric.completionRateSub':
    '{total} में से {completed} रिकवर सत्र पूरे हुए',
  'planner.recovery.bulkRecoverButton': 'सभी के लिए बल्क रिकवरी प्रीव्यू ({count})',
  'planner.recovery.emptyTitle': 'कोई छूटा हुआ सत्र बाकी नहीं है',
  'planner.recovery.emptyDesc':
    'पिछले सभी निर्धारित सत्र पूरे हो चुके हैं, स्किप किए गए हैं या री-शेड्यूल हो चुके हैं।',
  'planner.recovery.daysOverdue': '{days} दिन पहले छूटा',
  'planner.recovery.originalSlot': 'मूल समय: {date} · {start}–{end}',
  'planner.recovery.alreadyRecoveredBadge': 'री-शेड्यूल किया गया',
  'planner.recovery.dismissedBadge': 'खारिज किया गया',
  'planner.recovery.strategy.next_available': 'अगला उपलब्ध स्लॉट',
  'planner.recovery.strategy.preferred_period': 'पसंदीदा अध्ययन समय',
  'planner.recovery.strategy.tomorrow': 'कल के प्लान में जोड़ें',
  'planner.recovery.strategy.next_week': 'अगले सप्ताह के प्लान में जोड़ें',
  'planner.recovery.strategy.selected_date': 'चुनी गई तारीख़ पर ले जाएँ',
  'planner.recovery.strategy.split_sessions': '2 छोटे सत्रों में बाँटें',
  'planner.recovery.skipIntentionally': 'जानबूझकर स्किप करें',
  'planner.recovery.dismissSuggestion': 'सुझाव हटाएँ',
  'planner.recovery.previewModalTitle': 'छूटे सत्र की रिकवरी प्रीव्यू की पुष्टि करें',
  'planner.recovery.previewModalDesc':
    'नीचे दिए गए टकराव-मुक्त रिकवरी स्लॉट की समीक्षा करें। आपका मूल ऐतिहासिक सत्र सुरक्षित रहेगा।',
  'planner.recovery.confirmRecoveryButton': 'पुष्टि करें और रिकवरी शेड्यूल करें',
  'planner.recovery.noSlotFoundToast':
    'उस विकल्प के लिए कोई खाली स्लॉट नहीं मिला। कृपया दूसरी तारीख़ या विकल्प चुनें।',
  'planner.recovery.confirmedToast':
    'रिकवरी सत्र आपके टाइमटेबल में शेड्यूल कर दिए गए!',
  'planner.recovery.skippedToast': 'सत्र को स्किप के रूप में चिह्नित किया गया।',
  'planner.recovery.dismissedToast': 'रिकवरी सुझाव हटा दिया गया।',

  // Planner Settings (Part G)
  'planner.settings.title': 'प्लानर प्राथमिकताएँ और वैयक्तिकरण',
  'planner.settings.subtitle':
    'अपने डिफ़ॉल्ट शेड्यूलिंग नियम सेट करें। जब तक आप नया प्लान जनरेट या ऑप्टिमाइज़ नहीं करते, आपका मौजूदा टाइमटेबल नहीं बदलेगा।',
  'planner.settings.minGapLabel': 'प्रतिबद्धताओं के बीच न्यूनतम अंतराल (मिनट)',
  'planner.settings.maxConsecutiveLabel':
    'अधिकतम लगातार अध्ययन समय (मिनट)',
  'planner.settings.autoRefreshLabel':
    'प्रीव्यू में पुराने ऑटो-जनरेटेड सत्रों को बदलने का विकल्प डिफ़ॉल्ट रखें',
  'planner.settings.protectManualLabel':
    'जनरेशन और ऑप्टिमाइज़ेशन के दौरान मैन्युअल सत्रों को हमेशा सुरक्षित रखें',
  'planner.settings.saveButton': 'प्लानर प्राथमिकताएँ सेव करें',
  'planner.settings.savedToast': 'प्लानर प्राथमिकताएँ सेव हो गईं।',

  // Dashboard & Subject Workspace Integration (Part F)
  'planner.dashboard.cardTitle': 'इंटेलिजेंट स्टडी प्लानर और रिकवरी',
  'planner.dashboard.cardSubtitle':
    'आज की अनुशंसित अध्ययन योजना, शेष लक्ष्य समय और छूटे हुए सत्रों की रिकवरी।',
  'planner.dashboard.nextRecommended': 'अगला अनुशंसित सत्र',
  'planner.dashboard.noUpcomingRecommended':
    'आज के लिए अभी कोई आगामी सत्र शेड्यूल नहीं है।',
  'planner.dashboard.unallocatedToday': 'आज का अनियोजित लक्ष्य समय',
  'planner.dashboard.overdueAttention': '{count} छूटे हुए सत्रों पर ध्यान दें',
  'planner.dashboard.noOverdue': '0 छूटे हुए सत्र',
  'planner.dashboard.openPlannerCta': 'स्टडी प्लानर खोलें',
  'planner.dashboard.generateQuickCta': 'स्टडी प्लान बनाएँ',
  'planner.dashboard.recoverQuickCta': 'छूटे सत्र रिकवर करें ({count})',

  'planner.workspace.cardTitle': 'स्टडी प्लानर सुझाव',
  'planner.workspace.cardSubtitle':
    'इस विषय के लिए अगला अनुशंसित टॉपिक, लक्ष्य गति और ऑटो-प्लान सत्र।',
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
  'planner.source.generated': 'ऑटो-प्लान',
  'planner.source.optimized': 'ऑप्टिमाइज़्ड',
  'planner.source.recovered': 'रिकवर किया गया',
};
