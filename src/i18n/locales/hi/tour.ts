import type { enTour } from '@/i18n/locales/en/tour';

export const hiTour: Record<keyof typeof enTour, string> = {
  // Legacy 12-step Platform Overview Tour steps
  'tour.step.welcome.title': 'ZUSTUDY में आपका स्वागत है!',
  'tour.step.welcome.description':
    'आपका व्यक्तिगत अध्ययन केंद्र। आइए 2 मिनट का संक्षिप्त टूर लें और देखें कि कैसे आप अपनी दिनचर्या व्यवस्थित कर सकते हैं और परीक्षा लक्ष्य हासिल कर सकते हैं।',
  'tour.step.welcome.action': 'टूर शुरू करें',

  'tour.step.profile.title': 'आपकी अध्ययन प्रोफ़ाइल',
  'tour.step.profile.description':
    'अपनी लक्षित परीक्षा, दैनिक अध्ययन घंटे और चुने हुए विषय देखें। ZUSTUDY में सब कुछ आपकी योजना के अनुसार ढलता है।',
  'tour.step.profile.action': 'आगे: टाइमटेबल',

  'tour.step.timetable.title': 'साप्ताहिक टाइमटेबल',
  'tour.step.timetable.description':
    'लचीले स्लॉट के साथ अपने अध्ययन सप्ताह की योजना बनाएँ। सत्र पूरा चिह्नित करें और विश्राम का समय सुरक्षित रखें।',
  'tour.step.timetable.action': 'आगे: दैनिक प्लानर',

  'tour.step.planner.title': 'दैनिक प्लानर',
  'tour.step.planner.description':
    'आज के सबसे महत्वपूर्ण कार्यों पर ध्यान दें। निर्धारित अध्ययन ब्लॉक पूरे करें और रीयल-टाइम में अपना दैनिक पालन देखें।',
  'tour.step.planner.action': 'आगे: फ़ोकस टाइमर',

  'tour.step.focus.title': 'फ़ोकस टाइमर और पोमोडोरो',
  'tour.step.focus.description':
    'पोमोडोरो चक्र और शांत ध्वनियों के साथ ध्यान भटकने से बचें। प्रत्येक सत्यापित मिनट आपके दैनिक कुल में जुड़ता है।',
  'tour.step.focus.action': 'आगे: अभ्यास क्विज़',

  'tour.step.practice.title': 'अभ्यास और क्विज़',
  'tour.step.practice.description':
    'विषय, कठिनाई या परीक्षा सिमुलेशन के आधार पर खुद का परीक्षण करें। त्वरित व्याख्या और बुकमार्किंग आपकी तैयारी को मजबूत बनाती है।',
  'tour.step.practice.action': 'आगे: दोहराई नोटबुक',

  'tour.step.revision.title': 'गलती नोटबुक और अंतराल दोहराई',
  'tour.step.revision.description':
    'वही गलती दोबारा कभी न दोहराएँ। स्पेस्ड रिपीटिशन कमजोर प्रश्नों को ठीक उसी समय सामने लाता है जब आपको उन्हें दोहराना चाहिए।',
  'tour.step.revision.action': 'आगे: प्रगति विश्लेषण',

  'tour.step.progress.title': 'प्रगति और विश्लेषण',
  'tour.step.progress.description':
    'सच्चे चार्ट जो वास्तव में पढ़े गए मिनट, पाठ्यक्रम की पूर्णता और क्विज़ सटीकता दर्शाते हैं। कोई काल्पनिक अनुमान नहीं।',
  'tour.step.progress.action': 'आगे: निरंतरता और लक्ष्य',

  'tour.step.goals.title': 'लक्ष्य और निरंतरता स्ट्रीक',
  'tour.step.goals.description':
    'यथार्थवादी दैनिक लक्ष्य निर्धारित करें और सक्रिय स्ट्रीक बनाए रखें। यदि पढ़ाई छूट जाए, तो कमबैक मोड बिना तनाव के गति वापस पाने में मदद करता है।',
  'tour.step.goals.action': 'आगे: गेमिफ़िकेशन',

  'tour.step.gamification.title': 'XP, रैंक और कॉस्मेटिक्स',
  'tour.step.gamification.description':
    'वास्तविक अध्ययन सत्रों और क्विज़ अभ्यास से सत्यापित XP अर्जित करें। अध्ययन परिवेश, अवतार और उपलब्धि बैज अनलॉक करें।',
  'tour.step.gamification.action': 'आगे: सूचना केंद्र',

  'tour.step.notifications.title': 'सूचना केंद्र और रिमाइंडर',
  'tour.step.notifications.description':
    'आगामी अध्ययन सत्रों, दोहराई समीक्षाओं और दैनिक डाइजेस्ट के समय पर अलर्ट। शांत घंटों (Quiet Hours) के साथ पूर्ण नियंत्रण।',
  'tour.step.notifications.action': 'आगे: सेटिंग्स',

  'tour.step.settings.title': 'सेटिंग्स और वैयक्तिकरण',
  'tour.step.settings.description':
    'अंग्रेजी, हिंदी और हिंग्लिश के बीच बदलें, डार्क मोड चालू करें, शांत घंटे अनुकूलित करें या कभी भी यह टूर दोबारा शुरू करें।',
  'tour.step.settings.action': 'टूर समाप्त करें',

  // Tour UI controls
  'tour.banner.title': 'ZUSTUDY में नए हैं?',
  'tour.banner.description':
    'सभी प्रमुख अध्ययन सुविधाओं और उपकरणों को जानने के लिए एक मार्गदर्शित इंटरैक्टिव टूर लें।',
  'tour.banner.start': 'गाइडेड टूर लें',
  'tour.banner.dismiss': 'बाद में',
  'tour.controls.skip': 'टूर छोड़ें',
  'tour.controls.previous': 'पीछे',
  'tour.controls.next': 'आगे',
  'tour.controls.finish': 'समझ गया!',
  'tour.controls.restart': 'टूर दोबारा शुरू करें',
  'tour.progress': 'चरण {current} / {total}',
  'tour.completed.title': 'टूर पूरा हुआ!',
  'tour.completed.description':
    'अब आप एक शक्तिशाली अध्ययन दिनचर्या बनाने के लिए तैयार हैं। आप सहायता केंद्र या सेटिंग्स से कभी भी इस टूर को दोबारा देख सकते हैं।',
  'tour.completed.cta': 'डैशबोर्ड पर जाएँ',

  // Tour Centre & Replay Hub
  'tour.centre.title': 'इंटरैक्टिव टूर और मार्गदर्शन केंद्र',
  'tour.centre.subtitle':
    'प्रत्येक अध्ययन टूल के लिए गाइडेड टूर शुरू या रीप्ले करें, या चरण-दर-चरण अपना साप्ताहिक अध्ययन शेड्यूल बनाएँ।',
  'tour.centre.scheduleCtaTitle': 'इंटरैक्टिव अध्ययन शेड्यूल बिल्डर',
  'tour.centre.scheduleCtaDesc':
    'अपने विषय चुनने, संतुलित साप्ताहिक योजना बनाने और उसे टाइमटेबल में सेव करने के लिए स्टडी प्लानर गाइड चलाएँ।',
  'tour.centre.scheduleCtaBtn': 'मेरी अध्ययन योजना बनाएँ',
  'tour.centre.resetAllBtn': 'सभी टूर प्रगति रीसेट करें',
  'tour.centre.stepsCount': '{count} चरण',
  'tour.centre.minutesEst': '~{minutes} मिनट',

  // Tour Categories
  'tour.category.getting_started': 'शुरुआती मार्गदर्शन',
  'tour.category.study_tools': 'अध्ययन उपकरण',
  'tour.category.practice_revision': 'अभ्यास और दोहराई',
  'tour.category.gamification': 'गेमिफ़िकेशन और पुरस्कार',
  'tour.category.community': 'कम्युनिटी और स्टडी रूम',
  'tour.category.account': 'खाता और प्राथमिकताएँ',
  'tour.category.admin': 'एडमिन कंसोल',

  // Tour Status Badges
  'tour.status.not_started': 'शुरू नहीं हुआ',
  'tour.status.in_progress': 'जारी है',
  'tour.status.completed': 'पूरा हुआ',
  'tour.status.skipped': 'छोड़ा गया',

  // Interactive Action Labels
  'tour.action.start': 'टूर शुरू करें',
  'tour.action.resume': 'टूर जारी रखें',
  'tour.action.replay': 'दोबारा देखें',
  'tour.action.buildPlan': 'मेरी अध्ययन योजना बनाएँ',
  'tour.action.exploreOwn': 'स्वयं एक्सप्लोर करें',
  'tour.action.generateNow': 'प्रस्तावित योजना बनाएँ',
  'tour.action.saveSchedule': 'स्वीकार करें और टाइमटेबल में सेव करें',
  'tour.action.openTimetable': 'टाइमटेबल में देखें',
  'tour.action.openFocus': 'फ़ोकस मोड खोलें',
  'tour.action.startFirstSession': 'मेरा पहला अध्ययन सत्र शुरू करें',
  'tour.schedule.unverifiedHint':
    'आगे बढ़ने से पहले वास्तविक शेड्यूल प्रीव्यू बनाने के लिए "योजना बनाएँ" या नीचे दिए गए बटन पर क्लिक करें।',
  'tour.schedule.saveRequiredHint':
    'अपनी प्रस्तावित योजना को स्वीकार कर टाइमटेबल में सेव करें ताकि आपके अध्ययन सत्र सुरक्षित हो जाएँ।',
  'tour.schedule.savedBadge': 'टाइमटेबल में शेड्यूल सेव हो गया ({count} अध्ययन ब्लॉक)',

  // Module Titles & Subtitles
  'tour.module.platform_overview.title': 'संपूर्ण प्लेटफ़ॉर्म परिचय',
  'tour.module.platform_overview.subtitle': 'ZUSTUDY के सभी प्रमुख टूल्स का 12-चरणों वाला गाइडेड टूर।',
  'tour.module.dashboard_intro.title': 'प्रथम डैशबोर्ड स्वागत टूर',
  'tour.module.dashboard_intro.subtitle': 'अपने दैनिक कमांड सेंटर, अध्ययन लक्ष्य, स्ट्रीक और नेविगेशन को समझें।',
  'tour.module.first_study_schedule.title': 'पहला अध्ययन शेड्यूल निर्माण गाइड',
  'tour.module.first_study_schedule.subtitle': 'अपनी वास्तविक अध्ययन योजना बनाने और टाइमटेबल में सेव करने का इंटरैक्टिव वर्कफ़्लो।',
  'tour.module.subjects.title': 'विषय और पाठ्यक्रम हब',
  'tour.module.subjects.subtitle': 'विषयों का प्रबंधन करें, अध्याय प्रगति देखें और अध्ययन घंटों पर नज़र रखें।',
  'tour.module.subject_workspace.title': 'विषय वर्कस्पेस और अध्याय',
  'tour.module.subject_workspace.subtitle': 'टॉपिक स्थिति अपडेट करें, क्विज़ चलाएँ और विषय-आधारित फ़ोकस टाइमर शुरू करें।',
  'tour.module.planner.title': 'स्मार्ट स्टडी प्लानर',
  'tour.module.planner.subtitle': 'संतुलित शेड्यूल जनरेट करें, छूटे हुए ब्लॉक रीशेड्यूल करें और भार अनुकूलित करें।',
  'tour.module.timetable.title': 'साप्ताहिक और दैनिक टाइमटेबल',
  'tour.module.timetable.subtitle': 'निर्धारित अध्ययन ब्लॉक देखें, समय स्लॉट संपादित करें और सीधे सत्र शुरू करें।',
  'tour.module.focus.title': 'फ़ोकस मोड और पोमोडोरो स्टूडियो',
  'tour.module.focus.subtitle': 'बिना रुकावट टाइमर चलाएँ, सत्यापित अध्ययन मिनट जोड़ें और XP अर्जित करें।',
  'tour.module.practice_league.title': 'लीग और अभ्यास एरीना',
  'tour.module.practice_league.subtitle': 'टॉपिक क्विज़ बनाएँ, साप्ताहिक लीग में आगे बढ़ें और 1v1 नॉकआउट मैच खेलें।',
  'tour.module.quiz_session.title': 'क्विज़ सत्र और परिणाम समीक्षा',
  'tour.module.quiz_session.subtitle': 'प्रश्न पैलेट का उपयोग करें, कठिन प्रश्न बुकमार्क करें और विस्तृत समाधान देखें।',
  'tour.module.iq_arena.title': 'IQ एरीना और दिमागी खेल',
  'tour.module.iq_arena.subtitle': 'Speed Math Sprint, Pattern Forge, Grid Recall और Word Hunt के साथ मानसिक गति बढ़ाएँ।',
  'tour.module.revision_centre.title': 'दोहराई केंद्र और गलती नोटबुक',
  'tour.module.revision_centre.subtitle': 'स्पेस्ड रिपीटिशन और स्वचालित गलती नोटबुक से कमजोर विषयों को मजबूत करें।',
  'tour.module.revision_calendar_detail.title': 'दोहराई कैलेंडर और प्रश्न महारत',
  'tour.module.revision_calendar_detail.subtitle': 'आगामी रिवीजन शेड्यूल देखें और प्रश्न आत्मविश्वास स्तर अपडेट करें।',
  'tour.module.missions.title': 'दैनिक मिशन और निरंतरता इंजन',
  'tour.module.missions.subtitle': 'दैनिक और साप्ताहिक मिशन पूरे करें, स्ट्रीक बचाएँ और कमबैक मोड का लाभ लें।',
  'tour.module.gamification_hub.title': 'गेमिफ़िकेशन और XP हब',
  'tour.module.gamification_hub.subtitle': 'अपना लेवल, XP लेजर और प्रदर्शित छात्र सम्मान ट्रैक करें।',
  'tour.module.achievements_badges.title': 'उपलब्धियाँ और बैज संग्रह',
  'tour.module.achievements_badges.subtitle': 'माइलस्टोन शर्तें, बैज टियर देखें और पसंदीदा बैज प्रोफ़ाइल पर लगाएँ।',
  'tour.module.rewards_vault.title': 'रिवॉर्ड्स वॉल्ट और थीम्स',
  'tour.module.rewards_vault.subtitle': 'अध्ययन लेवल से अर्जित प्रोफ़ाइल फ्रेम, टाइटल और थीम अनलॉक व लागू करें।',
  'tour.module.avatar_studio.title': 'स्टूडेंट अवतार स्टूडियो',
  'tour.module.avatar_studio.subtitle': 'अपना एक्सप्रेसिव स्टूडेंट अवतार कस्टमाइज़ करें और प्रोफ़ाइल पर सेव करें।',
  'tour.module.community_rooms.title': 'कम्युनिटी और लाइव स्टडी रूम',
  'tour.module.community_rooms.subtitle': 'सिंक्रोनाइज़्ड पोमोडोरो स्टडी रूम में जुड़ें और साथियों के साथ पढ़ाई करें।',
  'tour.module.profile.title': 'छात्र प्रोफ़ाइल और परीक्षा लक्ष्य',
  'tour.module.profile.subtitle': 'अपनी अकादमिक पहचान, परीक्षा काउंटडाउन और कुल अध्ययन आँकड़े देखें।',
  'tour.module.settings.title': 'सेटिंग्स और अध्ययन प्राथमिकताएँ',
  'tour.module.settings.subtitle': 'भाषा, डार्क मोड, टाइमर डिफ़ॉल्ट और शांत घंटे कॉन्फ़िगर करें।',
  'tour.module.notifications.title': 'सूचनाएँ और अध्ययन रिमाइंडर',
  'tour.module.notifications.subtitle': 'सत्र अलर्ट, रिवीजन रिमाइंडर और दैनिक/साप्ताहिक डाइजेस्ट प्रबंधित करें।',
  'tour.module.help_tour.title': 'सहायता केंद्र और टूर लाइब्रेरी',
  'tour.module.help_tour.subtitle': 'किसी भी पेज का गाइडेड टूर दोबारा चलाएँ और कीबोर्ड शॉर्टकट जानें।',
  'tour.module.admin_overview.title': 'एडमिन संचालन अवलोकन',
  'tour.module.admin_overview.subtitle': 'प्लेटफ़ॉर्म स्वास्थ्य, सक्रिय छात्र और एडमिन कार्यों की निगरानी करें।',
  'tour.module.admin_users.title': 'एडमिन उपयोगकर्ता प्रबंधन',
  'tour.module.admin_users.subtitle': 'खाते खोजें, भूमिकाएँ देखें और छात्र एक्सेस सुरक्षित रूप से प्रबंधित करें।',
  'tour.module.admin_league.title': 'एडमिन लीग और सीज़न नियंत्रण',
  'tour.module.admin_league.subtitle': 'लीग ब्रैकेट जाँचें, निष्पक्ष खेल सुनिश्चित करें और सीज़न रीसेट प्रबंधित करें।',
  'tour.module.admin_question_bank.title': 'एडमिन प्रश्न बैंक और इम्पोर्ट',
  'tour.module.admin_question_bank.subtitle': 'परीक्षा टैक्सोनॉमी, प्रश्न बैच इम्पोर्ट और समाधान व्याख्या प्रबंधित करें।',

  // 1. First Dashboard Tour (9 steps)
  'tour.dash_intro.welcome.title': 'ZUSTUDY में आपका स्वागत है!',
  'tour.dash_intro.welcome.desc':
    'परीक्षा की तैयारी, स्मार्ट शेड्यूलिंग, एकाग्र अध्ययन और निरंतर प्रगति के लिए आपका व्यक्तिगत कार्यक्षेत्र।',
  'tour.dash_intro.command.title': 'आपका दैनिक कमांड सेंटर',
  'tour.dash_intro.command.desc':
    'यह शीर्ष बार आपका दैनिक अध्ययन लक्ष्य, लक्षित परीक्षा और आज की वास्तविक प्रगति दिखाता है।',
  'tour.dash_intro.today_plan.title': 'आज की अध्ययन योजना',
  'tour.dash_intro.today_plan.desc':
    'आपके निर्धारित अध्ययन सत्र यहाँ दिखाई देते हैं। आप किसी भी सत्र से सीधे फ़ोकस मोड शुरू कर सकते हैं।',
  'tour.dash_intro.subjects.title': 'विषय और पाठ्यक्रम प्रगति',
  'tour.dash_intro.subjects.desc':
    'अपने सभी विषयों, दैनिक विषय लक्ष्यों और अध्याय पूर्णता को एक नज़र में ट्रैक करें।',
  'tour.dash_intro.streak_xp.title': 'निरंतरता स्ट्रीक और XP प्रगति',
  'tour.dash_intro.streak_xp.desc':
    'प्रत्येक सत्यापित फ़ोकस सत्र और क्विज़ आपकी दैनिक स्ट्रीक बढ़ाता है और नए रैंक के लिए XP देता है।',
  'tour.dash_intro.quick_launch.title': 'त्वरित अध्ययन टूल्स',
  'tour.dash_intro.quick_launch.desc':
    'एक क्लिक में फ़ोकस टाइमर, अभ्यास क्विज़, स्पेस्ड रिवीजन या IQ एरीना शुरू करें।',
  'tour.dash_intro.navigation.title': 'नेविगेशन और अध्ययन अनुभाग',
  'tour.dash_intro.navigation.desc':
    'प्लानर, टाइमटेबल, विषय, लीग एरीना और रिवीजन केंद्र के बीच आसानी से स्विच करें।',
  'tour.dash_intro.help_btn.title': 'सहायता और पेज टूर बटन',
  'tour.dash_intro.help_btn.desc':
    'हर पेज के शीर्ष बार में सहायता बटन मौजूद है जिससे आप कभी भी उस पेज का टूर दोबारा देख सकते हैं।',
  'tour.dash_intro.schedule_cta.title': 'अपना पहला अध्ययन शेड्यूल बनाने के लिए तैयार हैं?',
  'tour.dash_intro.schedule_cta.desc':
    'आइए स्टडी प्लानर पर चलें और एक मिनट से भी कम समय में आपकी साप्ताहिक अध्ययन योजना तैयार करें।',

  // 2. Interactive First Study Schedule Creation (11 steps)
  'tour.schedule.step1.title': 'स्टडी प्लानर में आपका स्वागत है',
  'tour.schedule.step1.desc':
    'स्टडी प्लानर आपके विषयों और दैनिक लक्ष्यों को एक व्यावहारिक और टकराव-मुक्त शेड्यूल में बदलता है।',
  'tour.schedule.step2.title': 'अपनी दैनिक अध्ययन क्षमता देखें',
  'tour.schedule.step2.desc':
    'आपका दैनिक अध्ययन समय और पसंदीदा स्लॉट तय करते हैं कि प्रतिदिन कितने अध्ययन ब्लॉक रखे जाएँगे।',
  'tour.schedule.step3.title': 'अपने सक्रिय विषयों की पुष्टि करें',
  'tour.schedule.step3.desc':
    'उच्च प्राथमिकता और कठिन विषयों को आपके आगामी दिनों में संतुलित समय दिया जाता है।',
  'tour.schedule.step4.title': 'योजना की अवधि चुनें',
  'tour.schedule.step4.desc':
    'अपनी नई अध्ययन योजना के लिए अगले 7 दिन या अगले 14 दिन का विकल्प चुनें।',
  'tour.schedule.step5.title': 'अपनी पहली अध्ययन योजना जनरेट करें',
  'tour.schedule.step5.desc':
    'पेज पर "योजना बनाएँ" बटन दबाएँ या नीचे दिए गए एक्शन बटन से अपना वास्तविक शेड्यूल प्रीव्यू तैयार करें।',
  'tour.schedule.step6.title': 'प्रस्तावित अध्ययन सत्रों की समीक्षा करें',
  'tour.schedule.step6.desc':
    'जनरेट किए गए अध्ययन ब्लॉक, समय और अवधि देखें। सेव करने से पहले आप किसी भी ब्लॉक को लॉक, एडिट या हटा सकते हैं।',
  'tour.schedule.step7.title': 'स्वचालित संतुलन और अनुकूलन',
  'tour.schedule.step7.desc':
    'प्लानर कठिन विषयों के साथ रिवीजन स्लॉट जोड़ता है ताकि किसी एक दिन पर अत्यधिक भार न पड़े।',
  'tour.schedule.step8.title': 'स्वीकार करें और टाइमटेबल में सेव करें',
  'tour.schedule.step8.desc':
    'इन अध्ययन सत्रों को अपने आधिकारिक साप्ताहिक टाइमटेबल में सहेजने के लिए "स्वीकार करें और सेव करें" पर क्लिक करें।',
  'tour.schedule.step9.title': 'आपका टाइमटेबल तैयार है!',
  'tour.schedule.step9.desc':
    'यहाँ आपके नए सेव किए गए अध्ययन सत्र टाइमटेबल में दिख रहे हैं। आप इन्हें संपादित या पूर्ण चिह्नित कर सकते हैं।',
  'tour.schedule.step10.title': 'किसी भी सत्र से फ़ोकस मोड शुरू करें',
  'tour.schedule.step10.desc':
    'पढ़ाई के समय किसी भी ब्लॉक को चुनें या सीधे फ़ोकस मोड खोलकर टाइमर शुरू करें।',
  'tour.schedule.step11.title': 'आपकी अध्ययन यात्रा आधिकारिक रूप से शुरू हो गई है!',
  'tour.schedule.step11.desc':
    'आपका व्यक्तिगत शेड्यूल सेव हो चुका है। डैशबोर्ड पर जाएँ या अभी अपना पहला फ़ोकस सत्र शुरू करें।',

  // 3. Page-Specific First-Visit Tours
  'tour.subjects.cards.title': 'आपके पंजीकृत विषय',
  'tour.subjects.cards.desc':
    'प्रत्येक कार्ड उस विषय की पाठ्यक्रम पूर्णता, कुल अध्ययन घंटे और हालिया क्विज़ सटीकता दिखाता है।',
  'tour.subjects.workspace.title': 'विषय वर्कस्पेस खोलें',
  'tour.subjects.workspace.desc':
    'अध्यायों की जाँच करने, टॉपिक स्थिति बदलने या टॉपिक क्विज़ शुरू करने के लिए किसी भी विषय कार्ड पर क्लिक करें।',
  'tour.subjects.manage.title': 'विषय जोड़ें या फ़िल्टर करें',
  'tour.subjects.manage.desc':
    'नए विषय जोड़ें, प्राथमिकता बदलें या पूर्णता स्थिति के अनुसार फ़िल्टर करें।',

  'tour.subject_ws.chapters.title': 'अध्याय और टॉपिक सूची',
  'tour.subject_ws.chapters.desc':
    'इस विषय के सभी अध्याय, अनुमानित अध्ययन घंटे और महारत प्रगति यहाँ देखें।',
  'tour.subject_ws.status.title': 'टॉपिक महारत स्थिति अपडेट करें',
  'tour.subject_ws.status.desc':
    'जैसे-जैसे पाठ्यक्रम पूरा हो, टॉपिक को जारी, रिवीजन आवश्यक या पूर्ण के रूप में चिह्नित करें।',
  'tour.subject_ws.actions.title': 'सीधे अध्ययन और क्विज़ शुरू करें',
  'tour.subject_ws.actions.desc':
    'किसी भी टॉपिक की पंक्ति से सीधे फ़ोकस टाइमर या अभ्यास क्विज़ लॉन्च करें।',

  'tour.planner.overview.title': 'स्मार्ट शेड्यूल सारांश',
  'tour.planner.overview.desc':
    'अपनी साप्ताहिक पालन दर, निर्धारित घंटे और छूटे हुए सत्रों की स्थिति देखें।',
  'tour.planner.generator.title': 'अनुकूली योजना जनरेटर',
  'tour.planner.generator.desc':
    'जब भी परीक्षा तिथि या उपलब्ध समय बदले, नया शेड्यूल प्रीव्यू जनरेट करें।',
  'tour.planner.adherence.title': 'पुनर्निर्धारण और अनुकूलन',
  'tour.planner.adherence.desc':
    'छूटे हुए अध्ययन ब्लॉकों को आगामी खाली समय में आसानी से समायोजित करने के लिए ऑप्टिमाइज़ टैब का उपयोग करें।',

  'tour.timetable.grid.title': 'साप्ताहिक और दैनिक दृश्य',
  'tour.timetable.grid.desc':
    'अपने अध्ययन ब्लॉकों को देखने के लिए साप्ताहिक ग्रिड, दैनिक एजेंडा और सूची दृश्य के बीच बदलें।',
  'tour.timetable.blocks.title': 'रंग-कोडित अध्ययन ब्लॉक',
  'tour.timetable.blocks.desc':
    'प्रत्येक ब्लॉक अपना विषय रंग, टॉपिक, अवधि और पूर्णता स्थिति दिखाता है।',
  'tour.timetable.create.title': 'कस्टम स्लॉट जोड़ें या संपादित करें',
  'tour.timetable.create.desc':
    'नया अध्ययन, रिवीजन या ब्रेक ब्लॉक जोड़ने के लिए किसी भी समय स्लॉट पर क्लिक करें।',
  'tour.timetable.focus.title': 'एक क्लिक में फ़ोकस मोड',
  'tour.timetable.focus.desc':
    'आज के किसी भी सत्र पर स्टार्ट दबाकर सीधे उस विषय के साथ फ़ोकस टाइमर शुरू करें।',

  'tour.iq_arena.speed_math.title': 'Speed Math Sprint मोड्स',
  'tour.iq_arena.speed_math.desc':
    '2-मिनट टाइम अटैक या एंडलेस सर्वाइवल चुनें, 10 मुख्य गणित विषय कस्टमाइज़ करें और इनपुट मोड चुनें।',
  'tour.iq_arena.games.title': 'संज्ञानात्मक प्रशिक्षण खेल',
  'tour.iq_arena.games.desc':
    'Pattern Forge, Grid Recall और Word Hunt के साथ तर्कशक्ति, स्मृति और शब्द गति तेज करें।',
  'tour.iq_arena.bests.title': 'मेरे सर्वश्रेष्ठ रिकॉर्ड',
  'tour.iq_arena.bests.desc':
    'आपके व्यक्तिगत सर्वश्रेष्ठ स्कोर, स्ट्रीक और सटीकता रिकॉर्ड यहीं IQ एरीना में सुरक्षित रहते हैं।',

  'tour.focus.modes.title': 'पोमोडोरो, डीप वर्क और कस्टम टाइमर',
  'tour.focus.modes.desc':
    '25/5 पोमोडोरो, 50/10 डीप वर्क चुनें या अपनी सुविधा के अनुसार कस्टम समय निर्धारित करें।',
  'tour.focus.subject.title': 'अपना विषय और टॉपिक जोड़ें',
  'tour.focus.subject.desc':
    'पढ़े जा रहे विषय और टॉपिक को चुनें ताकि प्रत्येक सत्यापित मिनट आपके विश्लेषण में जुड़े।',
  'tour.focus.controls.title': 'सत्र नियंत्रण और नोट्स',
  'tour.focus.controls.desc':
    'अपनी मर्जी से टाइमर शुरू, पॉज़ या पूरा करें और महत्वपूर्ण अध्ययन नोट्स लिखें।',
  'tour.focus.ambient.title': 'शांत अध्ययन ध्वनियाँ',
  'tour.focus.ambient.desc':
    'बाहरी शोर को रोकने के लिए हल्की बारिश, लाइब्रेरी या व्हाइट नॉइज़ चालू करें।',

  'tour.practice.hub.title': 'कस्टम अभ्यास और टॉपिक ड्रिल',
  'tour.practice.hub.desc':
    'विषय, अध्याय, कठिनाई स्तर और प्रश्न संख्या चुनकर कस्टम क्विज़ बनाएँ।',
  'tour.practice.league.title': 'साप्ताहिक अकादमिक लीग लैडर',
  'tour.practice.league.desc':
    'सत्यापित क्विज़ और अध्ययन सत्रों से लीग अंक कमाएँ और ब्रॉन्ज़ से ग्रैंडमास्टर तक बढ़ें।',
  'tour.practice.knockout.title': 'लाइव 1v1 नॉकआउट मुकाबले',
  'tour.practice.knockout.desc':
    'तेज़ अकादमिक राउंड में साथियों के साथ मुकाबला करें और दबाव में अपनी सटीकता परखें।',

  'tour.quiz.palette.title': 'प्रश्न नेविगेटर पैलेट',
  'tour.quiz.palette.desc':
    'किसी भी प्रश्न संख्या पर जाएँ और देखें कि कौन से प्रश्न हल किए गए, छोड़े गए या रिव्यू के लिए चिह्नित हैं।',
  'tour.quiz.bookmark.title': 'टाइमर और स्मार्ट बुकमार्क',
  'tour.quiz.bookmark.desc':
    'समय पर नज़र रखें और कठिन प्रश्नों को बुकमार्क करें ताकि वे सीधे रिवीजन केंद्र में सेव हो जाएँ।',
  'tour.quiz.results.title': 'विस्तृत समाधान विश्लेषण',
  'tour.quiz.results.desc':
    'क्विज़ सबमिट करने के बाद चरण-दर-चरण व्याख्या और टॉपिक के अनुसार सटीकता देखें।',

  'tour.revision.due.title': 'स्पेस्ड रिपीटिशन कतार',
  'tour.revision.due.desc':
    'आज दोहराने योग्य प्रश्न और टॉपिक सबसे ऊपर दिखते हैं ताकि आपकी स्मृति मजबूत रहे।',
  'tour.revision.mistakes.title': 'स्वचालित गलती नोटबुक',
  'tour.revision.mistakes.desc':
    'क्विज़ में गलत हुआ प्रत्येक प्रश्न अपनी व्याख्या के साथ यहाँ स्वतः जुड़ जाता है।',
  'tour.revision.saved.title': 'सेव किए गए प्रश्न और बुकमार्क',
  'tour.revision.saved.desc':
    'अभ्यास के दौरान आपके द्वारा बुकमार्क किए गए महत्वपूर्ण प्रश्नों का अभ्यास करें।',

  'tour.rev_cal.schedule.title': 'आगामी रिवीजन टाइमलाइन',
  'tour.rev_cal.schedule.desc':
    'देखें कि स्पेस्ड रिपीटिशन अंतराल आगामी दिनों में आपके रिवीजन कार्यभार को कैसे बाँटता है।',
  'tour.rev_cal.confidence.title': 'आत्मविश्वास रेटिंग',
  'tour.rev_cal.confidence.desc':
    'प्रत्येक प्रश्न को आसान, मध्यम या कठिन रेट करें ताकि अगली रिवीजन तिथि स्वतः समायोजित हो।',

  'tour.missions.daily.title': 'दैनिक और साप्ताहिक अध्ययन मिशन',
  'tour.missions.daily.desc':
    'फ़ोकस समय, क्विज़ सटीकता और रिवीजन से जुड़े मिशन पूरे करके बोनस XP कमाएँ।',
  'tour.missions.streaks.title': 'स्ट्रीक सुरक्षा और माइलस्टोन',
  'tour.missions.streaks.desc':
    'अपने लगातार सक्रिय अध्ययन दिनों को ट्रैक करें और स्ट्रीक बैज अनलॉक करें।',
  'tour.missions.comeback.title': 'तनाव-मुक्त कमबैक मोड',
  'tour.missions.comeback.desc':
    'यदि कुछ दिन पढ़ाई छूट जाए, तो कमबैक मोड आसान लक्ष्यों के साथ लय वापस पाने में मदद करता है।',

  'tour.gamification.level.title': 'छात्र रैंक और XP प्रगति',
  'tour.gamification.level.desc':
    'अपना वर्तमान लेवल, अगले रैंक के लिए आवश्यक XP और कुल अध्ययन स्कोर देखें।',
  'tour.gamification.showcase.title': 'प्रदर्शित सम्मान और कॉस्मेटिक्स',
  'tour.gamification.showcase.desc':
    'अपनी पहचान सजाने के लिए उपलब्धियाँ, बैज, रिवॉर्ड्स वॉल्ट या अवतार स्टूडियो खोलें।',
  'tour.gamification.ledger.title': 'सत्यापित XP गतिविधि लेजर',
  'tour.gamification.ledger.desc':
    'अर्जित किया गया प्रत्येक XP किस अध्ययन सत्र, क्विज़ या मिशन से मिला है, यहाँ साफ़ दर्ज होता है।',

  'tour.achievements.grid.title': 'माइलस्टोन उपलब्धियाँ और बैज',
  'tour.achievements.grid.desc':
    'निरंतरता, फ़ोकस समय, क्विज़ सटीकता और पाठ्यक्रम पूर्णता से जुड़े सभी सम्मान देखें।',
  'tour.achievements.rarity.title': 'टियर प्रगति और शर्तें',
  'tour.achievements.rarity.desc':
    'ब्रॉन्ज़, सिल्वर, गोल्ड और डायमंड बैज अनलॉक करने की सटीक शर्तें और प्रगति देखें।',
  'tour.achievements.equip.title': 'प्रोफ़ाइल शोकेस पर पिन करें',
  'tour.achievements.equip.desc':
    'अपनी छात्र प्रोफ़ाइल पर दिखाने के लिए अपने पसंदीदा अनलॉक किए गए बैज चुनें।',

  'tour.rewards.catalog.title': 'कॉस्मेटिक रिवॉर्ड्स वॉल्ट',
  'tour.rewards.catalog.desc':
    'अध्ययन लेवल से अनलॉक होने वाले टाइटल, प्रोफ़ाइल फ्रेम और फ़ोकस थीम एक्सप्लोर करें।',
  'tour.rewards.equip.title': 'तुरंत लागू करें और प्रीव्यू देखें',
  'tour.rewards.equip.desc':
    'एक क्लिक में कोई भी अनलॉक किया गया रिवॉर्ड अपनी प्रोफ़ाइल पर लागू करें।',

  'tour.avatar.customizer.title': 'एक्सप्रेसिव स्टूडेंट अवतार बिल्डर',
  'tour.avatar.customizer.desc':
    'हेयरस्टाइल, चश्मा, पोशाक, अध्ययन एक्सेसरीज़ और बैकग्राउंड रंग कस्टमाइज़ करें।',
  'tour.avatar.save.title': 'सभी लीडरबोर्ड पर सेव करें',
  'tour.avatar.save.desc':
    'अपना कस्टम अवतार सेव करें ताकि वह डैशबोर्ड, स्टडी रूम और लीग में दिखाई दे।',

  'tour.community.feed.title': 'अध्ययन फ़ीड और मित्र',
  'tour.community.feed.desc':
    'सहपाठियों के साथ अध्ययन उपलब्धियों का जश्न मनाएँ और सकारात्मक प्रेरणा बनाए रखें।',
  'tour.community.rooms.title': 'लाइव को-वर्किंग स्टडी रूम',
  'tour.community.rooms.desc':
    'शांत और अनुशासित वातावरण में साथियों के साथ पढ़ने के लिए विषय-आधारित स्टडी रूम से जुड़ें।',
  'tour.community.pomodoro.title': 'सिंक्रोनाइज़्ड ग्रुप पोमोडोरो',
  'tour.community.pomodoro.desc':
    'साझा रूम टाइमर और फ़ोकस लक्ष्यों का पालन करते हुए एकाग्रता के साथ पढ़ाई करें।',

  'tour.profile.identity.title': 'अकादमिक पहचान कार्ड',
  'tour.profile.identity.desc':
    'अपना नाम, छात्र टाइटल, कस्टम अवतार और सक्रिय स्ट्रीक एक ही स्थान पर देखें।',
  'tour.profile.targets.title': 'लक्षित परीक्षा और विषय सारांश',
  'tour.profile.targets.desc':
    'अपनी लक्षित परीक्षा तिथि, दैनिक अध्ययन घंटे और विषय वितरण की समीक्षा करें।',
  'tour.profile.showcase.title': 'कुल अध्ययन पोर्टफोलियो',
  'tour.profile.showcase.desc':
    'अपने कुल सत्यापित अध्ययन घंटे, पूरे किए गए क्विज़ और प्रदर्शित बैज देखें।',

  'tour.settings.lang_theme.title': 'भाषा और विज़ुअल थीम',
  'tour.settings.lang_theme.desc':
    'अंग्रेजी, हिंदी और हिंग्लिश के बीच तुरंत बदलें या लाइट और डार्क मोड चुनें।',
  'tour.settings.focus_notif.title': 'टाइमर और शांत घंटे डिफ़ॉल्ट',
  'tour.settings.focus_notif.desc':
    'अपने डिफ़ॉल्ट पोमोडोरो मिनट, सूचना चैनल और शांत घंटे अनुकूलित करें।',
  'tour.settings.replay.title': 'गाइडेड टूर कभी भी रीप्ले करें',
  'tour.settings.replay.desc':
    'किसी भी सुविधा को दोबारा समझने के लिए यहाँ से इंटरैक्टिव टूर रीसेट या शुरू करें।',

  'tour.notifications.filters.title': 'स्मार्ट सूचना फ़िल्टर',
  'tour.notifications.filters.desc':
    'अध्ययन रिमाइंडर, रिवीजन अलर्ट, उपलब्धि अनलॉक या सिस्टम अपडेट के अनुसार फ़िल्टर करें।',
  'tour.notifications.digests.title': 'अध्ययन रिमाइंडर और डाइजेस्ट',
  'tour.notifications.digests.desc':
    'अपनी प्रगति और आगामी प्राथमिकताओं का सारांश देने वाले दैनिक व साप्ताहिक डाइजेस्ट देखें।',

  'tour.help.library.title': 'श्रेणीबद्ध टूर लाइब्रेरी',
  'tour.help.library.desc':
    'ZUSTUDY के किसी भी पेज के लिए इंटरैक्टिव टूर शुरू या रीप्ले करें और उनकी स्थिति देखें।',
  'tour.help.schedule.title': 'गाइडेड शेड्यूल बिल्डर',
  'tour.help.schedule.desc':
    'अपनी साप्ताहिक योजना को नया रूप देने के लिए कभी भी इंटरैक्टिव शेड्यूल गाइड शुरू करें।',
  'tour.help.faq.title': 'सामान्य प्रश्न और कीबोर्ड शॉर्टकट',
  'tour.help.faq.desc':
    'अध्ययन वर्कफ़्लो से जुड़े सामान्य प्रश्नों के उत्तर और तेज़ नेविगेशन टिप्स पाएँ।',

  'tour.admin.overview_kpis.title': 'प्लेटफ़ॉर्म स्वास्थ्य और छात्र KPIs',
  'tour.admin.overview_kpis.desc':
    'सक्रिय छात्र, सत्यापित अध्ययन सत्र, क्विज़ संख्या और सिस्टम स्थिति की निगरानी करें।',
  'tour.admin.overview_ops.title': 'त्वरित एडमिन संचालन',
  'tour.admin.overview_ops.desc':
    'उपयोगकर्ता प्रबंधन, प्रश्न बैंक, लीग मॉडरेशन या ऑडिट लॉग पर तुरंत जाएँ।',
  'tour.admin.users_search.title': 'उपयोगकर्ता निर्देशिका और खोज',
  'tour.admin.users_search.desc':
    'छात्रों की त्वरित सहायता के लिए भूमिका, स्थिति या परीक्षा के आधार पर खाते खोजें।',
  'tour.admin.users_role.title': 'भूमिका और एक्सेस नियंत्रण',
  'tour.admin.users_role.desc':
    'पूर्ण ऑडिट लॉग पारदर्शिता के साथ खाता अनुमतियाँ या स्थिति अपडेट करें।',
  'tour.admin.league_brackets.title': 'लीग ब्रैकेट और निष्पक्ष खेल',
  'tour.admin.league_brackets.desc':
    'सक्रिय साप्ताहिक लीग डिवीजनों की जाँच करें और निष्पक्ष XP प्रगति सुनिश्चित करें।',
  'tour.admin.league_season.title': 'सीज़न परिवर्तन प्रबंधन',
  'tour.admin.league_season.desc':
    'साप्ताहिक लीग रोलओवर, प्रमोशन नियम और सीज़न घोषणाएँ प्रबंधित करें।',
  'tour.admin.qbank_taxonomy.title': 'परीक्षा और विषय टैक्सोनॉमी',
  'tour.admin.qbank_taxonomy.desc':
    'संरचित अभ्यास क्विज़ के लिए परीक्षा, विषय, अध्याय और टॉपिक व्यवस्थित करें।',
  'tour.admin.qbank_import.title': 'प्रश्न संपादक और बैच इम्पोर्ट',
  'tour.admin.qbank_import.desc':
    'चरणबद्ध व्याख्या के साथ सत्यापित प्रश्न बनाएँ या JSON/CSV बैच इम्पोर्ट करें।',
};
