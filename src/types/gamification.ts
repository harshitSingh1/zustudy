import type { Id, IsoDateTime } from '@/types/common';

export type GamificationEventType =
  | 'focus_session_completed'
  | 'manual_study_logged'
  | 'practice_quiz_completed'
  | 'practice_milestone_achieved'
  | 'revision_session_completed'
  | 'revision_mastery_achieved'
  | 'daily_mission_completed'
  | 'weekly_challenge_completed'
  | 'study_goal_achieved'
  | 'topic_completed'
  | 'streak_milestone_achieved'
  | 'achievement_unlocked';

export type XpActivityCategory =
  | 'focus'
  | 'manual_study'
  | 'practice'
  | 'revision'
  | 'missions_goals'
  | 'streaks'
  | 'topics'
  | 'achievements';

export interface XpTransactionRecord {
  id: Id;
  userId: Id;
  /** Stable idempotency key derived from the source entity and milestone */
  eventId: string;
  eventType: GamificationEventType;
  category: XpActivityCategory;
  sourceEntityId: string;
  description: string;
  descriptionHi?: string;
  baseXp: number;
  bonusXp: number;
  totalXp: number;
  localDateKey: string; // YYYY-MM-DD
  awardedAt: IsoDateTime;
  capAppliedNote?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface XpRulesConfig {
  focusMinutesPerXp: number;
  focus25MinSessionXp: number;
  focus50MinSessionXp: number;
  focus90MinSessionXp: number;
  manualStudyMinutesPerXp: number;
  manualStudySingleSessionMaxMinutes: number;
  manualStudyDailyXpCap: number;
  practiceQuizCompletionXp: number;
  practiceQuizAccuracy80BonusXp: number;
  practiceQuizAccuracy90BonusXp: number;
  practiceQuizDailyFullXpLimit: number;
  revisionReviewCompletedXp: number;
  revisionQuestionMasteredXp: number;
  dailyMissionCompletedXp: number;
  weeklyChallengeCompletedXp: number;
  dailyGoalAchievedXp: number;
  topicCompletedXp: number;
  streakMilestoneXpByDays: Record<number, number>;
}

export type RankTierId =
  | 'beginner'
  | 'explorer'
  | 'learner'
  | 'achiever'
  | 'scholar'
  | 'expert'
  | 'master'
  | 'champion'
  | 'elite_scholar'
  | 'legend'
  | 'zustudy_grandmaster';

export interface RankTierDefinition {
  id: RankTierId;
  minLevel: number;
  maxLevel: number;
  name: string;
  nameHi: string;
  tagline: string;
  taglineHi: string;
  accentColor: string;
}

export interface LevelProgressionSnapshot {
  currentLevel: number;
  maxLevel: number;
  totalXp: number;
  currentLevelStartXp: number;
  nextLevelRequiredXp: number;
  xpIntoCurrentLevel: number;
  xpNeededForNextLevel: number;
  progressPercentage: number;
  isMaxLevel: boolean;
  rank: RankTierDefinition;
  nextRank: RankTierDefinition | null;
}

export type AchievementCategory =
  | 'getting_started'
  | 'study_consistency'
  | 'focus_mastery'
  | 'practice_excellence'
  | 'revision_mastery'
  | 'subject_explorer'
  | 'goal_crusher'
  | 'streak_legends'
  | 'productivity_milestones'
  | 'special_milestones';

export type AchievementRarity = 'bronze' | 'silver' | 'gold' | 'diamond';

export interface AchievementDefinition {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  iconKey: string;
  xpReward: number;
  cosmeticRewardId?: string;
  badgeTitle: string;
  badgeTitleHi: string;
  targetValue: number;
  unitLabel: string;
  unitLabelHi: string;
}

export interface UnlockedAchievementRecord {
  achievementId: string;
  userId: Id;
  unlockedAt: IsoDateTime;
  xpAwarded: number;
  sourceNote?: string;
}

export interface EvaluatedAchievementItem {
  definition: AchievementDefinition;
  isUnlocked: boolean;
  unlockedAt: IsoDateTime | null;
  currentValue: number;
  targetValue: number;
  progressPercentage: number;
}

export type RewardCategory =
  | 'avatar_accessory'
  | 'avatar_frame'
  | 'profile_title'
  | 'profile_theme'
  | 'study_environment'
  | 'showcase_slot';

export type RewardUnlockRule =
  | { kind: 'starter' }
  | { kind: 'xp_threshold'; requiredXp: number }
  | { kind: 'level_threshold'; requiredLevel: number }
  | { kind: 'achievement'; achievementId: string }
  | { kind: 'pro' };

export interface RewardItemDefinition {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  category: RewardCategory;
  rarity: AchievementRarity;
  unlockRule: RewardUnlockRule;
  unlockRequirementLabel: string;
  unlockRequirementLabelHi: string;
  previewColor: string;
  iconKey: string;
  /** Value linked to avatar attribute, environment id, title text, or slot count */
  assetKey: string;
}

export interface UnlockedRewardRecord {
  rewardId: string;
  userId: Id;
  unlockedAt: IsoDateTime;
  unlockReason: string;
}

export interface EvaluatedRewardItem {
  definition: RewardItemDefinition;
  isUnlocked: boolean;
  unlockedAt: IsoDateTime | null;
  isEquipped: boolean;
  progressPercentage: number;
}

export type AvatarBaseStyle = 'scholar' | 'innovator' | 'explorer' | 'classic';
export type AvatarSkinTone =
  | 'warm_ivory'
  | 'golden_sand'
  | 'amber_bronze'
  | 'rich_umber'
  | 'deep_espresso'
  | 'soft_peach';
export type AvatarHairStyle =
  | 'short_neat'
  | 'wavy_part'
  | 'curly_crown'
  | 'long_flowing'
  | 'bun_focus'
  | 'buzz_clean'
  | 'pro_cyber_fade'
  | 'pro_royal_waves';
export type AvatarHairColor =
  | 'jet_black'
  | 'espresso_brown'
  | 'chestnut'
  | 'auburn'
  | 'silver_slate'
  | 'midnight_indigo';
export type AvatarOutfitStyle =
  | 'hoodie'
  | 'academic_blazer'
  | 'kurta_vest'
  | 'crewneck'
  | 'varsity_jacket'
  | 'pro_commander_coat'
  | 'pro_astronaut_suit';
export type AvatarOutfitColor =
  | 'cobalt'
  | 'emerald'
  | 'amber'
  | 'slate'
  | 'crimson'
  | 'teal';
export type AvatarGlassesStyle =
  | 'none'
  | 'round_frames'
  | 'rectangular_pro'
  | 'blue_light_shield'
  | 'scholar_gold';
export type AvatarHeadwearStyle =
  | 'none'
  | 'focus_headphones'
  | 'scholar_cap'
  | 'laurel_crown'
  | 'warm_beanie';
export type AvatarAccessoryStyle =
  | 'none'
  | 'fountain_pen'
  | 'star_pin'
  | 'compass_badge'
  | 'owl_emblem'
  | 'grandmaster_crest'
  | 'cosmic_aura'
  | 'starlight_particles'
  | 'royal_scholar_brooch';
export type AvatarBackgroundStyle =
  | 'warm_paper'
  | 'sky_breeze'
  | 'mint_meadow'
  | 'sunset_amber'
  | 'starlight_navy'
  | 'aurora_emerald'
  | 'grandmaster_gold'
  | 'cosmic_odyssey'
  | 'neon_synthwave';
export type AvatarFrameId =
  | 'frame_none'
  | 'frame_starter_ring'
  | 'frame_explorer_compass'
  | 'frame_scholar_laurel'
  | 'frame_master_crest'
  | 'frame_grandmaster_halo'
  | 'frame_cosmic_nebula'
  | 'frame_diamond_prism'
  | 'frame_neon_cyber'
  | 'frame_golden_elite';

export interface StudentAvatarConfig {
  baseStyle: AvatarBaseStyle;
  skinTone: AvatarSkinTone;
  hairStyle: AvatarHairStyle;
  hairColor: AvatarHairColor;
  outfitStyle: AvatarOutfitStyle;
  outfitColor: AvatarOutfitColor;
  glasses: AvatarGlassesStyle;
  headwear: AvatarHeadwearStyle;
  accessory: AvatarAccessoryStyle;
  backgroundStyle: AvatarBackgroundStyle;
  frameId: AvatarFrameId;
}

export type VirtualStudyEnvironmentId =
  | 'cozy_study_desk'
  | 'modern_library'
  | 'rainy_window'
  | 'minimal_workspace'
  | 'nature_study'
  | 'night_sky'
  | 'university_study_hall'
  | 'cyber_study_room';

export type AmbientSoundPreset =
  | 'none'
  | 'soft_rain'
  | 'library_hum'
  | 'night_breeze'
  | 'forest_calm';

export interface VirtualStudyEnvironmentDefinition {
  id: VirtualStudyEnvironmentId;
  rewardId: string;
  name: string;
  nameHi: string;
  subtitle: string;
  subtitleHi: string;
  description: string;
  descriptionHi: string;
  unlockRule: RewardUnlockRule;
  unlockRequirementLabel: string;
  unlockRequirementLabelHi: string;
  ambientSoundPreset: AmbientSoundPreset;
  lightSurfaceClass: string;
  darkSurfaceClass: string;
  accentBadgeClass: string;
  atmosphereTags: string[];
}

export interface GamificationUserPreferences {
  celebrationsEnabled: boolean;
  achievementNotificationsEnabled: boolean;
  soundEffectsEnabled: boolean;
  showDashboardXpWidget: boolean;
  ambientSoundVolume: number; // 0..100
}

export interface StudentPersonalizationProfile {
  userId: Id;
  displayName: string;
  bioStatus: string;
  academicFocus?: string;
  favoriteSubjectIds: string[];
  equippedTitleId: string;
  equippedProfileThemeId?: string;
  equippedThemePackId?: string;
  equippedEnvironmentId: VirtualStudyEnvironmentId;
  showcaseAchievementIds: string[];
  avatarId?: string;
  avatar: StudentAvatarConfig;
  /** Records the one-time Pro welcome frame, without overriding later choices. */
  proWelcomeFrameApplied?: boolean;
  preferences: GamificationUserPreferences;
  acknowledgedLevelUpLevel: number;
  updatedAt: IsoDateTime;
}

export interface LevelUpCelebrationPayload {
  previousLevel: number;
  newLevel: number;
  newRank: RankTierDefinition;
  totalXp: number;
  newlyUnlockedRewards: RewardItemDefinition[];
}

export interface GamificationAnalyticsSummary {
  totalXp: number;
  currentLevel: number;
  rankName: string;
  rankNameHi: string;
  xpByCategory: Record<XpActivityCategory, number>;
  dailyXpSeries: Array<{
    dateKey: string;
    xpEarned: number;
    transactionCount: number;
  }>;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  achievementCompletionPercentage: number;
  unlockedRewardsCount: number;
  totalRewardsCount: number;
  focusHoursTotal: number;
  totalFocusHours: number;
  totalStudyMinutes: number;
  currentStreakDays: number;
  longestStreakDays: number;
  completedQuizzesTotal: number;
  completedQuizzesCount: number;
  uniqueQuestionsAttemptedTotal: number;
  masteredRevisionQuestionsTotal: number;
  masteredQuestionsCount: number;
  masteredTopicsCount?: number;
}
