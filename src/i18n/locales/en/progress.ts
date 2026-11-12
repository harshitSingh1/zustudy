export const enProgress = {
  // Page Header & Navigation
  'progress.page.title': 'Your Progress',
  'progress.page.subtitle':
    'Track your study consistency, timetable adherence, subject distribution, and productivity trends.',
  'progress.action.refresh': 'Recalculate',
  'progress.action.startFocus': 'Start Focus Session',
  'progress.action.openTimetable': 'Open Timetable',
  'progress.action.openPlanner': 'Open Study Planner',
  'progress.action.openSubjects': 'Manage Subjects',
  'progress.action.configureGoals': 'Configure Study Goals',

  // Report Navigation Tabs
  'progress.tab.overview': 'Overview',
  'progress.tab.daily': 'Daily Report',
  'progress.tab.weekly': 'Weekly Report',
  'progress.tab.monthly': 'Monthly Report',
  'progress.tab.subjects': 'Subject Analytics',
  'progress.tab.reports': 'Custom Reports',

  // Period Presets
  'progress.period.label': 'Reporting Period',
  'progress.period.today': 'Today',
  'progress.period.yesterday': 'Yesterday',
  'progress.period.last_7_days': 'Last 7 Days',
  'progress.period.last_30_days': 'Last 30 Days',
  'progress.period.this_week': 'This Week',
  'progress.period.last_week': 'Last Week',
  'progress.period.this_month': 'This Month',
  'progress.period.last_month': 'Last Month',
  'progress.period.custom': 'Custom Range',
  'progress.period.customStart': 'Start Date',
  'progress.period.customEnd': 'End Date',
  'progress.period.applyCustom': 'Apply Range',
  'progress.period.showingRange': '{start} to {end} ({days} days)',
  'progress.period.error.start_after_end':
    'Start date cannot be after end date. Showing end date.',
  'progress.period.error.invalid_format':
    'Please enter valid YYYY-MM-DD dates.',
  'progress.period.error.empty_dates':
    'Please select both a start and end date.',

  // 6 Main KPI Cards
  'progress.kpi.totalStudyTime.title': 'Total Study Time',
  'progress.kpi.totalStudyTime.sub':
    '{timer} timer · {manual} manual',
  'progress.kpi.totalStudyTime.breakExcluded':
    'Excludes {breakMin}m break & {pauseMin}m paused',
  'progress.kpi.dailyAverage.title': 'Daily Average',
  'progress.kpi.dailyAverage.sub':
    'Across {elapsed} elapsed days ({active} active days)',
  'progress.kpi.studySessions.title': 'Study Sessions',
  'progress.kpi.studySessions.sub':
    '{timer} timer · {manual} manual ({completed} completed)',
  'progress.kpi.goalCompletion.title': 'Goal Completion',
  'progress.kpi.goalCompletion.sub':
    '{actual} of {target} target',
  'progress.kpi.goalCompletion.unconfigured': 'Not set',
  'progress.kpi.goalCompletion.unconfiguredSub':
    'Configure daily or weekly study goals to track target progress',
  'progress.kpi.timetableAdherence.title': 'Timetable Adherence',
  'progress.kpi.timetableAdherence.sub':
    '{completed}/{eligible} planned sessions completed',
  'progress.kpi.timetableAdherence.noPlan': 'No sessions planned',
  'progress.kpi.timetableAdherence.noPlanSub':
    'Schedule study blocks in Timetable or Planner to measure adherence',
  'progress.kpi.studyStreak.title': 'Current Study Streak',
  'progress.kpi.studyStreak.days': '{count} days',
  'progress.kpi.studyStreak.singleDay': '1 day',
  'progress.kpi.studyStreak.empty': '0 days',
  'progress.kpi.studyStreak.sub':
    'Longest in period: {longest} days',
  'progress.kpi.studyStreak.emptySub':
    'Record a study session today to start your real streak',

  // Planned vs Actual Section
  'progress.pva.title': 'Planned vs. Actual Study Analytics',
  'progress.pva.subtitle':
    'Compares scheduled timetable blocks against verified focus timer and manual study logs.',
  'progress.pva.metric.planned': 'Planned Time',
  'progress.pva.metric.actual': 'Actual Studied',
  'progress.pva.metric.timer': 'Timer Recorded',
  'progress.pva.metric.manual': 'Manually Logged',
  'progress.pva.metric.missed': 'Missed Planned Time',
  'progress.pva.metric.beyondPlan': 'Studied Beyond Plan',
  'progress.pva.metric.unscheduled': 'Unscheduled Study',
  'progress.pva.metric.completionRate': 'Time Completion Rate',
  'progress.pva.occurrences.completed': '{count} Completed',
  'progress.pva.occurrences.partial': '{count} Partial',
  'progress.pva.occurrences.missed': '{count} Missed',
  'progress.pva.occurrences.pending': '{count} Upcoming',
  'progress.pva.occurrences.skipped': '{count} Skipped',
  'progress.pva.unloggedNotice':
    '{count} timetable session(s) marked completed without a recorded timer or manual log. Actual study time strictly counts recorded study durations.',
  'progress.pva.adherenceFormulaNote':
    'How adherence works: Completed planned sessions (>=80% duration studied or marked done) earn full credit; partial sessions earn proportional credit; skipped sessions are excluded.',
  'progress.pva.strongestDayLabel': 'Strongest Adherence Day',
  'progress.pva.fallingBehindTitle': 'Subjects Falling Behind Plan',
  'progress.pva.fallingBehindEmpty':
    'All scheduled subjects are on pace for this period.',
  'progress.pva.deficitBadge': '{min}m behind plan',

  // Visualizations & Charts Section
  'progress.charts.title': 'Productivity Trends & Visualizations',
  'progress.charts.subtitle':
    'Visual breakdown of daily study trends, subject allocation, and study habits.',
  'progress.charts.dailyTrend.title': 'Daily Study-Time Trend',
  'progress.charts.dailyTrend.subtitle':
    'Focused study minutes per day (Timer vs. Manual) across the selected period.',
  'progress.charts.pvaBar.title': 'Daily Planned vs. Actual Comparison',
  'progress.charts.pvaBar.subtitle':
    'Grouped comparison of scheduled minutes vs. recorded study minutes.',
  'progress.charts.subjectDist.title': 'Subject Study Distribution',
  'progress.charts.subjectDist.subtitle':
    'Share of total actual study time across subjects.',
  'progress.charts.weekday.title': 'Weekday Productivity (Mon–Sun)',
  'progress.charts.weekday.subtitle':
    'Total and average study time by day of the week.',
  'progress.charts.timeOfDay.title': 'Time-of-Day Study Windows',
  'progress.charts.timeOfDay.subtitle':
    'When you complete your most focused study sessions.',
  'progress.charts.heatmap.title': 'Study Activity Heatmap',
  'progress.charts.heatmap.subtitle':
    'Daily study intensity across the selected period.',
  'progress.charts.heatmap.legendLess': '0m',
  'progress.charts.heatmap.legendMore': '120m+',
  'progress.charts.accessibleSummary':
    'Period total: {actual}m actual study across {days} active days ({planned}m planned).',

  // Study Periods
  'progress.studyPeriod.early_morning': 'Early Morning (4–8 AM)',
  'progress.studyPeriod.morning': 'Morning (8–12 PM)',
  'progress.studyPeriod.afternoon': 'Afternoon (12–5 PM)',
  'progress.studyPeriod.evening': 'Evening (5–9 PM)',
  'progress.studyPeriod.night': 'Night (9 PM–4 AM)',

  // Subject-Wise Analytics Section
  'progress.subjects.title': 'Subject-Wise Analytics',
  'progress.subjects.subtitle':
    'Detailed study time, timetable adherence, consistency, and syllabus topic completion per subject.',
  'progress.subjects.searchPlaceholder': 'Search subjects...',
  'progress.subjects.sortByLabel': 'Sort by',
  'progress.subjects.sort.study_time': 'Most Study Time',
  'progress.subjects.sort.progress': 'Syllabus Completion',
  'progress.subjects.sort.adherence': 'Timetable Adherence',
  'progress.subjects.sort.recent_activity': 'Recent Activity',
  'progress.subjects.filter.allCategories': 'All Categories',
  'progress.subjects.rankBadge': 'Rank #{rank}',
  'progress.subjects.archivedBadge': 'Archived / Deleted',
  'progress.subjects.shareOfTotal': '{pct}% of total study',
  'progress.subjects.timeSectionLabel': 'Study Time & Schedule Adherence',
  'progress.subjects.syllabusSectionLabel': 'Syllabus Topic Progress',
  'progress.subjects.metric.actual': 'Actual Time',
  'progress.subjects.metric.timerManual': '{timer}m timer · {manual}m manual',
  'progress.subjects.metric.planned': 'Planned Time',
  'progress.subjects.metric.sessions': '{count} sessions',
  'progress.subjects.metric.consistency': 'Consistency: {pct}% ({days}d active)',
  'progress.subjects.metric.lastStudied': 'Last studied: {date}',
  'progress.subjects.metric.neverStudied': 'No study sessions recorded yet',
  'progress.subjects.trend.up': 'Up vs prior period',
  'progress.subjects.trend.down': 'Down vs prior period',
  'progress.subjects.trend.steady': 'Steady vs prior period',
  'progress.subjects.trend.none': 'No recent activity',
  'progress.subjects.topicsBreakdown':
    '{completed} completed · {inProgress} in progress · {revision} revision · {notStarted} not started',
  'progress.subjects.openWorkspace': 'Open Subject Workspace',
  'progress.subjects.studyNow': 'Study Subject',
  'progress.subjects.emptyFiltered':
    'No subjects match your current search or filter.',

  // Goal Progress Section
  'progress.goals.title': 'Goal Progress & Study Targets',
  'progress.goals.subtitle':
    'Compare your actual focused study time against your configured daily, weekly, and subject targets.',
  'progress.goals.dailyCardTitle': 'Today’s Study Goal',
  'progress.goals.weeklyCardTitle': 'This Week’s Study Goal',
  'progress.goals.periodCardTitle': 'Selected Period Target',
  'progress.goals.remaining': '{min}m remaining to reach target',
  'progress.goals.targetReached': 'Target achieved!',
  'progress.goals.subjectTargetsTitle': 'Subject Target Pace (Selected Period)',

  // Productivity Insights Section
  'progress.insights.title': 'Productivity Insights',
  'progress.insights.subtitle':
    'Deterministic, data-backed observations from your recorded study sessions and timetable.',
  'progress.insights.empty':
    'Complete a focus session or schedule study blocks to unlock personalized productivity observations.',
  'progress.insights.periodUp.title': 'Study time increased by {pct}%',
  'progress.insights.periodUp.description':
    'You recorded {currentMin}m in this period compared to {prevMin}m in the previous equivalent period.',
  'progress.insights.periodNew.title': 'Fresh study momentum ({currentMin}m)',
  'progress.insights.periodNew.description':
    'You logged {currentMin}m of focused study in this period after 0m in the previous period.',
  'progress.insights.periodDown.title': 'Study time is {pct}% lower than last period',
  'progress.insights.periodDown.description':
    'You studied {currentMin}m vs. {prevMin}m previously. Use the Study Planner to rebalance upcoming days.',
  'progress.insights.topSubject.title': '{subject} leads your study time ({pct}%)',
  'progress.insights.topSubject.description':
    'You dedicated {minutes}m to {subject}, making it your most studied subject in this range.',
  'progress.insights.neglectedSubject.title': '{subject} needs attention',
  'progress.insights.neglectedSubject.description':
    '0m recorded for {subject} in this period (target: {targetMin}m). Consider scheduling a focused session.',
  'progress.insights.adherenceStrong.title': 'Strong timetable adherence ({pct}%)',
  'progress.insights.adherenceStrong.description':
    'You completed {completed} of {total} planned study sessions in this period.',
  'progress.insights.adherenceGap.title': '{missedMin}m of planned study missed',
  'progress.insights.adherenceGap.description':
    'You planned {plannedMin}m and recorded {actualMin}m. Adjusting session durations can make your schedule easier to sustain.',
  'progress.insights.strongestPeriod.title': 'Most productive during {period}',
  'progress.insights.strongestPeriod.description':
    '{pct}% of your focused study time ({minutes}m) was completed in this window.',
  'progress.insights.weekdayWeekend.title': 'Weekday vs. Weekend Balance',
  'progress.insights.weekdayWeekend.description':
    'You studied {weekdayMin}m on weekdays (Mon–Fri) and {weekendMin}m on weekends (Sat–Sun).',
  'progress.insights.revisionReminder.title': '{count} topic(s) need revision in {subject}',
  'progress.insights.revisionReminder.description':
    'Scheduling a dedicated revision block will help consolidate your syllabus progress.',
  'progress.insights.action.startFocus': 'Start Focus',
  'progress.insights.action.openPlanner': 'Open Planner',
  'progress.insights.action.openSubject': 'Open Subject',
  'progress.insights.action.studySubject': 'Study Now',
  'progress.insights.action.openTimetable': 'View Timetable',
  'progress.insights.action.rebalancePlan': 'Rebalance Schedule',

  // Daily Report View
  'progress.daily.title': 'Daily Study Report',
  'progress.daily.subtitle':
    'Chronological timeline, subject breakdown, and planned vs. actual execution for a single day.',
  'progress.daily.selectDate': 'Report Date',
  'progress.daily.prevDay': 'Previous Day',
  'progress.daily.nextDay': 'Next Day',
  'progress.daily.todayBtn': 'Today',
  'progress.daily.timelineTitle': 'Study Activity Timeline',
  'progress.daily.timelineEmpty':
    'No recorded study sessions or scheduled blocks for this date.',
  'progress.daily.recordedBadge': 'Recorded',
  'progress.daily.plannedBadge': 'Scheduled',
  'progress.daily.missedSectionTitle': 'Missed or Partially Completed Sessions',
  'progress.daily.missedSectionEmpty':
    'No missed or incomplete timetable sessions on this date.',
  'progress.daily.status.missed': 'Missed (0m recorded)',
  'progress.daily.status.partial': 'Partial ({actual}m / {planned}m)',
  'progress.daily.status.completed_unlogged':
    'Marked done without time log',

  // Weekly Report View
  'progress.weekly.title': 'Weekly Study Report',
  'progress.weekly.subtitle':
    'Monday–Sunday study performance, daily consistency, and comparison with the previous week.',
  'progress.weekly.selectWeek': 'Week Containing Date',
  'progress.weekly.prevWeek': 'Previous Week',
  'progress.weekly.nextWeek': 'Next Week',
  'progress.weekly.thisWeekBtn': 'This Week',
  'progress.weekly.weekRangeLabel': 'Week of {start} – {end}',
  'progress.weekly.mostProductiveDay': 'Most Productive Day',
  'progress.weekly.vsPrevWeek': 'vs. Previous Week',
  'progress.weekly.noProductiveDay': 'No active days recorded this week',

  // Monthly Report View
  'progress.monthly.title': 'Monthly Study Report',
  'progress.monthly.subtitle':
    'Full-month study volume, weekly breakdown, activity calendar heatmap, and month-over-month comparison.',
  'progress.monthly.selectMonth': 'Report Month',
  'progress.monthly.prevMonth': 'Previous Month',
  'progress.monthly.nextMonth': 'Next Month',
  'progress.monthly.thisMonthBtn': 'This Month',
  'progress.monthly.weeklyBreakdownTitle': 'Weekly Breakdown Within Month',
  'progress.monthly.weekBucketLabel': 'Week {index} ({start} – {end})',
  'progress.monthly.vsPrevMonth': 'vs. Previous Month',

  // Empty States
  'progress.empty.noHistoryTitle': 'No study activity recorded yet',
  'progress.empty.noHistoryDescription':
    'Start a Focus Timer session, log manual study time, or schedule sessions in your Timetable to see your real analytics here.',
  'progress.empty.noPeriodActivityTitle': 'No study sessions in this date range',
  'progress.empty.noPeriodActivityDescription':
    'You have historical study records, but 0 minutes were recorded between {start} and {end}. Try selecting a broader period or start a focus session.',

  // Redesigned Progress Page Elements
  'progress.page.friendlySubtitle':
    'Every day you study is a step forward.',
  'progress.journey.greeting': 'Hey {name}!',
  'progress.journey.title': 'Your Learning Journey',
  'progress.journey.focusedStudyTime': 'Focused study time',
  'progress.journey.onRoll':
    "You're on a roll! Keep up the great consistency.",
  'progress.journey.firstStep':
    'Ready to start? Begin a focus session to build your journey.',
  'progress.journey.steadyProgress':
    'Steady progress! Every minute counts towards your exam goal.',
  'progress.journey.prevComparison': '{delta} vs previous period',
  'progress.cards.studyTime.title': 'Study Time',
  'progress.cards.studyTime.sub': 'Past 12 months',
  'progress.cards.studyTime.tooltip':
    'Total verified study time recorded with the Focus Timer and Manual Study Logs over the past 12 months (excludes breaks and pauses).',
  'progress.cards.studyDays.title': 'Study Days',
  'progress.cards.studyDays.value': '{active} of {total} days active',
  'progress.cards.studyDays.sub': 'Active days in the past year',
  'progress.cards.studyDays.tooltip':
    'Days where you recorded at least 1 minute of focused study during the past 12 months.',
  'progress.cards.currentStreak.title': 'Current Streak',
  'progress.cards.currentStreak.bestSub': 'Best streak: {best} days',
  'progress.cards.currentStreak.startSub': 'Study today to start your streak',
  'progress.cards.currentStreak.tooltip':
    'Consecutive qualifying study days up to today. Your longest streak is {best} days.',
  'progress.cards.goalsCompleted.title': 'Goals Progress',
  'progress.calendar.title': 'Daily Study Activity',
  'progress.calendar.subtitle':
    '{days} active study days in the past 12 months',
  'progress.calendar.viewYear': '12-Month Grid',
  'progress.calendar.viewMonth': 'Month View',
  'progress.calendar.legendLess': 'Less activity',
  'progress.calendar.legendMore': 'More activity',
  'progress.calendar.legendTooltip':
    'Tile colour reflects how much you studied relative to your daily study target ({target}).',
  'progress.calendar.tooltipStudied': '{duration} studied',
  'progress.calendar.tooltipNoStudy': 'No study recorded',
  'progress.calendar.tooltipSessions': '{count} session{plural}',
  'progress.calendar.todayBadge': 'Today',
  'progress.calendar.dayDrawerTitle': 'Study activity · {date}',
  'progress.calendar.dayDrawerTotal': 'Total Study Time',
  'progress.calendar.dayDrawerSubjects': 'Subjects Studied',
  'progress.calendar.dayDrawerSessions': 'Recorded Sessions',
  'progress.calendar.dayDrawerEmpty':
    'No study sessions were recorded on this day.',
  'progress.calendar.recordingTimer': 'Timer',
  'progress.calendar.recordingManual': 'Manual',
  'progress.calendar.closeDrawer': 'Close details',
  'progress.weekly.clickHint': 'Click any day to see details',
  'progress.weekly.daySelected':
    '{day}: {duration} ({sessions} session{plural})',
  'progress.weekly.noStudyOnDay': '{day}: No study logged',
  'progress.subjects.gridTitle': 'Your Subjects',
  'progress.subjects.gridSubtitle':
    'Your study time this month and syllabus progress across enrolled subjects.',
  'progress.subjects.thisMonthTime': '{duration} this month',
  'progress.subjects.showAll': 'Show all subjects ({count})',
  'progress.subjects.showFewer': 'Show fewer subjects',
  'progress.subjects.viewDetails': 'View Details',
  'progress.subjects.syllabusProgress': '{pct}% syllabus completed',
  'progress.subjects.drawerTitle': 'Subject Breakdown',
  'progress.subjects.drawerThisMonth': 'Studied This Month',
  'progress.subjects.drawerTotalTime': 'Total Recorded Time',
  'progress.subjects.drawerTopicsCompleted': '{completed} of {total} topics completed',
  'progress.subjects.practiceAccuracy': 'Practice Accuracy',
  'progress.subjects.noSubjectsFound':
    'No subjects added yet. Add subjects in your Subjects workspace to track subject progress.',
  'progress.subjects.noSyllabusYet': 'Topics available soon',
  'progress.achievements.title': 'Your Achievements',
  'progress.achievements.subtitle': 'Your current rank, badges, and next milestone.',
  'progress.achievements.levelBadge': 'Level {level}',
  'progress.achievements.xpToNext': '{xp} XP to Level {nextLevel}',
  'progress.achievements.maxLevel': 'Max level reached ({xp} XP)',
  'progress.achievements.viewAll': 'View Achievements',
  'progress.achievements.recentUnlocked': 'Recently Unlocked',
  'progress.achievements.noBadgesYet': 'Complete study sessions to unlock your first badge.',
  'progress.achievements.nextMilestone': 'Next Milestone',
  'progress.achievements.allMilestonesDone': 'All current milestones completed!',
  'progress.recommendation.title': 'What to Focus on Next',
  'progress.recommendation.startFocusCTA': 'Study Now',
  'progress.recommendation.continueLearningCTA': 'Continue Learning',
  'progress.recommendation.practiseNowCTA': 'Practise Now',
  'progress.recommendation.openPlannerCTA': 'Open Study Planner',
  'progress.recommendation.openTimetableCTA': 'View Timetable',
  'progress.recommendation.studySubjectCTA': 'Study {subject}',
  'progress.recommendation.firstStepTitle': 'Start your first study session',
  'progress.recommendation.firstStepDesc':
    'Begin a short 25-minute focus session to record your first study day on the activity calendar.',
  'progress.recommendation.revisionTitle': 'Revise {subject} topics',
  'progress.recommendation.revisionDesc':
    'You have {count} topic(s) marked for revision in {subject}. A focused revision session will lock in your concepts.',
  'progress.recommendation.unstudiedSubjectTitle': 'Start {subject} this month',
  'progress.recommendation.unstudiedSubjectDesc':
    'You have not logged study time for {subject} yet this month. A single focused session will keep your preparation balanced.',
  'progress.recommendation.balanceSubjectTitle': 'Continue building momentum in {subject}',
  'progress.recommendation.balanceSubjectDesc':
    'You have studied {subject} for {duration} this month. Another focused block will move your syllabus forward.',
  'progress.recommendation.steadyPracticeTitle': 'Reinforce {subject} with practice',
  'progress.recommendation.steadyPracticeDesc':
    'Great consistency in {subject} ({duration} this month). Test your understanding with a quick practice set.',
  'progress.advanced.toggleOpen': 'Explore detailed insights',
  'progress.advanced.toggleClose': 'Hide detailed insights',
  'progress.advanced.tabOverview': 'Overview & Habits',
  'progress.advanced.tabDaily': 'Daily Report',
  'progress.advanced.tabWeekly': 'Weekly Report',
  'progress.advanced.tabMonthly': 'Monthly Report',
  'progress.advanced.tabSubjects': 'Subject Analytics',
  'progress.advanced.tabPractice': 'Practice & Revision',
  'progress.advanced.tabGoals': 'Goals & Gamification',
  'progress.advanced.tabReports': 'Custom Reports',
} as const;
