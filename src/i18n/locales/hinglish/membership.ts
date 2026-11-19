import type { enMembership } from '@/i18n/locales/en/membership';

export const hinglishMembership: Record<keyof typeof enMembership, string> = {
  'membership.badge.pro': 'PRO',
  'membership.badge.free': 'FREE',
  'membership.badge.proCollection': 'PRO COLLECTION',
  'membership.badge.proOnly': 'Pro Feature',
  'membership.badge.previewMode': 'Live Preview',

  'membership.tier.free.name': 'ZUSTUDY Free',
  'membership.tier.pro.name': 'ZUSTUDY Pro',
  'membership.status.active': 'Active',
  'membership.status.expired': 'Expired',
  'membership.status.cancelled': 'Cancelled',
  'membership.status.grace_period': 'Grace Period',
  'membership.status.pending_verification': 'Pending Verification',

  'membership.cta.explorePro': 'Pro Benefits Dekhein',
  'membership.cta.unlockWithPro': 'ZUSTUDY Pro se Unlock Karein',
  'membership.cta.viewComparison': 'Free vs Pro Compare Karein',
  'membership.cta.continueFree': 'Free ke saath Continue Karein',
  'membership.cta.closeDialog': 'Close',

  'membership.usage.topicQuestions.free': 'Free mein {total} mein se {available} questions available hain',
  'membership.usage.topicQuestions.pro': 'Pro ke saath saare {total} questions unlocked hain',
  'membership.usage.studyRooms.free': '{used} / {max} Public Room bana hai',
  'membership.usage.studyRooms.pro': '{used} / {max} Study Rooms bane hain',
  'membership.usage.planner.free': 'Free mein 7-day tak ki planning included hai',
  'membership.usage.planner.pro': '14-day, 30-day aur custom planning unlocked hai',

  'membership.prompt.topicBank.title': 'Complete challenge ke liye ready hain?',
  'membership.prompt.topicBank.description':
    'ZUSTUDY Pro ke saath is topic ke poore 50 questions unlock karein aur har difficulty level ki solid practice karein.',
  'membership.prompt.planner.title': 'Pro ke saath aage tak plan karein',
  'membership.prompt.planner.description':
    'ZUSTUDY Pro ke saath 14-day, 1-month aur custom exam study schedules banayein. Today, Tomorrow aur 7-day schedules hamesha free hain.',
  'membership.prompt.speedMath.title': 'Endless Survival ek ZUSTUDY Pro Mode hai',
  'membership.prompt.speedMath.description':
    '3 lives aur rising difficulty waves ke saath apni mental math speed test karein. 2-Minute Time Attack sabke liye 100% free hai.',
  'membership.prompt.studyRooms.privateTitle': 'Private Study Rooms ke liye ZUSTUDY Pro chahiye',
  'membership.prompt.studyRooms.privateDescription':
    'ZUSTUDY Pro ke saath invite-only Private Study Rooms banayein aur 5 active study rooms tak manage karein. Invited private rooms join karna hamesha free hai.',
  'membership.prompt.studyRooms.quotaTitle': 'Free Study Room limit poori ho gayi hai',
  'membership.prompt.studyRooms.quotaDescription':
    'Free accounts 1 active Public Study Room bana sakte hain. 5 Public ya Private Study Rooms banane ke liye ZUSTUDY Pro unlock karein.',
  'membership.prompt.analytics.title': 'Advanced Performance Analytics',
  'membership.prompt.analytics.description':
    'Week-over-week growth comparison, subject time distribution trends, accuracy progression aur downloadable progress reports unlock karein.',
  'membership.prompt.insights.title': 'Advanced Weak Area Insights',
  'membership.prompt.insights.description':
    'Top 3 ke aage poori weak-topic ranking, difficulty-wise mistake breakdown, weekly error trends aur smart revision recommendations dekhein.',
  'membership.prompt.cosmetics.title': 'ZUSTUDY Pro Exclusive Cosmetic',
  'membership.prompt.cosmetics.description':
    'Aap kisi bhi Pro cosmetic ka live preview apne avatar par dekh sakte hain. Pro frames, animated auras, outfits aur themes equip karke save karne ke liye ZUSTUDY Pro unlock karein.',

  'membership.feature.full_topic_question_bank.title': 'Complete 50-Question Topic Banks',
  'membership.feature.full_topic_question_bank.description':
    'Har topic mein Free learners ke liye 25 balanced MCQs milte hain. ZUSTUDY Pro har subject ke har topic mein poore 50 questions unlock karta hai.',
  'membership.feature.full_topic_question_bank.point1': 'Har chapter aur topic mein poore 50 curated MCQs unlocked',
  'membership.feature.full_topic_question_bank.point2': 'Complete Easy, Medium aur Hard exam-level question sets',
  'membership.feature.full_topic_question_bank.point3': 'Poore 50 questions par deep topic mastery aur accuracy tracking',

  'membership.feature.extended_study_planner.title': 'Extended Study Planner Horizons',
  'membership.feature.extended_study_planner.description':
    'Today, Tomorrow aur Next 7 Days free mein plan karein, ya ZUSTUDY Pro ke saath long-term exam timeline banayein.',
  'membership.feature.extended_study_planner.point1': 'Next 14 Days aur 1 Month (30-day) automated study schedules',
  'membership.feature.extended_study_planner.point2': 'Upcoming exams ke liye custom start aur end date range planning',
  'membership.feature.extended_study_planner.point3': 'Multi-week workload balancing aur smart revision spacing',

  'membership.feature.endless_survival.title': 'Speed Math Sprint: Endless Survival',
  'membership.feature.endless_survival.description':
    'Endless Survival mein apni calculation speed push karein, jabki 2-Minute Time Attack aur baaki saare IQ Arena games free khelein.',
  'membership.feature.endless_survival.point1': '3-life survival format aur progressively faster math waves',
  'membership.feature.endless_survival.point2': 'Personal best survival streak aur wave record tracking',
  'membership.feature.endless_survival.point3': '1v1 Knockout aur 2-Minute Time Attack sabhi students ke liye 100% free aur equal hain',

  'membership.feature.private_study_rooms.title': 'Private Invite-Only Study Rooms',
  'membership.feature.private_study_rooms.description':
    'Apne study group ke liye invite-code wale private rooms host karein. Kisi bhi public ya invited private room ko join karna hamesha free hai.',
  'membership.feature.private_study_rooms.point1': 'Invite-code protected Private Study Rooms create karein',
  'membership.feature.private_study_rooms.point2': 'Public ya Private kisi bhi combination mein 5 active Study Rooms host karein',
  'membership.feature.private_study_rooms.point3': 'Purane rooms aur member history hamesha safe rehte hain',

  'membership.feature.multi_study_rooms.title': 'Host Up to 5 Active Study Rooms',
  'membership.feature.multi_study_rooms.description':
    'Free par 1 Public Study Room se badhkar ZUSTUDY Pro par 5 active Public ya Private Study Rooms banayein.',
  'membership.feature.multi_study_rooms.point1': 'Alag subjects ke liye 5 concurrent active Study Rooms banayein',
  'membership.feature.multi_study_rooms.point2': 'Apne study goals ke hisaab se Public aur Private rooms mix karein',
  'membership.feature.multi_study_rooms.point3': 'Har room mein moderation, pinned goals aur live Pomodoro sync',

  'membership.feature.advanced_analytics.title': 'Advanced Progress & Performance Analytics',
  'membership.feature.advanced_analytics.description':
    'Saare daily metrics, streaks aur 12-month activity calendar free hain. ZUSTUDY Pro deep performance trends add karta hai.',
  'membership.feature.advanced_analytics.point1': 'Week-over-week aur month-over-month study time aur accuracy comparisons',
  'membership.feature.advanced_analytics.point2': 'Subject-wise time distribution trends aur consistency pattern analysis',
  'membership.feature.advanced_analytics.point3': 'Downloadable aur printable student progress summary reports',

  'membership.feature.advanced_insights.title': 'Advanced Weak Area & Revision Insights',
  'membership.feature.advanced_insights.description':
    'Aapki Mistake Notebook, Revise Now queue aur Top 3 weak topics hamesha free hain. Pro complete diagnostic depth unlock karta hai.',
  'membership.feature.advanced_insights.point1': 'Top 3 ke aage har subject ke weak topics ki full priority ranking',
  'membership.feature.advanced_insights.point2': 'Easy / Medium / Hard mistake breakdown aur weekly error trend analysis',
  'membership.feature.advanced_insights.point3': 'Smart revision load forecasts aur topic-level recovery tracking',

  'membership.feature.pro_cosmetics.title': 'Avatar Studio Pro Collection',
  'membership.feature.pro_cosmetics.description':
    'Exclusive Pro frames, animated auras, outfits aur profile themes ke saath apna style dikhayein. Purely cosmetic, zero competitive advantage.',
  'membership.feature.pro_cosmetics.point1': 'Cosmic Nebula, Diamond Prism, Cyber Neon aur Golden Elite avatar frames',
  'membership.feature.pro_cosmetics.point2': 'Animated avatar auras, starlight particle effects aur Pro outfits',
  'membership.feature.pro_cosmetics.point3': 'Live preview sabke liye available; ZUSTUDY Pro ke saath equip aur save karein',

  'membership.dialog.eyebrow': 'ZUSTUDY Pro Membership',
  'membership.dialog.subtitle':
    'Serious self-study ke liye fair aur transparent learning tools. Core practice aur 1v1 competitions hamesha free aur equal rehte hain.',
  'membership.dialog.highlightsHeading': 'Is Pro feature mein kya milta hai',
  'membership.dialog.comparisonHeading': 'Free vs Pro Feature Comparison',
  'membership.dialog.fairnessNote':
    'Fair Play Guarantee: ZUSTUDY Pro kabhi bhi extra XP multipliers, 1v1 Knockout score boost ya League ranking advantage nahi deta hai.',
  'membership.dialog.statusBanner.free':
    'Aap abhi ZUSTUDY Free par hain. Aapki core practice, Mistake Notebook, 1v1 Knockout aur daily progress tracking active hain.',
  'membership.dialog.statusBanner.pro':
    'Aapke account par ZUSTUDY Pro active hai. Aapke paas saare Pro learning tools aur cosmetics ka full access hai.',

  'membership.comparison.featureCol': 'Capability',
  'membership.comparison.freeCol': 'Free',
  'membership.comparison.proCol': 'ZUSTUDY Pro',
  'membership.comparison.topicQuestions.label': 'Topic Question Bank',
  'membership.comparison.topicQuestions.free': '25 balanced MCQs / topic',
  'membership.comparison.topicQuestions.pro': 'All 50 MCQs / topic',
  'membership.comparison.planner.label': 'Study Planner Horizons',
  'membership.comparison.planner.free': 'Today, Tomorrow, Next 7 Days',
  'membership.comparison.planner.pro': '14 Days, 1 Month & Custom Range',
  'membership.comparison.knockout.label': '1v1 Knockout & League',
  'membership.comparison.knockout.free': '100% Free & Equal',
  'membership.comparison.knockout.pro': '100% Free & Equal',
  'membership.comparison.speedMath.label': 'Speed Math Sprint',
  'membership.comparison.speedMath.free': '2-Minute Time Attack',
  'membership.comparison.speedMath.pro': 'Time Attack + Endless Survival',
  'membership.comparison.studyRooms.label': 'Study Rooms',
  'membership.comparison.studyRooms.free': 'Create 1 Public Room, Join Any',
  'membership.comparison.studyRooms.pro': 'Create up to 5 Public or Private Rooms',
  'membership.comparison.analytics.label': 'Progress Analytics',
  'membership.comparison.analytics.free': 'Core Metrics & 12-Month Calendar',
  'membership.comparison.analytics.pro': 'Core + WoW/MoM Trends & Export Report',
  'membership.comparison.insights.label': 'Weak Area Insights',
  'membership.comparison.insights.free': 'Mistake Notebook + Top 3 Weak Topics',
  'membership.comparison.insights.pro': 'Full Ranking, Difficulty & Trend Analysis',
  'membership.comparison.cosmetics.label': 'Avatar Studio Cosmetics',
  'membership.comparison.cosmetics.free': 'Base + Achievement Rewards + Pro Preview',
  'membership.comparison.cosmetics.pro': 'Equip All Pro Frames, Auras & Themes',

  'planner.generate.horizon.next_14_days': 'Next 14 Days',
  'planner.generate.horizon.one_month': '1 Month',

  'avatar.option.hairStyle.pro_cyber_fade': 'Cyber Nova Fade',
  'avatar.option.hairStyle.pro_royal_waves': 'Royal Scholar Waves',
  'avatar.option.outfit.pro_commander_coat': 'Apex Commander Coat',
  'avatar.option.outfit.pro_astronaut_suit': 'Orbital Explorer Suit',
  'avatar.option.accessory.cosmic_aura': 'Cosmic Nebula Aura',
  'avatar.option.accessory.animated_halo_aura': 'Radiant Pulse Halo',
  'avatar.option.accessory.starlight_particles': 'Starlight Particles',
  'avatar.option.accessory.royal_scholar_brooch': 'Royal Crest Brooch',
  'avatar.option.background.cosmic_odyssey': 'Cosmic Odyssey Theme',
  'avatar.option.background.neon_synthwave': 'Neon Synthwave Grid',

  'avatar.proPreview.bannerTitle': 'Pro Collection Item Preview Mode',
  'avatar.proPreview.bannerBody':
    'Aap apne avatar par {count} Pro cosmetic item(s) preview kar rahe hain. Save aur equip karne ke liye ZUSTUDY Pro unlock karein.',
  'avatar.proPreview.resetPreview': 'Pro Preview Reset Karein',

  'settings.membership.title': 'Membership & Plan Access',
  'settings.membership.subtitle': 'Apna current ZUSTUDY membership tier aur feature entitlements dekhein.',
  'settings.membership.currentTierLabel': 'Current Plan',
  'settings.membership.statusLabel': 'Status',
  'settings.membership.devOverrideTitle': 'Developer Testing Override (Dev Only)',
  'settings.membership.devOverrideHint':
    'Feature gates verify karne ke liye locally Free aur Pro tiers switch karein. Production builds mein yeh automatically disabled rehta hai.',
  'settings.membership.devModeDefault': 'Backend Default',
  'settings.membership.devModeForceFree': 'Force Free Tier',
  'settings.membership.devModeForcePro': 'Force Pro Tier',

  'membership.tier.free': 'ZUSTUDY Free',
  'membership.tier.pro': 'ZUSTUDY Pro',
  'membership.cta.compareFreeVsPro': 'Compare Free vs Pro',
  'membership.avatar.previewNoticeTitle': 'Pro Collection Item Preview Mode',
  'membership.avatar.previewNoticeDesc':
    'Aap apne avatar par Pro cosmetic item preview kar rahe hain. Save aur equip karne ke liye ZUSTUDY Pro unlock karein.',
  'membership.avatar.resetProPreview': 'Pro Preview Reset Karein',
  'membership.avatar.clickToPreview': 'Stage par live preview ke liye click karein (ZUSTUDY Pro)',
  'membership.settings.cardTitle': 'Membership & Plan Access',
  'membership.settings.cardSubtitle':
    'Apna current ZUSTUDY membership tier aur feature entitlements dekhein.',
  'membership.settings.currentPlanLabel': 'Current Plan',
  'membership.settings.statusLabel': 'Status',
  'membership.settings.statusActiveFree': 'Active (Free Plan)',
  'membership.settings.statusActivePro': 'Active (ZUSTUDY Pro)',
  'membership.settings.devOverrideLabel': 'Developer Testing Override (Dev Only)',
  'membership.settings.devOverrideDesc':
    'Feature gates verify karne ke liye locally Free aur Pro tiers switch karein. Production builds mein yeh automatically disabled rehta hai.',
  'membership.settings.devUseBackendDefault': 'Backend Default',
  'membership.settings.devForceFree': 'Force Free Tier',
  'membership.settings.devForcePro': 'Force Pro Tier',
};
