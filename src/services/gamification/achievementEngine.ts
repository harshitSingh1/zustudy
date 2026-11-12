import type {
  AchievementDefinition,
  ComebackModeState,
  EvaluatedAchievementItem,
  GoalEvaluatedItem,
  GoalRecord,
  MissionInstance,
  MistakeNotebookEntry,
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionScheduleEntry,
  StreakAndConsistencySummary,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
  UnlockedAchievementRecord,
} from '@/types/domain';

export const ACHIEVEMENT_CATALOGUE: AchievementDefinition[] = [
  // 1. Getting Started (5)
  {
    id: 'ach_first_step',
    name: 'First Step',
    nameHi: 'पहला कदम',
    description: 'Complete your first genuine focus study session.',
    descriptionHi: 'अपना पहला वास्तविक फ़ोकस अध्ययन सत्र पूरा करें।',
    category: 'getting_started',
    rarity: 'bronze',
    iconKey: 'Flame',
    xpReward: 25,
    badgeTitle: 'Focus Initiate',
    badgeTitleHi: 'फ़ोकस आरंभकर्ता',
    targetValue: 1,
    unitLabel: 'focus session',
    unitLabelHi: 'फ़ोकस सत्र',
  },
  {
    id: 'ach_first_quiz',
    name: 'First Quiz',
    nameHi: 'पहला क्विज़',
    description: 'Complete your first practice quiz in the Practice Arena.',
    descriptionHi: 'प्रैक्टिस एरिना में अपना पहला अभ्यास क्विज़ पूरा करें।',
    category: 'getting_started',
    rarity: 'bronze',
    iconKey: 'Gamepad2',
    xpReward: 25,
    badgeTitle: 'Quiz Challenger',
    badgeTitleHi: 'क्विज़ प्रतिभागी',
    targetValue: 1,
    unitLabel: 'completed quiz',
    unitLabelHi: 'पूरा किया गया क्विज़',
  },
  {
    id: 'ach_first_revision',
    name: 'First Revision',
    nameHi: 'पहला रिवीजन',
    description: 'Complete your first spaced-repetition recall review.',
    descriptionHi: 'अपना पहला स्पेस्ड-रिपीटिशन रिवीजन पूरा करें।',
    category: 'getting_started',
    rarity: 'bronze',
    iconKey: 'Brain',
    xpReward: 25,
    badgeTitle: 'Active Recaller',
    badgeTitleHi: 'सक्रिय पुनरावलोकनकर्ता',
    targetValue: 1,
    unitLabel: 'revision review',
    unitLabelHi: 'रिवीजन समीक्षा',
  },
  {
    id: 'ach_organized_mind',
    name: 'Organized Mind',
    nameHi: 'व्यवस्थित मस्तिष्क',
    description: 'Create your first scheduled study session in the Timetable.',
    descriptionHi: 'टाइमटेबल में अपना पहला अध्ययन सत्र शेड्यूल करें।',
    category: 'getting_started',
    rarity: 'bronze',
    iconKey: 'Calendar',
    xpReward: 20,
    badgeTitle: 'Time Architect',
    badgeTitleHi: 'समय रणनीतिकार',
    targetValue: 1,
    unitLabel: 'scheduled block',
    unitLabelHi: 'शेड्यूल ब्लॉक',
  },
  {
    id: 'ach_goal_setter',
    name: 'Goal Setter',
    nameHi: 'लक्ष्य निर्धारक',
    description: 'Configure your first active study goal in the Goals Centre.',
    descriptionHi: 'गोल्स सेंटर में अपना पहला सक्रिय अध्ययन लक्ष्य निर्धारित करें।',
    category: 'getting_started',
    rarity: 'bronze',
    iconKey: 'Target',
    xpReward: 20,
    badgeTitle: 'Target Setter',
    badgeTitleHi: 'लक्ष्य निर्माता',
    targetValue: 1,
    unitLabel: 'study goal',
    unitLabelHi: 'अध्ययन लक्ष्य',
  },

  // 2. Study Consistency (5)
  {
    id: 'ach_three_day_rhythm',
    name: 'Three-Day Rhythm',
    nameHi: 'तीन-दिवसीय लय',
    description: 'Maintain a 3-day qualifying study streak.',
    descriptionHi: 'लगातार 3 योग्य दिनों तक अध्ययन स्ट्रीक बनाए रखें।',
    category: 'study_consistency',
    rarity: 'bronze',
    iconKey: 'Flame',
    xpReward: 30,
    badgeTitle: 'Rhythm Builder',
    badgeTitleHi: 'लय निर्माता',
    targetValue: 3,
    unitLabel: 'streak days',
    unitLabelHi: 'स्ट्रीक दिन',
  },
  {
    id: 'ach_week_warrior',
    name: 'Week Warrior',
    nameHi: 'साप्ताहिक योद्धा',
    description: 'Study consistently across a 7-day qualifying streak.',
    descriptionHi: '7 दिनों की निरंतर अध्ययन स्ट्रीक पूरी करें।',
    category: 'study_consistency',
    rarity: 'silver',
    iconKey: 'ShieldCheck',
    xpReward: 60,
    cosmeticRewardId: 'reward_env_night_sky',
    badgeTitle: 'Week Warrior',
    badgeTitleHi: 'साप्ताहिक योद्धा',
    targetValue: 7,
    unitLabel: 'streak days',
    unitLabelHi: 'स्ट्रीक दिन',
  },
  {
    id: 'ach_fourteen_day_focus',
    name: 'Fourteen-Day Focus',
    nameHi: 'चौदह-दिवसीय एकाग्रता',
    description: 'Maintain a 14-day study consistency streak.',
    descriptionHi: '14-दिन की अध्ययन निरंतरता स्ट्रीक बनाए रखें।',
    category: 'study_consistency',
    rarity: 'silver',
    iconKey: 'Zap',
    xpReward: 100,
    badgeTitle: 'Fortnight Steadfast',
    badgeTitleHi: 'पखवाड़ा साधक',
    targetValue: 14,
    unitLabel: 'streak days',
    unitLabelHi: 'स्ट्रीक दिन',
  },
  {
    id: 'ach_monthly_consistency',
    name: 'Monthly Consistency',
    nameHi: 'मासिक निरंतरता',
    description: 'Maintain a 30-day qualifying study streak.',
    descriptionHi: '30-दिन की योग्य अध्ययन स्ट्रीक बनाए रखें।',
    category: 'study_consistency',
    rarity: 'gold',
    iconKey: 'Award',
    xpReward: 180,
    badgeTitle: 'Monthly Pillar',
    badgeTitleHi: 'मासिक स्तंभ',
    targetValue: 30,
    unitLabel: 'streak days',
    unitLabelHi: 'स्ट्रीक दिन',
  },
  {
    id: 'ach_comeback_champion',
    name: 'Comeback Champion',
    nameHi: 'कमबैक चैंपियन',
    description: 'Complete or progress through the supportive 3-day Comeback Mode.',
    descriptionHi: '3-दिवसीय कमबैक मोड को सफलतापूर्वक पूरा करें।',
    category: 'study_consistency',
    rarity: 'silver',
    iconKey: 'RefreshCw',
    xpReward: 75,
    badgeTitle: 'Resilient Scholar',
    badgeTitleHi: 'अडिग विद्यार्थी',
    targetValue: 1,
    unitLabel: 'comeback completed',
    unitLabelHi: 'कमबैक पूर्ण',
  },

  // 3. Focus Mastery (5)
  {
    id: 'ach_focus_starter',
    name: 'Focus Starter',
    nameHi: 'फ़ोकस स्टार्टर',
    description: 'Accumulate 5 hours (300 minutes) of genuine timer-recorded focus time.',
    descriptionHi: '300 मिनट (5 घंटे) का वास्तविक टाइमर-रिकॉर्डेड फ़ोकस समय पूरा करें।',
    category: 'focus_mastery',
    rarity: 'bronze',
    iconKey: 'Clock',
    xpReward: 50,
    cosmeticRewardId: 'reward_env_university_hall',
    badgeTitle: '5-Hour Focuser',
    badgeTitleHi: '5-घंटे एकाग्र',
    targetValue: 300,
    unitLabel: 'focus minutes',
    unitLabelHi: 'फ़ोकस मिनट',
  },
  {
    id: 'ach_deep_worker',
    name: 'Deep Worker',
    nameHi: 'डीप वर्कर',
    description: 'Accumulate 25 hours (1,500 minutes) of genuine focus study time.',
    descriptionHi: '1,500 मिनट (25 घंटे) का वास्तविक फ़ोकस समय संचित करें।',
    category: 'focus_mastery',
    rarity: 'silver',
    iconKey: 'Timer',
    xpReward: 120,
    badgeTitle: 'Deep Worker',
    badgeTitleHi: 'गहन अध्येता',
    targetValue: 1500,
    unitLabel: 'focus minutes',
    unitLabelHi: 'फ़ोकस मिनट',
  },
  {
    id: 'ach_focus_champion',
    name: 'Focus Champion',
    nameHi: 'फ़ोकस चैंपियन',
    description: 'Accumulate 100 hours (6,000 minutes) of genuine focus study time.',
    descriptionHi: '6,000 मिनट (100 घंटे) का वास्तविक फ़ोकस समय पूरा करें।',
    category: 'focus_mastery',
    rarity: 'gold',
    iconKey: 'Crown',
    xpReward: 300,
    badgeTitle: 'Centurion of Focus',
    badgeTitleHi: 'फ़ोकस शतकवीर',
    targetValue: 6000,
    unitLabel: 'focus minutes',
    unitLabelHi: 'फ़ोकस मिनट',
  },
  {
    id: 'ach_marathon_scholar',
    name: 'Marathon Scholar',
    nameHi: 'मैराथन विद्वान',
    description: 'Complete a single genuine focus session of at least 90 minutes.',
    descriptionHi: 'कम से कम 90 मिनट का एकल वास्तविक फ़ोकस सत्र पूरा करें।',
    category: 'focus_mastery',
    rarity: 'silver',
    iconKey: 'Sparkles',
    xpReward: 80,
    badgeTitle: '90-Min Marathoner',
    badgeTitleHi: '90-मिनट मैराथन',
    targetValue: 90,
    unitLabel: 'minutes in 1 session',
    unitLabelHi: 'एक सत्र में मिनट',
  },
  {
    id: 'ach_distraction_fighter',
    name: 'Distraction Fighter',
    nameHi: 'विकर्षण विजेता',
    description: 'Complete 10 genuine timer-recorded focus study sessions.',
    descriptionHi: '10 वास्तविक टाइमर-रिकॉर्डेड फ़ोकस सत्र पूरे करें।',
    category: 'focus_mastery',
    rarity: 'silver',
    iconKey: 'Shield',
    xpReward: 70,
    badgeTitle: 'Distraction Shield',
    badgeTitleHi: 'एकाग्रता कवच',
    targetValue: 10,
    unitLabel: 'focus sessions',
    unitLabelHi: 'फ़ोकस सत्र',
  },

  // 4. Practice Excellence (5)
  {
    id: 'ach_question_explorer',
    name: 'Question Explorer',
    nameHi: 'प्रश्न खोजकर्ता',
    description: 'Attempt 25 unique practice questions across quizzes.',
    descriptionHi: 'विभिन्न क्विज़ में 25 अद्वितीय प्रश्नों का प्रयास करें।',
    category: 'practice_excellence',
    rarity: 'bronze',
    iconKey: 'Compass',
    xpReward: 50,
    cosmeticRewardId: 'reward_env_cyber_study',
    badgeTitle: 'Question Explorer',
    badgeTitleHi: 'प्रश्न अन्वेषक',
    targetValue: 25,
    unitLabel: 'unique questions',
    unitLabelHi: 'अद्वितीय प्रश्न',
  },
  {
    id: 'ach_practice_pro',
    name: 'Practice Pro',
    nameHi: 'प्रैक्टिस प्रो',
    description: 'Attempt 100 unique practice questions in the Practice Arena.',
    descriptionHi: 'प्रैक्टिस एरिना में 100 अद्वितीय प्रश्नों का प्रयास करें।',
    category: 'practice_excellence',
    rarity: 'silver',
    iconKey: 'CheckCircle2',
    xpReward: 120,
    badgeTitle: 'Practice Pro',
    badgeTitleHi: 'अभ्यास विशेषज्ञ',
    targetValue: 100,
    unitLabel: 'unique questions',
    unitLabelHi: 'अद्वितीय प्रश्न',
  },
  {
    id: 'ach_accuracy_ace',
    name: 'Accuracy Ace',
    nameHi: 'सटीकता सम्राट',
    description: 'Achieve 90%+ accuracy in a completed quiz with at least 5 attempted questions.',
    descriptionHi: 'कम से कम 5 प्रश्नों वाले किसी क्विज़ में 90%+ सटीकता प्राप्त करें।',
    category: 'practice_excellence',
    rarity: 'gold',
    iconKey: 'Crosshair',
    xpReward: 100,
    badgeTitle: 'Precision Ace',
    badgeTitleHi: 'सटीकता महारथी',
    targetValue: 1,
    unitLabel: '90%+ qualifying quiz',
    unitLabelHi: '90%+ योग्य क्विज़',
  },
  {
    id: 'ach_quiz_champion',
    name: 'Quiz Champion',
    nameHi: 'क्विज़ चैंपियन',
    description: 'Complete 20 practice quizzes in the Practice Arena.',
    descriptionHi: 'प्रैक्टिस एरिना में 20 अभ्यास क्विज़ पूरे करें।',
    category: 'practice_excellence',
    rarity: 'gold',
    iconKey: 'Trophy',
    xpReward: 150,
    badgeTitle: 'Quiz Champion',
    badgeTitleHi: 'क्विज़ चैंपियन',
    targetValue: 20,
    unitLabel: 'completed quizzes',
    unitLabelHi: 'पूर्ण क्विज़',
  },
  {
    id: 'ach_exam_ready',
    name: 'Exam Ready',
    nameHi: 'परीक्षा तैयार',
    description: 'Complete a timed practice quiz with 75%+ accuracy.',
    descriptionHi: '75%+ सटीकता के साथ एक समयबद्ध अभ्यास क्विज़ पूरा करें।',
    category: 'practice_excellence',
    rarity: 'silver',
    iconKey: 'Medal',
    xpReward: 90,
    badgeTitle: 'Exam Ready',
    badgeTitleHi: 'परीक्षा सज्ज',
    targetValue: 1,
    unitLabel: 'qualifying timed quiz',
    unitLabelHi: 'योग्य समयबद्ध क्विज़',
  },

  // 5. Revision Mastery (5)
  {
    id: 'ach_mistake_learner',
    name: 'Mistake Learner',
    nameHi: 'त्रुटि सुधारक',
    description: 'Capture your first question in the Mistake Notebook.',
    descriptionHi: 'मिस्टेक नोटबुक में अपना पहला प्रश्न जोड़ें।',
    category: 'revision_mastery',
    rarity: 'bronze',
    iconKey: 'BookOpen',
    xpReward: 25,
    badgeTitle: 'Reflective Learner',
    badgeTitleHi: 'चिंतनशील शिक्षार्थी',
    targetValue: 1,
    unitLabel: 'notebook question',
    unitLabelHi: 'नोटबुक प्रश्न',
  },
  {
    id: 'ach_revision_rookie',
    name: 'Revision Rookie',
    nameHi: 'रिवीजन रूकी',
    description: 'Complete 10 spaced-repetition recall reviews.',
    descriptionHi: '10 स्पेस्ड-रिपीटिशन रिवीजन समीक्षाएं पूरी करें।',
    category: 'revision_mastery',
    rarity: 'bronze',
    iconKey: 'Repeat',
    xpReward: 50,
    badgeTitle: 'Revision Rookie',
    badgeTitleHi: 'रिवीजन साधक',
    targetValue: 10,
    unitLabel: 'reviews completed',
    unitLabelHi: 'पूर्ण रिवीजन',
  },
  {
    id: 'ach_recall_builder',
    name: 'Recall Builder',
    nameHi: 'स्मृति निर्माता',
    description: 'Complete 25 spaced-repetition recall reviews.',
    descriptionHi: '25 स्पेस्ड-रिपीटिशन रिवीजन समीक्षाएं पूरी करें।',
    category: 'revision_mastery',
    rarity: 'silver',
    iconKey: 'Layers',
    xpReward: 100,
    badgeTitle: 'Recall Architect',
    badgeTitleHi: 'स्मृति शिल्पी',
    targetValue: 25,
    unitLabel: 'reviews completed',
    unitLabelHi: 'पूर्ण रिवीजन',
  },
  {
    id: 'ach_master_of_memory',
    name: 'Master of Memory',
    nameHi: 'स्मृति सम्राट',
    description: 'Master 10 Mistake Notebook questions through spaced repetition.',
    descriptionHi: 'स्पेस्ड-रिपीटिशन के माध्यम से 10 प्रश्नों में पूर्ण महारत हासिल करें।',
    category: 'revision_mastery',
    rarity: 'gold',
    iconKey: 'Brain',
    xpReward: 150,
    badgeTitle: 'Memory Master',
    badgeTitleHi: 'स्मृति सम्राट',
    targetValue: 10,
    unitLabel: 'mastered questions',
    unitLabelHi: 'मास्टर किए गए प्रश्न',
  },
  {
    id: 'ach_error_crusher',
    name: 'Error Crusher',
    nameHi: 'त्रुटि विजेता',
    description: 'Successfully recall or master a previously repeated mistake (2+ occurrences).',
    descriptionHi: 'बार-बार हुई गलती (2+ बार) को सफलतापूर्वक याद करें या मास्टर करें।',
    category: 'revision_mastery',
    rarity: 'silver',
    iconKey: 'Sparkles',
    xpReward: 80,
    badgeTitle: 'Error Crusher',
    badgeTitleHi: 'त्रुटि विजेता',
    targetValue: 1,
    unitLabel: 'recovered repeat mistake',
    unitLabelHi: 'सुधारी गई दोहराई गलती',
  },

  // 6. Subject Explorer (4)
  {
    id: 'ach_first_subject_topic',
    name: 'First Subject Milestone',
    nameHi: 'प्रथम विषय उपलब्धि',
    description: 'Complete your first syllabus topic in any subject workspace.',
    descriptionHi: 'किसी भी विषय कार्यक्षेत्र में अपना पहला पाठ्यक्रम टॉपिक पूरा करें।',
    category: 'subject_explorer',
    rarity: 'bronze',
    iconKey: 'BookMarked',
    xpReward: 30,
    badgeTitle: 'Syllabus Starter',
    badgeTitleHi: 'पाठ्यक्रम आरंभकर्ता',
    targetValue: 1,
    unitLabel: 'completed topic',
    unitLabelHi: 'पूर्ण टॉपिक',
  },
  {
    id: 'ach_knowledge_explorer',
    name: 'Knowledge Explorer',
    nameHi: 'ज्ञान खोजकर्ता',
    description: 'Record genuine study sessions across 3 different subjects.',
    descriptionHi: '3 अलग-अलग विषयों में वास्तविक अध्ययन सत्र दर्ज करें।',
    category: 'subject_explorer',
    rarity: 'bronze',
    iconKey: 'Compass',
    xpReward: 45,
    badgeTitle: 'Tri-Subject Explorer',
    badgeTitleHi: 'त्रि-विषय अन्वेषक',
    targetValue: 3,
    unitLabel: 'subjects studied',
    unitLabelHi: 'अध्ययन किए गए विषय',
  },
  {
    id: 'ach_multi_subject_scholar',
    name: 'Multi-Subject Scholar',
    nameHi: 'बहु-विषय विद्वान',
    description: 'Record genuine study sessions across 5 different subjects.',
    descriptionHi: '5 अलग-अलग विषयों में वास्तविक अध्ययन सत्र दर्ज करें।',
    category: 'subject_explorer',
    rarity: 'silver',
    iconKey: 'GraduationCap',
    xpReward: 90,
    badgeTitle: 'Polymath Scholar',
    badgeTitleHi: 'बहु-विषय विद्वान',
    targetValue: 5,
    unitLabel: 'subjects studied',
    unitLabelHi: 'अध्ययन किए गए विषय',
  },
  {
    id: 'ach_topic_collector',
    name: 'Topic Collector',
    nameHi: 'टॉपिक संग्राहक',
    description: 'Mark 15 syllabus topics as completed across your subjects.',
    descriptionHi: 'अपने विषयों में 15 पाठ्यक्रम टॉपिक्स को पूर्ण चिह्नित करें।',
    category: 'subject_explorer',
    rarity: 'gold',
    iconKey: 'Library',
    xpReward: 140,
    badgeTitle: 'Syllabus Conqueror',
    badgeTitleHi: 'पाठ्यक्रम विजेता',
    targetValue: 15,
    unitLabel: 'completed topics',
    unitLabelHi: 'पूर्ण टॉपिक्स',
  },

  // 7. Goal Crusher (5)
  {
    id: 'ach_daily_goal_achiever',
    name: 'Daily Goal Achiever',
    nameHi: 'दैनिक लक्ष्य विजेता',
    description: 'Complete an active daily study goal.',
    descriptionHi: 'एक सक्रिय दैनिक अध्ययन लक्ष्य को पूरा करें।',
    category: 'goal_crusher',
    rarity: 'bronze',
    iconKey: 'Target',
    xpReward: 35,
    badgeTitle: 'Daily Finisher',
    badgeTitleHi: 'दैनिक लक्ष्य साधक',
    targetValue: 1,
    unitLabel: 'daily goal met',
    unitLabelHi: 'दैनिक लक्ष्य पूर्ण',
  },
  {
    id: 'ach_weekly_goal_achiever',
    name: 'Weekly Goal Achiever',
    nameHi: 'साप्ताहिक लक्ष्य विजेता',
    description: 'Complete an active weekly study goal.',
    descriptionHi: 'एक सक्रिय साप्ताहिक अध्ययन लक्ष्य पूरा करें।',
    category: 'goal_crusher',
    rarity: 'silver',
    iconKey: 'CalendarCheck',
    xpReward: 75,
    badgeTitle: 'Weekly Strategist',
    badgeTitleHi: 'साप्ताहिक रणनीतिकार',
    targetValue: 1,
    unitLabel: 'weekly goal met',
    unitLabelHi: 'साप्ताहिक लक्ष्य पूर्ण',
  },
  {
    id: 'ach_five_missions_complete',
    name: 'Five Missions Complete',
    nameHi: 'पाँच मिशन पूर्ण',
    description: 'Complete 5 Daily Missions.',
    descriptionHi: '5 दैनिक मिशन पूरे करें।',
    category: 'goal_crusher',
    rarity: 'silver',
    iconKey: 'ListChecks',
    xpReward: 70,
    badgeTitle: 'Mission Operative',
    badgeTitleHi: 'मिशन साधक',
    targetValue: 5,
    unitLabel: 'daily missions',
    unitLabelHi: 'दैनिक मिशन',
  },
  {
    id: 'ach_weekly_challenge_champion',
    name: 'Weekly Challenge Champion',
    nameHi: 'साप्ताहिक चुनौती चैंपियन',
    description: 'Complete a Weekly Challenge in the Missions hub.',
    descriptionHi: 'मिशन्स हब में एक साप्ताहिक चुनौती पूरी करें।',
    category: 'goal_crusher',
    rarity: 'gold',
    iconKey: 'Trophy',
    xpReward: 100,
    badgeTitle: 'Challenge Victor',
    badgeTitleHi: 'चुनौती विजेता',
    targetValue: 1,
    unitLabel: 'weekly challenge',
    unitLabelHi: 'साप्ताहिक चुनौती',
  },
  {
    id: 'ach_consistency_builder',
    name: 'Consistency Builder',
    nameHi: 'निरंतरता निर्माता',
    description: 'Complete 15 total missions or study goals.',
    descriptionHi: 'कुल 15 मिशन या अध्ययन लक्ष्य पूरे करें।',
    category: 'goal_crusher',
    rarity: 'gold',
    iconKey: 'CheckCheck',
    xpReward: 140,
    badgeTitle: 'Habit Architect',
    badgeTitleHi: 'आदत निर्माता',
    targetValue: 15,
    unitLabel: 'missions/goals met',
    unitLabelHi: 'पूर्ण मिशन/लक्ष्य',
  },

  // 8. Streak Legends (2)
  {
    id: 'ach_sixty_day_legend',
    name: 'Sixty-Day Legend',
    nameHi: 'साठ-दिवसीय किंवदंती',
    description: 'Achieve a 60-day study consistency streak.',
    descriptionHi: '60-दिन की अध्ययन निरंतरता स्ट्रीक प्राप्त करें।',
    category: 'streak_legends',
    rarity: 'gold',
    iconKey: 'Flame',
    xpReward: 250,
    badgeTitle: '60-Day Torchbearer',
    badgeTitleHi: '60-दिन मशालची',
    targetValue: 60,
    unitLabel: 'streak days',
    unitLabelHi: 'स्ट्रीक दिन',
  },
  {
    id: 'ach_hundred_day_immortal',
    name: 'Hundred-Day Immortal',
    nameHi: 'शतकवीर स्ट्रीक लीजेंड',
    description: 'Achieve a legendary 100-day study consistency streak.',
    descriptionHi: 'ऐतिहासिक 100-दिन की अध्ययन निरंतरता स्ट्रीक प्राप्त करें।',
    category: 'streak_legends',
    rarity: 'diamond',
    iconKey: 'Crown',
    xpReward: 500,
    badgeTitle: '100-Day Immortal',
    badgeTitleHi: '100-दिन अमर साधक',
    targetValue: 100,
    unitLabel: 'streak days',
    unitLabelHi: 'स्ट्रीक दिन',
  },

  // 9. Productivity Milestones (2)
  {
    id: 'ach_twenty_five_sessions',
    name: 'Twenty-Five Sessions',
    nameHi: 'पच्चीस अध्ययन सत्र',
    description: 'Complete 25 total study sessions (timer or manual).',
    descriptionHi: 'कुल 25 अध्ययन सत्र (टाइमर या मैनुअल) पूरे करें।',
    category: 'productivity_milestones',
    rarity: 'silver',
    iconKey: 'BarChart3',
    xpReward: 90,
    badgeTitle: 'Session Veteran',
    badgeTitleHi: 'सत्र अनुभवी',
    targetValue: 25,
    unitLabel: 'completed sessions',
    unitLabelHi: 'पूर्ण सत्र',
  },
  {
    id: 'ach_planner_strategist',
    name: 'Planner Strategist',
    nameHi: 'प्लानर रणनीतिकार',
    description: 'Complete 5 scheduled timetable study sessions.',
    descriptionHi: 'टाइमटेबल के 5 शेड्यूल किए गए अध्ययन सत्र पूरे करें।',
    category: 'productivity_milestones',
    rarity: 'silver',
    iconKey: 'Calendar',
    xpReward: 75,
    badgeTitle: 'Schedule Executor',
    badgeTitleHi: 'योजना निष्पादक',
    targetValue: 5,
    unitLabel: 'completed blocks',
    unitLabelHi: 'पूर्ण टाइमटेबल ब्लॉक',
  },

  // 10. Special Milestones (7)
  {
    id: 'ach_xp_1000',
    name: '1,000 XP Club',
    nameHi: '1,000 XP क्लब',
    description: 'Earn 1,000 total XP through genuine study, practice, and revision.',
    descriptionHi: 'वास्तविक अध्ययन, अभ्यास और रिवीजन से 1,000 कुल XP अर्जित करें।',
    category: 'special_milestones',
    rarity: 'silver',
    iconKey: 'Sparkles',
    xpReward: 50,
    badgeTitle: '1K XP Vanguard',
    badgeTitleHi: '1K XP अग्रदूत',
    targetValue: 1000,
    unitLabel: 'total XP',
    unitLabelHi: 'कुल XP',
  },
  {
    id: 'ach_xp_5000',
    name: '5,000 XP Luminary',
    nameHi: '5,000 XP तेजस्वी',
    description: 'Earn 5,000 total XP across ZUSTUDY.',
    descriptionHi: 'ZUSTUDY में 5,000 कुल XP अर्जित करें।',
    category: 'special_milestones',
    rarity: 'gold',
    iconKey: 'Star',
    xpReward: 150,
    badgeTitle: '5K XP Luminary',
    badgeTitleHi: '5K XP सितारा',
    targetValue: 5000,
    unitLabel: 'total XP',
    unitLabelHi: 'कुल XP',
  },
  {
    id: 'ach_xp_10000',
    name: '10,000 XP Titan',
    nameHi: '10,000 XP महारथी',
    description: 'Earn 10,000 total XP across ZUSTUDY.',
    descriptionHi: 'ZUSTUDY में 10,000 कुल XP अर्जित करें।',
    category: 'special_milestones',
    rarity: 'diamond',
    iconKey: 'Gem',
    xpReward: 300,
    badgeTitle: '10K XP Titan',
    badgeTitleHi: '10K XP महारथी',
    targetValue: 10000,
    unitLabel: 'total XP',
    unitLabelHi: 'कुल XP',
  },
  {
    id: 'ach_level_10',
    name: 'Level 10 Learner',
    nameHi: 'लेवल 10 शिक्षार्थी',
    description: 'Reach Level 10 in ZUSTUDY progression.',
    descriptionHi: 'ZUSTUDY प्रगति में लेवल 10 तक पहुँचें।',
    category: 'special_milestones',
    rarity: 'silver',
    iconKey: 'Award',
    xpReward: 60,
    cosmeticRewardId: 'reward_frame_explorer_compass',
    badgeTitle: 'Rising Learner',
    badgeTitleHi: 'उभरता शिक्षार्थी',
    targetValue: 10,
    unitLabel: 'level',
    unitLabelHi: 'लेवल',
  },
  {
    id: 'ach_level_25',
    name: 'Level 25 Achiever',
    nameHi: 'लेवल 25 साधक',
    description: 'Reach Level 25 in ZUSTUDY progression.',
    descriptionHi: 'ZUSTUDY प्रगति में लेवल 25 तक पहुँचें।',
    category: 'special_milestones',
    rarity: 'gold',
    iconKey: 'Medal',
    xpReward: 120,
    cosmeticRewardId: 'reward_acc_owl_emblem',
    badgeTitle: 'Silver Quarter Scholar',
    badgeTitleHi: 'रजत विद्वान',
    targetValue: 25,
    unitLabel: 'level',
    unitLabelHi: 'लेवल',
  },
  {
    id: 'ach_level_50',
    name: 'Level 50 Master',
    nameHi: 'लेवल 50 मास्टर',
    description: 'Reach Level 50 and enter the Master rank.',
    descriptionHi: 'लेवल 50 पर पहुँचें और मास्टर रैंक में प्रवेश करें।',
    category: 'special_milestones',
    rarity: 'gold',
    iconKey: 'Crown',
    xpReward: 250,
    cosmeticRewardId: 'reward_frame_master_crest',
    badgeTitle: 'Golden Master',
    badgeTitleHi: 'स्वर्ण मास्टर',
    targetValue: 50,
    unitLabel: 'level',
    unitLabelHi: 'लेवल',
  },
  {
    id: 'ach_level_100',
    name: 'Level 100 Grandmaster',
    nameHi: 'लेवल 100 ग्रैंडमास्टर',
    description: 'Reach the pinnacle Level 100 – ZUSTUDY Grandmaster.',
    descriptionHi: 'सर्वोच्च लेवल 100 – ZUSTUDY ग्रैंडमास्टर तक पहुँचें।',
    category: 'special_milestones',
    rarity: 'diamond',
    iconKey: 'Trophy',
    xpReward: 500,
    cosmeticRewardId: 'reward_theme_grandmaster_gold',
    badgeTitle: 'ZUSTUDY Grandmaster',
    badgeTitleHi: 'ZUSTUDY ग्रैंडमास्टर',
    targetValue: 100,
    unitLabel: 'level',
    unitLabelHi: 'लेवल',
  },
];

export interface AchievementSourceContext {
  sessions: RecordedStudySession[];
  quizAttempts: QuizAttemptRecord[];
  notebookEntries: MistakeNotebookEntry[];
  revisionSchedules: RevisionScheduleEntry[];
  timetableBlocks: TimetableSessionBlock[];
  goals: GoalRecord[];
  evaluatedGoals: GoalEvaluatedItem[];
  missions: MissionInstance[];
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  streakSummary: StreakAndConsistencySummary | null;
  comebackState: ComebackModeState | null;
  totalXp: number;
  currentLevel: number;
  existingUnlocked: UnlockedAchievementRecord[];
}

function deduplicateById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export function computeAchievementMetricsFromSources(
  ctx: AchievementSourceContext,
): Record<string, number> {
  const uniqueSessions = deduplicateById(ctx.sessions);
  const uniqueQuizAttempts = deduplicateById(ctx.quizAttempts);
  const uniqueNotebookEntries = deduplicateById(ctx.notebookEntries);
  const uniqueTimetableBlocks = deduplicateById(ctx.timetableBlocks);
  const uniqueGoals = deduplicateById(ctx.goals);
  const uniqueMissions = deduplicateById(ctx.missions);
  const uniqueTopics = deduplicateById(ctx.topics);

  // Deduplicate revision schedules by sourceQuestionId
  const scheduleByQuestionId = new Map<string, RevisionScheduleEntry>();
  for (const sched of ctx.revisionSchedules) {
    if (!sched || !sched.sourceQuestionId) continue;
    if (!scheduleByQuestionId.has(sched.sourceQuestionId)) {
      scheduleByQuestionId.set(sched.sourceQuestionId, sched);
    }
  }
  const uniqueSchedules = Array.from(scheduleByQuestionId.values());

  // Deduplicate evaluated goals by goal.id
  const uniqueEvaluatedGoalsMap = new Map<string, GoalEvaluatedItem>();
  for (const eg of ctx.evaluatedGoals) {
    if (!eg || !eg.goal?.id) continue;
    if (!uniqueEvaluatedGoalsMap.has(eg.goal.id)) {
      uniqueEvaluatedGoalsMap.set(eg.goal.id, eg);
    }
  }
  const uniqueEvaluatedGoals = Array.from(uniqueEvaluatedGoalsMap.values());

  const completedTimerSessions = uniqueSessions.filter(
    (s) =>
      s.recordingMethod === 'timer' &&
      s.status === 'completed' &&
      s.activeMs >= 60_000,
  );
  const completedAllSessions = uniqueSessions.filter(
    (s) => s.status === 'completed' && s.activeMs >= 60_000,
  );

  const totalFocusMinutes = completedTimerSessions.reduce(
    (sum, s) => sum + Math.floor(Math.max(0, s.activeMs) / 60_000),
    0,
  );
  const longestSingleFocusMinutes = completedTimerSessions.reduce(
    (max, s) => Math.max(max, Math.floor(Math.max(0, s.activeMs) / 60_000)),
    0,
  );

  const finalizedQuizzes = uniqueQuizAttempts.filter(
    (a) =>
      (a.status === 'completed' || a.status === 'expired') &&
      (a.scoreSummary?.attemptedCount ?? 0) >= 1,
  );

  const uniqueAttemptedQuestionIds = new Set<string>();
  let qualifying90AccuracyQuizzes = 0;
  let qualifyingTimedQuizzes = 0;

  for (const attempt of finalizedQuizzes) {
    for (const [qId, state] of Object.entries(attempt.itemStates ?? {})) {
      if (state.evaluation?.isAttempted || state.response !== null) {
        uniqueAttemptedQuestionIds.add(qId);
      }
    }
    const summary = attempt.scoreSummary;
    if (summary) {
      if (summary.attemptedCount >= 5 && summary.accuracyPercentage >= 90) {
        qualifying90AccuracyQuizzes += 1;
      }
      if (
        attempt.config.timingMode !== 'untimed' &&
        summary.attemptedCount >= 1 &&
        summary.accuracyPercentage >= 75
      ) {
        qualifyingTimedQuizzes += 1;
      }
    }
  }

  const seenReviewIds = new Set<string>();
  let totalRevisionReviews = 0;
  for (const sched of uniqueSchedules) {
    for (const rev of sched.reviewHistory ?? []) {
      const revKey = rev.id || `${sched.sourceQuestionId}:${rev.reviewedAt}`;
      if (!seenReviewIds.has(revKey)) {
        seenReviewIds.add(revKey);
        totalRevisionReviews += 1;
      }
    }
  }

  const masteredRevisionCount = uniqueSchedules.filter(
    (s) => s.status === 'mastered',
  ).length;

  let recoveredRepeatedMistakeCount = 0;
  for (const entry of uniqueNotebookEntries) {
    if (entry.mistakeCount >= 2) {
      const sched = scheduleByQuestionId.get(entry.sourceQuestionId);
      if (
        sched &&
        (sched.status === 'mastered' ||
          sched.consecutiveSuccessfulReviews >= 1 ||
          sched.reviewHistory.some((r) => r.outcome === 'remembered_easily'))
      ) {
        recoveredRepeatedMistakeCount += 1;
      }
    }
  }

  const completedTopicsCount = uniqueTopics.filter(
    (t) => t.status === 'completed',
  ).length;
  const distinctSubjectsStudied = new Set(
    completedAllSessions.map((s) => s.subjectId).filter(Boolean),
  ).size;

  const bestStreak = Math.max(
    ctx.streakSummary?.currentStreakDays ?? 0,
    ctx.streakSummary?.longestStreakDays ?? 0,
  );

  const comebackCompletedCount =
    ctx.comebackState?.status === 'completed' ? 1 : 0;

  const dailyGoalsMetCount = uniqueEvaluatedGoals.filter(
    (g) => g.goal.frequency === 'daily' && g.isCompleted,
  ).length;
  const weeklyGoalsMetCount = uniqueEvaluatedGoals.filter(
    (g) => g.goal.frequency === 'weekly' && g.isCompleted,
  ).length;

  const completedDailyMissionsCount = uniqueMissions.filter(
    (m) => m.horizon === 'daily' && m.status === 'completed',
  ).length;
  const completedWeeklyChallengesCount = uniqueMissions.filter(
    (m) => m.horizon === 'weekly' && m.status === 'completed',
  ).length;
  const totalMissionsAndGoalsMet =
    completedDailyMissionsCount +
    completedWeeklyChallengesCount +
    dailyGoalsMetCount +
    weeklyGoalsMetCount;

  const completedTimetableBlocksCount = uniqueTimetableBlocks.filter(
    (b) => b.status === 'completed',
  ).length;

  return {
    ach_first_step: completedTimerSessions.length,
    ach_first_quiz: finalizedQuizzes.length,
    ach_first_revision: totalRevisionReviews,
    ach_organized_mind: uniqueTimetableBlocks.length,
    ach_goal_setter: uniqueGoals.filter((g) => g.status !== 'archived').length,

    ach_three_day_rhythm: bestStreak,
    ach_week_warrior: bestStreak,
    ach_fourteen_day_focus: bestStreak,
    ach_monthly_consistency: bestStreak,
    ach_comeback_champion: comebackCompletedCount,

    ach_focus_starter: totalFocusMinutes,
    ach_deep_worker: totalFocusMinutes,
    ach_focus_champion: totalFocusMinutes,
    ach_marathon_scholar: longestSingleFocusMinutes,
    ach_distraction_fighter: completedTimerSessions.length,

    ach_question_explorer: uniqueAttemptedQuestionIds.size,
    ach_practice_pro: uniqueAttemptedQuestionIds.size,
    ach_accuracy_ace: qualifying90AccuracyQuizzes,
    ach_quiz_champion: finalizedQuizzes.length,
    ach_exam_ready: qualifyingTimedQuizzes,

    ach_mistake_learner: uniqueNotebookEntries.length,
    ach_revision_rookie: totalRevisionReviews,
    ach_recall_builder: totalRevisionReviews,
    ach_master_of_memory: masteredRevisionCount,
    ach_error_crusher: recoveredRepeatedMistakeCount,

    ach_first_subject_topic: completedTopicsCount,
    ach_knowledge_explorer: distinctSubjectsStudied,
    ach_multi_subject_scholar: distinctSubjectsStudied,
    ach_topic_collector: completedTopicsCount,

    ach_daily_goal_achiever: dailyGoalsMetCount,
    ach_weekly_goal_achiever: weeklyGoalsMetCount,
    ach_five_missions_complete: completedDailyMissionsCount,
    ach_weekly_challenge_champion: completedWeeklyChallengesCount,
    ach_consistency_builder: totalMissionsAndGoalsMet,

    ach_sixty_day_legend: bestStreak,
    ach_hundred_day_immortal: bestStreak,

    ach_twenty_five_sessions: completedAllSessions.length,
    ach_planner_strategist: completedTimetableBlocksCount,

    ach_xp_1000: ctx.totalXp,
    ach_xp_5000: ctx.totalXp,
    ach_xp_10000: ctx.totalXp,
    ach_level_10: ctx.currentLevel,
    ach_level_25: ctx.currentLevel,
    ach_level_50: ctx.currentLevel,
    ach_level_100: ctx.currentLevel,
  };
}

export function evaluateAchievementsFromSources(
  ctx: AchievementSourceContext,
): EvaluatedAchievementItem[] {
  const metrics = computeAchievementMetricsFromSources(ctx);
  const unlockedMap = new Map<string, UnlockedAchievementRecord>();
  for (const u of ctx.existingUnlocked) {
    if (!u || !u.achievementId) continue;
    const prev = unlockedMap.get(u.achievementId);
    if (
      !prev ||
      (u.unlockedAt && prev.unlockedAt && u.unlockedAt < prev.unlockedAt)
    ) {
      unlockedMap.set(u.achievementId, u);
    }
  }

  return ACHIEVEMENT_CATALOGUE.map((definition) => {
    const existing = unlockedMap.get(definition.id);
    const rawValue = Math.max(0, metrics[definition.id] ?? 0);
    const isQualifiedNow = rawValue >= definition.targetValue;
    const isUnlocked = Boolean(existing) || isQualifiedNow;
    // Cap progress numerator at targetValue so completed milestones display 1 / 1 (or N / N)
    // instead of misleadingly exceeding 100% (e.g., 55 / 1 or 2 / 1)
    const currentValue = isUnlocked
      ? definition.targetValue
      : Math.min(definition.targetValue, rawValue);
    const progressPercentage = isUnlocked
      ? 100
      : Math.min(
          99,
          Math.round(
            (currentValue / Math.max(1, definition.targetValue)) * 100,
          ),
        );

    return {
      definition,
      isUnlocked,
      unlockedAt: existing?.unlockedAt ?? null,
      currentValue,
      targetValue: definition.targetValue,
      progressPercentage,
    };
  });
}

