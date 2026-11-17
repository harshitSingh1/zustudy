import type { enPractice } from '@/i18n/locales/en/practice';

export const hiPractice: Record<keyof typeof enPractice, string> = {
  // Hero & Landing
  'practice.arena.title': 'अभ्यास अखाड़ा (Practice Arena)',
  'practice.arena.subtitle':
    'टॉपिक-वार प्रश्नों, समयबद्ध क्विज़ और विस्तृत समाधानों के साथ अपनी प्रतियोगी परीक्षा की तैयारी को मज़बूत करें।',
  'practice.arena.startPracticing': 'अभ्यास शुरू करें',
  'practice.arena.configureSession': 'सेशन कॉन्फ़िगर करें',
  'practice.arena.historyButton': 'अभ्यास इतिहास',
  'practice.arena.openAdminBank': 'प्रश्न बैंक प्रबंधित करें',
  'practice.arena.loadStarterQuestions': '24 प्रारंभिक अभ्यास प्रश्न लोड करें',
  'practice.arena.starterLoadedToast':
    'अभ्यास अखाड़े में {count} प्रकाशित प्रारंभिक प्रश्न लोड किए गए।',

  // Hero Stats
  'practice.stats.availableQuestions': 'प्रकाशित प्रश्न',
  'practice.stats.availableSubjects': 'सक्रिय विषय',
  'practice.stats.availableExams': 'प्रतियोगी परीक्षाएँ',
  'practice.stats.questionsAttempted': 'हल किए गए प्रश्न',
  'practice.stats.overallAccuracy': 'कुल सटीकता (Accuracy)',
  'practice.stats.completedQuizzes': 'पूर्ण किए गए क्विज़',
  'practice.stats.noAttemptsYet': 'अभी कोई प्रयास नहीं',

  // Active Attempt Banner
  'practice.activeBanner.title': 'चल रहा अभ्यास सेशन मिला',
  'practice.activeBanner.subtitle':
    '{title} · {answered}/{total} उत्तरित · स्थिति: {status}',
  'practice.activeBanner.resume': 'सेशन जारी रखें',
  'practice.activeBanner.abandon': 'छोड़ें',

  // Practice Modes
  'practice.modes.sectionTitle': 'अभ्यास मोड चुनें',
  'practice.modes.sectionSubtitle':
    'त्वरित अभ्यास से शुरू करें, किसी विशेष टॉपिक का अभ्यास करें या टाइमर के साथ परीक्षा का अनुभव लें।',
  'practice.mode.quick_practice.title': 'त्वरित अभ्यास (Quick Practice)',
  'practice.mode.quick_practice.desc':
    'तुरंत उत्तर फ़ीडबैक और चरण-दर-चरण व्याख्या के साथ छोटा बिना समय-सीमा का सेशन।',
  'practice.mode.quick_practice.cta': 'त्वरित अभ्यास शुरू करें',
  'practice.mode.topic_practice.title': 'टॉपिक-वार अभ्यास',
  'practice.mode.topic_practice.desc':
    'एक विषय चुनें, उसके टॉपिक्स और सब-टॉपिक्स देखें और एक-एक अवधारणा में महारत हासिल करें।',
  'practice.mode.topic_practice.cta': 'टॉपिक्स देखें',
  'practice.mode.exam_practice.title': 'परीक्षा-वार अभ्यास',
  'practice.mode.exam_practice.desc':
    'लक्षित प्रतियोगी परीक्षा (SSC, Banking, Railway, Defence, Civil Services) के अनुसार अभ्यास करें।',
  'practice.mode.exam_practice.cta': 'परीक्षा चुनें',
  'practice.mode.timed_quiz.title': 'समयबद्ध क्विज़ (Timed Quiz)',
  'practice.mode.timed_quiz.desc':
    'सटीक काउंटडाउन टाइमर के तहत प्रश्नों के उत्तर दें और सबमिट करने के बाद विस्तृत विश्लेषण देखें।',
  'practice.mode.timed_quiz.cta': 'टाइम्ड क्विज़ शुरू करें',
  'practice.mode.mixed_practice.title': 'मिश्रित अभ्यास (Mixed Practice)',
  'practice.mode.mixed_practice.desc':
    'एक से अधिक विषयों और संतुलित कठिनाई स्तरों को मिलाकर विविध प्रश्न सेट हल करें।',
  'practice.mode.mixed_practice.cta': 'मिश्रित सेट बनाएँ',
  'practice.mode.weak_area_practice.title': 'कमज़ोर क्षेत्र सुधार (Weak-Area)',
  'practice.mode.weak_area_practice.desc':
    'उन विषयों और टॉपिक्स के प्रश्न जहाँ आपके पिछले प्रयासों में सटीकता कम रही है।',
  'practice.mode.weak_area_practice.cta': 'कमज़ोर टॉपिक्स का अभ्यास करें',
  'practice.mode.retry_incorrect.title': 'गलत प्रश्नों का पुनः प्रयास',
  'practice.mode.retry_incorrect.desc':
    'पिछले सेशन में गलत हुए प्रश्नों को फिर से हल करें।',

  // Discovery
  'practice.discovery.examsTitle': 'प्रतियोगी परीक्षा डिस्कवरी',
  'practice.discovery.examsSubtitle':
    'केवल वे परीक्षा श्रेणियाँ दिखाई गई हैं जिनमें प्रकाशित अभ्यास प्रश्न उपलब्ध हैं।',
  'practice.discovery.allCategories': 'सभी श्रेणियाँ',
  'practice.discovery.category.ssc': 'SSC',
  'practice.discovery.category.banking': 'बैंकिंग (Banking)',
  'practice.discovery.category.railway': 'रेलवे (Railway)',
  'practice.discovery.category.state_govt': 'राज्य सरकार (State Govt)',
  'practice.discovery.category.police': 'पुलिस (Police)',
  'practice.discovery.category.defence': 'रक्षा (Defence)',
  'practice.discovery.category.teaching': 'शिक्षण (Teaching)',
  'practice.discovery.category.civil_services': 'सिविल सेवा (Civil Services)',
  'practice.discovery.category.other': 'अन्य प्रतियोगी परीक्षाएँ',
  'practice.discovery.practiceExam': 'परीक्षा अभ्यास करें',
  'practice.discovery.subjectsTitle': 'विषय और टॉपिक डिस्कवरी',
  'practice.discovery.subjectsSubtitle':
    'विषय चुनें, कठिनाई वितरण देखें और विशिष्ट पाठ्यक्रम टॉपिक्स का अभ्यास करें।',
  'practice.discovery.searchPlaceholder': 'विषय या टॉपिक खोजें...',
  'practice.discovery.questionsCount': '{count} प्रश्न',
  'practice.discovery.topicsCount': '{count} टॉपिक्स',
  'practice.discovery.attemptedLabel': 'प्रयास: {count}',
  'practice.discovery.accuracyLabel': 'सटीकता: {pct}%',
  'practice.discovery.exploreTopics': 'टॉपिक्स देखें',
  'practice.discovery.startSubjectPractice': 'विषय अभ्यास करें',
  'practice.discovery.noPublishedTitle': 'अभी कोई प्रकाशित अभ्यास प्रश्न उपलब्ध नहीं है',
  'practice.discovery.noPublishedDesc':
    'प्रश्न बैंक में वर्तमान में कोई प्रकाशित प्रश्न नहीं हैं। अभ्यास शुरू करने के लिए 24 प्रारंभिक प्रश्न लोड करें या एडमिन स्टूडियो में प्रश्न प्रकाशित करें।',
  'practice.discovery.emptySubjectDesc':
    'इस विषय या टॉपिक के लिए अभी अभ्यास सामग्री उपलब्ध नहीं है। कृपया नीचे उपलब्ध अन्य विषय चुनें।',
  'practice.discovery.backToArena': 'अभ्यास अखाड़े पर वापस जाएँ',
  'practice.discovery.backToSubject': 'विषय पर वापस जाएँ',
  'practice.discovery.openWorkspace': 'विषय वर्कस्पेस खोलें',
  'practice.discovery.subtopicsLabel': 'सब-टॉपिक्स',
  'practice.discovery.practiceTopicCta': 'टॉपिक अभ्यास करें',

  // Setup Dialog / Page
  'practice.setup.title': 'अभ्यास सेशन कॉन्फ़िगर करें',
  'practice.setup.subtitle':
    'फ़िल्टर, प्रश्नों की संख्या, टाइमर मोड और फ़ीडबैक विकल्प चुनें।',
  'practice.setup.sessionTitleLabel': 'सेशन शीर्षक',
  'practice.setup.examLabel': 'प्रतियोगी परीक्षा फ़िल्टर',
  'practice.setup.allExams': 'सभी प्रतियोगी परीक्षाएँ',
  'practice.setup.subjectsLabel': 'विषय',
  'practice.setup.allSubjects': 'सभी उपलब्ध विषय',
  'practice.setup.topicLabel': 'टॉपिक',
  'practice.setup.allTopics': 'विषय के सभी टॉपिक्स',
  'practice.setup.subtopicLabel': 'सब-टॉपिक',
  'practice.setup.allSubtopics': 'सभी सब-टॉपिक्स',
  'practice.setup.difficultyLabel': 'कठिनाई स्तर',
  'practice.setup.difficulty.mixed': 'मिश्रित (संतुलित)',
  'practice.setup.difficulty.easy': 'आसान (Easy)',
  'practice.setup.difficulty.medium': 'मध्यम (Medium)',
  'practice.setup.difficulty.hard': 'कठिन (Hard)',
  'practice.setup.questionTypesLabel': 'प्रश्न प्रकार (सभी के लिए खाली छोड़ें)',
  'practice.setup.languageLabel': 'प्रश्न सामग्री की भाषा',
  'practice.setup.language.all': 'सभी भाषाएँ (अंग्रेज़ी और हिंदी)',
  'practice.setup.language.en': 'केवल अंग्रेज़ी',
  'practice.setup.language.hi': 'केवल हिंदी',
  'practice.setup.questionCountLabel': 'प्रश्नों की संख्या',
  'practice.setup.customCountPlaceholder': 'कस्टम संख्या',
  'practice.setup.timingModeLabel': 'टाइमिंग मोड',
  'practice.setup.timing.untimed': 'बिना समय-सीमा का अभ्यास',
  'practice.setup.timing.timed': 'समयबद्ध काउंटडाउन क्विज़',
  'practice.setup.durationMinutesLabel': 'क्विज़ अवधि (मिनट)',
  'practice.setup.pausePolicyLabel': 'पॉज़ नियम (Pause Policy)',
  'practice.setup.pause.allowed': 'पॉज़ करने की अनुमति दें',
  'practice.setup.pause.disabled': 'सख्त परीक्षा मोड (पॉज़ नहीं)',
  'practice.setup.feedbackModeLabel': 'उत्तर फ़ीडबैक मोड',
  'practice.setup.feedback.immediate': 'तुरंत फ़ीडबैक (प्रत्येक प्रश्न के बाद)',
  'practice.setup.feedback.review_at_end': 'अंत में समीक्षा (सबमिट करने के बाद)',
  'practice.setup.shuffleQuestions': 'प्रश्नों का क्रम शफ़ल करें',
  'practice.setup.shuffleOptions': 'विकल्पों का क्रम शफ़ल करें',
  'practice.setup.excludeAttempted': 'पहले हल किए गए प्रश्नों को बाहर रखें',
  'practice.setup.eligiblePoolBadge': '{count} योग्य प्रकाशित प्रश्न उपलब्ध हैं',
  'practice.setup.zeroEligibleWarning':
    'वर्तमान फ़िल्टर संयोजन से कोई प्रकाशित प्रश्न मेल नहीं खाता। शुरू करने के लिए फ़िल्टर बदलें।',
  'practice.setup.fewerQuestionsNote':
    'आपने {requested} प्रश्न चुने हैं, लेकिन आपके फ़िल्टर में {available} उपलब्ध हैं। सेशन में सभी {available} उपलब्ध प्रश्न शामिल होंगे।',
  'practice.setup.scoringRulesTitle': 'अंकन और समय नियम',
  'practice.setup.scoringRulesDesc':
    'प्रत्येक प्रश्न के निर्धारित सकारात्मक और नकारात्मक अंक लागू होते हैं। अनुत्तरित प्रश्नों के लिए 0 अंक हैं। मल्टीपल-सेलेक्ट प्रश्नों में पूर्ण अंक के लिए सभी सही विकल्प चुनना आवश्यक है।',
  'practice.setup.startSessionBtn': 'अभ्यास सेशन शुरू करें ({count} प्रश्न)',

  // Active Quiz Session
  'practice.session.questionCounter': 'प्रश्न {current} / {total}',
  'practice.session.marksBadge': '+{marks} अंक',
  'practice.session.negativeMarksBadge': '-{neg} नकारात्मक',
  'practice.session.noNegativeBadge': 'कोई नकारात्मक अंकन नहीं',
  'practice.session.untimedBadge': 'बिना समय-सीमा का अभ्यास',
  'practice.session.timeRemaining': 'शेष समय',
  'practice.session.elapsedTime': 'बीता समय',
  'practice.session.pausedBanner':
    'सेशन पॉज़ है। प्रश्नों को देखने और हल करने के लिए टाइमर फिर से शुरू करें।',
  'practice.session.otherTabBanner':
    'यह क्विज़ वर्तमान में किसी अन्य ब्राउज़र टैब में सक्रिय है। यहाँ उत्तर देने के लिए नियंत्रण लें।',
  'practice.session.takeOverBtn': 'इस टैब में नियंत्रण लें',
  'practice.session.saveAndNext': 'सहेजें और अगला',
  'practice.session.previousQuestion': 'पिछला',
  'practice.session.nextQuestion': 'अगला',
  'practice.session.clearResponse': 'उत्तर हटाएँ',
  'practice.session.markForReview': 'समीक्षा के लिए चिह्नित करें',
  'practice.session.unmarkReview': 'समीक्षा हेतु चिह्नित',
  'practice.session.checkAnswerBtn': 'उत्तर जाँचें',
  'practice.session.showHintBtn': 'संकेत (Hint) देखें',
  'practice.session.hintTitle': 'अवधारणा संकेत',
  'practice.session.submitQuizBtn': 'क्विज़ सबमिट करें',
  'practice.session.pauseBtn': 'रोकें (Pause)',
  'practice.session.resumeBtn': 'जारी रखें (Resume)',
  'practice.session.exitAndSaveBtn': 'सहेजें और बाहर निकलें',
  'practice.session.navigatorTitle': 'प्रश्न पैलेट',
  'practice.session.palette.not_visited': 'नहीं देखा गया',
  'practice.session.palette.visited_unanswered': 'देखा गया (अनुत्तरित)',
  'practice.session.palette.answered': 'उत्तरित',
  'practice.session.palette.marked_for_review': 'समीक्षा हेतु चिह्नित',
  'practice.session.palette.answered_marked_for_review': 'उत्तरित और चिह्नित',
  'practice.session.multipleSelectHint':
    'सभी सही विकल्प चुनें। पूर्ण अंकों के लिए सभी सही विकल्प चुनना आवश्यक है।',
  'practice.session.numericalPlaceholder': 'संख्यात्मक मान दर्ज करें (जैसे 42 या 3.14)',
  'practice.session.fillBlankPlaceholder': 'अपना उत्तर यहाँ लिखें...',
  'practice.session.shortAnswerPlaceholder': 'अपना संक्षिप्त उत्तर यहाँ लिखें...',
  'practice.session.shortAnswerNotice':
    'इस संक्षिप्त उत्तर प्रश्न के लिए सबमिट करने के बाद उत्तर कुंजी के आधार पर मैनुअल समीक्षा आवश्यक है।',
  'practice.session.submitConfirmTitle': 'अभ्यास सेशन सबमिट करें?',
  'practice.session.submitConfirmDesc':
    'आपने {total} में से {answered} प्रश्नों के उत्तर दिए हैं ({unanswered} अनुत्तरित, {review} समीक्षा हेतु चिह्नित)। सबमिट करने के बाद उत्तर लॉक हो जाएँगे।',
  'practice.session.confirmSubmitNow': 'पुष्टि करें और सबमिट करें',
  'practice.session.keepPracticing': 'प्रश्नों पर वापस लौटें',
  'practice.session.timeExpiredToast':
    'समय समाप्त! आपके सहेजे गए उत्तर स्वतः सबमिट कर दिए गए हैं।',

  // Immediate Feedback Card
  'practice.feedback.correctTitle': 'सही उत्तर!',
  'practice.feedback.incorrectTitle': 'गलत उत्तर',
  'practice.feedback.unansweredTitle': 'अनुत्तरित',
  'practice.feedback.manualReviewTitle': 'मैनुअल समीक्षा हेतु सहेजा गया',
  'practice.feedback.yourAnswer': 'आपका उत्तर',
  'practice.feedback.correctAnswer': 'सही उत्तर / मानक गाइड',
  'practice.feedback.explanation': 'व्याख्या',
  'practice.feedback.solutionSteps': 'चरण-दर-चरण समाधान',

  // Results Page
  'practice.results.title': 'अभ्यास परिणाम और प्रदर्शन विश्लेषण',
  'practice.results.provisionalBadge': 'अनंतिम स्कोर (मैनुअल समीक्षा लंबित)',
  'practice.results.expiredBadge': 'समय समाप्ति पर स्वतः सबमिट',
  'practice.results.completedBadge': 'पूर्ण',
  'practice.results.netScore': 'कुल स्कोर (Net Score)',
  'practice.results.accuracy': 'सटीकता (Accuracy)',
  'practice.results.scorePercentage': 'अंक प्रतिशत',
  'practice.results.attempted': 'प्रयास किए गए',
  'practice.results.correct': 'सही उत्तर',
  'practice.results.incorrect': 'गलत उत्तर',
  'practice.results.unanswered': 'अनुत्तरित',
  'practice.results.pendingManual': 'मैनुअल समीक्षा लंबित',
  'practice.results.marksEarned': 'अर्जित सकारात्मक अंक',
  'practice.results.negativeDeducted': 'कटे नकारात्मक अंक',
  'practice.results.timeTaken': 'कुल लगा समय',
  'practice.results.avgTimePerQuestion': 'औसत समय / प्रश्न',
  'practice.results.breakdownTitle': 'विस्तृत प्रदर्शन विश्लेषण',
  'practice.results.bySubjectTab': 'विषय के अनुसार',
  'practice.results.byTopicTab': 'टॉपिक के अनुसार',
  'practice.results.byDifficultyTab': 'कठिनाई के अनुसार',
  'practice.results.byTypeTab': 'प्रश्न प्रकार के अनुसार',
  'practice.results.questionReviewTitle': 'प्रश्न-वार समीक्षा और समाधान',
  'practice.results.filterAll': 'सभी ({count})',
  'practice.results.filterCorrect': 'सही ({count})',
  'practice.results.filterIncorrect': 'गलत ({count})',
  'practice.results.filterUnanswered': 'अनुत्तरित ({count})',
  'practice.results.practiceAgain': 'फिर से अभ्यास करें',
  'practice.results.retryIncorrect': 'गलत प्रश्नों का पुनः प्रयास ({count})',
  'practice.results.practiceTopic': 'इस टॉपिक का अभ्यास करें',
  'practice.results.backToArena': 'अभ्यास अखाड़ा',
  'practice.results.viewHistory': 'अभ्यास इतिहास',

  // Practice History
  'practice.history.title': 'अभ्यास इतिहास और पिछले प्रयास',
  'practice.history.subtitle':
    'पूर्ण किए गए क्विज़ रिपोर्ट देखें, अपनी सटीकता ट्रैक करें या अधूरे सेशन फिर से शुरू करें।',
  'practice.history.searchPlaceholder': 'क्विज़ शीर्षक, विषय, टॉपिक या परीक्षा खोजें...',
  'practice.history.statusAll': 'सभी स्थितियाँ',
  'practice.history.statusCompleted': 'पूर्ण',
  'practice.history.statusExpired': 'समय समाप्त',
  'practice.history.statusInProgress': 'चल रहा / पॉज़',
  'practice.history.statusAbandoned': 'छोड़ा गया',
  'practice.history.emptyTitle': 'अभी तक कोई अभ्यास प्रयास दर्ज नहीं है',
  'practice.history.emptyDesc':
    'अपना प्रदर्शन इतिहास बनाने के लिए अभ्यास अखाड़े में त्वरित अभ्यास या समयबद्ध क्विज़ पूरा करें।',
  'practice.history.viewReport': 'परिणाम देखें',
  'practice.history.resumeAttempt': 'जारी रखें',
  'practice.history.abandonAttempt': 'छोड़ें',

  // Dashboard, Workspace & Progress Integrations
  'practice.dashboard.cardTitle': 'अभ्यास अखाड़ा सारांश',
  'practice.dashboard.cardSubtitle':
    'हाल की क्विज़ सटीकता और आज हल किए गए प्रश्न (फ़ोकस अध्ययन समय से अलग)।',
  'practice.dashboard.attemptedToday': 'आज हल किए गए प्रश्न',
  'practice.dashboard.recentAccuracy': 'कुल सटीकता',
  'practice.dashboard.availableQuestions': 'प्रकाशित प्रश्न बैंक',
  'practice.dashboard.recentQuizLabel': 'नवीनतम क्विज़',
  'practice.dashboard.noRecentQuiz': 'अभी कोई पूर्ण क्विज़ नहीं',
  'practice.dashboard.openArenaCta': 'अभ्यास अखाड़ा खोलें',
  'practice.workspace.sectionTitle': 'विषय अभ्यास और टॉपिक ड्रिल',
  'practice.workspace.sectionSubtitle':
    'फ़ोकस अध्ययन टाइमर में मिलाए बिना इस विषय के प्रकाशित प्रश्नों का अभ्यास करें।',
  'practice.progress.sectionTitle': 'अभ्यास अखाड़ा और क्विज़ प्रदर्शन',
  'practice.progress.sectionSubtitle':
    'हल किए गए प्रश्न, क्विज़ सटीकता और स्कोर रुझान (फ़ोकस अध्ययन घंटों से पूर्णतः अलग)।',
  'routeMeta.practiceSetup.description': 'अपने अभ्यास सेशन के फ़िल्टर और समय विकल्प चुनें।',
  'routeMeta.practiceSession.description': 'सक्रिय अभ्यास क्विज़ सेशन।',
  'routeMeta.practiceResults.description': 'विस्तृत क्विज़ स्कोर और प्रश्न समीक्षा।',
  'routeMeta.practiceHistory.description': 'पिछले क्विज़ प्रयास और प्रदर्शन इतिहास।',
};
