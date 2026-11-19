import type { enTour } from '@/i18n/locales/en/tour';

export const hinglishTour: Record<keyof typeof enTour, string> = {
  // Legacy 12-step Platform Overview Tour steps
  'tour.step.welcome.title': 'ZUSTUDY mein aapka swagat hai!',
  'tour.step.welcome.description':
    'Aapka personal study hub. Chaliye ek quick 2-minute tour lete hain jisme dekhenge ki routine kaise organize karein, focus kaise banayein aur exam goals kaise achieve karein.',
  'tour.step.welcome.action': 'Tour Shuru Karein',

  'tour.step.profile.title': 'Aapki Study Profile',
  'tour.step.profile.description':
    'Target exam, daily hours aur chune gaye subjects track karein. ZUSTUDY mein sab kuch aapke custom study plan ke hisaab se adapt hota hai.',
  'tour.step.profile.action': 'Agla: Timetable',

  'tour.step.timetable.title': 'Weekly Timetable',
  'tour.step.timetable.description':
    'Apne poore hafte ko flexible slots mein baantein. Sessions done mark karein, subject time adjust karein aur break time protect karein.',
  'tour.step.timetable.action': 'Agla: Daily Planner',

  'tour.step.planner.title': 'Daily Planner',
  'tour.step.planner.description':
    'Aaj ke zaroori kaamo par focus karein. Scheduled blocks complete hote hi check karein aur daily adherence real-time update dekhein.',
  'tour.step.planner.action': 'Agla: Focus Timer',

  'tour.step.focus.title': 'Focus Timer & Pomodoro',
  'tour.step.focus.description':
    'Pomodoro cycles, short breaks aur ambient sounds se distractions door karein. Har verified minute aapke daily total mein judta hai.',
  'tour.step.focus.action': 'Agla: Practice Quizzes',

  'tour.step.practice.title': 'Practice & Quizzes',
  'tour.step.practice.description':
    'Topic, difficulty ya custom exam simulation ke sath khud ko test karein. Instant explanations aur bookmarking se taiyari majboot rakhein.',
  'tour.step.practice.action': 'Agla: Revision Notebook',

  'tour.step.revision.title': 'Mistake Notebook & Spaced Revision',
  'tour.step.revision.description':
    'Wahi galti dobara na karein. Spaced repetition weak questions ko theek usi waqt saamne lata hai jab unhe revise karne ki zaroorat hoti hai.',
  'tour.step.revision.action': 'Agla: Analytics',

  'tour.step.progress.title': 'Progress & Analytics',
  'tour.step.progress.description':
    'Honest charts jo actual study minutes, syllabus completion aur quiz accuracy dikhate hain. Koi fake estimation nahi.',
  'tour.step.progress.action': 'Agla: Consistency & Goals',

  'tour.step.goals.title': 'Goals & Consistency Streaks',
  'tour.step.goals.description':
    'Realistic daily goals banayein aur regular streaks maintain karein. Agar koi din chhoot jaye toh Comeback Mode bina guilt ke momentum wapas lane mein madad karta hai.',
  'tour.step.goals.action': 'Agla: Gamification',

  'tour.step.gamification.title': 'XP, Ranks & Cosmetics',
  'tour.step.gamification.description':
    'Completed study sessions aur quizzes se verifiable XP earn karein. Focus environments, avatars aur achievement badges unlock karein.',
  'tour.step.gamification.action': 'Agla: Notification Centre',

  'tour.step.notifications.title': 'Notification Centre & Reminders',
  'tour.step.notifications.description':
    'Upcoming study sessions, spaced revision aur daily digests ke timely reminders. Quiet hours ke sath poora control.',
  'tour.step.notifications.action': 'Agla: Settings',

  'tour.step.settings.title': 'Settings & Personalization',
  'tour.step.settings.description':
    'English, Hindi aur Hinglish ke beech switch karein, dark mode on karein, quiet hours set karein ya kabhi bhi yeh tour dobara shuru karein.',
  'tour.step.settings.action': 'Tour Khatam Karein',

  // Tour UI controls
  'tour.banner.title': 'ZUSTUDY par naye hain?',
  'tour.banner.description':
    'Key study features aur tools samajhne ke liye ek interactive guided tour lein.',
  'tour.banner.start': 'Guided Tour Lein',
  'tour.banner.dismiss': 'Baad Mein',
  'tour.controls.skip': 'Tour Skip Karein',
  'tour.controls.previous': 'Peechhe',
  'tour.controls.next': 'Aage',
  'tour.controls.finish': 'Samajh Gaya!',
  'tour.controls.restart': 'Tour Dobara Shuru Karein',
  'tour.progress': 'Step {current} / {total}',
  'tour.completed.title': 'Tour Poora Hua!',
  'tour.completed.description':
    'Aap powerful study habit banane ke liye bilkul taiyar hain. Aap Help & Tour Centre ya Settings se kabhi bhi koi bhi tour replay kar sakte hain.',
  'tour.completed.cta': 'Dashboard Par Jayein',

  // Tour Centre & Replay Hub
  'tour.centre.title': 'Interactive Tour & Guidance Centre',
  'tour.centre.subtitle':
    'Har study tool ke liye guided interactive tours start ya replay karein, ya step-by-step apna weekly study schedule banayein.',
  'tour.centre.scheduleCtaTitle': 'Interactive Study Schedule Builder',
  'tour.centre.scheduleCtaDesc':
    'Apne subjects configure karne, conflict-free weekly plan generate karne aur Timetable mein save karne ke liye Study Planner guide chalayein.',
  'tour.centre.scheduleCtaBtn': 'Mera Study Plan Banayein',
  'tour.centre.resetAllBtn': 'Sabhi Tour Progress Reset Karein',
  'tour.centre.stepsCount': '{count} steps',
  'tour.centre.minutesEst': '~{minutes} min',

  // Tour Categories
  'tour.category.getting_started': 'Getting Started',
  'tour.category.study_tools': 'Study Tools',
  'tour.category.practice_revision': 'Practice & Revision',
  'tour.category.gamification': 'Gamification & Rewards',
  'tour.category.community': 'Community & Rooms',
  'tour.category.account': 'Account & Preferences',
  'tour.category.admin': 'Admin Console',

  // Tour Status Badges
  'tour.status.not_started': 'Not Started',
  'tour.status.in_progress': 'In Progress',
  'tour.status.completed': 'Completed',
  'tour.status.skipped': 'Skipped',

  // Interactive Action Labels
  'tour.action.start': 'Tour Start Karein',
  'tour.action.resume': 'Tour Resume Karein',
  'tour.action.replay': 'Tour Replay Karein',
  'tour.action.buildPlan': 'Mera Study Plan Banayein',
  'tour.action.exploreOwn': 'Khud Explore Karein',
  'tour.action.generateNow': 'Preview Plan Generate Karein',
  'tour.action.saveSchedule': 'Accept & Timetable Mein Save Karein',
  'tour.action.openTimetable': 'Timetable Mein Dekhein',
  'tour.action.openFocus': 'Focus Mode Kholein',
  'tour.action.startFirstSession': 'Mera Pehla Study Session Start Karein',
  'tour.schedule.unverifiedHint':
    'Aage badhne se pehle apna real schedule preview banane ke liye "Generate Plan" ya neeche diye button par click karein.',
  'tour.schedule.saveRequiredHint':
    'Apne proposed schedule ko accept karke Timetable mein save karein taaki aapke study blocks lock ho jayein.',
  'tour.schedule.savedBadge': 'Schedule Timetable mein save ho gaya ({count} study blocks)',

  // Module Titles & Subtitles
  'tour.module.platform_overview.title': 'Complete Platform Walkthrough',
  'tour.module.platform_overview.subtitle': 'ZUSTUDY ke sabhi core tools ka 12-step guided tour.',
  'tour.module.dashboard_intro.title': 'First Dashboard Welcome Tour',
  'tour.module.dashboard_intro.subtitle': 'Apna daily command center, study targets, streak tracker aur navigation samjhein.',
  'tour.module.first_study_schedule.title': 'Guided First Study Schedule Creation',
  'tour.module.first_study_schedule.subtitle': 'Apna real study plan generate aur save karne ka step-by-step interactive workflow.',
  'tour.module.subjects.title': 'Subjects & Syllabus Hub',
  'tour.module.subjects.subtitle': 'Subjects manage karein, chapter mastery track karein aur subject study hours dekhein.',
  'tour.module.subject_workspace.title': 'Subject Workspace & Chapters',
  'tour.module.subject_workspace.subtitle': 'Topic status update karein, topic quizzes lagayein aur subject timer start karein.',
  'tour.module.planner.title': 'Intelligent Study Planner',
  'tour.module.planner.subtitle': 'Balanced schedules banayein, missed blocks reschedule karein aur load optimize karein.',
  'tour.module.timetable.title': 'Weekly & Daily Timetable',
  'tour.module.timetable.subtitle': 'Scheduled study blocks dekhein, time slots edit karein aur seedhe session launch karein.',
  'tour.module.focus.title': 'Focus Mode & Pomodoro Studio',
  'tour.module.focus.subtitle': 'Distraction-free timers chalayein, verified study minutes log karein aur XP jeetein.',
  'tour.module.practice_league.title': 'League & Practice Arena',
  'tour.module.practice_league.subtitle': 'Topic quizzes configure karein, weekly leagues climb karein aur 1v1 Knockout khelein.',
  'tour.module.quiz_session.title': 'Quiz Session & Analytics Review',
  'tour.module.quiz_session.subtitle': 'Question palette use karein, tough questions bookmark karein aur solutions dekhein.',
  'tour.module.iq_arena.title': 'IQ Arena & Cognitive Games',
  'tour.module.iq_arena.subtitle': 'Speed Math Sprint, Pattern Forge, Grid Recall aur Word Hunt se dimaag sharp karein.',
  'tour.module.revision_centre.title': 'Revision Centre & Mistake Notebook',
  'tour.module.revision_centre.subtitle': 'Spaced repetition aur automated mistake notebook se weak concepts master karein.',
  'tour.module.revision_calendar_detail.title': 'Revision Calendar & Question Mastery',
  'tour.module.revision_calendar_detail.subtitle': 'Upcoming spaced reviews plan karein aur question confidence ratings update karein.',
  'tour.module.missions.title': 'Daily Missions & Consistency Engine',
  'tour.module.missions.subtitle': 'Daily aur weekly missions poore karein, streaks bachayein aur Comeback Mode use karein.',
  'tour.module.gamification_hub.title': 'Gamification & XP Hub',
  'tour.module.gamification_hub.subtitle': 'Apna level progression, XP ledger aur student honors track karein.',
  'tour.module.achievements_badges.title': 'Achievements & Badges Showcase',
  'tour.module.achievements_badges.subtitle': 'Milestone criteria, badge tiers dekhein aur favorite badges equip karein.',
  'tour.module.rewards_vault.title': 'Rewards Vault & Themes',
  'tour.module.rewards_vault.subtitle': 'Ambient themes, profile frames aur study titles unlock aur equip karein.',
  'tour.module.avatar_studio.title': 'Student Avatar Studio',
  'tour.module.avatar_studio.subtitle': 'Apna expressive student avatar customize karein aur ZUSTUDY par save karein.',
  'tour.module.community_rooms.title': 'Community & Live Study Rooms',
  'tour.module.community_rooms.subtitle': 'Synchronized Pomodoro study rooms join karein aur peers ke sath padhein.',
  'tour.module.profile.title': 'Student Profile & Exam Targets',
  'tour.module.profile.subtitle': 'Apni academic identity, exam countdown aur lifetime study stats dekhein.',
  'tour.module.settings.title': 'Settings & Study Preferences',
  'tour.module.settings.subtitle': 'Language, dark mode, timer defaults aur notification quiet hours set karein.',
  'tour.module.notifications.title': 'Notifications & Study Reminders',
  'tour.module.notifications.subtitle': 'Session alerts, revision nudges aur daily ya weekly digests manage karein.',
  'tour.module.help_tour.title': 'Help Centre & Tour Library',
  'tour.module.help_tour.subtitle': 'Kisi bhi module ka tour on-demand replay karein aur shortcuts dekhein.',
  'tour.module.admin_overview.title': 'Admin Operations Overview',
  'tour.module.admin_overview.subtitle': 'Platform health, active learners aur admin quick actions monitor karein.',
  'tour.module.admin_users.title': 'Admin User Management',
  'tour.module.admin_users.subtitle': 'Accounts search karein, roles inspect karein aur student access manage karein.',
  'tour.module.admin_league.title': 'Admin League & Season Controls',
  'tour.module.admin_league.subtitle': 'League brackets check karein, fair play monitor karein aur season resets sambhalein.',
  'tour.module.admin_question_bank.title': 'Admin Question Bank & Imports',
  'tour.module.admin_question_bank.subtitle': 'Exam taxonomy curate karein, question batches import karein aur explanations verify karein.',

  // 1. First Dashboard Tour (9 steps)
  'tour.dash_intro.welcome.title': 'ZUSTUDY mein aapka swagat hai!',
  'tour.dash_intro.welcome.desc':
    'Exam preparation, smart scheduling, focused sessions aur steady academic growth ke liye aapka personal workspace.',
  'tour.dash_intro.command.title': 'Aapka Daily Command Center',
  'tour.dash_intro.command.desc':
    'Yeh summary bar aapka daily study goal, active target exam aur aaj ka real-time completion progress dikhata hai.',
  'tour.dash_intro.today_plan.title': 'Aaj Ka Study Plan',
  'tour.dash_intro.today_plan.desc':
    'Aapke scheduled study blocks yahan dikhte hain. Aap kisi bhi upcoming session se seedhe Focus Mode launch kar sakte hain.',
  'tour.dash_intro.subjects.title': 'Subjects & Syllabus Progress',
  'tour.dash_intro.subjects.desc':
    'Apne enrolled subjects, daily subject targets aur topic mastery ko ek nazar mein track karein.',
  'tour.dash_intro.streak_xp.title': 'Consistency Streak & XP Progress',
  'tour.dash_intro.streak_xp.desc':
    'Har verified focus session aur quiz aapki daily streak badhata hai aur naye student ranks ke liye XP deta hai.',
  'tour.dash_intro.quick_launch.title': 'Quick Launch Study Tools',
  'tour.dash_intro.quick_launch.desc':
    'Ek click mein Focus Timer, Topic Practice Quiz, Spaced Revision ya IQ Arena warmup shuru karein.',
  'tour.dash_intro.navigation.title': 'Navigation & Study Workspaces',
  'tour.dash_intro.navigation.desc':
    'Navigation bar se Planner, Timetable, Subjects, League Arena aur Revision Centre ke beech aasani se switch karein.',
  'tour.dash_intro.help_btn.title': 'Contextual Help & Page Tours',
  'tour.dash_intro.help_btn.desc':
    'Har page ke top bar mein Help & Tour button hai jisse aap jab chahein us page ka tour dobara dekh sakte hain.',
  'tour.dash_intro.schedule_cta.title': 'Apna Pehla Study Schedule Banane Ke Liye Taiyar Hain?',
  'tour.dash_intro.schedule_cta.desc':
    'Chaliye Study Planner par chalte hain aur ek minute ke andar aapka personalized weekly study plan banate hain.',

  // 2. Interactive First Study Schedule Creation (11 steps)
  'tour.schedule.step1.title': 'Study Planner Mein Aapka Swagat Hai',
  'tour.schedule.step1.desc':
    'Study Planner aapke subjects aur daily target hours ko ek realistic, conflict-free study schedule mein badalta hai.',
  'tour.schedule.step2.title': 'Apni Daily Study Capacity Dekhein',
  'tour.schedule.step2.desc':
    'Aapka daily study target aur preferred study windows decide karte hain ki har roz kitne focused blocks schedule honge.',
  'tour.schedule.step3.title': 'Apne Active Subjects Confirm Karein',
  'tour.schedule.step3.desc':
    'High-priority aur weak subjects ko aapke aane wale study days mein automatically balanced time milta hai.',
  'tour.schedule.step4.title': 'Planning Horizon Chunein',
  'tour.schedule.step4.desc':
    'Apne naye study schedule ki date range set karne ke liye Next 7 Days ya Next 14 Days select karein.',
  'tour.schedule.step5.title': 'Apna Pehla Study Plan Generate Karein',
  'tour.schedule.step5.desc':
    'Page par "Generate Plan" click karein ya neeche diye action button se apne subjects ke hisaab se proposed schedule banayein.',
  'tour.schedule.step6.title': 'Proposed Study Sessions Review Karein',
  'tour.schedule.step6.desc':
    'Generated study blocks, time slots aur durations check karein. Save karne se pehle aap kisi bhi block ko lock, edit ya remove kar sakte hain.',
  'tour.schedule.step7.title': 'Automatic Load Balancing & Optimization',
  'tour.schedule.step7.desc':
    'Planner tough topics ke sath revision slots balance karta hai taaki kisi ek din par zyada load na pade.',
  'tour.schedule.step8.title': 'Accept & Timetable Mein Save Karein',
  'tour.schedule.step8.desc':
    'In study blocks ko apne official Weekly Timetable mein save karne ke liye "Accept & Save Plan" par click karein.',
  'tour.schedule.step9.title': 'Aapka Timetable Live Hai!',
  'tour.schedule.step9.desc':
    'Yahan aapका Weekly Timetable naye saved study sessions ke sath taiyar hai. Aap sessions ko edit ya complete mark kar sakte hain.',
  'tour.schedule.step10.title': 'Kisi Bhi Session Se Focus Mode Chalu Karein',
  'tour.schedule.step10.desc':
    'Jab padhne ka waqt ho, koi bhi scheduled block chunein ya Focus Mode kholkar distraction-free timer start karein.',
  'tour.schedule.step11.title': 'Aapki Study Journey Officially Shuru Ho Gayi Hai!',
  'tour.schedule.step11.desc':
    'Aapka personalized schedule save ho chuka hai. Dashboard par wapas jayein ya abhi apna pehla focused study session start karein.',

  // 3. Page-Specific First-Visit Tours
  'tour.subjects.cards.title': 'Aapke Enrolled Subjects',
  'tour.subjects.cards.desc':
    'Har card us subject ka syllabus completion, total hours studied aur recent quiz accuracy dikhata hai.',
  'tour.subjects.workspace.title': 'Koi Bhi Subject Workspace Kholein',
  'tour.subjects.workspace.desc':
    'Chapters dekhne, topic mastery update karne ya topic quiz lagane ke liye kisi bhi subject card par click karein.',
  'tour.subjects.manage.title': 'Subjects Add Ya Filter Karein',
  'tour.subjects.manage.desc':
    'Custom subjects add karein, priority weights adjust karein ya completion status se filter karein.',

  'tour.subject_ws.chapters.title': 'Chapter & Topic Breakdown',
  'tour.subject_ws.chapters.desc':
    'Is subject ke sabhi chapters aur topics unke estimated study hours aur mastery progress ke sath dekhein.',
  'tour.subject_ws.status.title': 'Topic Mastery Status Track Karein',
  'tour.subject_ws.status.desc':
    'Syllabus cover karte waqt topics ko Not Started se In Progress, Needs Revision ya Completed mark karein.',
  'tour.subject_ws.actions.title': 'Direct Study & Quiz Launch',
  'tour.subject_ws.actions.desc':
    'Kisi bhi topic ki row se seedhe Focus Mode timer ya targeted practice quiz start karein.',

  'tour.planner.overview.title': 'Smart Schedule Overview',
  'tour.planner.overview.desc':
    'Apna weekly adherence rate, planned hours aur reschedule hone wale missed sessions monitor karein.',
  'tour.planner.generator.title': 'Adaptive Plan Generator',
  'tour.planner.generator.desc':
    'Jab bhi exam dates, subject priorities ya available hours badlein, naya preview schedule generate karein.',
  'tour.planner.adherence.title': 'Reschedule & Optimize',
  'tour.planner.adherence.desc':
    'Missed study blocks ko aane wale free slots mein bina tension redistribute karne ke liye Optimize tab use karein.',

  'tour.timetable.grid.title': 'Weekly & Daily Schedule Views',
  'tour.timetable.grid.desc':
    'Apne planned study blocks dekhne ke liye Weekly Grid, Daily Agenda aur List views ke beech switch karein.',
  'tour.timetable.blocks.title': 'Color-Coded Study Blocks',
  'tour.timetable.blocks.desc':
    'Har block apna subject color, topic focus, duration aur completion status dikhata hai.',
  'tour.timetable.create.title': 'Custom Slots Add Ya Edit Karein',
  'tour.timetable.create.desc':
    'Custom study, revision ya break blocks schedule karne ke liye kisi bhi time slot ya Add Session button par click karein.',
  'tour.timetable.focus.title': 'One-Click Focus Launch',
  'tour.timetable.focus.desc':
    'Aaj ke kisi bhi session par Start click karke us subject aur topic ke sath Focus Mode kholein.',

  'tour.iq_arena.speed_math.title': 'Speed Math Sprint Modes',
  'tour.iq_arena.speed_math.desc':
    '2-Minute Time Attack ya Endless Survival chunein, 10 core math topics customize karein aur Numeric ya MCQ mode chunein.',
  'tour.iq_arena.games.title': 'Cognitive Training Games',
  'tour.iq_arena.games.desc':
    'Pattern Forge, Grid Recall aur Word Hunt ke sath deduction, spatial recall aur vocabulary speed badhayein.',
  'tour.iq_arena.bests.title': 'My Best Records',
  'tour.iq_arena.bests.desc':
    'Aapke personal best scores, streaks aur accuracy records yahin IQ Arena ke andar save rehte hain.',

  'tour.focus.modes.title': 'Pomodoro, Deep Work & Custom Timers',
  'tour.focus.modes.desc':
    'Classic 25/5 Pomodoro cycles, 50/10 Deep Work blocks chunein ya apne hisaab se custom duration set karein.',
  'tour.focus.subject.title': 'Apna Subject & Topic Link Karein',
  'tour.focus.subject.desc':
    'Jo subject aur topic aap padh rahe hain usey select karein taaki har verified minute aapke analytics mein jude.',
  'tour.focus.controls.title': 'Session Controls & Notes',
  'tour.focus.controls.desc':
    'Jab taiyar hon tab session start, pause ya complete karein aur quick session notes likhein.',
  'tour.focus.ambient.title': 'Ambient Study Soundscapes',
  'tour.focus.ambient.desc':
    'Bahar ke shor ko rokne ke liye calm rain, library ambience ya white noise on karein.',

  'tour.practice.hub.title': 'Custom Practice & Topic Drills',
  'tour.practice.hub.desc':
    'Subject, chapter, difficulty level aur question count filter karke practice quizzes banayein.',
  'tour.practice.league.title': 'Weekly Academic League Ladder',
  'tour.practice.league.desc':
    'Verified quizzes aur study sessions se league points jeetein aur Bronze se Grandmaster tiers tak climb karein.',
  'tour.practice.knockout.title': 'Live 1v1 Knockout Battles',
  'tour.practice.knockout.desc':
    'Fast-paced academic rounds mein peers ke sath compete karein aur pressure mein apni accuracy test karein.',

  'tour.quiz.palette.title': 'Question Navigator Palette',
  'tour.quiz.palette.desc':
    'Kisi bhi question number par jump karein aur dekhein kaunse items answered, skipped ya review ke liye marked hain.',
  'tour.quiz.bookmark.title': 'Timer & Smart Bookmarking',
  'tour.quiz.bookmark.desc':
    'Apni speed par nazar rakhein aur tricky questions bookmark karein taaki woh seedhe Revision Centre mein save hon.',
  'tour.quiz.results.title': 'Detailed Solution Breakdown',
  'tour.quiz.results.desc':
    'Submit karne ke baad step-by-step explanations aur topic-wise accuracy check karein.',

  'tour.revision.due.title': 'Spaced Repetition Queue',
  'tour.revision.due.desc':
    'Aaj review ke liye due questions aur topics sabse pehle dikhte hain taaki aapki memory strong rahe.',
  'tour.revision.mistakes.title': 'Automated Mistake Notebook',
  'tour.revision.mistakes.desc':
    'Har galat quiz answer apne explanation aur error tag ke sath automatically yahan save ho jata hai.',
  'tour.revision.saved.title': 'Saved Questions & Bookmarks',
  'tour.revision.saved.desc':
    'Practice sessions ke dauran bookmark kiye gaye important questions ko yahan revise karein.',

  'tour.rev_cal.schedule.title': 'Upcoming Revision Timeline',
  'tour.rev_cal.schedule.desc':
    'Dekhein ki spaced repetition intervals aane wale dino mein aapka review workload kaise baant-te hain.',
  'tour.rev_cal.confidence.title': 'Confidence Self-Rating',
  'tour.rev_cal.confidence.desc':
    'Har reviewed question ko Easy, Medium ya Hard rate karein taaki uski next review date smartly set ho.',

  'tour.missions.daily.title': 'Daily & Weekly Study Missions',
  'tour.missions.daily.desc':
    'Focus time, quiz accuracy aur revision ke structured goals poore karke bonus XP earn karein.',
  'tour.missions.streaks.title': 'Streak Protection & Milestones',
  'tour.missions.streaks.desc':
    'Apne lagatar active study days track karein aur streak milestone badges unlock karein.',
  'tour.missions.comeback.title': 'Guilt-Free Comeback Mode',
  'tour.missions.comeback.desc':
    'Agar kuch din padhai chhoot jaye, toh Comeback Mode aasan recovery goals ke sath rhythm wapas lata hai.',

  'tour.gamification.level.title': 'Student Rank & XP Progress',
  'tour.gamification.level.desc':
    'Apna current level, next rank ke liye zaroori XP aur lifetime study score dekhein.',
  'tour.gamification.showcase.title': 'Equipped Honors & Cosmetics',
  'tour.gamification.showcase.desc':
    'Apni student identity customize karne ke liye Achievements, Badges, Rewards Vault ya Avatar Studio kholein.',
  'tour.gamification.ledger.title': 'Verified XP Activity Ledger',
  'tour.gamification.ledger.desc':
    'Har XP award kis study session, quiz ya mission se mila hai, woh transparently yahan log hota hai.',

  'tour.achievements.grid.title': 'Milestone Achievements & Badges',
  'tour.achievements.grid.desc':
    'Consistency, focus mastery, quiz accuracy aur syllabus completion ke unlocked aur locked honors dekhein.',
  'tour.achievements.rarity.title': 'Tier Progression & Criteria',
  'tour.achievements.rarity.desc':
    'Bronze, Silver, Gold aur Diamond badges ke exact unlock criteria aur progress bars check karein.',
  'tour.achievements.equip.title': 'Profile Showcase Par Pin Karein',
  'tour.achievements.equip.desc':
    'Apne student profile card par dikhane ke liye apne best unlocked badges select karein.',

  'tour.rewards.catalog.title': 'Cosmetic Rewards Vault',
  'tour.rewards.catalog.desc':
    'Study levels se milne wale study titles, profile frames aur focus room themes explore karein.',
  'tour.rewards.equip.title': 'Instant Equip & Preview',
  'tour.rewards.equip.desc':
    'Ek click mein koi bhi unlocked reward equip karke apni profile aur workspace styling update karein.',

  'tour.avatar.customizer.title': 'Expressive Student Avatar Builder',
  'tour.avatar.customizer.desc':
    'Hair, eyewear, outfits, study accessories aur background aura colors customize karein.',
  'tour.avatar.save.title': 'Sabhi Leaderboards Par Save Karein',
  'tour.avatar.save.desc':
    'Apna custom avatar save karein taaki woh Dashboard, Study Rooms aur League standings mein dikhe.',

  'tour.community.feed.title': 'Peer Study Feed & Friends',
  'tour.community.feed.desc':
    'Classmates ke sath study milestones celebrate karein aur positive accountability se motivated rahein.',
  'tour.community.rooms.title': 'Live Co-Working Study Rooms',
  'tour.community.rooms.desc':
    'Calm aur moderated environment mein peers ke sath padhne ke liye subject study rooms join karein.',
  'tour.community.pomodoro.title': 'Synchronized Group Pomodoro',
  'tour.community.pomodoro.desc':
    'Work blocks ke dauran bina distraction ke shared room timer aur focus goals follow karein.',

  'tour.profile.identity.title': 'Academic Identity Card',
  'tour.profile.identity.desc':
    'Apna display name, student title, custom avatar aur active study streak ek jagah dekhein.',
  'tour.profile.targets.title': 'Target Exam & Subject Summary',
  'tour.profile.targets.desc':
    'Apni target exam date, daily study hour commitment aur subject distribution review karein.',
  'tour.profile.showcase.title': 'Lifetime Study Portfolio',
  'tour.profile.showcase.desc':
    'Apne total verified study hours, completed quizzes aur showcased achievement badges inspect karein.',

  'tour.settings.lang_theme.title': 'Language & Visual Theme',
  'tour.settings.lang_theme.desc':
    'English, Hindi aur Hinglish ke beech switch karein ya Light aur Dark mode toggle karein.',
  'tour.settings.focus_notif.title': 'Timer & Quiet Hours Defaults',
  'tour.settings.focus_notif.desc':
    'Apne default Pomodoro lengths, notification channels aur Quiet Hours schedule customize karein.',
  'tour.settings.replay.title': 'Guided Tours Kabhi Bhi Replay Karein',
  'tour.settings.replay.desc':
    'Jab bhi kisi feature ko dobara samajhna ho, yahan se koi bhi interactive product tour reset ya launch karein.',

  'tour.notifications.filters.title': 'Smart Notification Filters',
  'tour.notifications.filters.desc':
    'Study reminders, revision due notices, achievement unlocks ya system updates se alerts filter karein.',
  'tour.notifications.digests.title': 'Study Reminders & Digests',
  'tour.notifications.digests.desc':
    'Apne adherence aur upcoming priorities ka summary dene wale daily aur weekly digests padhein.',

  'tour.help.library.title': 'Categorized Tour Library',
  'tour.help.library.desc':
    'ZUSTUDY ke kisi bhi page ka interactive walkthrough live completion status ke sath launch ya replay karein.',
  'tour.help.schedule.title': 'Guided Schedule Builder',
  'tour.help.schedule.desc':
    'Apna weekly plan dobara banane ke liye kabhi bhi interactive First Study Schedule workflow start karein.',
  'tour.help.faq.title': 'FAQs & Keyboard Shortcuts',
  'tour.help.faq.desc':
    'Common study workflow questions ke quick answers aur keyboard navigation tips dekhein.',

  'tour.admin.overview_kpis.title': 'Platform Health & Student KPIs',
  'tour.admin.overview_kpis.desc':
    'Active students, verified study sessions, quiz volume aur system status monitor karein.',
  'tour.admin.overview_ops.title': 'Administrative Quick Operations',
  'tour.admin.overview_ops.desc':
    'User management, question bank curation, league moderation ya audit logs par jump karein.',
  'tour.admin.users_search.title': 'User Directory & Search',
  'tour.admin.users_search.desc':
    'Students ki help ke liye role, status ya target exam se accounts filter karein.',
  'tour.admin.users_role.title': 'Role & Access Governance',
  'tour.admin.users_role.desc':
    'Full audit log accountability ke sath account permissions ya status update karein.',
  'tour.admin.league_brackets.title': 'League Brackets & Fair Play',
  'tour.admin.league_brackets.desc':
    'Active weekly league divisions inspect karein aur fair-play XP checks verify karein.',
  'tour.admin.league_season.title': 'Season Transitions',
  'tour.admin.league_season.desc':
    'Weekly league rollovers, promotion thresholds aur season announcements manage karein.',
  'tour.admin.qbank_taxonomy.title': 'Exam & Subject Taxonomy',
  'tour.admin.qbank_taxonomy.desc':
    'Structured practice quizzes ke liye exams, subjects, chapters aur topics organize karein.',
  'tour.admin.qbank_import.title': 'Question Editor & Batch Import',
  'tour.admin.qbank_import.desc':
    'Step explanations ke sath verified questions banayein ya validated JSON/CSV batches import karein.',
};
