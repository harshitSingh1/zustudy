import { z } from 'zod';
import type {
  StudentPersonalizationProfile,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  XpTransactionRecord,
} from '@/types/domain';

export const gamificationEventTypeSchema = z.enum([
  'focus_session_completed',
  'manual_study_logged',
  'practice_quiz_completed',
  'practice_milestone_achieved',
  'revision_session_completed',
  'revision_mastery_achieved',
  'daily_mission_completed',
  'weekly_challenge_completed',
  'study_goal_achieved',
  'topic_completed',
  'streak_milestone_achieved',
  'achievement_unlocked',
]);

export const xpActivityCategorySchema = z.enum([
  'focus',
  'manual_study',
  'practice',
  'revision',
  'missions_goals',
  'streaks',
  'topics',
  'achievements',
]);

export const xpTransactionRecordSchema: z.ZodType<XpTransactionRecord> = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  eventId: z.string().min(1),
  eventType: gamificationEventTypeSchema,
  category: xpActivityCategorySchema,
  sourceEntityId: z.string().min(1),
  description: z.string().min(1),
  descriptionHi: z.string().optional(),
  baseXp: z.number().int().min(0),
  bonusXp: z.number().int().min(0),
  totalXp: z.number().int().min(0),
  localDateKey: z.string().min(8),
  awardedAt: z.string().min(1),
  capAppliedNote: z.string().optional(),
  metadata: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

export const xpTransactionRecordListSchema: z.ZodType<XpTransactionRecord[]> =
  z.array(xpTransactionRecordSchema);

export const unlockedAchievementRecordSchema: z.ZodType<UnlockedAchievementRecord> =
  z.object({
    achievementId: z.string().min(1),
    userId: z.string().min(1),
    unlockedAt: z.string().min(1),
    xpAwarded: z.number().int().min(0),
    sourceNote: z.string().optional(),
  });

export const unlockedAchievementRecordListSchema: z.ZodType<
  UnlockedAchievementRecord[]
> = z.array(unlockedAchievementRecordSchema);

export const unlockedRewardRecordSchema: z.ZodType<UnlockedRewardRecord> =
  z.object({
    rewardId: z.string().min(1),
    userId: z.string().min(1),
    unlockedAt: z.string().min(1),
    unlockReason: z.string().min(1),
  });

export const unlockedRewardRecordListSchema: z.ZodType<UnlockedRewardRecord[]> =
  z.array(unlockedRewardRecordSchema);

export const studentAvatarConfigSchema = z.object({
  baseStyle: z.enum(['scholar', 'innovator', 'explorer', 'classic']),
  skinTone: z.enum([
    'warm_ivory',
    'golden_sand',
    'amber_bronze',
    'rich_umber',
    'deep_espresso',
    'soft_peach',
  ]),
  hairStyle: z.enum([
    'short_neat',
    'wavy_part',
    'curly_crown',
    'long_flowing',
    'bun_focus',
    'buzz_clean',
    'pro_cyber_fade',
    'pro_royal_waves',
  ]),
  hairColor: z.enum([
    'jet_black',
    'espresso_brown',
    'chestnut',
    'auburn',
    'silver_slate',
    'midnight_indigo',
  ]),
  outfitStyle: z.enum([
    'hoodie',
    'academic_blazer',
    'kurta_vest',
    'crewneck',
    'varsity_jacket',
    'pro_commander_coat',
    'pro_astronaut_suit',
  ]),
  outfitColor: z.enum(['cobalt', 'emerald', 'amber', 'slate', 'crimson', 'teal']),
  glasses: z.enum([
    'none',
    'round_frames',
    'rectangular_pro',
    'blue_light_shield',
    'scholar_gold',
  ]),
  headwear: z.enum([
    'none',
    'focus_headphones',
    'scholar_cap',
    'laurel_crown',
    'warm_beanie',
  ]),
  accessory: z.enum([
    'none',
    'fountain_pen',
    'star_pin',
    'compass_badge',
    'owl_emblem',
    'grandmaster_crest',
    'cosmic_aura',
    'starlight_particles',
    'royal_scholar_brooch',
  ]),
  backgroundStyle: z.enum([
    'warm_paper',
    'sky_breeze',
    'mint_meadow',
    'sunset_amber',
    'starlight_navy',
    'aurora_emerald',
    'grandmaster_gold',
    'cosmic_odyssey',
    'neon_synthwave',
  ]),
  frameId: z.enum([
    'frame_none',
    'frame_starter_ring',
    'frame_explorer_compass',
    'frame_scholar_laurel',
    'frame_master_crest',
    'frame_grandmaster_halo',
    'frame_cosmic_nebula',
    'frame_diamond_prism',
    'frame_neon_cyber',
    'frame_golden_elite',
  ]),
});

export const gamificationUserPreferencesSchema = z.object({
  celebrationsEnabled: z.boolean(),
  achievementNotificationsEnabled: z.boolean(),
  soundEffectsEnabled: z.boolean(),
  showDashboardXpWidget: z.boolean(),
  ambientSoundVolume: z.number().min(0).max(100),
});

export const studentPersonalizationProfileSchema: z.ZodType<StudentPersonalizationProfile> =
  z.object({
    userId: z.string().min(1),
    displayName: z.string(),
    bioStatus: z.string(),
    academicFocus: z.string().optional(),
    favoriteSubjectIds: z.array(z.string()),
    equippedTitleId: z.string().min(1),
    equippedProfileThemeId: z.string().min(1).optional(),
    equippedThemePackId: z.string().min(1).optional(),
    equippedEnvironmentId: z.enum([
      'cozy_study_desk',
      'modern_library',
      'rainy_window',
      'minimal_workspace',
      'nature_study',
      'night_sky',
      'university_study_hall',
      'cyber_study_room',
    ]),
    showcaseAchievementIds: z.array(z.string()),
    avatarId: z.string().optional(),
    avatar: studentAvatarConfigSchema,
    preferences: gamificationUserPreferencesSchema,
    acknowledgedLevelUpLevel: z.number().int().min(1).max(100),
    updatedAt: z.string().min(1),
  });
