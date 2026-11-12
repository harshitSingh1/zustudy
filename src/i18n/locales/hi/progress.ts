import type { enProgress } from '@/i18n/locales/en/progress';

export const hiProgress: Record<keyof typeof enProgress, string> = {
  // Page Header & Navigation
  'progress.page.title': 'आपकी प्रगति',
  'progress.page.subtitle':
    'अपनी पढ़ाई की निरंतरता, टाइमटेबल पालन, विषयवार समय और उत्पादकता रुझानों को ट्रैक करें।',
  'progress.action.refresh': 'पुनः गणना करें',
  'progress.action.startFocus': 'फ़ोकस सेशन शुरू करें',
  'progress.action.openTimetable': 'टाइमटेबल खोलें',
  'progress.action.openPlanner': 'स्टडी प्लानर खोलें',
  'progress.action.openSubjects': 'विषय प्रबंधित करें',
  'progress.action.configureGoals': 'अध्ययन लक्ष्य सेट करें',

  // Report Navigation Tabs
  'progress.tab.overview': 'अवलोकन',
  'progress.tab.daily': 'दैनिक रिपोर्ट',
  'progress.tab.weekly': 'साप्ताहिक रिपोर्ट',
  'progress.tab.monthly': 'मासिक रिपोर्ट',
  'progress.tab.subjects': 'विषय विश्लेषण',
  'progress.tab.reports': 'कस्टम रिपोर्ट',

  // Period Presets
  'progress.period.label': 'रिपोर्टिंग अवधि',
  'progress.period.today': 'आज',
  'progress.period.yesterday': 'कल (बीता हुआ)',
  'progress.period.last_7_days': 'पिछले 7 दिन',
  'progress.period.last_30_days': 'पिछले 30 दिन',
  'progress.period.this_week': 'इस सप्ताह',
  'progress.period.last_week': 'पिछले सप्ताह',
  'progress.period.this_month': 'इस महीने',
  'progress.period.last_month': 'पिछले महीने',
  'progress.period.custom': 'कस्टम अवधि',
  'progress.period.customStart': 'प्रारंभ तिथि',
  'progress.period.customEnd': 'अंतिम तिथि',
  'progress.period.applyCustom': 'अवधि लागू करें',
  'progress.period.showingRange': '{start} से {end} ({days} दिन)',
  'progress.period.error.start_after_end':
    'प्रारंभ तिथि अंतिम तिथि के बाद नहीं हो सकती।',
  'progress.period.error.invalid_format':
    'कृपया मान्य YYYY-MM-DD तिथियाँ दर्ज करें।',
  'progress.period.error.empty_dates':
    'कृपया प्रारंभ और अंतिम दोनों तिथियाँ चुनें।',

  // 6 Main KPI Cards
  'progress.kpi.totalStudyTime.title': 'कुल अध्ययन समय',
  'progress.kpi.totalStudyTime.sub':
    '{timer} टाइमर · {manual} मैनुअल',
  'progress.kpi.totalStudyTime.breakExcluded':
    '{breakMin}m ब्रेक और {pauseMin}m पॉज़ समय शामिल नहीं है',
  'progress.kpi.dailyAverage.title': 'दैनिक औसत',
  'progress.kpi.dailyAverage.sub':
    '{elapsed} बीते दिनों में ({active} सक्रिय दिन)',
  'progress.kpi.studySessions.title': 'अध्ययन सेशन',
  'progress.kpi.studySessions.sub':
    '{timer} टाइमर · {manual} मैनुअल ({completed} पूर्ण)',
  'progress.kpi.goalCompletion.title': 'लक्ष्य पूर्ति',
  'progress.kpi.goalCompletion.sub':
    '{target} लक्ष्य में से {actual}',
  'progress.kpi.goalCompletion.unconfigured': 'सेट नहीं है',
  'progress.kpi.goalCompletion.unconfiguredSub':
    'लक्ष्य प्रगति ट्रैक करने के लिए दैनिक या साप्ताहिक लक्ष्य सेट करें',
  'progress.kpi.timetableAdherence.title': 'टाइमटेबल पालन',
  'progress.kpi.timetableAdherence.sub':
    '{eligible} में से {completed} नियोजित सेशन पूरे हुए',
  'progress.kpi.timetableAdherence.noPlan': 'कोई नियोजित सेशन नहीं',
  'progress.kpi.timetableAdherence.noPlanSub':
    'पालन मापने के लिए टाइमटेबल या प्लानर में अध्ययन सेशन जोड़ें',
  'progress.kpi.studyStreak.title': 'वर्तमान अध्ययन स्ट्रीक',
  'progress.kpi.studyStreak.days': '{count} दिन',
  'progress.kpi.studyStreak.singleDay': '1 दिन',
  'progress.kpi.studyStreak.empty': '0 दिन',
  'progress.kpi.studyStreak.sub':
    'इस अवधि में सबसे लंबी: {longest} दिन',
  'progress.kpi.studyStreak.emptySub':
    'अपनी वास्तविक स्ट्रीक शुरू करने के लिए आज एक अध्ययन सेशन रिकॉर्ड करें',

  // Planned vs Actual Section
  'progress.pva.title': 'नियोजित बनाम वास्तविक अध्ययन विश्लेषण',
  'progress.pva.subtitle':
    'निर्धारित टाइमटेबल सेशन और वास्तविक फ़ोकस टाइमर व मैनुअल लॉग की तुलना।',
  'progress.pva.metric.planned': 'नियोजित समय',
  'progress.pva.metric.actual': 'वास्तविक पढ़ाई',
  'progress.pva.metric.timer': 'टाइमर से रिकॉर्डेड',
  'progress.pva.metric.manual': 'मैनुअल लॉग',
  'progress.pva.metric.missed': 'छूटा हुआ नियोजित समय',
  'progress.pva.metric.beyondPlan': 'योजना से अधिक पढ़ाई',
  'progress.pva.metric.unscheduled': 'गैर-नियोजित पढ़ाई',
  'progress.pva.metric.completionRate': 'समय पूर्णता दर',
  'progress.pva.occurrences.completed': '{count} पूर्ण',
  'progress.pva.occurrences.partial': '{count} आंशिक',
  'progress.pva.occurrences.missed': '{count} छूटे हुए',
  'progress.pva.occurrences.pending': '{count} आगामी',
  'progress.pva.occurrences.skipped': '{count} छोड़े गए',
  'progress.pva.unloggedNotice':
    '{count} टाइमटेबल सेशन बिना टाइमर या मैनुअल लॉग के पूर्ण चिह्नित किए गए। वास्तविक अध्ययन समय में केवल रिकॉर्ड किए गए सेशन गिने जाते हैं।',
  'progress.pva.adherenceFormulaNote':
    'पालन गणना: पूर्ण नियोजित सेशन (>=80% समय या पूर्ण चिह्नित) को पूरा अंक मिलता है; आंशिक सेशन को आनुपातिक अंक मिलता है; छोड़े गए सेशन शामिल नहीं होते।',
  'progress.pva.strongestDayLabel': 'सर्वश्रेष्ठ पालन वाला दिन',
  'progress.pva.fallingBehindTitle': 'योजना से पीछे चल रहे विषय',
  'progress.pva.fallingBehindEmpty':
    'इस अवधि में सभी निर्धारित विषय सही गति पर हैं।',
  'progress.pva.deficitBadge': 'योजना से {min}m पीछे',

  // Visualizations & Charts Section
  'progress.charts.title': 'उत्पादकता रुझान और विज़ुअलाइज़ेशन',
  'progress.charts.subtitle':
    'दैनिक अध्ययन रुझान, विषय वितरण और अध्ययन आदतों का दृश्य विश्लेषण।',
  'progress.charts.dailyTrend.title': 'दैनिक अध्ययन समय रुझान',
  'progress.charts.dailyTrend.subtitle':
    'चयनित अवधि में प्रतिदिन वास्तविक अध्ययन मिनट (टाइमर बनाम मैनुअल)।',
  'progress.charts.pvaBar.title': 'दैनिक नियोजित बनाम वास्तविक तुलना',
  'progress.charts.pvaBar.subtitle':
    'प्रतिदिन निर्धारित मिनट और रिकॉर्ड किए गए अध्ययन मिनट की तुलना।',
  'progress.charts.subjectDist.title': 'विषयवार अध्ययन वितरण',
  'progress.charts.subjectDist.subtitle':
    'कुल वास्तविक अध्ययन समय में प्रत्येक विषय का हिस्सा।',
  'progress.charts.weekday.title': 'सप्ताह के दिनों की उत्पादकता (सोम–रवि)',
  'progress.charts.weekday.subtitle':
    'सप्ताह के प्रत्येक दिन का कुल और औसत अध्ययन समय।',
  'progress.charts.timeOfDay.title': 'दिन के समय के अनुसार पढ़ाई',
  'progress.charts.timeOfDay.subtitle':
    'आप दिन के किस पहर में सबसे अधिक एकाग्र पढ़ाई करते हैं।',
  'progress.charts.heatmap.title': 'अध्ययन गतिविधि हीटमैप',
  'progress.charts.heatmap.subtitle':
    'चयनित अवधि में दैनिक अध्ययन तीव्रता।',
  'progress.charts.heatmap.legendLess': '0m',
  'progress.charts.heatmap.legendMore': '120m+',
  'progress.charts.accessibleSummary':
    'अवधि का कुल योग: {days} सक्रिय दिनों में {actual}m वास्तविक पढ़ाई ({planned}m नियोजित)।',

  // Study Periods
  'progress.studyPeriod.early_morning': 'ब्रह्म मुहूर्त / भोर (4–8 AM)',
  'progress.studyPeriod.morning': 'सुबह (8–12 PM)',
  'progress.studyPeriod.afternoon': 'दोपहर (12–5 PM)',
  'progress.studyPeriod.evening': 'शाम (5–9 PM)',
  'progress.studyPeriod.night': 'रात (9 PM–4 AM)',

  // Subject-Wise Analytics Section
  'progress.subjects.title': 'विषयवार विश्लेषण',
  'progress.subjects.subtitle':
    'प्रत्येक विषय के लिए अध्ययन समय, टाइमटेबल पालन, निरंतरता और पाठ्यक्रम टॉपिक प्रगति।',
  'progress.subjects.searchPlaceholder': 'विषय खोजें...',
  'progress.subjects.sortByLabel': 'क्रमबद्ध करें',
  'progress.subjects.sort.study_time': 'सर्वाधिक अध्ययन समय',
  'progress.subjects.sort.progress': 'पाठ्यक्रम पूर्णता',
  'progress.subjects.sort.adherence': 'टाइमटेबल पालन',
  'progress.subjects.sort.recent_activity': 'हाल की गतिविधि',
  'progress.subjects.filter.allCategories': 'सभी श्रेणियाँ',
  'progress.subjects.rankBadge': 'रैंक #{rank}',
  'progress.subjects.archivedBadge': 'संग्रहीत / हटाया गया',
  'progress.subjects.shareOfTotal': 'कुल पढ़ाई का {pct}%',
  'progress.subjects.timeSectionLabel': 'अध्ययन समय और समय-सारणी पालन',
  'progress.subjects.syllabusSectionLabel': 'पाठ्यक्रम टॉपिक प्रगति',
  'progress.subjects.metric.actual': 'वास्तविक समय',
  'progress.subjects.metric.timerManual': '{timer}m टाइमर · {manual}m मैनुअल',
  'progress.subjects.metric.planned': 'नियोजित समय',
  'progress.subjects.metric.sessions': '{count} सेशन',
  'progress.subjects.metric.consistency': 'निरंतरता: {pct}% ({days} दिन सक्रिय)',
  'progress.subjects.metric.lastStudied': 'अंतिम पढ़ाई: {date}',
  'progress.subjects.metric.neverStudied': 'अभी तक कोई सेशन रिकॉर्ड नहीं हुआ',
  'progress.subjects.trend.up': 'पिछली अवधि से अधिक',
  'progress.subjects.trend.down': 'पिछली अवधि से कम',
  'progress.subjects.trend.steady': 'पिछली अवधि के समान',
  'progress.subjects.trend.none': 'कोई हालिया गतिविधि नहीं',
  'progress.subjects.topicsBreakdown':
    '{completed} पूर्ण · {inProgress} जारी · {revision} दोहराई · {notStarted} शेष',
  'progress.subjects.openWorkspace': 'विषय वर्कस्पेस खोलें',
  'progress.subjects.studyNow': 'अभी पढ़ें',
  'progress.subjects.emptyFiltered':
    'आपकी खोज या फ़िल्टर से कोई विषय मेल नहीं खाता।',

  // Goal Progress Section
  'progress.goals.title': 'लक्ष्य प्रगति और अध्ययन टारगेट',
  'progress.goals.subtitle':
    'अपने दैनिक, साप्ताहिक और विषय टारगेट के मुकाबले वास्तविक पढ़ाई की तुलना करें।',
  'progress.goals.dailyCardTitle': 'आज का अध्ययन लक्ष्य',
  'progress.goals.weeklyCardTitle': 'इस सप्ताह का अध्ययन लक्ष्य',
  'progress.goals.periodCardTitle': 'चयनित अवधि का लक्ष्य',
  'progress.goals.remaining': 'लक्ष्य पूरा करने के लिए {min}m शेष',
  'progress.goals.targetReached': 'लक्ष्य पूरा हुआ!',
  'progress.goals.subjectTargetsTitle': 'विषयवार लक्ष्य गति (चयनित अवधि)',

  // Productivity Insights Section
  'progress.insights.title': 'उत्पादकता अंतर्दृष्टि (Insights)',
  'progress.insights.subtitle':
    'आपके रिकॉर्ड किए गए अध्ययन सेशन और टाइमटेबल पर आधारित सटीक अवलोकन।',
  'progress.insights.empty':
    'व्यक्तिगत उत्पादकता अंतर्दृष्टि देखने के लिए फ़ोकस सेशन पूरा करें या टाइमटेबल में सेशन जोड़ें।',
  'progress.insights.periodUp.title': 'अध्ययन समय में {pct}% की वृद्धि',
  'progress.insights.periodUp.description':
    'आपने पिछली समतुल्य अवधि के {prevMin}m की तुलना में इस अवधि में {currentMin}m पढ़ाई रिकॉर्ड की।',
  'progress.insights.periodNew.title': 'नई अध्ययन गति ({currentMin}m)',
  'progress.insights.periodNew.description':
    'पिछली अवधि में 0m के बाद आपने इस अवधि में {currentMin}m एकाग्र पढ़ाई दर्ज की है।',
  'progress.insights.periodDown.title': 'अध्ययन समय पिछली अवधि से {pct}% कम है',
  'progress.insights.periodDown.description':
    'आपने पिछली बार {prevMin}m के मुकाबले {currentMin}m पढ़ाई की। आगामी दिनों को संतुलित करने के लिए स्टडी प्लानर का उपयोग करें।',
  'progress.insights.topSubject.title': '{subject} में सर्वाधिक अध्ययन ({pct}%)',
  'progress.insights.topSubject.description':
    'आपने {subject} को {minutes}m दिए, जो इस अवधि में आपका सबसे अधिक पढ़ा गया विषय है।',
  'progress.insights.neglectedSubject.title': '{subject} पर ध्यान देने की आवश्यकता है',
  'progress.insights.neglectedSubject.description':
    'इस अवधि में {subject} के लिए 0m रिकॉर्ड किया गया (लक्ष्य: {targetMin}m)। एक फ़ोकस सेशन शुरू करने पर विचार करें।',
  'progress.insights.adherenceStrong.title': 'मज़बूत टाइमटेबल पालन ({pct}%)',
  'progress.insights.adherenceStrong.description':
    'आपने इस अवधि में {total} में से {completed} नियोजित अध्ययन सेशन पूरे किए।',
  'progress.insights.adherenceGap.title': '{missedMin}m नियोजित अध्ययन छूटा',
  'progress.insights.adherenceGap.description':
    'आपने {plannedMin}m की योजना बनाई और {actualMin}m रिकॉर्ड किए। सेशन की अवधि समायोजित करने से निरंतरता आसान हो सकती है।',
  'progress.insights.strongestPeriod.title': '{period} के दौरान सर्वाधिक उत्पादक',
  'progress.insights.strongestPeriod.description':
    'आपकी कुल एकाग्र पढ़ाई का {pct}% ({minutes}m) इसी समय अंतराल में पूरा हुआ।',
  'progress.insights.weekdayWeekend.title': 'सप्ताह के दिन बनाम सप्ताहांत संतुलन',
  'progress.insights.weekdayWeekend.description':
    'आपने सप्ताह के दिनों (सोम–शुक्र) में {weekdayMin}m और सप्ताहांत (शनि–रवि) में {weekendMin}m पढ़ाई की।',
  'progress.insights.revisionReminder.title': '{subject} में {count} टॉपिक को दोहराई चाहिए',
  'progress.insights.revisionReminder.description':
    'एक समर्पित रिवीजन सेशन शेड्यूल करने से आपकी पाठ्यक्रम पकड़ मज़बूत होगी।',
  'progress.insights.action.startFocus': 'फ़ोकस शुरू करें',
  'progress.insights.action.openPlanner': 'प्लानर खोलें',
  'progress.insights.action.openSubject': 'विषय खोलें',
  'progress.insights.action.studySubject': 'अभी पढ़ें',
  'progress.insights.action.openTimetable': 'टाइमटेबल देखें',
  'progress.insights.action.rebalancePlan': 'शेड्यूल संतुलित करें',

  // Daily Report View
  'progress.daily.title': 'दैनिक अध्ययन रिपोर्ट',
  'progress.daily.subtitle':
    'एक दिन के लिए कालानुक्रमिक समयरेखा, विषयवार विवरण और नियोजित बनाम वास्तविक निष्पादन।',
  'progress.daily.selectDate': 'रिपोर्ट तिथि',
  'progress.daily.prevDay': 'पिछला दिन',
  'progress.daily.nextDay': 'अगला दिन',
  'progress.daily.todayBtn': 'आज',
  'progress.daily.timelineTitle': 'अध्ययन गतिविधि समयरेखा',
  'progress.daily.timelineEmpty':
    'इस तिथि के लिए कोई रिकॉर्ड किया गया अध्ययन सेशन या निर्धारित ब्लॉक नहीं है।',
  'progress.daily.recordedBadge': 'रिकॉर्डेड',
  'progress.daily.plannedBadge': 'निर्धारित',
  'progress.daily.missedSectionTitle': 'छूटे हुए या आंशिक रूप से पूर्ण सेशन',
  'progress.daily.missedSectionEmpty':
    'इस तिथि पर कोई छूटा हुआ या अधूरा टाइमटेबल सेशन नहीं है।',
  'progress.daily.status.missed': 'छूटा हुआ (0m रिकॉर्डेड)',
  'progress.daily.status.partial': 'आंशिक ({actual}m / {planned}m)',
  'progress.daily.status.completed_unlogged':
    'बिना समय लॉग के पूर्ण चिह्नित',

  // Weekly Report View
  'progress.weekly.title': 'साप्ताहिक अध्ययन रिपोर्ट',
  'progress.weekly.subtitle':
    'सोमवार–रविवार अध्ययन प्रदर्शन, दैनिक निरंतरता और पिछले सप्ताह से तुलना।',
  'progress.weekly.selectWeek': 'सप्ताह की तिथि चुनें',
  'progress.weekly.prevWeek': 'पिछला सप्ताह',
  'progress.weekly.nextWeek': 'अगला सप्ताह',
  'progress.weekly.thisWeekBtn': 'यह सप्ताह',
  'progress.weekly.weekRangeLabel': '{start} – {end} का सप्ताह',
  'progress.weekly.mostProductiveDay': 'सबसे उत्पादक दिन',
  'progress.weekly.vsPrevWeek': 'बनाम पिछला सप्ताह',
  'progress.weekly.noProductiveDay': 'इस सप्ताह कोई सक्रिय दिन रिकॉर्ड नहीं हुआ',

  // Monthly Report View
  'progress.monthly.title': 'मासिक अध्ययन रिपोर्ट',
  'progress.monthly.subtitle':
    'पूरे महीने का अध्ययन समय, साप्ताहिक विभाजन, गतिविधि हीटमैप और पिछले महीने से तुलना।',
  'progress.monthly.selectMonth': 'रिपोर्ट महीना',
  'progress.monthly.prevMonth': 'पिछला महीना',
  'progress.monthly.nextMonth': 'अगला महीना',
  'progress.monthly.thisMonthBtn': 'यह महीना',
  'progress.monthly.weeklyBreakdownTitle': 'महीने के भीतर साप्ताहिक विभाजन',
  'progress.monthly.weekBucketLabel': 'सप्ताह {index} ({start} – {end})',
  'progress.monthly.vsPrevMonth': 'बनाम पिछला महीना',

  // Empty States
  'progress.empty.noHistoryTitle': 'अभी तक कोई अध्ययन गतिविधि रिकॉर्ड नहीं हुई है',
  'progress.empty.noHistoryDescription':
    'अपना वास्तविक विश्लेषण यहाँ देखने के लिए फ़ोकस टाइमर शुरू करें, मैनुअल अध्ययन समय लॉग करें या टाइमटेबल में सेशन शेड्यूल करें।',
  'progress.empty.noPeriodActivityTitle': 'इस तिथि सीमा में कोई अध्ययन सेशन नहीं है',
  'progress.empty.noPeriodActivityDescription':
    'आपके पास पुराने अध्ययन रिकॉर्ड हैं, लेकिन {start} और {end} के बीच 0 मिनट रिकॉर्ड किए गए। कोई बड़ी अवधि चुनें या नया फ़ोकस सेशन शुरू करें।',

  // Redesigned Progress Page Elements
  'progress.page.friendlySubtitle':
    'आपकी पढ़ाई का हर दिन आगे की ओर एक कदम है।',
  'progress.journey.greeting': 'नमस्ते {name}!',
  'progress.journey.title': 'आपकी सीखने की यात्रा',
  'progress.journey.focusedStudyTime': 'एकाग्र अध्ययन समय',
  'progress.journey.onRoll':
    'शानदार लय! अपनी निरंतरता बनाए रखें।',
  'progress.journey.firstStep':
    'शुरुआत करने के लिए तैयार? अपनी यात्रा शुरू करने के लिए एक फ़ोकस सेशन लें।',
  'progress.journey.steadyProgress':
    'स्थिर प्रगति! हर मिनट आपके परीक्षा लक्ष्य की ओर एक कदम है।',
  'progress.journey.prevComparison': 'पिछली अवधि से {delta}',
  'progress.cards.studyTime.title': 'अध्ययन समय',
  'progress.cards.studyTime.sub': 'पिछले 12 महीने',
  'progress.cards.studyTime.tooltip':
    'पिछले 12 महीनों में फ़ोकस टाइमर और मैनुअल लॉग से रिकॉर्ड किया गया कुल वास्तविक अध्ययन समय (ब्रेक और पॉज़ समय छोड़कर)।',
  'progress.cards.studyDays.title': 'अध्ययन के दिन',
  'progress.cards.studyDays.value': '{total} में से {active} दिन सक्रिय',
  'progress.cards.studyDays.sub': 'पिछले एक वर्ष में सक्रिय दिन',
  'progress.cards.studyDays.tooltip':
    'पिछले 12 महीनों में वे दिन जब आपने कम से कम 1 मिनट की एकाग्र पढ़ाई रिकॉर्ड की।',
  'progress.cards.currentStreak.title': 'वर्तमान स्ट्रीक',
  'progress.cards.currentStreak.bestSub': 'सर्वश्रेष्ठ स्ट्रीक: {best} दिन',
  'progress.cards.currentStreak.startSub': 'स्ट्रीक शुरू करने के लिए आज पढ़ाई करें',
  'progress.cards.currentStreak.tooltip':
    'आज तक लगातार अध्ययन किए गए दिन। आपकी सबसे लंबी स्ट्रीक {best} दिन है।',
  'progress.cards.goalsCompleted.title': 'लक्ष्य प्रगति',
  'progress.calendar.title': 'दैनिक अध्ययन गतिविधि',
  'progress.calendar.subtitle':
    'पिछले 12 महीनों में {days} सक्रिय अध्ययन दिन',
  'progress.calendar.viewYear': '12-महीने का ग्रिड',
  'progress.calendar.viewMonth': 'मासिक दृश्य',
  'progress.calendar.legendLess': 'कम गतिविधि',
  'progress.calendar.legendMore': 'अधिक गतिविधि',
  'progress.calendar.legendTooltip':
    'टाइल का रंग आपके दैनिक अध्ययन लक्ष्य ({target}) के मुकाबले आपकी पढ़ाई को दर्शाता है।',
  'progress.calendar.tooltipStudied': '{duration} पढ़ाई की',
  'progress.calendar.tooltipNoStudy': 'कोई पढ़ाई रिकॉर्ड नहीं',
  'progress.calendar.tooltipSessions': '{count} सेशन',
  'progress.calendar.todayBadge': 'आज',
  'progress.calendar.dayDrawerTitle': 'अध्ययन गतिविधि · {date}',
  'progress.calendar.dayDrawerTotal': 'कुल अध्ययन समय',
  'progress.calendar.dayDrawerSubjects': 'पढ़े गए विषय',
  'progress.calendar.dayDrawerSessions': 'रिकॉर्ड किए गए सेशन',
  'progress.calendar.dayDrawerEmpty':
    'इस दिन कोई अध्ययन सेशन रिकॉर्ड नहीं किया गया।',
  'progress.calendar.recordingTimer': 'टाइमर',
  'progress.calendar.recordingManual': 'मैनुअल',
  'progress.calendar.closeDrawer': 'विवरण बंद करें',
  'progress.weekly.clickHint': 'विवरण देखने के लिए किसी भी दिन पर क्लिक करें',
  'progress.weekly.daySelected': '{day}: {duration} ({sessions} सेशन)',
  'progress.weekly.noStudyOnDay': '{day}: कोई पढ़ाई दर्ज नहीं',
  'progress.subjects.gridTitle': 'आपके विषय',
  'progress.subjects.gridSubtitle':
    'इस महीने आपका अध्ययन समय और विषयों की पाठ्यक्रम प्रगति।',
  'progress.subjects.thisMonthTime': 'इस महीने {duration}',
  'progress.subjects.showAll': 'सभी विषय देखें ({count})',
  'progress.subjects.showFewer': 'कम विषय दिखाएं',
  'progress.subjects.viewDetails': 'विवरण देखें',
  'progress.subjects.syllabusProgress': '{pct}% पाठ्यक्रम पूर्ण',
  'progress.subjects.drawerTitle': 'विषयवार विवरण',
  'progress.subjects.drawerThisMonth': 'इस महीने की पढ़ाई',
  'progress.subjects.drawerTotalTime': 'कुल रिकॉर्डेड समय',
  'progress.subjects.drawerTopicsCompleted': '{total} में से {completed} टॉपिक पूर्ण',
  'progress.subjects.practiceAccuracy': 'अभ्यास सटीकता',
  'progress.subjects.noSubjectsFound':
    'अभी कोई विषय नहीं जोड़ा गया है। प्रगति ट्रैक करने के लिए विषय जोड़ें।',
  'progress.subjects.noSyllabusYet': 'विषय जल्द उपलब्ध होंगे',
  'progress.achievements.title': 'आपकी उपलब्धियाँ',
  'progress.achievements.subtitle': 'आपकी वर्तमान रैंक, बैज और अगला लक्ष्य।',
  'progress.achievements.levelBadge': 'लेवल {level}',
  'progress.achievements.xpToNext': 'लेवल {nextLevel} के लिए {xp} XP शेष',
  'progress.achievements.maxLevel': 'अधिकतम लेवल प्राप्त ({xp} XP)',
  'progress.achievements.viewAll': 'उपलब्धियाँ देखें',
  'progress.achievements.recentUnlocked': 'हाल ही में अनलॉक',
  'progress.achievements.noBadgesYet': 'अपना पहला बैज अनलॉक करने के लिए अध्ययन सेशन पूरा करें।',
  'progress.achievements.nextMilestone': 'अगला मील का पत्थर',
  'progress.achievements.allMilestonesDone': 'सभी वर्तमान लक्ष्य पूरे हो गए!',
  'progress.recommendation.title': 'आगे किस पर ध्यान दें',
  'progress.recommendation.startFocusCTA': 'अभी पढ़ें',
  'progress.recommendation.continueLearningCTA': 'सीखना जारी रखें',
  'progress.recommendation.practiseNowCTA': 'अभी अभ्यास करें',
  'progress.recommendation.openPlannerCTA': 'स्टडी प्लानर खोलें',
  'progress.recommendation.openTimetableCTA': 'टाइमटेबल देखें',
  'progress.recommendation.studySubjectCTA': '{subject} पढ़ें',
  'progress.recommendation.firstStepTitle': 'अपना पहला अध्ययन सेशन शुरू करें',
  'progress.recommendation.firstStepDesc':
    'गतिविधि कैलेंडर पर अपना पहला अध्ययन दिन दर्ज करने के लिए 25 मिनट का फ़ोकस सेशन शुरू करें।',
  'progress.recommendation.revisionTitle': '{subject} के टॉपिक्स दोहराएं',
  'progress.recommendation.revisionDesc':
    '{subject} में {count} टॉपिक रिवीजन के लिए चिह्नित हैं। एक छोटा रिवीजन सेशन आपकी पकड़ मज़बूत करेगा।',
  'progress.recommendation.unstudiedSubjectTitle': 'इस महीने {subject} शुरू करें',
  'progress.recommendation.unstudiedSubjectDesc':
    'आपने इस महीने अभी तक {subject} के लिए समय लॉग नहीं किया है। एक फ़ोकस सेशन आपकी तैयारी को संतुलित रखेगा।',
  'progress.recommendation.balanceSubjectTitle': '{subject} में गति बनाए रखें',
  'progress.recommendation.balanceSubjectDesc':
    'आपने इस महीने {subject} को {duration} पढ़ा है। एक और अध्ययन सेशन आपके पाठ्यक्रम को आगे बढ़ाएगा।',
  'progress.recommendation.steadyPracticeTitle': 'अभ्यास से {subject} को मज़बूत करें',
  'progress.recommendation.steadyPracticeDesc':
    '{subject} में शानदार निरंतरता (इस महीने {duration})। एक त्वरित अभ्यास सेट के साथ अपनी समझ परखें।',
  'progress.advanced.toggleOpen': 'विस्तृत विश्लेषण देखें',
  'progress.advanced.toggleClose': 'विस्तृत विश्लेषण छिपाएं',
  'progress.advanced.tabOverview': 'अवलोकन और आदतें',
  'progress.advanced.tabDaily': 'दैनिक रिपोर्ट',
  'progress.advanced.tabWeekly': 'साप्ताहिक रिपोर्ट',
  'progress.advanced.tabMonthly': 'मासिक रिपोर्ट',
  'progress.advanced.tabSubjects': 'विषय विश्लेषण',
  'progress.advanced.tabPractice': 'अभ्यास और रिवीजन',
  'progress.advanced.tabGoals': 'लक्ष्य और उपलब्धियाँ',
  'progress.advanced.tabReports': 'कस्टम रिपोर्ट',
};
