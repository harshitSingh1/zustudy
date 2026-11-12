import type { enProgress } from '@/i18n/locales/en/progress';

export const hinglishProgress: Record<keyof typeof enProgress, string> = {
  // Page Header & Navigation
  'progress.page.title': 'Aapki Progress',
  'progress.page.subtitle':
    'Apni study consistency, timetable adherence, subject distribution aur productivity trends track karein.',
  'progress.action.refresh': 'Dobara Calculate Karein',
  'progress.action.startFocus': 'Focus Session Shuru Karein',
  'progress.action.openTimetable': 'Timetable Kholein',
  'progress.action.openPlanner': 'Study Planner Kholein',
  'progress.action.openSubjects': 'Subjects Manage Karein',
  'progress.action.configureGoals': 'Study Goals Setup Karein',

  // Report Navigation Tabs
  'progress.tab.overview': 'Overview',
  'progress.tab.daily': 'Daily Report',
  'progress.tab.weekly': 'Weekly Report',
  'progress.tab.monthly': 'Monthly Report',
  'progress.tab.subjects': 'Subject Analytics',
  'progress.tab.reports': 'Custom Reports',

  // Period Presets
  'progress.period.label': 'Reporting Period',
  'progress.period.today': 'Aaj (Today)',
  'progress.period.yesterday': 'Kal (Yesterday)',
  'progress.period.last_7_days': 'Pichhle 7 Din',
  'progress.period.last_30_days': 'Pichhle 30 Din',
  'progress.period.this_week': 'Yeh Hafta',
  'progress.period.last_week': 'Pichhla Hafta',
  'progress.period.this_month': 'Yeh Mahina',
  'progress.period.last_month': 'Pichhla Mahina',
  'progress.period.custom': 'Custom Range',
  'progress.period.customStart': 'Start Date',
  'progress.period.customEnd': 'End Date',
  'progress.period.applyCustom': 'Range Apply Karein',
  'progress.period.showingRange': '{start} se {end} ({days} din)',
  'progress.period.error.start_after_end':
    'Start date end date ke baad nahi ho sakti. End date dikhayi ja rahi hai.',
  'progress.period.error.invalid_format':
    'Kripya valid YYYY-MM-DD date enter karein.',
  'progress.period.error.empty_dates':
    'Kripya start aur end date dono select karein.',

  // 6 Main KPI Cards
  'progress.kpi.totalStudyTime.title': 'Total Study Time',
  'progress.kpi.totalStudyTime.sub':
    '{timer} timer · {manual} manual',
  'progress.kpi.totalStudyTime.breakExcluded':
    '{breakMin}m break aur {pauseMin}m pause ko chhodkar',
  'progress.kpi.dailyAverage.title': 'Daily Average',
  'progress.kpi.dailyAverage.sub':
    '{elapsed} beete dino mein ({active} active din)',
  'progress.kpi.studySessions.title': 'Study Sessions',
  'progress.kpi.studySessions.sub':
    '{timer} timer · {manual} manual ({completed} complete hue)',
  'progress.kpi.goalCompletion.title': 'Goal Completion',
  'progress.kpi.goalCompletion.sub':
    '{target} target mein se {actual}',
  'progress.kpi.goalCompletion.unconfigured': 'Set nahi hai',
  'progress.kpi.goalCompletion.unconfiguredSub':
    'Target progress track karne ke liye daily ya weekly goals configure karein',
  'progress.kpi.timetableAdherence.title': 'Timetable Adherence',
  'progress.kpi.timetableAdherence.sub':
    '{eligible} planned sessions mein se {completed} poore hue',
  'progress.kpi.timetableAdherence.noPlan': 'Koi session planned nahi',
  'progress.kpi.timetableAdherence.noPlanSub':
    'Adherence measure karne ke liye Timetable ya Planner mein blocks schedule karein',
  'progress.kpi.studyStreak.title': 'Current Study Streak',
  'progress.kpi.studyStreak.days': '{count} din',
  'progress.kpi.studyStreak.singleDay': '1 din',
  'progress.kpi.studyStreak.empty': '0 din',
  'progress.kpi.studyStreak.sub':
    'Is period mein sabse lambi: {longest} din',
  'progress.kpi.studyStreak.emptySub':
    'Apni real streak shuru karne ke liye aaj ek session record karein',

  // Planned vs Actual Section
  'progress.pva.title': 'Planned vs Actual Study Analytics',
  'progress.pva.subtitle':
    'Scheduled timetable blocks ki verified focus timer aur manual study logs ke sath tulna.',
  'progress.pva.metric.planned': 'Planned Time',
  'progress.pva.metric.actual': 'Asli Study Time',
  'progress.pva.metric.timer': 'Timer Recorded',
  'progress.pva.metric.manual': 'Manually Logged',
  'progress.pva.metric.missed': 'Missed Planned Time',
  'progress.pva.metric.beyondPlan': 'Plan Se Zyada Padhai',
  'progress.pva.metric.unscheduled': 'Unscheduled Padhai',
  'progress.pva.metric.completionRate': 'Time Completion Rate',
  'progress.pva.occurrences.completed': '{count} Poore Hue',
  'progress.pva.occurrences.partial': '{count} Aadha/Adhoora',
  'progress.pva.occurrences.missed': '{count} Chhoot Gaye',
  'progress.pva.occurrences.pending': '{count} Aane Wale',
  'progress.pva.occurrences.skipped': '{count} Chhode Gaye',
  'progress.pva.unloggedNotice':
    '{count} timetable session(s) bina time log ke completed mark hain. Actual study time strictly recorded time ko hi count karta hai.',
  'progress.pva.adherenceFormulaNote':
    'Adherence kaise kaam karta hai: Planned sessions jo >=80% complete hain unhe poora credit milta hai; partial ko proportionate credit milta hai.',
  'progress.pva.strongestDayLabel': 'Sabse Mazboot Adherence Wala Din',
  'progress.pva.fallingBehindTitle': 'Plan Se Peechhe Chal Rahe Subjects',
  'progress.pva.fallingBehindEmpty':
    'Is period ke liye sabhi scheduled subjects sahi pace par hain.',
  'progress.pva.deficitBadge': 'Plan se {min}m peechhe',

  // Visualizations & Charts Section
  'progress.charts.title': 'Productivity Trends & Visualizations',
  'progress.charts.subtitle':
    'Daily study trends, subject allocation aur study habits ka visual breakdown.',
  'progress.charts.dailyTrend.title': 'Daily Study-Time Trend',
  'progress.charts.dailyTrend.subtitle':
    'Selected period mein per day focused study minutes (Timer vs Manual).',
  'progress.charts.pvaBar.title': 'Daily Planned vs Actual Comparison',
  'progress.charts.pvaBar.subtitle':
    'Scheduled minutes aur recorded study minutes ki grouped tulna.',
  'progress.charts.subjectDist.title': 'Subject Study Distribution',
  'progress.charts.subjectDist.subtitle':
    'Subjects ke beech total study time ka hissa.',
  'progress.charts.weekday.title': 'Weekday Productivity (Mon–Sun)',
  'progress.charts.weekday.subtitle':
    'Hafte ke dino ke hisaab se total aur average study time.',
  'progress.charts.timeOfDay.title': 'Time-of-Day Study Windows',
  'progress.charts.timeOfDay.subtitle':
    'Aap din ke kis waqt sabse zyada focused study sessions karte hain.',
  'progress.charts.heatmap.title': 'Study Activity Heatmap',
  'progress.charts.heatmap.subtitle':
    'Selected period mein daily study intensity.',
  'progress.charts.heatmap.legendLess': '0m',
  'progress.charts.heatmap.legendMore': '120m+',
  'progress.charts.accessibleSummary':
    'Period total: {days} active dino mein {actual}m actual study ({planned}m planned).',

  // Study Periods
  'progress.studyPeriod.early_morning': 'Subah Jaldi (4–8 AM)',
  'progress.studyPeriod.morning': 'Subah (8–12 PM)',
  'progress.studyPeriod.afternoon': 'Dopahar (12–5 PM)',
  'progress.studyPeriod.evening': 'Shaam (5–9 PM)',
  'progress.studyPeriod.night': 'Raat (9 PM–4 AM)',

  // Subject-Wise Analytics Section
  'progress.subjects.title': 'Subject-Wise Analytics',
  'progress.subjects.subtitle':
    'Har subject ka study time, timetable adherence, consistency aur syllabus completion.',
  'progress.subjects.searchPlaceholder': 'Subjects search karein...',
  'progress.subjects.sortByLabel': 'Sort karein',
  'progress.subjects.sort.study_time': 'Sabse Zyada Study Time',
  'progress.subjects.sort.progress': 'Syllabus Completion',
  'progress.subjects.sort.adherence': 'Timetable Adherence',
  'progress.subjects.sort.recent_activity': 'Recent Activity',
  'progress.subjects.filter.allCategories': 'Sabhi Categories',
  'progress.subjects.rankBadge': 'Rank #{rank}',
  'progress.subjects.archivedBadge': 'Archived / Deleted',
  'progress.subjects.shareOfTotal': 'Total study ka {pct}%',
  'progress.subjects.timeSectionLabel': 'Study Time & Schedule Adherence',
  'progress.subjects.syllabusSectionLabel': 'Syllabus Topic Progress',
  'progress.subjects.metric.actual': 'Asli Time',
  'progress.subjects.metric.timerManual': '{timer}m timer · {manual}m manual',
  'progress.subjects.metric.planned': 'Planned Time',
  'progress.subjects.metric.sessions': '{count} sessions',
  'progress.subjects.metric.consistency': 'Consistency: {pct}% ({days}d active)',
  'progress.subjects.metric.lastStudied': 'Aakhiri padhai: {date}',
  'progress.subjects.metric.neverStudied': 'Abhi koi study session recorded nahi',
  'progress.subjects.trend.up': 'Pichhle period se zyada',
  'progress.subjects.trend.down': 'Pichhle period se kam',
  'progress.subjects.trend.steady': 'Pichhle period jaisa steady',
  'progress.subjects.trend.none': 'Koi recent activity nahi',
  'progress.subjects.topicsBreakdown':
    '{completed} complete · {inProgress} chalu · {revision} revision · {notStarted} shuru nahi',
  'progress.subjects.openWorkspace': 'Subject Workspace Kholein',
  'progress.subjects.studyNow': 'Subject Padhein',
  'progress.subjects.emptyFiltered':
    'Is search ya filter se koi subject match nahi hua.',

  // Goal Progress Section
  'progress.goals.title': 'Goal Progress & Study Targets',
  'progress.goals.subtitle':
    'Apne focused study time ki configured daily, weekly aur subject targets ke sath tulna karein.',
  'progress.goals.dailyCardTitle': 'Aaj Ka Study Goal',
  'progress.goals.weeklyCardTitle': 'Is Hafte Ka Study Goal',
  'progress.goals.periodCardTitle': 'Selected Period Target',
  'progress.goals.remaining': 'Target ke liye {min}m baki',
  'progress.goals.targetReached': 'Target achieve ho gaya!',
  'progress.goals.subjectTargetsTitle': 'Subject Target Pace (Selected Period)',

  // Productivity Insights Section
  'progress.insights.title': 'Productivity Insights',
  'progress.insights.subtitle':
    'Aapke study sessions aur timetable data par based insights.',
  'progress.insights.empty':
    'Personalized observations dekhne ke liye focus session complete karein ya study blocks schedule karein.',
  'progress.insights.periodUp.title': 'Study time {pct}% badha hai',
  'progress.insights.periodUp.description':
    'Aapne is period mein {currentMin}m padhai ki jabki pichhle period mein {prevMin}m thi.',
  'progress.insights.periodNew.title': 'Naya study momentum ({currentMin}m)',
  'progress.insights.periodNew.description':
    'Pichhle period mein 0m ke baad aapne is period mein {currentMin}m study log ki.',
  'progress.insights.periodDown.title': 'Study time pichhle period se {pct}% kam hai',
  'progress.insights.periodDown.description':
    'Aapne {currentMin}m padhai ki jabki pehle {prevMin}m thi. Schedule rebalance karne ke liye Study Planner use karein.',
  'progress.insights.topSubject.title': '{subject} mein sabse zyada study ({pct}%)',
  'progress.insights.topSubject.description':
    'Aapne {minutes}m {subject} ko diye, jo is range mein aapka sabse zyada padha gaya subject hai.',
  'progress.insights.neglectedSubject.title': '{subject} par dhyan dene ki zaroorat hai',
  'progress.insights.neglectedSubject.description':
    'Is period mein {subject} ke liye 0m record hua (target: {targetMin}m). Ek session schedule karein.',
  'progress.insights.adherenceStrong.title': 'Timetable adherence behtar hai ({pct}%)',
  'progress.insights.adherenceStrong.description':
    'Aapne is period mein {total} planned sessions mein se {completed} poore kiye.',
  'progress.insights.adherenceGap.title': '{missedMin}m planned study chhoot gayi',
  'progress.insights.adherenceGap.description':
    'Aapne {plannedMin}m plan kiya tha aur {actualMin}m study ki. Session duration adjust karne se schedule maintain karna aasan hoga.',
  'progress.insights.strongestPeriod.title': '{period} mein sabse zyada productive',
  'progress.insights.strongestPeriod.description':
    'Aapke study time ka {pct}% ({minutes}m) is samay window mein poora hua.',
  'progress.insights.weekdayWeekend.title': 'Weekday vs Weekend Balance',
  'progress.insights.weekdayWeekend.description':
    'Aapne weekdays (Mon–Fri) par {weekdayMin}m aur weekends (Sat–Sun) par {weekendMin}m padhai ki.',
  'progress.insights.revisionReminder.title': '{subject} mein {count} topic(s) ko revision chahiye',
  'progress.insights.revisionReminder.description':
    'Dedicated revision block schedule karne se syllabus progress consolidate hogi.',
  'progress.insights.action.startFocus': 'Focus Shuru Karein',
  'progress.insights.action.openPlanner': 'Planner Kholein',
  'progress.insights.action.openSubject': 'Subject Kholein',
  'progress.insights.action.studySubject': 'Abhi Padhein',
  'progress.insights.action.openTimetable': 'Timetable Dekhein',
  'progress.insights.action.rebalancePlan': 'Schedule Rebalance Karein',

  // Daily Report View
  'progress.daily.title': 'Daily Study Report',
  'progress.daily.subtitle':
    'Ek din ka chronological timeline, subject breakdown aur planned vs actual execution.',
  'progress.daily.selectDate': 'Report Date',
  'progress.daily.prevDay': 'Pichhla Din',
  'progress.daily.nextDay': 'Agla Din',
  'progress.daily.todayBtn': 'Aaj',
  'progress.daily.timelineTitle': 'Study Activity Timeline',
  'progress.daily.timelineEmpty':
    'Is date ke liye koi study sessions ya scheduled blocks record nahi hain.',
  'progress.daily.recordedBadge': 'Recorded',
  'progress.daily.plannedBadge': 'Scheduled',
  'progress.daily.missedSectionTitle': 'Chhoote Ya Adhoore Sessions',
  'progress.daily.missedSectionEmpty':
    'Is date par koi missed ya incomplete sessions nahi hain.',
  'progress.daily.status.missed': 'Chhoot Gaya (0m recorded)',
  'progress.daily.status.partial': 'Aadha ({actual}m / {planned}m)',
  'progress.daily.status.completed_unlogged':
    'Bina time log ke done mark hua',

  // Weekly Report View
  'progress.weekly.title': 'Weekly Study Report',
  'progress.weekly.subtitle':
    'Monday–Sunday study performance, daily consistency aur pichhle hafte se tulna.',
  'progress.weekly.selectWeek': 'Date Wala Hafta',
  'progress.weekly.prevWeek': 'Pichhla Hafta',
  'progress.weekly.nextWeek': 'Agla Hafta',
  'progress.weekly.thisWeekBtn': 'Yeh Hafta',
  'progress.weekly.weekRangeLabel': '{start} – {end} ka hafta',
  'progress.weekly.mostProductiveDay': 'Sabse Productive Din',
  'progress.weekly.vsPrevWeek': 'Pichhle hafte ke mukable',
  'progress.weekly.noProductiveDay': 'Is hafte koi active din record nahi hua',

  // Monthly Report View
  'progress.monthly.title': 'Monthly Study Report',
  'progress.monthly.subtitle':
    'Poore mahine ka study volume, weekly breakdown, heatmap calendar aur pichhle mahine se tulna.',
  'progress.monthly.selectMonth': 'Report Mahina',
  'progress.monthly.prevMonth': 'Pichhla Mahina',
  'progress.monthly.nextMonth': 'Agla Mahina',
  'progress.monthly.thisMonthBtn': 'Yeh Mahina',
  'progress.monthly.weeklyBreakdownTitle': 'Mahine Ke Andar Weekly Breakdown',
  'progress.monthly.weekBucketLabel': 'Hafta {index} ({start} – {end})',
  'progress.monthly.vsPrevMonth': 'Pichhle mahine ke mukable',

  // Empty States
  'progress.empty.noHistoryTitle': 'Abhi tak koi study activity record nahi hui',
  'progress.empty.noHistoryDescription':
    'Apne real analytics dekhne ke liye Focus Timer session shuru karein, manual time log karein ya Timetable mein plan karein.',
  'progress.empty.noPeriodActivityTitle': 'Is date range mein koi study sessions nahi hain',
  'progress.empty.noPeriodActivityDescription':
    'Aapki purani study history hai, lekin {start} aur {end} ke beech 0 minutes record hue. Koi lambi date range chunein ya focus session start karein.',

  // Redesigned Progress Page Elements
  'progress.page.friendlySubtitle':
    'Jis din bhi aap padhte hain, woh aage ki taraf ek kadam hai.',
  'progress.journey.greeting': 'Hey {name}!',
  'progress.journey.title': 'Aapki Learning Journey',
  'progress.journey.focusedStudyTime': 'Focused study time',
  'progress.journey.onRoll':
    'Aap ek dum roll par hain! Consistency banaye rakhein.',
  'progress.journey.firstStep':
    'Shuru karne ke liye taiyar? Apni journey build karne ke liye focus session lein.',
  'progress.journey.steadyProgress':
    'Steady progress! Har minute aapke exam goal ke liye count hota hai.',
  'progress.journey.prevComparison': 'Pichhle period se {delta}',
  'progress.cards.studyTime.title': 'Study Time',
  'progress.cards.studyTime.sub': 'Pichhle 12 mahine',
  'progress.cards.studyTime.tooltip':
    'Pichhle 12 mahino mein Focus Timer aur Manual Study Logs se record kiya gaya total verified study time (breaks aur pauses ko chhodkar).',
  'progress.cards.studyDays.title': 'Study Days',
  'progress.cards.studyDays.value': '{total} mein se {active} din active',
  'progress.cards.studyDays.sub': 'Pichhle 1 saal mein active din',
  'progress.cards.studyDays.tooltip':
    'Pichhle 12 mahino mein woh din jab aapne kam se kam 1 minute focused padhai record ki.',
  'progress.cards.currentStreak.title': 'Current Streak',
  'progress.cards.currentStreak.bestSub': 'Best streak: {best} din',
  'progress.cards.currentStreak.startSub': 'Streak shuru karne ke liye aaj padhein',
  'progress.cards.currentStreak.tooltip':
    'Aaj tak lagataar qualifying study days. Aapki sabse lambi streak {best} din hai.',
  'progress.cards.goalsCompleted.title': 'Goals Progress',
  'progress.calendar.title': 'Daily Study Activity',
  'progress.calendar.subtitle':
    'Pichhle 12 mahino mein {days} active study days',
  'progress.calendar.viewYear': '12-Month Grid',
  'progress.calendar.viewMonth': 'Month View',
  'progress.calendar.legendLess': 'Kam activity',
  'progress.calendar.legendMore': 'Zyada activity',
  'progress.calendar.legendTooltip':
    'Tile ka colour aapke daily study target ({target}) ke hisaab se aapki padhai dikhata hai.',
  'progress.calendar.tooltipStudied': '{duration} padhai ki',
  'progress.calendar.tooltipNoStudy': 'Koi study recorded nahi',
  'progress.calendar.tooltipSessions': '{count} session{plural}',
  'progress.calendar.todayBadge': 'Aaj',
  'progress.calendar.dayDrawerTitle': 'Study activity · {date}',
  'progress.calendar.dayDrawerTotal': 'Total Study Time',
  'progress.calendar.dayDrawerSubjects': 'Padhe Gaye Subjects',
  'progress.calendar.dayDrawerSessions': 'Recorded Sessions',
  'progress.calendar.dayDrawerEmpty':
    'Is din koi study session record nahi hua.',
  'progress.calendar.recordingTimer': 'Timer',
  'progress.calendar.recordingManual': 'Manual',
  'progress.calendar.closeDrawer': 'Details band karein',
  'progress.weekly.clickHint': 'Details dekhne ke liye kisi bhi din par click karein',
  'progress.weekly.daySelected':
    '{day}: {duration} ({sessions} session{plural})',
  'progress.weekly.noStudyOnDay': '{day}: Koi padhai logged nahi',
  'progress.subjects.gridTitle': 'Aapke Subjects',
  'progress.subjects.gridSubtitle':
    'Is mahine aapka study time aur enrolled subjects ki syllabus progress.',
  'progress.subjects.thisMonthTime': 'Is mahine {duration}',
  'progress.subjects.showAll': 'Sabhi subjects dekhein ({count})',
  'progress.subjects.showFewer': 'Kam subjects dikhayein',
  'progress.subjects.viewDetails': 'Details Dekhein',
  'progress.subjects.syllabusProgress': '{pct}% syllabus completed',
  'progress.subjects.drawerTitle': 'Subject Breakdown',
  'progress.subjects.drawerThisMonth': 'Is Mahine Ki Padhai',
  'progress.subjects.drawerTotalTime': 'Total Recorded Time',
  'progress.subjects.drawerTopicsCompleted': '{total} mein se {completed} topics complete',
  'progress.subjects.practiceAccuracy': 'Practice Accuracy',
  'progress.subjects.noSubjectsFound':
    'Abhi koi subject add nahi hua. Progress track karne ke liye subjects add karein.',
  'progress.subjects.noSyllabusYet': 'Topics jald available honge',
  'progress.achievements.title': 'Aapki Achievements',
  'progress.achievements.subtitle': 'Aapki current rank, badges aur agla milestone.',
  'progress.achievements.levelBadge': 'Level {level}',
  'progress.achievements.xpToNext': 'Level {nextLevel} ke liye {xp} XP baki',
  'progress.achievements.maxLevel': 'Max level achieved ({xp} XP)',
  'progress.achievements.viewAll': 'Achievements Dekhein',
  'progress.achievements.recentUnlocked': 'Haal Hi Mein Unlocked',
  'progress.achievements.noBadgesYet': 'Apna pehla badge unlock karne ke liye study sessions poore karein.',
  'progress.achievements.nextMilestone': 'Agla Milestone',
  'progress.achievements.allMilestonesDone': 'Sabhi current milestones poore ho gaye!',
  'progress.recommendation.title': 'Aage Kis Par Dhyan Dein',
  'progress.recommendation.startFocusCTA': 'Study Now',
  'progress.recommendation.continueLearningCTA': 'Continue Learning',
  'progress.recommendation.practiseNowCTA': 'Practise Now',
  'progress.recommendation.openPlannerCTA': 'Study Planner Kholein',
  'progress.recommendation.openTimetableCTA': 'Timetable Dekhein',
  'progress.recommendation.studySubjectCTA': '{subject} Padhein',
  'progress.recommendation.firstStepTitle': 'Apna pehla study session shuru karein',
  'progress.recommendation.firstStepDesc':
    'Activity calendar par apna pehla study day record karne ke liye 25-minute ka focus session shuru karein.',
  'progress.recommendation.revisionTitle': '{subject} topics revise karein',
  'progress.recommendation.revisionDesc':
    '{subject} mein {count} topic(s) revision ke liye marked hain. Ek focused revision session aapke concepts strong karega.',
  'progress.recommendation.unstudiedSubjectTitle': 'Is mahine {subject} shuru karein',
  'progress.recommendation.unstudiedSubjectDesc':
    'Aapne is mahine abhi tak {subject} ke liye study time log nahi kiya hai. Ek focused session aapki preparation balanced rakhega.',
  'progress.recommendation.balanceSubjectTitle': '{subject} mein momentum aage badhayein',
  'progress.recommendation.balanceSubjectDesc':
    'Aapne is mahine {subject} ko {duration} padha hai. Ek aur focused block aapke syllabus ko aage badhayega.',
  'progress.recommendation.steadyPracticeTitle': 'Practice ke sath {subject} pakka karein',
  'progress.recommendation.steadyPracticeDesc':
    '{subject} mein badhiya consistency (is mahine {duration}). Ek quick practice set se apni taiyari check karein.',
  'progress.advanced.toggleOpen': 'Detailed insights explore karein',
  'progress.advanced.toggleClose': 'Detailed insights chhupayein',
  'progress.advanced.tabOverview': 'Overview & Habits',
  'progress.advanced.tabDaily': 'Daily Report',
  'progress.advanced.tabWeekly': 'Weekly Report',
  'progress.advanced.tabMonthly': 'Monthly Report',
  'progress.advanced.tabSubjects': 'Subject Analytics',
  'progress.advanced.tabPractice': 'Practice & Revision',
  'progress.advanced.tabGoals': 'Goals & Gamification',
  'progress.advanced.tabReports': 'Custom Reports',
};
