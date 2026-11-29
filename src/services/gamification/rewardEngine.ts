import { DEMO_USER_ID } from '@/lib/constants/app';
import { hasPermanentCosmeticOwnershipSync } from '@/services/commerce/commerceRepository';
import { useAuthStore } from '@/store/useAuthStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import type {
  EvaluatedRewardItem,
  RewardItemDefinition,
  StudentAvatarConfig,
  StudentPersonalizationProfile,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  VirtualStudyEnvironmentDefinition,
  VirtualStudyEnvironmentId,
} from '@/types/domain';

export const VIRTUAL_STUDY_ENVIRONMENTS: VirtualStudyEnvironmentDefinition[] = [
  {
    id: 'cozy_study_desk',
    rewardId: 'reward_env_cozy_desk',
    name: 'Cozy Study Desk',
    nameHi: 'आरामदायक अध्ययन डेस्क',
    subtitle: 'Warm desk lamp, stacked notebooks, and focused amber light',
    subtitleHi: 'गर्म डेस्क लैंप, नोटबुक और शांत एम्बर रोशनी',
    description:
      'A warm, inviting wooden study desk bathed in soft desk-lamp illumination for long reading and problem-solving sessions.',
    descriptionHi:
      'लंबे अध्ययन और प्रश्न हल करने के सत्रों के लिए कोमल लैंप की रोशनी से युक्त एक शांत अध्ययन डेस्क।',
    unlockRule: { kind: 'starter' },
    unlockRequirementLabel: 'Starter Environment (Available Initially)',
    unlockRequirementLabelHi: 'स्टार्टर वातावरण (प्रारंभ से उपलब्ध)',
    ambientSoundPreset: 'none',
    lightSurfaceClass:
      'bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-stone-100/90 border-amber-200/80 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-stone-900 dark:via-amber-950/40 dark:to-slate-900 dark:border-amber-800/50 dark:text-slate-100',
    accentBadgeClass:
      'bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
    atmosphereTags: ['Warm Amber', 'Desk Lamp', 'Classic Focus'],
  },
  {
    id: 'modern_library',
    rewardId: 'reward_env_modern_library',
    name: 'Modern Library',
    nameHi: 'आधुनिक पुस्तकालय',
    subtitle: 'Quiet reading hall with high shelves and structured calm',
    subtitleHi: 'ऊँची किताबों की अलमारियों के साथ शांत अध्ययन कक्ष',
    description:
      'Inspired by quiet academic reading rooms where every seat is focused on deep syllabus coverage and mock preparation.',
    descriptionHi:
      'शांत शैक्षणिक वाचनालयों से प्रेरित वातावरण जहाँ गहन अध्ययन और मॉक तैयारी पर ध्यान केंद्रित होता है।',
    unlockRule: { kind: 'starter' },
    unlockRequirementLabel: 'Starter Environment (Available Initially)',
    unlockRequirementLabelHi: 'स्टार्टर वातावरण (प्रारंभ से उपलब्ध)',
    ambientSoundPreset: 'library_hum',
    lightSurfaceClass:
      'bg-gradient-to-br from-slate-50 via-sky-50/50 to-indigo-50/60 border-sky-200/80 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-slate-900 dark:via-sky-950/40 dark:to-slate-950 dark:border-sky-800/50 dark:text-slate-100',
    accentBadgeClass:
      'bg-sky-500/15 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200',
    atmosphereTags: ['Quiet Hall', 'Structured', 'Academic'],
  },
  {
    id: 'rainy_window',
    rewardId: 'reward_env_rainy_window',
    name: 'Rainy Window',
    nameHi: 'बरसती खिड़की',
    subtitle: 'Peaceful monsoon rain outside with calm indoor lighting',
    subtitleHi: 'बाहर शांत बारिश और भीतर सौम्य रोशनी',
    description:
      'Soft raindrops against a study window pane with cool slate-blue tones that quiet external distractions.',
    descriptionHi:
      'खिड़की पर शांत बारिश की बूंदें और सौम्य नीले-स्लेटी रंग जो बाहरी विकर्षणों को शांत करते हैं।',
    unlockRule: { kind: 'starter' },
    unlockRequirementLabel: 'Starter Environment (Available Initially)',
    unlockRequirementLabelHi: 'स्टार्टर वातावरण (प्रारंभ से उपलब्ध)',
    ambientSoundPreset: 'soft_rain',
    lightSurfaceClass:
      'bg-gradient-to-br from-cyan-50/80 via-slate-100/80 to-blue-50/70 border-cyan-200/80 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-slate-950 dark:via-cyan-950/35 dark:to-slate-900 dark:border-cyan-800/50 dark:text-slate-100',
    accentBadgeClass:
      'bg-cyan-500/15 text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200',
    atmosphereTags: ['Monsoon Calm', 'Soft Rain', 'Deep Reading'],
  },
  {
    id: 'minimal_workspace',
    rewardId: 'reward_env_minimal_workspace',
    name: 'Minimal Workspace',
    nameHi: 'मिनिमल वर्कस्पेस',
    subtitle: 'Ultra-clean monochrome desk with zero visual clutter',
    subtitleHi: 'शून्य दृश्य विकर्षण के साथ स्वच्छ कार्यक्षेत्र',
    description:
      'Designed for high-intensity timed practice and distraction-free Pomodoro sprints with crisp typographic contrast.',
    descriptionHi:
      'तीव्र समयबद्ध अभ्यास और विकर्षण-मुक्त पोमोडोरो सत्रों के लिए स्वच्छ कार्यक्षेत्र।',
    unlockRule: { kind: 'starter' },
    unlockRequirementLabel: 'Starter Environment (Available Initially)',
    unlockRequirementLabelHi: 'स्टार्टर वातावरण (प्रारंभ से उपलब्ध)',
    ambientSoundPreset: 'none',
    lightSurfaceClass:
      'bg-gradient-to-br from-white via-slate-50 to-zinc-100/80 border-slate-200 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-zinc-950 dark:via-slate-900 dark:to-zinc-900 dark:border-slate-800 dark:text-slate-100',
    accentBadgeClass:
      'bg-slate-500/15 text-slate-800 dark:bg-slate-400/15 dark:text-slate-200',
    atmosphereTags: ['Zero Clutter', 'High Contrast', 'Sprint Ready'],
  },
  {
    id: 'nature_study',
    rewardId: 'reward_env_nature_study',
    name: 'Nature Study Veranda',
    nameHi: 'प्रकृति अध्ययन बरामदा',
    subtitle: 'Botanical greenery, fresh air, and tranquil emerald tones',
    subtitleHi: 'हरियाली, ताज़ी हवा और शांत पन्ना रंग',
    description:
      'A serene garden veranda surrounded by greenery that keeps long revision marathons refreshing and calm.',
    descriptionHi:
      'हरियाली से घिरा एक शांत अध्ययन स्थान जो लंबे रिवीजन सत्रों को तरोताज़ा रखता है।',
    unlockRule: { kind: 'level_threshold', requiredLevel: 5 },
    unlockRequirementLabel: 'Reach Level 5 (Explorer Rank)',
    unlockRequirementLabelHi: 'लेवल 5 (खोजकर्ता रैंक) तक पहुँचें',
    ambientSoundPreset: 'forest_calm',
    lightSurfaceClass:
      'bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-green-50/70 border-emerald-200/80 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-emerald-950/45 dark:via-slate-900 dark:to-teal-950/40 dark:border-emerald-800/50 dark:text-slate-100',
    accentBadgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
    atmosphereTags: ['Botanical', 'Fresh Calm', 'Level 5 Unlock'],
  },
  {
    id: 'night_sky',
    rewardId: 'reward_env_night_sky',
    name: 'Night Sky Observatory',
    nameHi: 'रात्रि आकाश वेधशाला',
    subtitle: 'Starlit horizon for peaceful late-evening study sessions',
    subtitleHi: 'देर शाम के शांत अध्ययन सत्रों के लिए तारों भरा आकाश',
    description:
      'A tranquil observatory dome overlooking a quiet starlit sky, ideal for night-owl aspirants and deep revision.',
    descriptionHi:
      'तारों भरे आकाश के नीचे एक शांत वेधशाला, रात्रि अध्ययन और गहन रिवीजन के लिए आदर्श।',
    unlockRule: { kind: 'achievement', achievementId: 'ach_week_warrior' },
    unlockRequirementLabel: 'Unlock "Week Warrior" (7-Day Streak)',
    unlockRequirementLabelHi: '"साप्ताहिक योद्धा" (7-दिन स्ट्रीक) अनलॉक करें',
    ambientSoundPreset: 'night_breeze',
    lightSurfaceClass:
      'bg-gradient-to-br from-indigo-50/85 via-slate-100 to-blue-50/80 border-indigo-200/80 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-slate-950 dark:via-indigo-950/50 dark:to-slate-900 dark:border-indigo-800/60 dark:text-slate-100',
    accentBadgeClass:
      'bg-indigo-500/15 text-indigo-800 dark:bg-indigo-400/15 dark:text-indigo-200',
    atmosphereTags: ['Starlight', 'Night Owl', 'Streak Reward'],
  },
  {
    id: 'university_study_hall',
    rewardId: 'reward_env_university_hall',
    name: 'University Study Hall',
    nameHi: 'विश्वविद्यालय अध्ययन सभागार',
    subtitle: 'Classic heritage campus hall with arched windows',
    subtitleHi: 'मेहराबदार खिड़कियों वाला क्लासिक विश्वविद्यालय सभागार',
    description:
      'Step into a timeless university honours hall crafted for serious competitive exam and semester preparation.',
    descriptionHi:
      'गंभीर प्रतियोगी परीक्षा और सेमेस्टर की तैयारी के लिए निर्मित एक क्लासिक विश्वविद्यालय अध्ययन सभागार।',
    unlockRule: { kind: 'achievement', achievementId: 'ach_focus_starter' },
    unlockRequirementLabel: 'Unlock "Focus Starter" (5 Hours Focus Time)',
    unlockRequirementLabelHi: '"फ़ोकस स्टार्टर" (5 घंटे फ़ोकस समय) अनलॉक करें',
    ambientSoundPreset: 'library_hum',
    lightSurfaceClass:
      'bg-gradient-to-br from-orange-50/75 via-amber-50/60 to-slate-100 border-orange-200/80 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-slate-900 dark:via-orange-950/35 dark:to-stone-950 dark:border-orange-800/50 dark:text-slate-100',
    accentBadgeClass:
      'bg-orange-500/15 text-orange-800 dark:bg-orange-400/15 dark:text-orange-200',
    atmosphereTags: ['Heritage Campus', 'Honours Hall', 'Focus Reward'],
  },
  {
    id: 'cyber_study_room',
    rewardId: 'reward_env_cyber_study',
    name: 'Cyber Study Lab',
    nameHi: 'साइबर स्टडी लैब',
    subtitle: 'Futuristic high-precision command desk with teal accents',
    subtitleHi: 'टील एक्सेंट के साथ आधुनिक हाई-प्रिसीजन कमांड डेस्क',
    description:
      'A sleek, modern engineering and analytics study station built for rapid mock testing and precision recall.',
    descriptionHi:
      'तीव्र मॉक टेस्टिंग और सटीक रिवीजन के लिए बनाया गया आधुनिक इंजीनियरिंग व एनालिटिक्स स्टडी स्टेशन।',
    unlockRule: { kind: 'achievement', achievementId: 'ach_question_explorer' },
    unlockRequirementLabel: 'Unlock "Question Explorer" (25 Unique Questions)',
    unlockRequirementLabelHi: '"प्रश्न खोजकर्ता" (25 अद्वितीय प्रश्न) अनलॉक करें',
    ambientSoundPreset: 'none',
    lightSurfaceClass:
      'bg-gradient-to-br from-teal-50/85 via-cyan-50/60 to-slate-100 border-teal-300/80 text-slate-900',
    darkSurfaceClass:
      'dark:bg-gradient-to-br dark:from-slate-950 dark:via-teal-950/45 dark:to-cyan-950/35 dark:border-teal-700/60 dark:text-slate-100',
    accentBadgeClass:
      'bg-teal-500/15 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200',
    atmosphereTags: ['Precision Lab', 'Teal Command', 'Practice Reward'],
  },
];

export const REWARD_CATALOGUE: RewardItemDefinition[] = [
  // Starter Titles & Frames
  {
    id: 'reward_title_dedicated_aspirant',
    name: 'Dedicated Aspirant Title',
    nameHi: 'समर्पित अभ्यर्थी उपाधि',
    description: 'Starter profile title available to every ZUSTUDY student.',
    descriptionHi: 'प्रत्येक ZUSTUDY विद्यार्थी के लिए उपलब्ध प्रारंभिक प्रोफ़ाइल उपाधि।',
    category: 'profile_title',
    rarity: 'bronze',
    unlockRule: { kind: 'starter' },
    unlockRequirementLabel: 'Starter Reward',
    unlockRequirementLabelHi: 'स्टार्टर पुरस्कार',
    previewColor: 'slate',
    iconKey: 'Award',
    assetKey: 'Dedicated Aspirant',
  },
  {
    id: 'reward_frame_starter_ring',
    name: 'Classic Slate Ring',
    nameHi: 'क्लासिक स्लेट रिंग',
    description: 'Clean starter avatar ring.',
    descriptionHi: 'स्वच्छ स्टार्टर अवतार रिंग।',
    category: 'avatar_frame',
    rarity: 'bronze',
    unlockRule: { kind: 'starter' },
    unlockRequirementLabel: 'Starter Reward',
    unlockRequirementLabelHi: 'स्टार्टर पुरस्कार',
    previewColor: 'slate',
    iconKey: 'Circle',
    assetKey: 'frame_starter_ring',
  },
  {
    id: 'reward_theme_classic_paper',
    name: 'Classic Academic Theme',
    nameHi: 'क्लासिक अकादमिक थीम',
    description: 'Clean academic profile banner.',
    descriptionHi: 'स्वच्छ शैक्षणिक प्रोफ़ाइल बैनर।',
    category: 'profile_theme',
    rarity: 'bronze',
    unlockRule: { kind: 'starter' },
    unlockRequirementLabel: 'Starter Reward',
    unlockRequirementLabelHi: 'स्टार्टर पुरस्कार',
    previewColor: 'sky',
    iconKey: 'Layout',
    assetKey: 'theme_classic_academic',
  },

  // XP & Level Cosmetics
  {
    id: 'reward_acc_fountain_pen',
    name: 'Scholar Fountain Pen',
    nameHi: 'विद्वान फाउंटेन पेन',
    description: 'Unlockable pocket fountain pen accessory for your avatar.',
    descriptionHi: 'आपके अवतार के लिए क्लासिक फाउंटेन पेन एक्सेसरी।',
    category: 'avatar_accessory',
    rarity: 'bronze',
    unlockRule: { kind: 'xp_threshold', requiredXp: 100 },
    unlockRequirementLabel: 'Earn 100 Total XP',
    unlockRequirementLabelHi: '100 कुल XP अर्जित करें',
    previewColor: 'amber',
    iconKey: 'PenTool',
    assetKey: 'fountain_pen',
  },
  {
    id: 'reward_acc_star_pin',
    name: 'Rising Star Lapel Pin',
    nameHi: 'राइजिंग स्टार पिन',
    description: 'Golden lapel pin awarded at 250 XP.',
    descriptionHi: '250 XP पर प्रदान किया जाने वाला गोल्डन स्टार पिन।',
    category: 'avatar_accessory',
    rarity: 'bronze',
    unlockRule: { kind: 'xp_threshold', requiredXp: 250 },
    unlockRequirementLabel: 'Earn 250 Total XP',
    unlockRequirementLabelHi: '250 कुल XP अर्जित करें',
    previewColor: 'amber',
    iconKey: 'Star',
    assetKey: 'star_pin',
  },
  {
    id: 'reward_title_explorer',
    name: 'Syllabus Explorer Title',
    nameHi: 'पाठ्यक्रम खोजकर्ता उपाधि',
    description: 'Profile title unlocked upon reaching Level 5 (Explorer).',
    descriptionHi: 'लेवल 5 (खोजकर्ता) पर पहुँचने पर अनलॉक होने वाली प्रोफ़ाइल उपाधि।',
    category: 'profile_title',
    rarity: 'silver',
    unlockRule: { kind: 'level_threshold', requiredLevel: 5 },
    unlockRequirementLabel: 'Reach Level 5',
    unlockRequirementLabelHi: 'लेवल 5 तक पहुँचें',
    previewColor: 'sky',
    iconKey: 'Compass',
    assetKey: 'Syllabus Explorer',
  },
  {
    id: 'reward_env_nature_study',
    name: 'Nature Study Veranda Environment',
    nameHi: 'प्रकृति अध्ययन बरामदा वातावरण',
    description: 'Botanical study atmosphere unlocked at Level 5.',
    descriptionHi: 'लेवल 5 पर अनलॉक होने वाला शांत हरियाली युक्त अध्ययन वातावरण।',
    category: 'study_environment',
    rarity: 'silver',
    unlockRule: { kind: 'level_threshold', requiredLevel: 5 },
    unlockRequirementLabel: 'Reach Level 5',
    unlockRequirementLabelHi: 'लेवल 5 तक पहुँचें',
    previewColor: 'emerald',
    iconKey: 'Trees',
    assetKey: 'nature_study',
  },
  {
    id: 'reward_frame_explorer_compass',
    name: 'Explorer Compass Frame',
    nameHi: 'खोजकर्ता कंपास फ्रेम',
    description: 'Teal & sky metallic avatar frame unlocked at Level 10.',
    descriptionHi: 'लेवल 10 पर अनलॉक होने वाला टील और स्काई अवतार फ्रेम।',
    category: 'avatar_frame',
    rarity: 'silver',
    unlockRule: { kind: 'level_threshold', requiredLevel: 10 },
    unlockRequirementLabel: 'Reach Level 10',
    unlockRequirementLabelHi: 'लेवल 10 तक पहुँचें',
    previewColor: 'teal',
    iconKey: 'Compass',
    assetKey: 'frame_explorer_compass',
  },
  {
    id: 'reward_acc_compass_badge',
    name: 'Navigator Compass Emblem',
    nameHi: 'नेविगेटर कंपास प्रतीक',
    description: 'Avatar emblem unlocked at Level 15.',
    descriptionHi: 'लेवल 15 पर अनलॉक होने वाला कंपास प्रतीक।',
    category: 'avatar_accessory',
    rarity: 'silver',
    unlockRule: { kind: 'level_threshold', requiredLevel: 15 },
    unlockRequirementLabel: 'Reach Level 15',
    unlockRequirementLabelHi: 'लेवल 15 तक पहुँचें',
    previewColor: 'sky',
    iconKey: 'Sparkles',
    assetKey: 'compass_badge',
  },
  {
    id: 'reward_title_relentless_scholar',
    name: 'Relentless Scholar Title',
    nameHi: 'अथक विद्वान उपाधि',
    description: 'Prestigious profile title unlocked at Level 20.',
    descriptionHi: 'लेवल 20 पर अनलॉक होने वाली प्रतिष्ठित प्रोफ़ाइल उपाधि।',
    category: 'profile_title',
    rarity: 'gold',
    unlockRule: { kind: 'level_threshold', requiredLevel: 20 },
    unlockRequirementLabel: 'Reach Level 20',
    unlockRequirementLabelHi: 'लेवल 20 तक पहुँचें',
    previewColor: 'emerald',
    iconKey: 'GraduationCap',
    assetKey: 'Relentless Scholar',
  },
  {
    id: 'reward_acc_owl_emblem',
    name: 'Athena Owl Scholar Crest',
    nameHi: 'विद्वान उल्लू क्रेस्ट',
    description: 'Wisdom owl crest unlocked at Level 25.',
    descriptionHi: 'लेवल 25 पर अनलॉक होने वाला प्रज्ञा क्रेस्ट।',
    category: 'avatar_accessory',
    rarity: 'gold',
    unlockRule: { kind: 'level_threshold', requiredLevel: 25 },
    unlockRequirementLabel: 'Reach Level 25',
    unlockRequirementLabelHi: 'लेवल 25 तक पहुँचें',
    previewColor: 'amber',
    iconKey: 'Shield',
    assetKey: 'owl_emblem',
  },
  {
    id: 'reward_frame_scholar_laurel',
    name: 'Scholar Emerald Laurel Frame',
    nameHi: 'विद्वान पन्ना लॉरेल फ्रेम',
    description: 'Emerald laurel avatar frame unlocked at Level 30.',
    descriptionHi: 'लेवल 30 पर अनलॉक होने वाला पन्ना लॉरेल अवतार फ्रेम।',
    category: 'avatar_frame',
    rarity: 'gold',
    unlockRule: { kind: 'level_threshold', requiredLevel: 30 },
    unlockRequirementLabel: 'Reach Level 30',
    unlockRequirementLabelHi: 'लेवल 30 तक पहुँचें',
    previewColor: 'emerald',
    iconKey: 'Award',
    assetKey: 'frame_scholar_laurel',
  },
  {
    id: 'reward_frame_master_crest',
    name: 'Master Gold Crest Frame',
    nameHi: 'मास्टर स्वर्ण क्रेस्ट फ्रेम',
    description: 'Radiant gold avatar frame unlocked at Level 50.',
    descriptionHi: 'लेवल 50 पर अनलॉक होने वाला स्वर्ण अवतार फ्रेम।',
    category: 'avatar_frame',
    rarity: 'gold',
    unlockRule: { kind: 'level_threshold', requiredLevel: 50 },
    unlockRequirementLabel: 'Reach Level 50',
    unlockRequirementLabelHi: 'लेवल 50 तक पहुँचें',
    previewColor: 'amber',
    iconKey: 'Crown',
    assetKey: 'frame_master_crest',
  },
  {
    id: 'reward_theme_aurora_horizon',
    name: 'Aurora Horizon Profile Theme',
    nameHi: 'ऑरोरा क्षितिज प्रोफ़ाइल थीम',
    description: 'Emerald and teal profile banner unlocked at 2,500 XP.',
    descriptionHi: '2,500 XP पर अनलॉक होने वाली पन्ना और टील प्रोफ़ाइल थीम।',
    category: 'profile_theme',
    rarity: 'gold',
    unlockRule: { kind: 'xp_threshold', requiredXp: 2500 },
    unlockRequirementLabel: 'Earn 2,500 Total XP',
    unlockRequirementLabelHi: '2,500 कुल XP अर्जित करें',
    previewColor: 'teal',
    iconKey: 'Sparkles',
    assetKey: 'theme_aurora_horizon',
  },
  {
    id: 'reward_theme_grandmaster_gold',
    name: 'Grandmaster Imperial Theme',
    nameHi: 'ग्रैंडमास्टर स्वर्ण प्रोफ़ाइल थीम',
    description: 'Pinnacle gold & obsidian profile theme unlocked at Level 100.',
    descriptionHi: 'लेवल 100 पर अनलॉक होने वाली सर्वोच्च ग्रैंडमास्टर प्रोफ़ाइल थीम।',
    category: 'profile_theme',
    rarity: 'diamond',
    unlockRule: { kind: 'level_threshold', requiredLevel: 100 },
    unlockRequirementLabel: 'Reach Level 100',
    unlockRequirementLabelHi: 'लेवल 100 तक पहुँचें',
    previewColor: 'amber',
    iconKey: 'Crown',
    assetKey: 'theme_grandmaster_gold',
  },
  {
    id: 'reward_frame_grandmaster_halo',
    name: 'Grandmaster Diamond Halo Frame',
    nameHi: 'ग्रैंडमास्टर डायमंड हेलो फ्रेम',
    description: 'Diamond-tier avatar halo unlocked at Level 100.',
    descriptionHi: 'लेवल 100 पर अनलॉक होने वाला डायमंड अवतार फ्रेम।',
    category: 'avatar_frame',
    rarity: 'diamond',
    unlockRule: { kind: 'level_threshold', requiredLevel: 100 },
    unlockRequirementLabel: 'Reach Level 100',
    unlockRequirementLabelHi: 'लेवल 100 तक पहुँचें',
    previewColor: 'amber',
    iconKey: 'Gem',
    assetKey: 'frame_grandmaster_halo',
  },
  {
    id: 'reward_acc_grandmaster_crest',
    name: 'ZUSTUDY Grandmaster Insignia',
    nameHi: 'ZUSTUDY ग्रैंडमास्टर प्रतीक',
    description: 'Ultimate avatar insignia unlocked at 10,000 XP.',
    descriptionHi: '10,000 XP पर अनलॉक होने वाला सर्वोच्च ग्रैंडमास्टर प्रतीक।',
    category: 'avatar_accessory',
    rarity: 'diamond',
    unlockRule: { kind: 'xp_threshold', requiredXp: 10000 },
    unlockRequirementLabel: 'Earn 10,000 Total XP',
    unlockRequirementLabelHi: '10,000 कुल XP अर्जित करें',
    previewColor: 'amber',
    iconKey: 'Trophy',
    assetKey: 'grandmaster_crest',
  },

  // Achievement-Linked Environment & Title Unlocks
  {
    id: 'reward_env_night_sky',
    name: 'Night Sky Observatory Environment',
    nameHi: 'रात्रि आकाश वेधशाला वातावरण',
    description: 'Starlit observatory study atmosphere unlocked by Week Warrior.',
    descriptionHi: '"साप्ताहिक योद्धा" उपलब्धि से अनलॉक होने वाला तारों भरा अध्ययन वातावरण।',
    category: 'study_environment',
    rarity: 'silver',
    unlockRule: { kind: 'achievement', achievementId: 'ach_week_warrior' },
    unlockRequirementLabel: 'Unlock "Week Warrior" Achievement',
    unlockRequirementLabelHi: '"साप्ताहिक योद्धा" उपलब्धि अनलॉक करें',
    previewColor: 'indigo',
    iconKey: 'Moon',
    assetKey: 'night_sky',
  },
  {
    id: 'reward_env_university_hall',
    name: 'University Study Hall Environment',
    nameHi: 'विश्वविद्यालय अध्ययन सभागार वातावरण',
    description: 'Classic university honours hall unlocked by Focus Starter.',
    descriptionHi: '"फ़ोकस स्टार्टर" उपलब्धि से अनलॉक होने वाला विश्वविद्यालय अध्ययन सभागार।',
    category: 'study_environment',
    rarity: 'silver',
    unlockRule: { kind: 'achievement', achievementId: 'ach_focus_starter' },
    unlockRequirementLabel: 'Unlock "Focus Starter" Achievement',
    unlockRequirementLabelHi: '"फ़ोकस स्टार्टर" उपलब्धि अनलॉक करें',
    previewColor: 'orange',
    iconKey: 'Building2',
    assetKey: 'university_study_hall',
  },
  {
    id: 'reward_env_cyber_study',
    name: 'Cyber Study Lab Environment',
    nameHi: 'साइबर स्टडी लैब वातावरण',
    description: 'High-precision analytics desk unlocked by Question Explorer.',
    descriptionHi: '"प्रश्न खोजकर्ता" उपलब्धि से अनलॉक होने वाला आधुनिक स्टडी लैब।',
    category: 'study_environment',
    rarity: 'silver',
    unlockRule: { kind: 'achievement', achievementId: 'ach_question_explorer' },
    unlockRequirementLabel: 'Unlock "Question Explorer" Achievement',
    unlockRequirementLabelHi: '"प्रश्न खोजकर्ता" उपलब्धि अनलॉक करें',
    previewColor: 'teal',
    iconKey: 'Cpu',
    assetKey: 'cyber_study_room',
  },
  {
    id: 'reward_title_memory_architect',
    name: 'Memory Architect Title',
    nameHi: 'स्मृति शिल्पी उपाधि',
    description: 'Unlocked by completing Recall Builder (25 revision reviews).',
    descriptionHi: '"स्मृति निर्माता" (25 रिवीजन) पूरा करने पर अनलॉक होने वाली उपाधि।',
    category: 'profile_title',
    rarity: 'gold',
    unlockRule: { kind: 'achievement', achievementId: 'ach_recall_builder' },
    unlockRequirementLabel: 'Unlock "Recall Builder" Achievement',
    unlockRequirementLabelHi: '"स्मृति निर्माता" उपलब्धि अनलॉक करें',
    previewColor: 'indigo',
    iconKey: 'Brain',
    assetKey: 'Memory Architect',
  },
  {
    id: 'reward_showcase_slot_6',
    name: '6-Slot Achievement Showcase Expansion',
    nameHi: '6-स्लॉट उपलब्धि शोकेस विस्तार',
    description: 'Expands your profile Achievement Showcase capacity to 6 pinned badges.',
    descriptionHi: 'आपके प्रोफ़ाइल उपलब्धि शोकेस की क्षमता को 6 बैज तक बढ़ाता है।',
    category: 'showcase_slot',
    rarity: 'silver',
    unlockRule: { kind: 'xp_threshold', requiredXp: 500 },
    unlockRequirementLabel: 'Earn 500 Total XP',
    unlockRequirementLabelHi: '500 कुल XP अर्जित करें',
    previewColor: 'emerald',
    iconKey: 'LayoutGrid',
    assetKey: '6',
  },

  // ZUSTUDY Pro Collection Exclusive Cosmetics
  {
    id: 'reward_frame_cosmic_nebula',
    name: 'Cosmic Nebula Pro Frame',
    nameHi: 'कॉस्मिक नेबुला प्रो फ्रेम',
    description: 'Celestial violet and starlight avatar ring from the ZUSTUDY Pro Collection.',
    descriptionHi: 'ZUSTUDY प्रो कलेक्शन का कॉस्मिक नेबुला अवतार फ्रेम।',
    category: 'avatar_frame',
    rarity: 'diamond',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'indigo',
    iconKey: 'Sparkles',
    assetKey: 'frame_cosmic_nebula',
  },
  {
    id: 'reward_frame_diamond_prism',
    name: 'Diamond Prism Pro Frame',
    nameHi: 'डायमंड प्रिज्म प्रो फ्रेम',
    description: 'Iridescent cyan prism avatar frame exclusive to ZUSTUDY Pro members.',
    descriptionHi: 'ZUSTUDY प्रो सदस्यों के लिए विशेष डायमंड प्रिज्म अवतार फ्रेम।',
    category: 'avatar_frame',
    rarity: 'diamond',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'sky',
    iconKey: 'Gem',
    assetKey: 'frame_diamond_prism',
  },
  {
    id: 'reward_frame_neon_cyber',
    name: 'Neon Cyber Pro Frame',
    nameHi: 'नियॉन साइबर प्रो फ्रेम',
    description: 'Futuristic neon magenta and electric cyan frame from the Pro Collection.',
    descriptionHi: 'प्रो कलेक्शन का आधुनिक नियॉन साइबर अवतार फ्रेम।',
    category: 'avatar_frame',
    rarity: 'gold',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'teal',
    iconKey: 'Cpu',
    assetKey: 'frame_neon_cyber',
  },
  {
    id: 'reward_frame_golden_elite',
    name: 'Golden Elite Pro Frame',
    nameHi: 'गोल्डन एलीट प्रो फ्रेम',
    description: 'Regal brushed-gold frame reserved for the ZUSTUDY Pro Collection.',
    descriptionHi: 'ZUSTUDY प्रो कलेक्शन के लिए आरक्षित गोल्डन एलीट फ्रेम।',
    category: 'avatar_frame',
    rarity: 'gold',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'amber',
    iconKey: 'Crown',
    assetKey: 'frame_golden_elite',
  },
  {
    id: 'reward_acc_cosmic_aura',
    name: 'Cosmic Halo Aura',
    nameHi: 'कॉस्मिक हेलो ऑरा',
    description: 'Glowing celestial halo aura emblem from the ZUSTUDY Pro Collection.',
    descriptionHi: 'ZUSTUDY प्रो कलेक्शन का चमकदार कॉस्मिक हेलो ऑरा प्रतीक।',
    category: 'avatar_accessory',
    rarity: 'diamond',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'indigo',
    iconKey: 'Sparkles',
    assetKey: 'cosmic_aura',
  },
  {
    id: 'reward_acc_starlight_particles',
    name: 'Starlight Orbit Emblem',
    nameHi: 'स्टारलाइट ऑर्बिट प्रतीक',
    description: 'Luminous starlight constellation emblem exclusive to ZUSTUDY Pro.',
    descriptionHi: 'ZUSTUDY प्रो सदस्यों के लिए विशेष स्टारलाइट ऑर्बिट प्रतीक।',
    category: 'avatar_accessory',
    rarity: 'gold',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'sky',
    iconKey: 'Star',
    assetKey: 'starlight_particles',
  },
  {
    id: 'reward_acc_royal_scholar_brooch',
    name: 'Royal Pro Insignia',
    nameHi: 'रॉयल प्रो प्रतीक',
    description: 'Distinguished royal scholar brooch included with ZUSTUDY Pro.',
    descriptionHi: 'ZUSTUDY प्रो में शामिल प्रतिष्ठित रॉयल प्रो प्रतीक।',
    category: 'avatar_accessory',
    rarity: 'gold',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'amber',
    iconKey: 'Award',
    assetKey: 'royal_scholar_brooch',
  },
  {
    id: 'reward_title_pro_luminary',
    name: 'ZUSTUDY Pro Luminary Title',
    nameHi: 'ZUSTUDY प्रो लूमिनरी उपाधि',
    description: 'Exclusive profile title available to active ZUSTUDY Pro scholars.',
    descriptionHi: 'सक्रिय ZUSTUDY प्रो विद्यार्थियों के लिए विशेष प्रोफ़ाइल उपाधि।',
    category: 'profile_title',
    rarity: 'diamond',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'amber',
    iconKey: 'Crown',
    assetKey: 'ZUSTUDY Pro Luminary',
  },
  {
    id: 'reward_theme_sakura_dawn',
    name: 'Sakura Dawn',
    nameHi: 'सकुरा सवेरा',
    description: 'A soft rose, peach and lavender profile banner.',
    descriptionHi: 'गुलाबी, पीच और लैवेंडर रंगों वाला प्रोफ़ाइल बैनर।',
    category: 'profile_theme',
    rarity: 'silver',
    unlockRule: { kind: 'xp_threshold', requiredXp: 750 },
    unlockRequirementLabel: 'Earn 750 total XP',
    unlockRequirementLabelHi: 'कुल 750 XP कमाएँ',
    previewColor: 'rose',
    iconKey: 'Sparkles',
    assetKey: 'theme_sakura_dawn',
  },
  {
    id: 'reward_theme_amethyst_eclipse',
    name: 'Amethyst Eclipse',
    nameHi: 'अमेथिस्ट ग्रहण',
    description: 'A jewel-toned violet, sapphire and midnight profile banner.',
    descriptionHi: 'बैंगनी, नीलम और गहरे नीले रंगों वाला प्रोफ़ाइल बैनर।',
    category: 'profile_theme',
    rarity: 'gold',
    unlockRule: { kind: 'level_threshold', requiredLevel: 15 },
    unlockRequirementLabel: 'Reach Level 15',
    unlockRequirementLabelHi: 'स्तर 15 तक पहुँचें',
    previewColor: 'violet',
    iconKey: 'Moon',
    assetKey: 'theme_amethyst_eclipse',
  },
  {
    id: 'reward_theme_pro_celestial',
    name: 'Celestial Pro Profile Theme',
    nameHi: 'सेलेस्टियल प्रो प्रोफ़ाइल थीम',
    description: 'Deep cosmic indigo and gold profile theme from the ZUSTUDY Pro Collection.',
    descriptionHi: 'ZUSTUDY प्रो कलेक्शन की गहरी कॉस्मिक इंडिगो और गोल्ड प्रोफ़ाइल थीम।',
    category: 'profile_theme',
    rarity: 'diamond',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Included with ZUSTUDY Pro',
    unlockRequirementLabelHi: 'ZUSTUDY प्रो में शामिल',
    previewColor: 'indigo',
    iconKey: 'Sparkles',
    assetKey: 'theme_pro_celestial',
  },
  {
    id: 'reward_theme_community_scholar',
    name: 'Community Profile Theme',
    nameHi: 'कम्युनिटी प्रोफ़ाइल थीम',
    description: 'Warm editorial community card palette unlockable via the Z-Coins Rewards Shop.',
    descriptionHi: 'Z-Coins रिवॉर्ड्स शॉप से अनलॉक होने वाली विशेष कम्युनिटी प्रोफ़ाइल थीम।',
    category: 'profile_theme',
    rarity: 'silver',
    unlockRule: { kind: 'pro' },
    unlockRequirementLabel: 'Available in Z-Coins Rewards Shop (500 Z-Coins)',
    unlockRequirementLabelHi: 'Z-Coins रिवॉर्ड्स शॉप में उपलब्ध (500 Z-Coins)',
    previewColor: 'amber',
    iconKey: 'Palette',
    assetKey: 'theme_community_scholar',
  },
];

const PRO_AVATAR_OPTION_SETS: Partial<
  Record<keyof StudentAvatarConfig, ReadonlySet<string>>
> = {
  hairStyle: new Set<StudentAvatarConfig['hairStyle']>([
    'pro_cyber_fade',
    'pro_royal_waves',
  ]),
  outfitStyle: new Set<StudentAvatarConfig['outfitStyle']>([
    'pro_commander_coat',
    'pro_astronaut_suit',
  ]),
  accessory: new Set<StudentAvatarConfig['accessory']>([
    'cosmic_aura',
    'starlight_particles',
    'royal_scholar_brooch',
  ]),
  backgroundStyle: new Set<StudentAvatarConfig['backgroundStyle']>([
    'cosmic_odyssey',
    'neon_synthwave',
  ]),
  frameId: new Set<StudentAvatarConfig['frameId']>([
    'frame_cosmic_nebula',
    'frame_diamond_prism',
    'frame_neon_cyber',
    'frame_golden_elite',
  ]),
};

export function isProAvatarCosmeticOption<K extends keyof StudentAvatarConfig>(
  field: K,
  value: StudentAvatarConfig[K],
): boolean {
  const optionSet = PRO_AVATAR_OPTION_SETS[field];
  return optionSet ? optionSet.has(String(value)) : false;
}

export function hasProAvatarCosmeticsInConfig(
  config: StudentAvatarConfig,
): boolean {
  return (
    isProAvatarCosmeticOption('hairStyle', config.hairStyle) ||
    isProAvatarCosmeticOption('outfitStyle', config.outfitStyle) ||
    isProAvatarCosmeticOption('accessory', config.accessory) ||
    isProAvatarCosmeticOption('backgroundStyle', config.backgroundStyle) ||
    isProAvatarCosmeticOption('frameId', config.frameId)
  );
}

export function isProExclusiveRewardId(rewardId: string): boolean {
  const def = REWARD_CATALOGUE.find((item) => item.id === rewardId);
  return def?.unlockRule.kind === 'pro';
}

export function createDefaultAvatarConfig(): StudentAvatarConfig {
  return {
    baseStyle: 'scholar',
    skinTone: 'golden_sand',
    hairStyle: 'short_neat',
    hairColor: 'jet_black',
    outfitStyle: 'hoodie',
    outfitColor: 'cobalt',
    glasses: 'none',
    headwear: 'none',
    accessory: 'none',
    backgroundStyle: 'sky_breeze',
    frameId: 'frame_starter_ring',
  };
}

export function createDefaultPersonalizationProfile(
  displayName = 'Student',
): StudentPersonalizationProfile {
  return {
    userId: DEMO_USER_ID,
    displayName,
    bioStatus: 'Focused on daily consistency and conceptual clarity.',
    academicFocus: 'Competitive & Academic Preparation',
    favoriteSubjectIds: [],
    equippedTitleId: 'reward_title_dedicated_aspirant',
    equippedProfileThemeId: 'reward_theme_classic_paper',
    equippedEnvironmentId: 'cozy_study_desk',
    showcaseAchievementIds: [],
    avatar: createDefaultAvatarConfig(),
    preferences: {
      celebrationsEnabled: true,
      achievementNotificationsEnabled: true,
      soundEffectsEnabled: false,
      showDashboardXpWidget: true,
      ambientSoundVolume: 35,
    },
    acknowledgedLevelUpLevel: 1,
    updatedAt: new Date(0).toISOString(),
  };
}

export function isRewardRuleSatisfied(
  rule: RewardItemDefinition['unlockRule'],
  params: {
    totalXp: number;
    currentLevel: number;
    unlockedAchievementIds: Set<string>;
  },
): { satisfied: boolean; progressPercentage: number } {
  switch (rule.kind) {
    case 'starter':
      return { satisfied: true, progressPercentage: 100 };
    case 'xp_threshold': {
      const satisfied = params.totalXp >= rule.requiredXp;
      const pct = satisfied
        ? 100
        : Math.min(
            99,
            Math.round((params.totalXp / Math.max(1, rule.requiredXp)) * 100),
          );
      return { satisfied, progressPercentage: pct };
    }
    case 'level_threshold': {
      const satisfied = params.currentLevel >= rule.requiredLevel;
      const pct = satisfied
        ? 100
        : Math.min(
            99,
            Math.round(
              (params.currentLevel / Math.max(1, rule.requiredLevel)) * 100,
            ),
          );
      return { satisfied, progressPercentage: pct };
    }
    case 'achievement': {
      const satisfied = params.unlockedAchievementIds.has(rule.achievementId);
      return { satisfied, progressPercentage: satisfied ? 100 : 0 };
    }
    case 'pro': {
      const isPro = useMembershipStore.getState().isPro();
      return { satisfied: isPro, progressPercentage: isPro ? 100 : 0 };
    }
  }
}

export function evaluateUnlockedRewards(params: {
  totalXp: number;
  currentLevel: number;
  unlockedAchievements: UnlockedAchievementRecord[];
  existingUnlockedRewards: UnlockedRewardRecord[];
  profile: StudentPersonalizationProfile;
}): EvaluatedRewardItem[] {
  const unlockedAchievementIds = new Set(
    params.unlockedAchievements.map((a) => a.achievementId),
  );
  const existingMap = new Map(
    params.existingUnlockedRewards.map((r) => [r.rewardId, r]),
  );

  const activeUserId =
    params.profile.userId || useAuthStore.getState().user?.id || DEMO_USER_ID;

  return REWARD_CATALOGUE.map((definition) => {
    const existing = existingMap.get(definition.id);
    const { satisfied, progressPercentage } = isRewardRuleSatisfied(
      definition.unlockRule,
      {
        totalXp: params.totalXp,
        currentLevel: params.currentLevel,
        unlockedAchievementIds,
      },
    );
    const permanentlyOwnedViaCoins =
      hasPermanentCosmeticOwnershipSync(activeUserId, definition.id) ||
      hasPermanentCosmeticOwnershipSync(activeUserId, definition.assetKey);

    const isUnlocked =
      definition.unlockRule.kind === 'pro'
        ? satisfied || permanentlyOwnedViaCoins
        : Boolean(existing) || satisfied || permanentlyOwnedViaCoins;

    const isEquipped =
      params.profile.equippedTitleId === definition.id ||
      params.profile.equippedProfileThemeId === definition.id ||
      params.profile.equippedEnvironmentId === definition.assetKey ||
      params.profile.avatar.frameId === definition.assetKey ||
      params.profile.avatar.accessory === definition.assetKey;

    return {
      definition,
      isUnlocked,
      unlockedAt: existing?.unlockedAt ?? null,
      isEquipped,
      progressPercentage: isUnlocked ? 100 : progressPercentage,
    };
  });
}

export function isEnvironmentUnlocked(
  environmentId: VirtualStudyEnvironmentId,
  evaluatedRewards: EvaluatedRewardItem[],
): boolean {
  const env = VIRTUAL_STUDY_ENVIRONMENTS.find((e) => e.id === environmentId);
  if (!env) return false;
  if (env.unlockRule.kind === 'starter') return true;
  const reward = evaluatedRewards.find((r) => r.definition.id === env.rewardId);
  return Boolean(reward?.isUnlocked);
}

export function isAvatarItemUnlocked(
  assetKey: string,
  evaluatedRewards: EvaluatedRewardItem[],
): boolean {
  if (
    assetKey === 'none' ||
    assetKey === 'frame_none' ||
    assetKey === 'frame_starter_ring'
  ) {
    return true;
  }
  const activeUserId = useAuthStore.getState().user?.id || DEMO_USER_ID;
  if (hasPermanentCosmeticOwnershipSync(activeUserId, assetKey)) {
    return true;
  }
  const matchingReward = evaluatedRewards.find(
    (r) => r.definition.assetKey === assetKey,
  );
  if (!matchingReward) {
    for (const set of Object.values(PRO_AVATAR_OPTION_SETS)) {
      if (set?.has(assetKey)) {
        return useMembershipStore.getState().isPro();
      }
    }
    // Base attributes (hair, skin, outfit, etc.) without a reward gate are unlocked by default
    return true;
  }
  if (matchingReward.definition.unlockRule.kind === 'pro') {
    return (
      matchingReward.isUnlocked ||
      useMembershipStore.getState().isPro() ||
      hasPermanentCosmeticOwnershipSync(activeUserId, matchingReward.definition.id)
    );
  }
  return matchingReward.isUnlocked;
}

export function sanitizePersonalizationEquipment(
  profile: StudentPersonalizationProfile,
  evaluatedRewards: EvaluatedRewardItem[],
): StudentPersonalizationProfile {
  const defaults = createDefaultPersonalizationProfile(profile.displayName);

  const isRewardUnlocked = (rewardId: string | undefined) => {
    if (!rewardId) return false;
    const item = evaluatedRewards.find((r) => r.definition.id === rewardId);
    return item ? item.isUnlocked : false;
  };

  const equippedTitleId = isRewardUnlocked(profile.equippedTitleId)
    ? profile.equippedTitleId
    : defaults.equippedTitleId;

  const equippedProfileThemeId =
    profile.equippedProfileThemeId && isRewardUnlocked(profile.equippedProfileThemeId)
      ? profile.equippedProfileThemeId
      : defaults.equippedProfileThemeId;

  const equippedEnvironmentId = isEnvironmentUnlocked(
    profile.equippedEnvironmentId,
    evaluatedRewards,
  )
    ? profile.equippedEnvironmentId
    : defaults.equippedEnvironmentId;

  const frameId = isAvatarItemUnlocked(profile.avatar.frameId, evaluatedRewards)
    ? profile.avatar.frameId
    : defaults.avatar.frameId;

  const accessory = isAvatarItemUnlocked(
    profile.avatar.accessory,
    evaluatedRewards,
  )
    ? profile.avatar.accessory
    : defaults.avatar.accessory;

  const hairStyle = isAvatarItemUnlocked(profile.avatar.hairStyle, evaluatedRewards)
    ? profile.avatar.hairStyle
    : defaults.avatar.hairStyle;

  const outfitStyle = isAvatarItemUnlocked(profile.avatar.outfitStyle, evaluatedRewards)
    ? profile.avatar.outfitStyle
    : defaults.avatar.outfitStyle;

  const backgroundStyle = isAvatarItemUnlocked(
    profile.avatar.backgroundStyle,
    evaluatedRewards,
  )
    ? profile.avatar.backgroundStyle
    : defaults.avatar.backgroundStyle;

  return {
    ...profile,
    equippedTitleId,
    equippedProfileThemeId,
    equippedEnvironmentId,
    avatar: {
      ...profile.avatar,
      hairStyle,
      outfitStyle,
      backgroundStyle,
      frameId,
      accessory,
    },
  };
}
