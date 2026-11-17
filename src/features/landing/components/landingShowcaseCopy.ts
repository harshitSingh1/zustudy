import type { Language } from '@/types/common';

export interface HeroStudyBlockData {
  id: 'quant' | 'english' | 'gk';
  subject: string;
  timeRange: string;
  duration: string;
  statusLabel: string;
  statusType: 'completed' | 'active' | 'upcoming';
  topicTitle: string;
  focusRemaining: string;
  focusTotal: string;
  questionPrompt: string;
  options: readonly [string, string, string, string];
  correctIndex: number;
  shortcutNote: string;
}

export interface RhythmStageData {
  id: 'plan' | 'focus' | 'practise' | 'progress';
  stepNumber: string;
  label: string;
  headline: string;
  description: string;
  metaLine: string;
}

export interface LandingShowcaseCopy {
  previewCaption: string;
  hero: {
    workspaceTitle: string;
    workspaceSubtitle: string;
    scheduleHeading: string;
    focusHeading: string;
    focusRunningLabel: string;
    focusPausedLabel: string;
    pauseAction: string;
    resumeAction: string;
    practiceHeading: string;
    checkAnswerHint: string;
    correctFeedback: string;
    tryAnotherFeedback: string;
    progressHeading: string;
    weeklyDays: readonly [string, string, string, string, string, string, string];
    blocksCompletedLabel: string;
    studyBlocks: readonly [HeroStudyBlockData, HeroStudyBlockData, HeroStudyBlockData];
  };
  rhythm: {
    eyebrow: string;
    title: string;
    subtitle: string;
    stages: readonly [
      RhythmStageData,
      RhythmStageData,
      RhythmStageData,
      RhythmStageData,
    ];
    planPreview: {
      windowTitle: string;
      availabilityLabel: string;
      availabilityValue: string;
      blocks: readonly {
        time: string;
        subject: string;
        topic: string;
        duration: string;
        state: 'done' | 'active' | 'upcoming';
        stateText: string;
      }[];
    };
    focusPreview: {
      windowTitle: string;
      subjectTag: string;
      topicTag: string;
      modeName: string;
      timerDisplay: string;
      sessionNote: string;
      controls: {
        pause: string;
        complete: string;
      };
    };
    practisePreview: {
      windowTitle: string;
      subjectTag: string;
      questionText: string;
      options: readonly [string, string, string, string];
      correctIdx: number;
      keyTrickLabel: string;
      keyTrickBody: string;
    };
    progressPreview: {
      windowTitle: string;
      consistencyLabel: string;
      subjectsHeading: string;
      subjects: readonly {
        name: string;
        completedTopics: string;
        ratio: number;
        accent: 'cyan' | 'violet' | 'emerald';
      }[];
    };
  };
  sections: {
    planner: {
      kicker: string;
      title: string;
      body: string;
      detail1Title: string;
      detail1Body: string;
      detail2Title: string;
      detail2Body: string;
      uiTitle: string;
      uiTargetLabel: string;
      uiTargetValue: string;
      uiFilterAll: string;
      uiFilterCompleted: string;
      uiFilterUpcoming: string;
    };
    subjectWorkspace: {
      kicker: string;
      title: string;
      body: string;
      uiSubjectName: string;
      uiChapterList: readonly [string, string, string];
      tabLearn: string;
      tabTricks: string;
      tabPractice: string;
      learnTitle: string;
      learnBody: string;
      learnFormula: string;
      trickTitle: string;
      trickBody: string;
      trickExample: string;
      practiceQuestion: string;
      practiceOptions: readonly [string, string, string, string];
      practiceCorrectIdx: number;
    };
    focusMode: {
      kicker: string;
      title: string;
      body: string;
      modePomodoro: string;
      modeCountdown: string;
      modeStopwatch: string;
      activeSubject: string;
      activeTopic: string;
      timerReadout: Record<'pomodoro' | 'countdown' | 'stopwatch', string>;
      timerSubtext: Record<'pomodoro' | 'countdown' | 'stopwatch', string>;
      logNote: string;
    };
    practiceMomentum: {
      kicker: string;
      title: string;
      body: string;
      mistakeNotebookTitle: string;
      mistakeSubject: string;
      mistakeQuestion: string;
      reviseNowBtn: string;
      saveQuestionBtn: string;
      savedStateLabel: string;
      revisedStateLabel: string;
      iqArenaTitle: string;
      iqArenaSubtitle: string;
      iqArenaGames: readonly [string, string, string, string];
      leagueTitle: string;
      leagueSubtitle: string;
    };
    visibleProgress: {
      kicker: string;
      title: string;
      body: string;
      calendarHeading: string;
      calendarNote: string;
      syllabusHeading: string;
      milestonesHeading: string;
      milestones: readonly {
        title: string;
        detail: string;
      }[];
    };
  };
}

const EN_COPY: LandingShowcaseCopy = {
  previewCaption: 'Illustrative product preview · Personal records stay private in your account',
  hero: {
    workspaceTitle: "Today's Study Workspace",
    workspaceSubtitle: 'Select any scheduled block to inspect its focus and practice flow',
    scheduleHeading: 'Planned Day',
    focusHeading: 'Focus Session',
    focusRunningLabel: 'In focus',
    focusPausedLabel: 'Paused',
    pauseAction: 'Pause',
    resumeAction: 'Resume',
    practiceHeading: 'Connected Topic Practice',
    checkAnswerHint: 'Select an option to check',
    correctFeedback: 'Verified · Ready for next question',
    tryAnotherFeedback: 'Review concept shortcut below',
    progressHeading: 'Weekly Study Rhythm',
    weeklyDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    blocksCompletedLabel: 'Today: 1 completed · 1 active · 1 upcoming',
    studyBlocks: [
      {
        id: 'quant',
        subject: 'Quantitative Aptitude',
        timeRange: '07:30 – 08:30',
        duration: '60m',
        statusLabel: 'Completed',
        statusType: 'completed',
        topicTitle: 'Ratio & Proportion',
        focusRemaining: '00:00',
        focusTotal: '60m logged',
        questionPrompt: 'If A : B = 3 : 4 and B : C = 8 : 9, find A : C.',
        options: ['1 : 2', '2 : 3', '3 : 4', '4 : 5'],
        correctIndex: 1,
        shortcutNote: 'Compound ratio: (A/B) × (B/C) = (3/4) × (8/9) = 2/3 → 2 : 3.',
      },
      {
        id: 'english',
        subject: 'English Language',
        timeRange: '09:00 – 09:45',
        duration: '45m',
        statusLabel: 'Active now',
        statusType: 'active',
        topicTitle: 'Subject–Verb Agreement',
        focusRemaining: '24:15',
        focusTotal: '45m block',
        questionPrompt: 'Neither the teacher nor the students ___ present in the hall.',
        options: ['was', 'were', 'is', 'has been'],
        correctIndex: 1,
        shortcutNote: 'With "neither…nor", the verb agrees with the closer subject ("students" → were).',
      },
      {
        id: 'gk',
        subject: 'General Awareness',
        timeRange: '11:00 – 11:45',
        duration: '45m',
        statusLabel: 'Upcoming',
        statusType: 'upcoming',
        topicTitle: 'Indian Constitution · Fundamental Rights',
        focusRemaining: '45:00',
        focusTotal: '45m scheduled',
        questionPrompt: 'Which Article of the Indian Constitution abolishes Untouchability?',
        options: ['Article 14', 'Article 17', 'Article 19', 'Article 21'],
        correctIndex: 1,
        shortcutNote: 'Article 17 abolishes untouchability and forbids its practice in any form.',
      },
    ],
  },
  rhythm: {
    eyebrow: 'How it works',
    title: 'A little structure changes the whole day.',
    subtitle: 'Start with what matters. Give it your attention. Keep moving.',
    stages: [
      {
        id: 'plan',
        stepNumber: '01',
        label: 'Plan',
        headline: 'A plan takes shape around your real hours.',
        description:
          'Choose your subjects and daily study window. ZUSTUDY arranges balanced, conflict-free study blocks so you never start the morning wondering what to open.',
        metaLine: 'Study Planner · Daily & weekly timetable',
      },
      {
        id: 'focus',
        stepNumber: '02',
        label: 'Focus',
        headline: 'Attention moves to one subject at a time.',
        description:
          'Launch Focus Mode directly from your scheduled block. Whether you prefer 25-minute Pomodoro cycles or a 45-minute countdown, your study time is tracked honestly.',
        metaLine: 'Focus Mode · Pomodoro, Countdown & Stopwatch',
      },
      {
        id: 'practise',
        stepNumber: '03',
        label: 'Practise',
        headline: 'Learning turns into active recall.',
        description:
          'Review concise topic notes and shortcuts, solve practice questions, clear wrong answers in your Mistake Notebook, or sharpen mental speed in IQ Arena.',
        metaLine: 'Subject Workspace · Revision Centre · IQ Arena',
      },
      {
        id: 'progress',
        stepNumber: '04',
        label: 'Progress',
        headline: 'Consistent effort becomes visible progress.',
        description:
          'Completed study blocks and solved topics update your consistency calendar and subject syllabus bars, giving you a calm, truthful picture of your preparation.',
        metaLine: 'Progress Workspace · Consistency & syllabus view',
      },
    ],
    planPreview: {
      windowTitle: 'Study Planner · Daily Schedule',
      availabilityLabel: 'Planned study window',
      availabilityValue: '4 blocks · 3h 15m total',
      blocks: [
        {
          time: '07:30 – 08:30',
          subject: 'Quantitative Aptitude',
          topic: 'Percentages & Ratio',
          duration: '60m',
          state: 'done',
          stateText: 'Completed',
        },
        {
          time: '09:00 – 09:45',
          subject: 'English Language',
          topic: 'Reading Comprehension',
          duration: '45m',
          state: 'active',
          stateText: 'In Focus',
        },
        {
          time: '11:00 – 11:45',
          subject: 'Logical Reasoning',
          topic: 'Syllogism & Seating',
          duration: '45m',
          state: 'upcoming',
          stateText: 'Scheduled',
        },
        {
          time: '16:30 – 17:15',
          subject: 'General Awareness',
          topic: 'Modern History Notes',
          duration: '45m',
          state: 'upcoming',
          stateText: 'Scheduled',
        },
      ],
    },
    focusPreview: {
      windowTitle: 'Focus Mode · Active Session',
      subjectTag: 'English Language',
      topicTag: 'Reading Comprehension · Block 2 of 4',
      modeName: 'Countdown · 45 min block',
      timerDisplay: '28:40',
      sessionNote: 'Timer-verified minutes log directly to English Language upon completion.',
      controls: {
        pause: 'Pause Session',
        complete: 'Complete Block',
      },
    },
    practisePreview: {
      windowTitle: 'Subject Practice · Active Recall',
      subjectTag: 'Quantitative Aptitude · Percentages',
      questionText: 'If the price of an item rises by 25%, by what percent must consumption be reduced so expenditure remains unchanged?',
      options: ['15%', '20%', '25%', '30%'],
      correctIdx: 1,
      keyTrickLabel: 'Important Shortcut',
      keyTrickBody: 'Reduction % = [R / (100 + R)] × 100 = (25 / 125) × 100 = 20%.',
    },
    progressPreview: {
      windowTitle: 'Progress · Consistency & Syllabus',
      consistencyLabel: 'Weekly Session Rhythm',
      subjectsHeading: 'Subject Topic Coverage (Illustrative)',
      subjects: [
        { name: 'Quantitative Aptitude', completedTopics: '14 of 20 topics', ratio: 70, accent: 'cyan' },
        { name: 'English Language', completedTopics: '11 of 16 topics', ratio: 68, accent: 'violet' },
        { name: 'General Awareness', completedTopics: '9 of 18 topics', ratio: 50, accent: 'emerald' },
      ],
    },
  },
  sections: {
    planner: {
      kicker: '01 · Study Planner & Timetable',
      title: 'Know what deserves your attention.',
      body: 'Arrange your subjects across the day with clear session durations and realistic daily targets. Filter your timetable, inspect upcoming sessions, and keep your preparation balanced across every subject.',
      detail1Title: 'Subject-aware scheduling',
      detail1Body: 'Assign dedicated blocks to Quantitative Aptitude, Reasoning, English, and General Awareness without overlapping slots.',
      detail2Title: 'Completed vs. upcoming clarity',
      detail2Body: 'See which blocks are finished, which session is active right now, and what remains for the evening.',
      uiTitle: 'Daily Timetable',
      uiTargetLabel: 'Daily allocation',
      uiTargetValue: '3h 15m across 4 subjects',
      uiFilterAll: 'All Sessions',
      uiFilterCompleted: 'Completed',
      uiFilterUpcoming: 'Upcoming',
    },
    subjectWorkspace: {
      kicker: '02 · Subject Workspace',
      title: 'Move beyond opening a chapter.',
      body: 'Every subject opens into a structured workspace where concept notes, time-saving tricks, and topic practice live side by side, so you can test what you just learned immediately.',
      uiSubjectName: 'Quantitative Aptitude',
      uiChapterList: ['Percentages', 'Ratio & Proportion', 'Time & Work'],
      tabLearn: 'Learn',
      tabTricks: 'Tricks & Important Points',
      tabPractice: 'Practice',
      learnTitle: 'Concept · Successive Percentage Change',
      learnBody: 'When a value changes successively by x% and y%, the net percentage change is not simply (x + y)%. Both changes compound on the updated base.',
      learnFormula: 'Net Change (%) = x + y + (x × y) / 100',
      trickTitle: 'Fraction-to-Percentage Equivalence Table',
      trickExample: 'Example: 12.5% of 640 = (1/8) × 640 = 80 in one step.',
      trickBody: 'Memorize core fraction equivalents (1/6 = 16.66%, 1/7 = 14.28%, 1/8 = 12.5%) to skip long decimal multiplication during timed exams.',
      practiceQuestion: 'A number is increased by 20% and then decreased by 20%. What is the net percentage change?',
      practiceOptions: ['No change', '4% decrease', '4% increase', '2% decrease'],
      practiceCorrectIdx: 1,
    },
    focusMode: {
      kicker: '03 · Focus Mode',
      title: 'Find your flow. Stay with it.',
      body: 'Give your attention room to work. Focus Mode pairs a clean central timer with your active subject so every session has a clear purpose and an honest time log.',
      modePomodoro: 'Pomodoro',
      modeCountdown: 'Countdown',
      modeStopwatch: 'Stopwatch',
      activeSubject: 'Quantitative Aptitude',
      activeTopic: 'Time & Work · Practice Set',
      timerReadout: {
        pomodoro: '25:00',
        countdown: '45:00',
        stopwatch: '18:42',
      },
      timerSubtext: {
        pomodoro: 'Focused 25m sprint + 5m rest cycle',
        countdown: 'Full 45m scheduled study block',
        stopwatch: 'Open-ended deep study session',
      },
      logNote: 'Timer-recorded sessions are stored separately from planned schedule blocks.',
    },
    practiceMomentum: {
      kicker: '04 · Practice, Revision & IQ Arena',
      title: 'Every attempt moves you forward.',
      body: 'Strengthen weak areas in your Mistake Notebook, challenge your mental speed in IQ Arena, or review questions from 1v1 Knockout League matches, all connected to your subjects.',
      mistakeNotebookTitle: 'Revision Centre · Mistake Notebook',
      mistakeSubject: 'Quantitative Aptitude · Simple & Compound Interest',
      mistakeQuestion: 'The difference between CI and SI on ₹8,000 for 2 years at 5% per annum is ₹20.',
      reviseNowBtn: 'Revise Now',
      saveQuestionBtn: 'Save',
      savedStateLabel: 'Saved to reference',
      revisedStateLabel: 'Solved · Cleared from due queue',
      iqArenaTitle: 'IQ Arena · Brain Training',
      iqArenaSubtitle: 'Fast cognitive drills between study blocks',
      iqArenaGames: ['Speed Math Sprint', 'Pattern Forge', 'Grid Recall', 'Word Hunt'],
      leagueTitle: '1v1 Knockout History & Review',
      leagueSubtitle: 'Revisit missed match questions directly inside Revision Centre',
    },
    visibleProgress: {
      kicker: '05 · Progress & Consistency',
      title: 'Your effort should never disappear.',
      body: 'Track your daily study rhythm, subject-wise syllabus completion, and personal study milestones in a calm interface that reflects your real work.',
      calendarHeading: '4-Week Study Consistency Rhythm',
      calendarNote: 'Each cell reflects completed daily study sessions (illustrative preview)',
      syllabusHeading: 'Subject Syllabus Completion',
      milestonesHeading: 'Personal Study Milestones',
      milestones: [
        {
          title: 'First 7-Day Study Rhythm',
          detail: 'Completed at least one focused session each day of the week',
        },
        {
          title: 'Mistake Notebook Cleared',
          detail: 'Revised and correctly solved 15 queued review questions',
        },
      ],
    },
  },
};

const HI_COPY: LandingShowcaseCopy = {
  previewCaption: 'उदाहरण प्रोडक्ट झलक · आपका निजी डेटा आपके खाते में सुरक्षित रहता है',
  hero: {
    workspaceTitle: 'आज का अध्ययन कार्यक्षेत्र',
    workspaceSubtitle: 'फ़ोकस और अभ्यास प्रवाह देखने के लिए किसी भी सत्र पर क्लिक करें',
    scheduleHeading: 'आज की योजना',
    focusHeading: 'फ़ोकस सत्र',
    focusRunningLabel: 'सक्रिय',
    focusPausedLabel: 'रुका हुआ',
    pauseAction: 'रोकें',
    resumeAction: 'जारी रखें',
    practiceHeading: 'जुड़ा हुआ टॉपिक अभ्यास',
    checkAnswerHint: 'जाँचने के लिए विकल्प चुनें',
    correctFeedback: 'सत्यापित · अगले प्रश्न के लिए तैयार',
    tryAnotherFeedback: 'नीचे संक्षिप्त सूत्र देखें',
    progressHeading: 'साप्ताहिक अध्ययन लय',
    weeklyDays: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'],
    blocksCompletedLabel: 'आज: 1 पूरा · 1 सक्रिय · 1 आगामी',
    studyBlocks: [
      {
        id: 'quant',
        subject: 'मात्रात्मक अभियोग्यता (Quant)',
        timeRange: '07:30 – 08:30',
        duration: '60 मि',
        statusLabel: 'पूरा हुआ',
        statusType: 'completed',
        topicTitle: 'अनुपात और समानुपात',
        focusRemaining: '00:00',
        focusTotal: '60 मि दर्ज',
        questionPrompt: 'यदि A : B = 3 : 4 और B : C = 8 : 9 है, तो A : C ज्ञात करें।',
        options: ['1 : 2', '2 : 3', '3 : 4', '4 : 5'],
        correctIndex: 1,
        shortcutNote: 'मिश्रित अनुपात: (A/B) × (B/C) = (3/4) × (8/9) = 2/3 → 2 : 3.',
      },
      {
        id: 'english',
        subject: 'अंग्रेज़ी भाषा (English)',
        timeRange: '09:00 – 09:45',
        duration: '45 मि',
        statusLabel: 'फ़ोकस में',
        statusType: 'active',
        topicTitle: 'Subject–Verb Agreement',
        focusRemaining: '24:15',
        focusTotal: '45 मि सत्र',
        questionPrompt: 'Neither the teacher nor the students ___ present in the hall.',
        options: ['was', 'were', 'is', 'has been'],
        correctIndex: 1,
        shortcutNote: '"Neither…nor" में क्रिया निकटतम कर्ता ("students" → were) के अनुसार होती है।',
      },
      {
        id: 'gk',
        subject: 'सामान्य जागरूकता (GA)',
        timeRange: '11:00 – 11:45',
        duration: '45 मि',
        statusLabel: 'आगामी',
        statusType: 'upcoming',
        topicTitle: 'भारतीय संविधान · मौलिक अधिकार',
        focusRemaining: '45:00',
        focusTotal: '45 मि निर्धारित',
        questionPrompt: 'भारतीय संविधान का कौन-सा अनुच्छेद अस्पृश्यता का अंत करता है?',
        options: ['अनुच्छेद 14', 'अनुच्छेद 17', 'अनुच्छेद 19', 'अनुच्छेद 21'],
        correctIndex: 1,
        shortcutNote: 'अनुच्छेद 17 अस्पृश्यता का उन्मूलन करता है और इसके आचरण को निषिद्ध करता है।',
      },
    ],
  },
  rhythm: {
    eyebrow: 'यह कैसे काम करता है',
    title: 'थोड़ी-सी संरचना पूरे दिन को बदल देती है।',
    subtitle: 'उससे शुरू करें जो ज़रूरी है। उसे पूरा ध्यान दें। आगे बढ़ते रहें।',
    stages: [
      {
        id: 'plan',
        stepNumber: '01',
        label: 'योजना',
        headline: 'आपके उपलब्ध समय के अनुसार दिन की योजना बनती है।',
        description:
          'अपने विषय और दैनिक समय चुनें। ZUSTUDY संतुलित और टकराव-मुक्त अध्ययन सत्र बनाता है ताकि सुबह यह न सोचना पड़े कि क्या पढ़ना है।',
        metaLine: 'स्टडी प्लानर · दैनिक और साप्ताहिक टाइमटेबल',
      },
      {
        id: 'focus',
        stepNumber: '02',
        label: 'एकाग्रता',
        headline: 'एक समय में एक ही विषय पर पूरा ध्यान।',
        description:
          'निर्धारित ब्लॉक से सीधे फ़ोकस मोड शुरू करें। 25-मिनट पोमोडोरो या 45-मिनट काउंटडाउन, आपका हर मिनट ईमानदारी से दर्ज होता है।',
        metaLine: 'फ़ोकस मोड · पोमोडोरो, काउंटडाउन और स्टॉपवॉच',
      },
      {
        id: 'practise',
        stepNumber: '03',
        label: 'अभ्यास',
        headline: 'पढ़ाई तुरंत सक्रिय अभ्यास में बदलती है।',
        description:
          'संक्षिप्त नोट्स और ट्रिक्स पढ़ें, अभ्यास प्रश्न हल करें, मिस्टेक नोटबुक में गलतियाँ सुधारें या IQ एरेना में दिमागी गति बढ़ाएँ।',
        metaLine: 'विषय कार्यक्षेत्र · रिवीजन सेंटर · IQ एरेना',
      },
      {
        id: 'progress',
        stepNumber: '04',
        label: 'प्रगति',
        headline: 'निरंतर प्रयास स्पष्ट प्रगति के रूप में दिखता है।',
        description:
          'पूरे किए गए सत्र और हल किए गए टॉपिक्स आपके निरंतरता कैलेंडर और सिलेबस प्रगति को अपडेट करते हैं।',
        metaLine: 'प्रगति कार्यक्षेत्र · निरंतरता और सिलेबस दृश्य',
      },
    ],
    planPreview: {
      windowTitle: 'स्टडी प्लानर · दैनिक शेड्यूल',
      availabilityLabel: 'नियोजित अध्ययन समय',
      availabilityValue: '4 सत्र · कुल 3 घं 15 मि',
      blocks: [
        {
          time: '07:30 – 08:30',
          subject: 'मात्रात्मक अभियोग्यता',
          topic: 'प्रतिशत और अनुपात',
          duration: '60 मि',
          state: 'done',
          stateText: 'पूरा हुआ',
        },
        {
          time: '09:00 – 09:45',
          subject: 'अंग्रेज़ी भाषा',
          topic: 'Reading Comprehension',
          duration: '45 मि',
          state: 'active',
          stateText: 'फ़ोकस में',
        },
        {
          time: '11:00 – 11:45',
          subject: 'तार्किक क्षमता',
          topic: 'न्याय निगमन और बैठक व्यवस्था',
          duration: '45 मि',
          state: 'upcoming',
          stateText: 'निर्धारित',
        },
        {
          time: '16:30 – 17:15',
          subject: 'सामान्य जागरूकता',
          topic: 'आधुनिक इतिहास नोट्स',
          duration: '45 मि',
          state: 'upcoming',
          stateText: 'निर्धारित',
        },
      ],
    },
    focusPreview: {
      windowTitle: 'फ़ोकस मोड · सक्रिय सत्र',
      subjectTag: 'अंग्रेज़ी भाषा',
      topicTag: 'Reading Comprehension · सत्र 2 / 4',
      modeName: 'काउंटडाउन · 45 मिनट ब्लॉक',
      timerDisplay: '28:40',
      sessionNote: 'टाइमर से सत्यापित मिनट सत्र पूरा होने पर सीधे विषय में जुड़ते हैं।',
      controls: {
        pause: 'सत्र रोकें',
        complete: 'सत्र पूरा करें',
      },
    },
    practisePreview: {
      windowTitle: 'विषय अभ्यास · सक्रिय स्मरण',
      subjectTag: 'मात्रात्मक अभियोग्यता · प्रतिशत',
      questionText: 'यदि किसी वस्तु की कीमत 25% बढ़ जाती है, तो खपत में कितने प्रतिशत की कमी करें ताकि खर्च अपरिवर्तित रहे?',
      options: ['15%', '20%', '25%', '30%'],
      correctIdx: 1,
      keyTrickLabel: 'महत्वपूर्ण शॉर्टकट',
      keyTrickBody: 'कमी % = [R / (100 + R)] × 100 = (25 / 125) × 100 = 20%.',
    },
    progressPreview: {
      windowTitle: 'प्रगति · निरंतरता और सिलेबस',
      consistencyLabel: 'साप्ताहिक सत्र लय',
      subjectsHeading: 'विषय टॉपिक प्रगति (उदाहरण दृश्य)',
      subjects: [
        { name: 'मात्रात्मक अभियोग्यता', completedTopics: '20 में से 14 टॉपिक्स', ratio: 70, accent: 'cyan' },
        { name: 'अंग्रेज़ी भाषा', completedTopics: '16 में से 11 टॉपिक्स', ratio: 68, accent: 'violet' },
        { name: 'सामान्य जागरूकता', completedTopics: '18 में से 9 टॉपिक्स', ratio: 50, accent: 'emerald' },
      ],
    },
  },
  sections: {
    planner: {
      kicker: '01 · स्टडी प्लानर और टाइमटेबल',
      title: 'जानें कि आज किस विषय को आपका ध्यान चाहिए।',
      body: 'स्पष्ट सत्र अवधि और व्यावहारिक दैनिक लक्ष्यों के साथ अपने विषयों को दिन भर में व्यवस्थित करें। अपने टाइमटेबल को फ़िल्टर करें और हर विषय में संतुलन बनाए रखें।',
      detail1Title: 'विषय-आधारित समय आवंटन',
      detail1Body: 'बिना किसी समय टकराव के क्वांट, रीज़निंग, अंग्रेज़ी और सामान्य जागरूकता के लिए समर्पित ब्लॉक तय करें।',
      detail2Title: 'पूर्ण और आगामी सत्रों की स्पष्टता',
      detail2Body: 'तुरंत देखें कि कौन-से सत्र पूरे हो चुके हैं, कौन-सा अभी सक्रिय है और शाम के लिए क्या शेष है।',
      uiTitle: 'दैनिक टाइमटेबल',
      uiTargetLabel: 'दैनिक आवंटन',
      uiTargetValue: '4 विषयों में 3 घं 15 मि',
      uiFilterAll: 'सभी सत्र',
      uiFilterCompleted: 'पूर्ण',
      uiFilterUpcoming: 'आगामी',
    },
    subjectWorkspace: {
      kicker: '02 · विषय कार्यक्षेत्र',
      title: 'केवल अध्याय खोलने से आगे बढ़ें।',
      body: 'हर विषय एक व्यवस्थित कार्यक्षेत्र में खुलता है जहाँ अवधारणा नोट्स, समय बचाने वाली ट्रिक्स और अभ्यास प्रश्न एक साथ रहते हैं।',
      uiSubjectName: 'मात्रात्मक अभियोग्यता',
      uiChapterList: ['प्रतिशत', 'अनुपात और समानुपात', 'समय और कार्य'],
      tabLearn: 'सीखें (Learn)',
      tabTricks: 'ट्रिक्स और मुख्य बिंदु',
      tabPractice: 'अभ्यास (Practice)',
      learnTitle: 'अवधारणा · क्रमिक प्रतिशत परिवर्तन',
      learnBody: 'जब किसी मान में क्रमिक रूप से x% और y% का परिवर्तन होता है, तो कुल परिवर्तन केवल (x + y)% नहीं होता।',
      learnFormula: 'कुल परिवर्तन (%) = x + y + (x × y) / 100',
      trickTitle: 'भिन्न-से-प्रतिशत समतुल्यता तालिका',
      trickBody: 'परीक्षा में लंबी गणना से बचने के लिए मुख्य भिन्न मान (1/6 = 16.66%, 1/7 = 14.28%, 1/8 = 12.5%) याद रखें।',
      trickExample: 'उदाहरण: 640 का 12.5% = (1/8) × 640 = 80 (एक ही चरण में)।',
      practiceQuestion: 'एक संख्या को पहले 20% बढ़ाया जाता है और फिर 20% घटाया जाता है। कुल प्रतिशत परिवर्तन क्या है?',
      practiceOptions: ['कोई परिवर्तन नहीं', '4% की कमी', '4% की वृद्धि', '2% की कमी'],
      practiceCorrectIdx: 1,
    },
    focusMode: {
      kicker: '03 · फ़ोकस मोड',
      title: 'अपनी लय पाएँ। उसी में बने रहें।',
      body: 'अपने ध्यान को काम करने की शांत जगह दें। फ़ोकस मोड आपके सक्रिय विषय के साथ एक स्पष्ट टाइमर जोड़ता है ताकि हर सत्र का उद्देश्य साफ़ रहे।',
      modePomodoro: 'पोमोडोरो',
      modeCountdown: 'काउंटडाउन',
      modeStopwatch: 'स्टॉपवॉच',
      activeSubject: 'मात्रात्मक अभियोग्यता',
      activeTopic: 'समय और कार्य · अभ्यास सेट',
      timerReadout: {
        pomodoro: '25:00',
        countdown: '45:00',
        stopwatch: '18:42',
      },
      timerSubtext: {
        pomodoro: '25 मि एकाग्र सत्र + 5 मि विराम',
        countdown: 'पूर्ण 45 मि निर्धारित अध्ययन ब्लॉक',
        stopwatch: 'खुला अध्ययन सत्र (Open stopwatch)',
      },
      logNote: 'टाइमर से दर्ज सत्र नियोजित टाइमटेबल ब्लॉक्स से अलग सहेजे जाते हैं।',
    },
    practiceMomentum: {
      kicker: '04 · अभ्यास, रिवीजन और IQ एरेना',
      title: 'हर प्रयास आपको आगे बढ़ाता है।',
      body: 'मिस्टेक नोटबुक में अपनी कमज़ोरियों को सुधारें, IQ एरेना में अपनी गणना गति तेज़ करें, और 1v1 नॉकआउट लीग के प्रश्नों का रिवीजन करें।',
      mistakeNotebookTitle: 'रिवीजन सेंटर · मिस्टेक नोटबुक',
      mistakeSubject: 'मात्रात्मक अभियोग्यता · साधारण और चक्रवृद्धि ब्याज',
      mistakeQuestion: '₹8,000 पर 5% वार्षिक दर से 2 वर्ष के चक्रवृद्धि और साधारण ब्याज का अंतर ₹20 है।',
      reviseNowBtn: 'अभी दोहराएँ',
      saveQuestionBtn: 'सहेजें',
      savedStateLabel: 'संदर्भ के लिए सहेजा गया',
      revisedStateLabel: 'हल किया गया · रिवीजन सूची से क्लियर',
      iqArenaTitle: 'IQ एरेना · दिमागी अभ्यास',
      iqArenaSubtitle: 'अध्ययन सत्रों के बीच तेज़ मानसिक कसरत',
      iqArenaGames: ['स्पीड मैथ स्प्रिंट', 'पैटर्न फ़ोर्ज', 'ग्रिड रिकॉल', 'वर्ड हंट'],
      leagueTitle: '1v1 नॉकआउट इतिहास और रिवीजन',
      leagueSubtitle: 'मैच में छूटे हुए प्रश्नों का रिवीजन सेंटर में अभ्यास करें',
    },
    visibleProgress: {
      kicker: '05 · प्रगति और निरंतरता',
      title: 'आपकी मेहनत कभी गुम नहीं होनी चाहिए।',
      body: 'अपनी दैनिक अध्ययन लय, विषय-वार सिलेबस पूर्णता और व्यक्तिगत उपलब्धियों को एक शांत और स्पष्ट दृश्य में देखें।',
      calendarHeading: '4-सप्ताह की अध्ययन निरंतरता लय',
      calendarNote: 'प्रत्येक सेल पूरे किए गए दैनिक सत्रों को दर्शाता है (उदाहरण झलक)',
      syllabusHeading: 'विषय सिलेबस पूर्णता',
      milestonesHeading: 'व्यक्तिगत अध्ययन पड़ाव',
      milestones: [
        {
          title: 'पहली 7-दिवसीय अध्ययन लय',
          detail: 'सप्ताह के प्रत्येक दिन कम से कम एक फ़ोकस्ड सत्र पूरा किया',
        },
        {
          title: 'मिस्टेक नोटबुक क्लियर',
          detail: 'रिवीजन सूची के 15 प्रश्नों को दोबारा सही हल किया',
        },
      ],
    },
  },
};

const HINGLISH_COPY: LandingShowcaseCopy = {
  previewCaption: 'Illustrative product preview · Aapke personal records aapke account mein private rehte hain',
  hero: {
    workspaceTitle: 'Aaj Ka Study Workspace',
    workspaceSubtitle: 'Kisi bhi scheduled block par click karke uska focus aur practice flow dekhein',
    scheduleHeading: 'Planned Day',
    focusHeading: 'Focus Session',
    focusRunningLabel: 'In focus',
    focusPausedLabel: 'Paused',
    pauseAction: 'Pause',
    resumeAction: 'Resume',
    practiceHeading: 'Connected Topic Practice',
    checkAnswerHint: 'Check karne ke liye option chunein',
    correctFeedback: 'Verified · Agle question ke liye taiyar',
    tryAnotherFeedback: 'Neeche diya gaya shortcut dekhein',
    progressHeading: 'Weekly Study Rhythm',
    weeklyDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    blocksCompletedLabel: 'Aaj: 1 completed · 1 active · 1 upcoming',
    studyBlocks: [
      {
        id: 'quant',
        subject: 'Quantitative Aptitude',
        timeRange: '07:30 – 08:30',
        duration: '60m',
        statusLabel: 'Completed',
        statusType: 'completed',
        topicTitle: 'Ratio & Proportion',
        focusRemaining: '00:00',
        focusTotal: '60m logged',
        questionPrompt: 'Agar A : B = 3 : 4 aur B : C = 8 : 9 hai, toh A : C kya hoga?',
        options: ['1 : 2', '2 : 3', '3 : 4', '4 : 5'],
        correctIndex: 1,
        shortcutNote: 'Compound ratio: (A/B) × (B/C) = (3/4) × (8/9) = 2/3 → 2 : 3.',
      },
      {
        id: 'english',
        subject: 'English Language',
        timeRange: '09:00 – 09:45',
        duration: '45m',
        statusLabel: 'Active now',
        statusType: 'active',
        topicTitle: 'Subject–Verb Agreement',
        focusRemaining: '24:15',
        focusTotal: '45m block',
        questionPrompt: 'Neither the teacher nor the students ___ present in the hall.',
        options: ['was', 'were', 'is', 'has been'],
        correctIndex: 1,
        shortcutNote: '"Neither…nor" ke sath verb paas wale subject ("students" → were) ke hisaab se aata hai.',
      },
      {
        id: 'gk',
        subject: 'General Awareness',
        timeRange: '11:00 – 11:45',
        duration: '45m',
        statusLabel: 'Upcoming',
        statusType: 'upcoming',
        topicTitle: 'Indian Constitution · Fundamental Rights',
        focusRemaining: '45:00',
        focusTotal: '45m scheduled',
        questionPrompt: 'Indian Constitution ka kaun sa Article Untouchability ko khatam karta hai?',
        options: ['Article 14', 'Article 17', 'Article 19', 'Article 21'],
        correctIndex: 1,
        shortcutNote: 'Article 17 untouchability ko abolish karta hai.',
      },
    ],
  },
  rhythm: {
    eyebrow: 'Kaise kaam karta hai',
    title: 'Thoda sa structure poore din ko badal deta hai.',
    subtitle: 'Jo zaroori hai usse shuru karein. Use apna poora dhyan dein. Aage badhte rahein.',
    stages: [
      {
        id: 'plan',
        stepNumber: '01',
        label: 'Plan',
        headline: 'Aapke real hours ke hisaab se din ka plan banta hai.',
        description:
          'Apne subjects aur daily study window chunein. ZUSTUDY balanced, conflict-free study blocks banata hai taaki subah yeh na sochna pade ki kya kholein.',
        metaLine: 'Study Planner · Daily & weekly timetable',
      },
      {
        id: 'focus',
        stepNumber: '02',
        label: 'Focus',
        headline: 'Ek waqt par ek hi subject par poora dhyan.',
        description:
          'Scheduled block se seedhe Focus Mode launch karein. 25-minute Pomodoro cycles ya 45-minute countdown, aapka study time imaandari se track hota hai.',
        metaLine: 'Focus Mode · Pomodoro, Countdown & Stopwatch',
      },
      {
        id: 'practise',
        stepNumber: '03',
        label: 'Practise',
        headline: 'Learning turant active recall mein badalti hai.',
        description:
          'Concise topic notes aur shortcuts padhein, practice questions solve karein, Mistake Notebook mein galtiyan clear karein ya IQ Arena mein speed badhayein.',
        metaLine: 'Subject Workspace · Revision Centre · IQ Arena',
      },
      {
        id: 'progress',
        stepNumber: '04',
        label: 'Progress',
        headline: 'Roz ki mehnat visible progress ban jati hai.',
        description:
          'Completed study blocks aur solved topics aapka consistency calendar aur subject syllabus bars update karte hain.',
        metaLine: 'Progress Workspace · Consistency & syllabus view',
      },
    ],
    planPreview: {
      windowTitle: 'Study Planner · Daily Schedule',
      availabilityLabel: 'Planned study window',
      availabilityValue: '4 blocks · 3h 15m total',
      blocks: [
        {
          time: '07:30 – 08:30',
          subject: 'Quantitative Aptitude',
          topic: 'Percentages & Ratio',
          duration: '60m',
          state: 'done',
          stateText: 'Completed',
        },
        {
          time: '09:00 – 09:45',
          subject: 'English Language',
          topic: 'Reading Comprehension',
          duration: '45m',
          state: 'active',
          stateText: 'In Focus',
        },
        {
          time: '11:00 – 11:45',
          subject: 'Logical Reasoning',
          topic: 'Syllogism & Seating',
          duration: '45m',
          state: 'upcoming',
          stateText: 'Scheduled',
        },
        {
          time: '16:30 – 17:15',
          subject: 'General Awareness',
          topic: 'Modern History Notes',
          duration: '45m',
          state: 'upcoming',
          stateText: 'Scheduled',
        },
      ],
    },
    focusPreview: {
      windowTitle: 'Focus Mode · Active Session',
      subjectTag: 'English Language',
      topicTag: 'Reading Comprehension · Block 2 of 4',
      modeName: 'Countdown · 45 min block',
      timerDisplay: '28:40',
      sessionNote: 'Timer-verified minutes session poora hone par seedhe English Language mein judte hain.',
      controls: {
        pause: 'Pause Session',
        complete: 'Complete Block',
      },
    },
    practisePreview: {
      windowTitle: 'Subject Practice · Active Recall',
      subjectTag: 'Quantitative Aptitude · Percentages',
      questionText: 'Agar kisi item ka price 25% badhta hai, toh consumption kitne percent kam karein taaki expenditure same rahe?',
      options: ['15%', '20%', '25%', '30%'],
      correctIdx: 1,
      keyTrickLabel: 'Important Shortcut',
      keyTrickBody: 'Reduction % = [R / (100 + R)] × 100 = (25 / 125) × 100 = 20%.',
    },
    progressPreview: {
      windowTitle: 'Progress · Consistency & Syllabus',
      consistencyLabel: 'Weekly Session Rhythm',
      subjectsHeading: 'Subject Topic Coverage (Illustrative)',
      subjects: [
        { name: 'Quantitative Aptitude', completedTopics: '14 of 20 topics', ratio: 70, accent: 'cyan' },
        { name: 'English Language', completedTopics: '11 of 16 topics', ratio: 68, accent: 'violet' },
        { name: 'General Awareness', completedTopics: '9 of 18 topics', ratio: 50, accent: 'emerald' },
      ],
    },
  },
  sections: {
    planner: {
      kicker: '01 · Study Planner & Timetable',
      title: 'Janein aaj kis subject ko aapka dhyan chahiye.',
      body: 'Clear session durations aur realistic daily targets ke sath apne subjects ko poore din mein arrange karein. Apna timetable filter karein aur har subject ko balanced waqt dein.',
      detail1Title: 'Subject-aware scheduling',
      detail1Body: 'Bina kisi overlap ke Quant, Reasoning, English aur General Awareness ke liye dedicated blocks set karein.',
      detail2Title: 'Completed vs. upcoming clarity',
      detail2Body: 'Saaf dekhein kaun se blocks poore ho gaye, kaun sa session abhi active hai aur shaam ke liye kya baki hai.',
      uiTitle: 'Daily Timetable',
      uiTargetLabel: 'Daily allocation',
      uiTargetValue: '4 subjects mein 3h 15m',
      uiFilterAll: 'All Sessions',
      uiFilterCompleted: 'Completed',
      uiFilterUpcoming: 'Upcoming',
    },
    subjectWorkspace: {
      kicker: '02 · Subject Workspace',
      title: 'Sirf chapter kholne se aage badhein.',
      body: 'Har subject ek structured workspace mein khulta hai jahan concept notes, time-saving tricks aur topic practice ek sath rehte hain, taaki aap jo padhein use turant test kar sakein.',
      uiSubjectName: 'Quantitative Aptitude',
      uiChapterList: ['Percentages', 'Ratio & Proportion', 'Time & Work'],
      tabLearn: 'Learn',
      tabTricks: 'Tricks & Important Points',
      tabPractice: 'Practice',
      learnTitle: 'Concept · Successive Percentage Change',
      learnBody: 'Jab koi value lagatar x% aur y% se badalti hai, toh net change sirf (x + y)% nahi hota kyunki doosra change naye base par lagta hai.',
      learnFormula: 'Net Change (%) = x + y + (x × y) / 100',
      trickTitle: 'Fraction-to-Percentage Equivalence Table',
      trickBody: 'Exam mein lambi calculation bachane ke liye core fraction values (1/6 = 16.66%, 1/7 = 14.28%, 1/8 = 12.5%) yaad rakhein.',
      trickExample: 'Example: 640 ka 12.5% = (1/8) × 640 = 80 (ek step mein).',
      practiceQuestion: 'Ek number ko pehle 20% badhaya gaya aur fir 20% ghataya gaya. Net percentage change kya hai?',
      practiceOptions: ['No change', '4% decrease', '4% increase', '2% decrease'],
      practiceCorrectIdx: 1,
    },
    focusMode: {
      kicker: '03 · Focus Mode',
      title: 'Apna flow payein. Usi mein bane rahein.',
      body: 'Apne dhyan ko kaam karne ki shant jagah dein. Focus Mode aapke active subject ke sath ek clean central timer jodta hai taaki har session ka purpose saaf rahe.',
      modePomodoro: 'Pomodoro',
      modeCountdown: 'Countdown',
      modeStopwatch: 'Stopwatch',
      activeSubject: 'Quantitative Aptitude',
      activeTopic: 'Time & Work · Practice Set',
      timerReadout: {
        pomodoro: '25:00',
        countdown: '45:00',
        stopwatch: '18:42',
      },
      timerSubtext: {
        pomodoro: 'Focused 25m sprint + 5m rest cycle',
        countdown: 'Full 45m scheduled study block',
        stopwatch: 'Open-ended deep study session',
      },
      logNote: 'Timer-recorded sessions planned schedule blocks se alag store hote hain.',
    },
    practiceMomentum: {
      kicker: '04 · Practice, Revision & IQ Arena',
      title: 'Har attempt aapko aage badhata hai.',
      body: 'Mistake Notebook mein apne weak areas mazboot karein, IQ Arena mein apni mental speed badhayein, ya 1v1 Knockout League ke questions revise karein.',
      mistakeNotebookTitle: 'Revision Centre · Mistake Notebook',
      mistakeSubject: 'Quantitative Aptitude · Simple & Compound Interest',
      mistakeQuestion: '₹8,000 par 5% per annum se 2 saal ke CI aur SI ka antar ₹20 hota hai.',
      reviseNowBtn: 'Revise Now',
      saveQuestionBtn: 'Save',
      savedStateLabel: 'Saved to reference',
      revisedStateLabel: 'Solved · Cleared from due queue',
      iqArenaTitle: 'IQ Arena · Brain Training',
      iqArenaSubtitle: 'Study blocks ke beech fast cognitive drills',
      iqArenaGames: ['Speed Math Sprint', 'Pattern Forge', 'Grid Recall', 'Word Hunt'],
      leagueTitle: '1v1 Knockout History & Review',
      leagueSubtitle: 'Match mein galat hue questions seedhe Revision Centre mein revise karein',
    },
    visibleProgress: {
      kicker: '05 · Progress & Consistency',
      title: 'Aapki mehnat kabhi gayab nahi honi chahiye.',
      body: 'Apni daily study rhythm, subject-wise syllabus completion aur personal study milestones ko ek shant interface mein track karein.',
      calendarHeading: '4-Week Study Consistency Rhythm',
      calendarNote: 'Har cell completed daily study sessions dikhata hai (illustrative preview)',
      syllabusHeading: 'Subject Syllabus Completion',
      milestonesHeading: 'Personal Study Milestones',
      milestones: [
        {
          title: 'First 7-Day Study Rhythm',
          detail: 'Hafte ke har din kam se kam ek focused session poora kiya',
        },
        {
          title: 'Mistake Notebook Cleared',
          detail: 'Revision queue ke 15 questions dobara sahi solve kiye',
        },
      ],
    },
  },
};

export function getLandingShowcaseCopy(language: Language): LandingShowcaseCopy {
  if (language === 'hi') return HI_COPY;
  if (language === 'hinglish') return HINGLISH_COPY;
  return EN_COPY;
}
