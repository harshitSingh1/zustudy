import React, { useId } from 'react';
import type {
  AchievementCategory,
  AchievementDefinition,
  AchievementRarity,
  RankTierDefinition,
  RankTierId,
  RewardItemDefinition,
} from '@/types/domain';
import type { Language as AppLanguage } from '@/types/common';

const HINGLISH_RANK_COPY: Record<
  RankTierId,
  { name: string; tagline: string }
> = {
  beginner: {
    name: 'Beginner',
    tagline: 'Structured study journey ki shuruat.',
  },
  explorer: {
    name: 'Explorer',
    tagline: 'Subjects mein daily study habits build kar rahe hain.',
  },
  learner: {
    name: 'Learner',
    tagline: 'Consistent focus aur active recall se momentum ban raha hai.',
  },
  achiever: {
    name: 'Achiever',
    tagline: 'Planned timetables ko real mastery mein badal rahe hain.',
  },
  scholar: {
    name: 'Scholar',
    tagline: 'Deep conceptual clarity aur disciplined practice.',
  },
  expert: {
    name: 'Expert',
    tagline: 'High accuracy ke sath problem solve karne wale.',
  },
  master: {
    name: 'Master',
    tagline: 'Relentless consistency aur mistake mastery.',
  },
  champion: {
    name: 'Champion',
    tagline: 'Top-tier exam readiness aur study stamina.',
  },
  elite_scholar: {
    name: 'Elite Scholar',
    tagline: 'Har subject mein extraordinary dedication aur command.',
  },
  legend: {
    name: 'Legend',
    tagline: 'Peak academic discipline aur precision.',
  },
  zustudy_grandmaster: {
    name: 'ZUSTUDY Grandmaster',
    tagline: 'Study mastery aur lifelong learning ka ultimate शिखर.',
  },
};

const HINGLISH_ACHIEVEMENT_DESCRIPTION: Record<string, string> = {
  ach_first_step: 'Apna pehla genuine focus study session complete karein.',
  ach_first_quiz: 'Practice Arena mein apna pehla practice quiz complete karein.',
  ach_first_revision: 'Apna pehla spaced-repetition recall review complete karein.',
  ach_organized_mind: 'Timetable mein apna pehla scheduled study session create karein.',
  ach_goal_setter: 'Goals Centre mein apna pehla active study goal configure karein.',
  ach_three_day_rhythm: '3-day qualifying study streak maintain karein.',
  ach_week_warrior: '7-day qualifying streak tak lagatar padhai karein.',
  ach_fourteen_day_focus: '14-day study consistency streak maintain karein.',
  ach_monthly_consistency: '30-day qualifying study streak maintain karein.',
  ach_comeback_champion: '3-day Comeback Mode recovery plan complete karein.',
  ach_focus_starter: 'Timer se record kiya gaya 5 hours (300 minutes) focus time poora karein.',
  ach_deep_worker: '25 hours (1,500 minutes) genuine focus study time accumulate karein.',
  ach_focus_champion: '100 hours (6,000 minutes) genuine focus study time accumulate karein.',
  ach_marathon_scholar: 'Kam se kam 90 minutes ka single focus session complete karein.',
  ach_distraction_fighter: '10 genuine timer-recorded focus study sessions complete karein.',
  ach_question_explorer: 'Quizzes mein 25 unique practice questions attempt karein.',
  ach_practice_pro: 'Practice Arena mein 100 unique practice questions attempt karein.',
  ach_accuracy_ace: 'Kam se kam 5 attempted questions wale quiz mein 90%+ accuracy payein.',
  ach_quiz_champion: 'Practice Arena mein 20 practice quizzes complete karein.',
  ach_exam_ready: '75%+ accuracy ke sath ek timed practice quiz complete karein.',
  ach_mistake_learner: 'Mistake Notebook mein apna pehla question capture karein.',
  ach_revision_rookie: '10 spaced-repetition recall reviews complete karein.',
  ach_recall_builder: '25 spaced-repetition recall reviews complete karein.',
  ach_master_of_memory: 'Spaced repetition ke zariye 10 Mistake Notebook questions master karein.',
  ach_error_crusher: '2+ baar repeat hui mistake ko successfully recall ya master karein.',
  ach_first_subject_topic: 'Kisi bhi subject workspace mein apna pehla syllabus topic complete karein.',
  ach_knowledge_explorer: '3 alag subjects mein genuine study sessions record karein.',
  ach_multi_subject_scholar: '5 alag subjects mein genuine study sessions record karein.',
  ach_topic_collector: 'Apne subjects mein 15 syllabus topics ko completed mark karein.',
  ach_daily_goal_achiever: 'Ek active daily study goal complete karein.',
  ach_weekly_goal_achiever: 'Ek active weekly study goal complete karein.',
  ach_five_missions_complete: '5 Daily Missions complete karein.',
  ach_weekly_challenge_champion: 'Missions hub mein ek Weekly Challenge complete karein.',
  ach_consistency_builder: 'Total 15 missions ya study goals complete karein.',
  ach_sixty_day_legend: '60-day study consistency streak achieve karein.',
  ach_hundred_day_immortal: 'Legendary 100-day study consistency streak achieve karein.',
  ach_twenty_five_sessions: '25 total study sessions (timer ya manual) complete karein.',
  ach_planner_strategist: '5 scheduled timetable study sessions complete karein.',
  ach_xp_1000: 'Genuine study, practice aur revision se 1,000 total XP earn karein.',
  ach_xp_5000: 'ZUSTUDY mein 5,000 total XP earn karein.',
  ach_xp_10000: 'ZUSTUDY mein 10,000 total XP earn karein.',
  ach_level_10: 'ZUSTUDY progression mein Level 10 tak pahuchein.',
  ach_level_25: 'ZUSTUDY progression mein Level 25 tak pahuchein.',
  ach_level_50: 'Level 50 tak pahuchein aur Master rank mein enter karein.',
  ach_level_100: 'Pinnacle Level 100 – ZUSTUDY Grandmaster tak pahuchein.',
};

const HINGLISH_REWARD_COPY: Record<
  string,
  { description: string; requirement: string }
> = {
  reward_theme_sakura_dawn: { description: 'Rose, peach aur lavender profile banner.', requirement: '750 Total XP earn karein' },
  reward_theme_amethyst_eclipse: { description: 'Violet aur sapphire jewel-tone profile banner.', requirement: 'Level 15 tak pahuchein' },
  reward_title_dedicated_aspirant: {
    description: 'Har ZUSTUDY student ke liye available starter profile title.',
    requirement: 'Starter Reward',
  },
  reward_frame_starter_ring: {
    description: 'Clean starter avatar ring.',
    requirement: 'Starter Reward',
  },
  reward_theme_classic_paper: {
    description: 'Clean academic profile banner.',
    requirement: 'Starter Reward',
  },
  reward_acc_fountain_pen: {
    description: 'Aapke avatar ke liye unlockable pocket fountain pen accessory.',
    requirement: '100 Total XP earn karein',
  },
  reward_acc_star_pin: {
    description: '250 XP par milne wala golden lapel star pin.',
    requirement: '250 Total XP earn karein',
  },
  reward_title_explorer: {
    description: 'Level 5 (Explorer) par pahunchne par unlock hone wala title.',
    requirement: 'Level 5 tak pahuchein',
  },
  reward_env_nature_study: {
    description: 'Level 5 par unlock hone wala botanical study atmosphere.',
    requirement: 'Level 5 tak pahuchein',
  },
  reward_frame_explorer_compass: {
    description: 'Level 10 par unlock hone wala teal aur sky metallic avatar frame.',
    requirement: 'Level 10 tak pahuchein',
  },
  reward_acc_compass_badge: {
    description: 'Level 15 par unlock hone wala navigator compass emblem.',
    requirement: 'Level 15 tak pahuchein',
  },
  reward_title_relentless_scholar: {
    description: 'Level 20 par unlock hone wala prestigious profile title.',
    requirement: 'Level 20 tak pahuchein',
  },
  reward_acc_owl_emblem: {
    description: 'Level 25 par unlock hone wala Athena wisdom owl crest.',
    requirement: 'Level 25 tak pahuchein',
  },
  reward_frame_scholar_laurel: {
    description: 'Level 30 par unlock hone wala emerald laurel avatar frame.',
    requirement: 'Level 30 tak pahuchein',
  },
  reward_frame_master_crest: {
    description: 'Level 50 par unlock hone wala radiant gold avatar frame.',
    requirement: 'Level 50 tak pahuchein',
  },
  reward_theme_aurora_horizon: {
    description: '2,500 XP par unlock hone wala emerald aur teal profile banner.',
    requirement: '2,500 Total XP earn karein',
  },
  reward_theme_grandmaster_gold: {
    description: 'Level 100 par unlock hone wala pinnacle gold & obsidian profile theme.',
    requirement: 'Level 100 tak pahuchein',
  },
  reward_frame_grandmaster_halo: {
    description: 'Level 100 par unlock hone wala diamond-tier avatar halo.',
    requirement: 'Level 100 tak pahuchein',
  },
  reward_acc_grandmaster_crest: {
    description: '10,000 XP par unlock hone wala ultimate Grandmaster insignia.',
    requirement: '10,000 Total XP earn karein',
  },
  reward_env_night_sky: {
    description: 'Week Warrior achievement se unlock hone wala starlit observatory space.',
    requirement: '"Week Warrior" Achievement unlock karein',
  },
  reward_env_university_hall: {
    description: 'Focus Starter achievement se unlock hone wala university honours hall.',
    requirement: '"Focus Starter" Achievement unlock karein',
  },
  reward_env_cyber_study: {
    description: 'Question Explorer achievement se unlock hone wala high-precision study lab.',
    requirement: '"Question Explorer" Achievement unlock karein',
  },
  reward_title_memory_architect: {
    description: 'Recall Builder (25 revision reviews) complete karne par milne wala title.',
    requirement: '"Recall Builder" Achievement unlock karein',
  },
  reward_showcase_slot_6: {
    description: 'Aapki profile Achievement Showcase capacity ko 3 se badha kar 6 pinned badges karta hai.',
    requirement: '500 Total XP earn karein',
  },
};

export function getLocalizedRankCopy(
  rank: RankTierDefinition,
  language: AppLanguage,
): { name: string; tagline: string } {
  if (language === 'hi') {
    return { name: rank.nameHi, tagline: rank.taglineHi };
  }
  if (language === 'hinglish') {
    return (
      HINGLISH_RANK_COPY[rank.id] ?? {
        name: rank.name,
        tagline: rank.tagline,
      }
    );
  }
  return { name: rank.name, tagline: rank.tagline };
}

export function getLocalizedAchievementCopy(
  definition: AchievementDefinition,
  language: AppLanguage,
): {
  name: string;
  description: string;
  badgeTitle: string;
  targetUnit: string;
} {
  if (language === 'hi') {
    return {
      name: definition.nameHi,
      description: definition.descriptionHi,
      badgeTitle: definition.badgeTitleHi,
      targetUnit: definition.unitLabelHi,
    };
  }
  if (language === 'hinglish') {
    return {
      name: definition.name,
      description:
        HINGLISH_ACHIEVEMENT_DESCRIPTION[definition.id] ??
        definition.description,
      badgeTitle: definition.badgeTitle,
      targetUnit: definition.unitLabel,
    };
  }
  return {
    name: definition.name,
    description: definition.description,
    badgeTitle: definition.badgeTitle,
    targetUnit: definition.unitLabel,
  };
}

export function getLocalizedRewardCopy(
  definition: RewardItemDefinition,
  language: AppLanguage,
): {
  name: string;
  description: string;
  requirementLabel: string;
} {
  if (language === 'hi') {
    return {
      name: definition.nameHi,
      description: definition.descriptionHi,
      requirementLabel: definition.unlockRequirementLabelHi,
    };
  }
  if (language === 'hinglish') {
    const hinglish = HINGLISH_REWARD_COPY[definition.id];
    return {
      name: definition.name,
      description: hinglish?.description ?? definition.description,
      requirementLabel:
        hinglish?.requirement ?? definition.unlockRequirementLabel,
    };
  }
  return {
    name: definition.name,
    description: definition.description,
    requirementLabel: definition.unlockRequirementLabel,
  };
}

interface RankPalette {
  topStop: string;
  midStop: string;
  bottomStop: string;
  rimLight: string;
  rimDark: string;
  coreGlow: string;
}

const RANK_PALETTES: Record<RankTierId, RankPalette> = {
  beginner: {
    topStop: '#94A3B8',
    midStop: '#64748B',
    bottomStop: '#334155',
    rimLight: '#E2E8F0',
    rimDark: '#1E293B',
    coreGlow: '#38BDF8',
  },
  explorer: {
    topStop: '#2DD4BF',
    midStop: '#0D9488',
    bottomStop: '#115E59',
    rimLight: '#99F6E4',
    rimDark: '#042F2E',
    coreGlow: '#5EEAD4',
  },
  learner: {
    topStop: '#34D399',
    midStop: '#059669',
    bottomStop: '#064E3B',
    rimLight: '#A7F3D0',
    rimDark: '#022C22',
    coreGlow: '#6EE7B7',
  },
  achiever: {
    topStop: '#38BDF8',
    midStop: '#0284C7',
    bottomStop: '#0C4A6E',
    rimLight: '#BAE6FD',
    rimDark: '#082F49',
    coreGlow: '#7DD3FC',
  },
  scholar: {
    topStop: '#818CF8',
    midStop: '#4F46E5',
    bottomStop: '#312E81',
    rimLight: '#C7D2FE',
    rimDark: '#1E1B4B',
    coreGlow: '#A5B4FC',
  },
  expert: {
    topStop: '#A78BFA',
    midStop: '#7C3AED',
    bottomStop: '#4C1D95',
    rimLight: '#DDD6FE',
    rimDark: '#2E1065',
    coreGlow: '#C4B5FD',
  },
  master: {
    topStop: '#E879F9',
    midStop: '#C026D3',
    bottomStop: '#701A75',
    rimLight: '#F5D0FE',
    rimDark: '#4A044E',
    coreGlow: '#F0ABFC',
  },
  champion: {
    topStop: '#FBBF24',
    midStop: '#D97706',
    bottomStop: '#78350F',
    rimLight: '#FDE68A',
    rimDark: '#451A03',
    coreGlow: '#FCD34D',
  },
  elite_scholar: {
    topStop: '#FB923C',
    midStop: '#EA580C',
    bottomStop: '#7C2D12',
    rimLight: '#FED7AA',
    rimDark: '#431407',
    coreGlow: '#FDBA74',
  },
  legend: {
    topStop: '#FB7185',
    midStop: '#E11D48',
    bottomStop: '#881337',
    rimLight: '#FECDD3',
    rimDark: '#4C0519',
    coreGlow: '#FDA4AF',
  },
  zustudy_grandmaster: {
    topStop: '#38BDF8',
    midStop: '#A855F7',
    bottomStop: '#EC4899',
    rimLight: '#FEF08A',
    rimDark: '#311042',
    coreGlow: '#FDE047',
  },
};

export interface RankEmblem3DProps {
  rankId: RankTierId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  state?: 'earned' | 'current' | 'locked';
  levelNumber?: number;
  className?: string;
}

export const RankEmblem3D: React.FC<RankEmblem3DProps> = ({
  rankId,
  size = 'md',
  state = 'current',
  levelNumber,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const palette = RANK_PALETTES[rankId] ?? RANK_PALETTES.beginner;

  const dimensions = {
    sm: 'h-11 w-11',
    md: 'h-14 w-14',
    lg: 'h-20 w-20',
    xl: 'h-28 w-28 sm:h-32 sm:w-32',
  }[size];

  const isLocked = state === 'locked';

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center ${dimensions} ${
        isLocked ? 'opacity-55 saturate-50' : ''
      } ${className}`}
    >
      {state === 'current' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full blur-md opacity-60 animate-pulse"
          style={{
            background: `radial-gradient(circle, ${palette.coreGlow} 0%, transparent 70%)`,
          }}
        />
      )}
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full overflow-visible drop-shadow-[0_6px_12px_rgba(15,23,42,0.32)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`rk-body-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.topStop} />
            <stop offset="52%" stopColor={palette.midStop} />
            <stop offset="100%" stopColor={palette.bottomStop} />
          </linearGradient>
          <linearGradient id={`rk-rim-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={palette.rimLight} />
            <stop offset="55%" stopColor={palette.topStop} />
            <stop offset="100%" stopColor={palette.rimDark} />
          </linearGradient>
          <radialGradient id={`rk-core-${uid}`} cx="38%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="35%" stopColor={palette.coreGlow} stopOpacity="0.9" />
            <stop offset="100%" stopColor={palette.bottomStop} stopOpacity="0.95" />
          </radialGradient>
        </defs>

        <ellipse cx="60" cy="108" rx="34" ry="6" fill="rgba(15,23,42,0.28)" />

        <polygon
          points="60,6 98,22 110,60 94,98 60,112 26,98 10,60 22,22"
          fill={`url(#rk-rim-${uid})`}
          stroke="#0F172A"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        <polygon
          points="60,13 91,27 101,60 88,91 60,103 32,91 19,60 29,27"
          fill={`url(#rk-body-${uid})`}
          stroke={palette.rimLight}
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />

        <polygon
          points="60,13 91,27 60,56 29,27"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />
        <polygon
          points="19,60 29,27 60,56 32,91"
          fill="#FFFFFF"
          fillOpacity="0.1"
        />
        <polygon
          points="101,60 88,91 60,56 91,27"
          fill="#0F172A"
          fillOpacity="0.18"
        />

        {rankId === 'zustudy_grandmaster' ||
        rankId === 'legend' ||
        rankId === 'champion' ? (
          <g>
            <polygon
              points="60,24 73,46 95,38 85,72 35,72 25,38 47,46"
              fill={`url(#rk-core-${uid})`}
              stroke="#0F172A"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polygon
              points="60,24 73,46 60,66 47,46"
              fill="#FFFFFF"
              fillOpacity="0.45"
            />
            <circle cx="60" cy="22" r="4" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.5" />
            <circle cx="25" cy="36" r="3.5" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.5" />
            <circle cx="95" cy="36" r="3.5" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.5" />
          </g>
        ) : (
          <g>
            <polygon
              points="60,24 84,48 76,82 44,82 36,48"
              fill={`url(#rk-core-${uid})`}
              stroke="#0F172A"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polygon
              points="60,24 84,48 60,56 36,48"
              fill="#FFFFFF"
              fillOpacity="0.48"
            />
            <polygon
              points="36,48 60,56 44,82"
              fill="#FFFFFF"
              fillOpacity="0.2"
            />
          </g>
        )}

        {!isLocked && (
          <path
            d="M34 24 L36 30 L42 32 L36 34 L34 40 L32 34 L26 32 L32 30 Z"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
        )}

        {typeof levelNumber === 'number' && (
          <g>
            <rect
              x="34"
              y="78"
              width="52"
              height="22"
              rx="11"
              fill="#0F172A"
              stroke={palette.rimLight}
              strokeWidth="2"
            />
            <text
              x="60"
              y="93"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11.5"
              fontWeight="900"
              fontFamily="system-ui, sans-serif"
            >
              LV.{levelNumber}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

interface RarityMaterial {
  rimTop: string;
  rimMid: string;
  rimBottom: string;
  plateTop: string;
  plateBottom: string;
  accentGlow: string;
}

const RARITY_MATERIALS: Record<AchievementRarity, RarityMaterial> = {
  bronze: {
    rimTop: '#FDBA74',
    rimMid: '#D97706',
    rimBottom: '#78350F',
    plateTop: '#FFF7ED',
    plateBottom: '#FED7AA',
    accentGlow: '#FB923C',
  },
  silver: {
    rimTop: '#F8FAFC',
    rimMid: '#94A3B8',
    rimBottom: '#334155',
    plateTop: '#F8FAFC',
    plateBottom: '#CBD5E1',
    accentGlow: '#38BDF8',
  },
  gold: {
    rimTop: '#FEF08A',
    rimMid: '#F59E0B',
    rimBottom: '#92400E',
    plateTop: '#FEFCE8',
    plateBottom: '#FDE68A',
    accentGlow: '#FBBF24',
  },
  diamond: {
    rimTop: '#A5F3FC',
    rimMid: '#818CF8',
    rimBottom: '#4C1D95',
    plateTop: '#ECFEFF',
    plateBottom: '#DDD6FE',
    accentGlow: '#22D3EE',
  },
};

const CATEGORY_CORE_COLORS: Record<
  AchievementCategory,
  { primary: string; secondary: string; highlight: string }
> = {
  getting_started: {
    primary: '#10B981',
    secondary: '#047857',
    highlight: '#6EE7B7',
  },
  study_consistency: {
    primary: '#0EA5E9',
    secondary: '#0369A1',
    highlight: '#7DD3FC',
  },
  focus_mastery: {
    primary: '#06B6D4',
    secondary: '#0E7490',
    highlight: '#67E8F9',
  },
  practice_excellence: {
    primary: '#8B5CF6',
    secondary: '#5B21B6',
    highlight: '#C4B5FD',
  },
  revision_mastery: {
    primary: '#EC4899',
    secondary: '#9D174D',
    highlight: '#F9A8D4',
  },
  subject_explorer: {
    primary: '#6366F1',
    secondary: '#3730A3',
    highlight: '#A5B4FC',
  },
  goal_crusher: {
    primary: '#F59E0B',
    secondary: '#B45309',
    highlight: '#FDE68A',
  },
  streak_legends: {
    primary: '#F97316',
    secondary: '#C2410C',
    highlight: '#FDBA74',
  },
  productivity_milestones: {
    primary: '#14B8A6',
    secondary: '#0F766E',
    highlight: '#5EEAD4',
  },
  special_milestones: {
    primary: '#D946EF',
    secondary: '#86198F',
    highlight: '#F0ABFC',
  },
};

export interface AchievementBadge3DProps {
  category: AchievementCategory;
  rarity: AchievementRarity;
  iconName?: string;
  isUnlocked: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const AchievementBadge3D: React.FC<AchievementBadge3DProps> = ({
  category,
  rarity,
  iconName,
  isUnlocked,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const material = RARITY_MATERIALS[rarity] ?? RARITY_MATERIALS.bronze;
  const catColor =
    CATEGORY_CORE_COLORS[category] ?? CATEGORY_CORE_COLORS.getting_started;

  const dimensions = {
    sm: 'h-12 w-12',
    md: 'h-16 w-16',
    lg: 'h-20 w-20',
    xl: 'h-28 w-28',
  }[size];

  const renderCategoryMotif = () => {
    // 1. Crosshair / Precision Crystal (e.g., Accuracy Ace / Precision Ace)
    if (iconName === 'Crosshair') {
      return (
        <g>
          <polygon
            points="50,24 72,50 50,76 28,50"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <polygon
            points="50,24 72,50 50,50"
            fill="#FFFFFF"
            fillOpacity="0.4"
          />
          <circle
            cx="50"
            cy="50"
            r="14"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="2.2"
          />
          <line x1="50" y1="30" x2="50" y2="70" stroke="#0F172A" strokeWidth="2" />
          <line x1="30" y1="50" x2="70" y2="50" stroke="#0F172A" strokeWidth="2" />
          <circle cx="50" cy="50" r="4" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      );
    }

    // 2. Gamepad2 / Quiz Challenger Arena Crest (e.g., First Quiz)
    if (iconName === 'Gamepad2') {
      return (
        <g>
          <rect
            x="28"
            y="38"
            width="44"
            height="28"
            rx="12"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
          />
          <path
            d="M36 52 H44 M40 48 V56"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="58" cy="49" r="3" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="64" cy="55" r="3" fill="#F43F5E" stroke="#0F172A" strokeWidth="1.2" />
        </g>
      );
    }

    // 3. Calendar / Time Architect Chrono-Compass (e.g., Organized Mind, Planner Strategist)
    if (iconName === 'Calendar' || iconName === 'CalendarCheck') {
      return (
        <g>
          <rect
            x="31"
            y="33"
            width="38"
            height="36"
            rx="7"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
          />
          <rect
            x="31"
            y="33"
            width="38"
            height="11"
            rx="4"
            fill="#0F172A"
            fillOpacity="0.3"
          />
          <line x1="41" y1="29" x2="41" y2="37" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
          <line x1="59" y1="29" x2="59" y2="37" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M42 54 L48 60 L60 48"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }

    // 4. BookOpen / Reflective Mirror Tome (e.g., Mistake Learner, Syllabus Starter, Topic Collector)
    if (
      iconName === 'BookOpen' ||
      iconName === 'BookMarked' ||
      iconName === 'Library'
    ) {
      return (
        <g>
          <path
            d="M28 36 Q39 32 50 38 Q61 32 72 36 V66 Q61 62 50 68 Q39 62 28 66 Z"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="50" y1="38" x2="50" y2="68" stroke="#0F172A" strokeWidth="2.2" />
          <polygon
            points="50,27 56,35 50,43 44,35"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="1.8"
          />
        </g>
      );
    }

    // 5. Shield / ShieldCheck (e.g., Week Warrior, Distraction Fighter)
    if (iconName === 'Shield' || iconName === 'ShieldCheck') {
      return (
        <g>
          <path
            d="M50 26 L70 34 V51 C70 64 59 73 50 77 C41 73 30 64 30 51 V34 Z"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M50 26 L70 34 V51 C70 64 59 73 50 77 Z"
            fill="#FFFFFF"
            fillOpacity="0.22"
          />
          <path
            d="M42 51 L48 57 L60 44"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }

    // 6. Flame / Focus Crystal & Streak Legends (e.g., First Step, Three-Day Rhythm, Sixty-Day Legend)
    if (category === 'streak_legends' || iconName === 'Flame') {
      return (
        <g>
          <path
            d="M50 24 C62 36 72 48 68 64 C65 75 56 80 50 80 C44 80 33 74 32 61 C31 50 40 42 43 35 C45 41 48 43 50 24 Z"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M51 42 C57 49 60 56 58 65 C56 71 53 74 50 74 C46 74 42 70 42 63 C42 56 47 51 51 42 Z"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="1.5"
          />
        </g>
      );
    }

    // 7. Timer / Clock / Focus Mastery
    if (
      category === 'focus_mastery' ||
      iconName === 'Timer' ||
      iconName === 'Clock'
    ) {
      return (
        <g>
          <circle
            cx="50"
            cy="53"
            r="22"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
          />
          <circle
            cx="50"
            cy="53"
            r="15"
            fill="#0F172A"
            fillOpacity="0.85"
            stroke={catColor.highlight}
            strokeWidth="1.8"
          />
          <path
            d="M50 43 L50 53 L58 58"
            stroke="#FEF08A"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <rect
            x="44"
            y="26"
            width="12"
            height="5"
            rx="2"
            fill={material.rimTop}
            stroke="#0F172A"
            strokeWidth="2"
          />
        </g>
      );
    }

    // 8. Target / Goal Insignia (e.g., Goal Setter, Daily Goal Achiever)
    if (
      iconName === 'Target' ||
      category === 'practice_excellence'
    ) {
      return (
        <g>
          <circle
            cx="50"
            cy="53"
            r="22"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
          />
          <circle
            cx="50"
            cy="53"
            r="13"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <circle cx="50" cy="53" r="6" fill={catColor.primary} />
          <polygon
            points="65,30 74,32 62,44 56,42"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="1.8"
          />
        </g>
      );
    }

    // 9. Brain / Repeat / Layers / Revision Memory Scroll
    if (
      category === 'revision_mastery' ||
      iconName === 'Brain' ||
      iconName === 'Repeat' ||
      iconName === 'Layers'
    ) {
      return (
        <g>
          <polygon
            points="50,27 71,42 65,71 35,71 29,42"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <polygon
            points="50,35 63,46 58,64 42,64 37,46"
            fill="#FFFFFF"
            fillOpacity="0.35"
          />
          <circle
            cx="50"
            cy="52"
            r="7"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="2"
          />
        </g>
      );
    }

    // 10. Compass / GraduationCap / Subject Explorer
    if (
      category === 'subject_explorer' ||
      iconName === 'Compass' ||
      iconName === 'GraduationCap'
    ) {
      return (
        <g>
          <circle
            cx="50"
            cy="52"
            r="22"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
          />
          <polygon
            points="50,31 57,49 50,45 43,49"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="1.8"
          />
          <polygon
            points="50,73 57,55 50,59 43,55"
            fill="#E2E8F0"
            stroke="#0F172A"
            strokeWidth="1.8"
          />
          <circle cx="50" cy="52" r="4" fill="#0F172A" />
        </g>
      );
    }

    // 11. Trophy / Medal / Award / Goal Crusher
    if (
      category === 'goal_crusher' ||
      iconName === 'Trophy' ||
      iconName === 'Medal' ||
      iconName === 'Award'
    ) {
      return (
        <g>
          <path
            d="M35 34 H65 V48 C65 58 58 64 50 64 C42 64 35 58 35 48 Z"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect
            x="45"
            y="64"
            width="10"
            height="8"
            fill={material.rimMid}
            stroke="#0F172A"
            strokeWidth="2"
          />
          <rect
            x="38"
            y="72"
            width="24"
            height="6"
            rx="2"
            fill={material.rimTop}
            stroke="#0F172A"
            strokeWidth="2"
          />
          <polygon
            points="50,39 53,45 59,46 54,50 56,56 50,53 44,56 46,50 41,46 47,45"
            fill="#FEF08A"
          />
        </g>
      );
    }

    // 12. Crown / Gem / Star / Sparkles / Special Milestones
    if (
      category === 'special_milestones' ||
      iconName === 'Crown' ||
      iconName === 'Gem' ||
      iconName === 'Sparkles'
    ) {
      return (
        <g>
          <polygon
            points="29,65 34,38 45,48 50,31 55,48 66,38 71,65"
            fill={`url(#ach-cat-${uid})`}
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect
            x="31"
            y="65"
            width="38"
            height="7"
            rx="2"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <circle cx="50" cy="29" r="3.5" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      );
    }

    // Default Star Crest
    return (
      <g>
        <polygon
          points="50,27 57,42 73,44 61,55 64,71 50,63 36,71 39,55 27,44 43,42"
          fill={`url(#ach-cat-${uid})`}
          stroke="#0F172A"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <polygon
          points="50,33 54,43 65,45 57,52 59,63 50,57"
          fill="#FFFFFF"
          fillOpacity="0.35"
        />
      </g>
    );
  };

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center transition-transform duration-300 ${dimensions} ${
        isUnlocked
          ? 'group-hover:scale-105 group-hover:-rotate-2'
          : 'opacity-65 grayscale-[55%] contrast-95'
      } ${className}`}
    >
      {isUnlocked && (rarity === 'gold' || rarity === 'diamond') && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full blur-md opacity-60"
          style={{
            background: `radial-gradient(circle, ${material.accentGlow} 0%, transparent 72%)`,
          }}
        />
      )}

      <svg
        viewBox="0 0 100 100"
        className="h-full w-full overflow-visible drop-shadow-[0_6px_12px_rgba(15,23,42,0.3)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`ach-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={material.rimTop} />
            <stop offset="50%" stopColor={material.rimMid} />
            <stop offset="100%" stopColor={material.rimBottom} />
          </linearGradient>
          <linearGradient id={`ach-plate-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={material.plateTop} />
            <stop offset="100%" stopColor={material.plateBottom} />
          </linearGradient>
          <linearGradient id={`ach-cat-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={catColor.highlight} />
            <stop offset="45%" stopColor={catColor.primary} />
            <stop offset="100%" stopColor={catColor.secondary} />
          </linearGradient>
        </defs>

        {/* Ceremonial Twin Ribbons */}
        <polygon
          points="32,82 24,96 36,92 42,98 45,84"
          fill={catColor.secondary}
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polygon
          points="68,82 76,96 64,92 58,98 55,84"
          fill={catColor.primary}
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Faceted Shield / Octagonal Rim */}
        {rarity === 'diamond' ? (
          <g>
            <polygon
              points="50,5 85,21 93,52 77,83 50,91 23,83 7,52 15,21"
              fill={`url(#ach-rim-${uid})`}
              stroke="#0F172A"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <polygon
              points="50,5 85,21 50,50 15,21"
              fill="#FFFFFF"
              fillOpacity="0.24"
            />
          </g>
        ) : (
          <g>
            <polygon
              points="50,8 82,22 90,52 76,80 50,88 24,80 10,52 18,22"
              fill={`url(#ach-rim-${uid})`}
              stroke="#0F172A"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <polygon
              points="50,8 82,22 50,50 18,22"
              fill="#FFFFFF"
              fillOpacity="0.18"
            />
          </g>
        )}

        {/* Inner Medallion Plate */}
        <circle
          cx="50"
          cy="50"
          r="31"
          fill={`url(#ach-plate-${uid})`}
          stroke="#0F172A"
          strokeWidth="2.4"
        />
        <circle
          cx="50"
          cy="50"
          r="27"
          fill="none"
          stroke={material.rimMid}
          strokeWidth="1.2"
          strokeDasharray="3 2"
          strokeOpacity="0.55"
        />

        {/* Top Crown / Gem Rivet for Gold, Platinum & Diamond */}
        {(rarity === 'gold' || rarity === 'diamond') && (
          <polygon
            points="50,8 55,14 50,20 45,14"
            fill={material.accentGlow}
            stroke="#0F172A"
            strokeWidth="1.6"
          />
        )}

        <path
          d="M 24 40 A 28 28 0 0 1 76 40"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.75"
        />

        {renderCategoryMotif()}

        {isUnlocked ? (
          <path
            d="M75 18 L77 23 L82 25 L77 27 L75 32 L73 27 L68 25 L73 23 Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="1"
          />
        ) : (
          <g transform="translate(62, 62)">
            <circle
              cx="14"
              cy="14"
              r="12"
              fill="#1E293B"
              stroke="#F8FAFC"
              strokeWidth="2"
            />
            <rect
              x="9"
              y="13"
              width="10"
              height="8"
              rx="2"
              fill="#F8FAFC"
            />
            <path
              d="M11 13 V10 A3 3 0 0 1 17 10 V13"
              fill="none"
              stroke="#F8FAFC"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
};

/**
 * 3D Fantasy RPG Treasure Chest for the Rewards Vault Hero
 */
export const VaultTreasureChest3D: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <div
      className={`relative inline-flex h-24 w-24 sm:h-28 sm:w-28 select-none items-center justify-center ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-amber-400/35 via-fuchsia-500/25 to-cyan-400/30 blur-xl"
      />
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full overflow-visible drop-shadow-[0_8px_14px_rgba(15,23,42,0.3)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`chest-wood-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="50%" stopColor="#78350F" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <linearGradient id={`chest-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id={`chest-glow-${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#A855F7" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Pedestal Shadow */}
        <ellipse cx="60" cy="106" rx="42" ry="7" fill="rgba(15,23,42,0.3)" />

        {/* Radiant Inner Vault Glow */}
        <polygon
          points="22,52 98,52 108,22 12,22"
          fill={`url(#chest-glow-${uid})`}
        />

        {/* Floating Gems Inside Chest */}
        <polygon
          points="45,42 52,32 59,42 52,50"
          fill="#38BDF8"
          stroke="#0F172A"
          strokeWidth="2"
        />
        <polygon
          points="63,40 71,30 79,40 71,49"
          fill="#F472B6"
          stroke="#0F172A"
          strokeWidth="2"
        />
        <circle
          cx="36"
          cy="44"
          r="6"
          fill="#FBBF24"
          stroke="#0F172A"
          strokeWidth="2"
        />

        {/* Upper Arched Chest Lid (Slightly Open) */}
        <path
          d="M18 46 C18 24, 102 24, 102 46 L96 52 H24 Z"
          fill={`url(#chest-wood-${uid})`}
          stroke="#0F172A"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Lid Gold Trim Bands */}
        <path
          d="M18 46 H102"
          stroke={`url(#chest-gold-${uid})`}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect
          x="34"
          y="29"
          width="8"
          height="19"
          rx="2"
          fill={`url(#chest-gold-${uid})`}
          stroke="#0F172A"
          strokeWidth="2"
        />
        <rect
          x="78"
          y="29"
          width="8"
          height="19"
          rx="2"
          fill={`url(#chest-gold-${uid})`}
          stroke="#0F172A"
          strokeWidth="2"
        />

        {/* Lower Chest Base */}
        <polygon
          points="20,54 100,54 94,98 26,98"
          fill={`url(#chest-wood-${uid})`}
          stroke="#0F172A"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Base Metallic Corner Straps */}
        <polygon
          points="20,54 32,54 34,98 26,98"
          fill={`url(#chest-gold-${uid})`}
          stroke="#0F172A"
          strokeWidth="2.2"
        />
        <polygon
          points="88,54 100,54 94,98 86,98"
          fill={`url(#chest-gold-${uid})`}
          stroke="#0F172A"
          strokeWidth="2.2"
        />

        {/* Center Lock Shield & Prismatic Core Gem */}
        <polygon
          points="48,48 72,48 70,74 60,82 50,74"
          fill={`url(#chest-gold-${uid})`}
          stroke="#0F172A"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <polygon
          points="60,54 67,63 60,72 53,63"
          fill="#22D3EE"
          stroke="#0F172A"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
};

export interface RewardArtwork3DProps {
  reward: RewardItemDefinition;
  isUnlocked: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Reusable 3D Vector Collectible Artwork for all 22 Cosmetic Rewards
 */
export const RewardArtwork3D: React.FC<RewardArtwork3DProps> = ({
  reward,
  isUnlocked,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const material = RARITY_MATERIALS[reward.rarity] ?? RARITY_MATERIALS.bronze;

  const dimensions = {
    sm: 'h-12 w-12',
    md: 'h-16 w-16',
    lg: 'h-20 w-20',
    xl: 'h-28 w-28',
  }[size];

  const renderRewardArtefact = () => {
    switch (reward.category) {
      case 'profile_title': {
        // 3D Engraved Title Scroll / Royal Nameplate
        return (
          <g>
            <rect
              x="16"
              y="34"
              width="68"
              height="32"
              rx="8"
              fill={`url(#rw-rim-${uid})`}
              stroke="#0F172A"
              strokeWidth="2.8"
            />
            <rect
              x="21"
              y="39"
              width="58"
              height="22"
              rx="5"
              fill="#0F172A"
              stroke={material.rimTop}
              strokeWidth="1.5"
            />
            <line
              x1="30"
              y1="47"
              x2="70"
              y2="47"
              stroke="#FEF08A"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <line
              x1="38"
              y1="54"
              x2="62"
              y2="54"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="25" cy="50" r="2.5" fill={material.rimTop} />
            <circle cx="75" cy="50" r="2.5" fill={material.rimTop} />
          </g>
        );
      }

      case 'avatar_frame': {
        // 3D Dimensional Circular Avatar Frame with Gem/Laurel/Halo Details
        const strokeColor =
          reward.assetKey === 'frame_grandmaster_halo'
            ? '#22D3EE'
            : reward.assetKey === 'frame_master_crest'
              ? '#F59E0B'
              : reward.assetKey === 'frame_scholar_laurel'
                ? '#10B981'
                : reward.assetKey === 'frame_explorer_compass'
                  ? '#0EA5E9'
                  : '#94A3B8';
        return (
          <g>
            <circle
              cx="50"
              cy="50"
              r="26"
              fill="#0F172A"
              fillOpacity="0.86"
              stroke={strokeColor}
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r="30"
              fill="none"
              stroke="#0F172A"
              strokeWidth="2.5"
            />
            <circle
              cx="50"
              cy="50"
              r="20"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeOpacity="0.55"
              strokeDasharray={
                reward.assetKey === 'frame_grandmaster_halo' ? '4 2' : undefined
              }
            />
            {/* Cardinal Compass or Laurel Accents */}
            <circle cx="20" cy="50" r="3" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.2" />
            <circle cx="80" cy="50" r="3" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.2" />
            {/* Top Crown / Gem Accent */}
            <polygon
              points="50,14 57,23 50,30 43,23"
              fill="#FEF08A"
              stroke="#0F172A"
              strokeWidth="1.8"
            />
          </g>
        );
      }

      case 'avatar_accessory': {
        if (reward.assetKey === 'fountain_pen') {
          return (
            <g transform="rotate(-28 50 50)">
              <rect
                x="44"
                y="22"
                width="12"
                height="38"
                rx="4"
                fill={`url(#rw-rim-${uid})`}
                stroke="#0F172A"
                strokeWidth="2.5"
              />
              <polygon
                points="44,60 56,60 50,78"
                fill="#FEF08A"
                stroke="#0F172A"
                strokeWidth="2.2"
              />
              <line x1="50" y1="60" x2="50" y2="73" stroke="#0F172A" strokeWidth="1.8" />
            </g>
          );
        }
        if (reward.assetKey === 'owl_emblem') {
          return (
            <g>
              <polygon
                points="50,22 72,34 68,66 50,78 32,66 28,34"
                fill={`url(#rw-rim-${uid})`}
                stroke="#0F172A"
                strokeWidth="2.5"
              />
              <circle cx="42" cy="48" r="6" fill="#0F172A" stroke="#FEF08A" strokeWidth="2" />
              <circle cx="58" cy="48" r="6" fill="#0F172A" stroke="#FEF08A" strokeWidth="2" />
              <circle cx="42" cy="48" r="2" fill="#FEF08A" />
              <circle cx="58" cy="48" r="2" fill="#FEF08A" />
              <polygon points="50,53 54,60 46,60" fill="#F97316" stroke="#0F172A" strokeWidth="1.5" />
            </g>
          );
        }
        if (reward.assetKey === 'compass_badge') {
          return (
            <g>
              <circle
                cx="50"
                cy="50"
                r="24"
                fill="#0284C7"
                stroke="#0F172A"
                strokeWidth="2.5"
              />
              <polygon
                points="50,24 56,44 76,50 56,56 50,76 44,56 24,50 44,44"
                fill="#FEF08A"
                stroke="#0F172A"
                strokeWidth="2"
              />
              <circle cx="50" cy="50" r="4" fill="#0F172A" />
            </g>
          );
        }
        // Star Pin or Grandmaster Insignia
        return (
          <g>
            <polygon
              points="50,20 58,39 79,41 63,55 68,75 50,64 32,75 37,55 21,41 42,39"
              fill={`url(#rw-rim-${uid})`}
              stroke="#0F172A"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle
              cx="50"
              cy="50"
              r="8"
              fill="#22D3EE"
              stroke="#0F172A"
              strokeWidth="2"
            />
          </g>
        );
      }

      case 'profile_theme': {
        // Miniature 3D Layered Profile Banner Card
        const bannerGrad =
          reward.assetKey === 'theme_grandmaster_gold'
            ? ['#F59E0B', '#311042']
            : reward.assetKey === 'theme_aurora_horizon'
              ? ['#10B981', '#0284C7']
              : ['#38BDF8', '#6366F1'];
        return (
          <g>
            <defs>
              <linearGradient id={`th-bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={bannerGrad[0]} />
                <stop offset="100%" stopColor={bannerGrad[1]} />
              </linearGradient>
            </defs>
            <rect
              x="16"
              y="26"
              width="68"
              height="48"
              rx="9"
              fill={`url(#th-bg-${uid})`}
              stroke="#0F172A"
              strokeWidth="2.8"
            />
            <circle
              cx="33"
              cy="50"
              r="9"
              fill="#FEF08A"
              stroke="#0F172A"
              strokeWidth="2"
            />
            <rect x="47" y="43" width="26" height="5" rx="2.5" fill="#FFFFFF" />
            <rect
              x="47"
              y="52"
              width="18"
              height="4"
              rx="2"
              fill="#FFFFFF"
              fillOpacity="0.75"
            />
          </g>
        );
      }

      case 'study_environment': {
        // 3D Atmospheric Study Space Diorama Window
        const isNight = reward.assetKey === 'night_sky';
        const isCyber = reward.assetKey === 'cyber_study_room';
        const isNature = reward.assetKey === 'nature_study';
        const skyColor = isNight
          ? '#1E1B4B'
          : isCyber
            ? '#0F766E'
            : isNature
              ? '#059669'
              : '#D97706';
        return (
          <g>
            <rect
              x="18"
              y="22"
              width="64"
              height="56"
              rx="10"
              fill={skyColor}
              stroke="#0F172A"
              strokeWidth="2.8"
            />
            {/* Sun / Moon */}
            <circle
              cx="64"
              cy="37"
              r="7"
              fill="#FEF08A"
              stroke="#0F172A"
              strokeWidth="1.8"
            />
            {/* Foreground Hills / Desk Horizon */}
            <path
              d="M18 62 Q38 48 54 60 T82 56 V74 H18 Z"
              fill="#38BDF8"
              fillOpacity="0.45"
            />
            <rect
              x="18"
              y="66"
              width="64"
              height="12"
              rx="4"
              fill="#0F172A"
            />
          </g>
        );
      }

      case 'showcase_slot': {
        // 6-Slot Pedestal Expansion Grid
        return (
          <g>
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              const x = 20 + col * 22;
              const y = 28 + row * 24;
              return (
                <rect
                  key={idx}
                  x={x}
                  y={y}
                  width="16"
                  height="18"
                  rx="4"
                  fill={idx < 3 ? '#38BDF8' : '#FBBF24'}
                  stroke="#0F172A"
                  strokeWidth="2"
                />
              );
            })}
          </g>
        );
      }
    }
  };

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center transition-transform duration-300 ${dimensions} ${
        isUnlocked
          ? 'group-hover:scale-105'
          : 'opacity-70 grayscale-[45%]'
      } ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full overflow-visible drop-shadow-[0_5px_10px_rgba(15,23,42,0.24)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`rw-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={material.rimTop} />
            <stop offset="50%" stopColor={material.rimMid} />
            <stop offset="100%" stopColor={material.rimBottom} />
          </linearGradient>
          <linearGradient id={`rw-plate-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={material.plateTop} />
            <stop offset="100%" stopColor={material.plateBottom} />
          </linearGradient>
        </defs>

        {/* Rounded Octagonal Inventory Slot Tile */}
        <rect
          x="6"
          y="6"
          width="88"
          height="88"
          rx="22"
          fill={`url(#rw-rim-${uid})`}
          stroke="#0F172A"
          strokeWidth="3.2"
        />
        <rect
          x="12"
          y="12"
          width="76"
          height="76"
          rx="17"
          fill={`url(#rw-plate-${uid})`}
          stroke="#0F172A"
          strokeWidth="2"
        />

        {renderRewardArtefact()}

        {!isUnlocked && (
          <g transform="translate(64, 64)">
            <circle
              cx="14"
              cy="14"
              r="12"
              fill="#0F172A"
              stroke="#F8FAFC"
              strokeWidth="2"
            />
            <rect x="9" y="13" width="10" height="8" rx="2" fill="#F8FAFC" />
            <path
              d="M11 13 V10 A3 3 0 0 1 17 10 V13"
              fill="none"
              stroke="#F8FAFC"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
