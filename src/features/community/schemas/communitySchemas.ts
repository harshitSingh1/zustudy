import { z } from 'zod';

/**
 * Strips raw HTML tags (`<script>`, `<img onerror=...>`, etc.) and normalizes whitespace.
 */
export function sanitizeCommunityText(raw: string): string {
  return raw
    .replace(/<[^>]*>?/gm, '')
    .split(String.fromCharCode(0))
    .join('')
    .trim();
}

export const communityProfileUpdateSchema = z.object({
  displayName: z
    .string()
    .transform(sanitizeCommunityText)
    .refine((v) => v.length >= 2 && v.length <= 80, {
      message: 'Display name must be between 2 and 80 characters.',
    }),
  bio: z
    .string()
    .max(280, 'Bio cannot exceed 280 characters.')
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  examInterests: z.array(z.string().max(60)).max(12).default([]),
  subjectInterests: z.array(z.string().max(60)).max(15).default([]),
  studyGoalsSummary: z
    .string()
    .max(200)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  preferredLanguage: z.enum(['en', 'hi', 'hinglish']).default('en'),
  studyAvailability: z
    .string()
    .max(120)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  visibility: z
    .enum(['opt_out', 'friends_only', 'members_only'])
    .default('members_only'),
  isDiscoverable: z.boolean().default(false),
  allowFriendRequests: z
    .enum(['everyone', 'circle_members', 'nobody'])
    .default('everyone'),
  showOnlinePresence: z.boolean().default(true),
});

export const createStudyCircleSchema = z.object({
  name: z
    .string()
    .transform(sanitizeCommunityText)
    .refine((v) => v.length >= 3 && v.length <= 90, {
      message: 'Circle name must be between 3 and 90 characters.',
    }),
  description: z
    .string()
    .max(600, 'Description cannot exceed 600 characters.')
    .transform(sanitizeCommunityText)
    .default(''),
  avatarKey: z.string().default('cyan'),
  targetExam: z
    .string()
    .max(80)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  subjectTags: z.array(z.string().max(60)).max(10).default([]),
  preferredLanguage: z.enum(['en', 'hi', 'hinglish']).default('en'),
  studyObjective: z
    .string()
    .max(240)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  visibility: z.enum(['public', 'private', 'unlisted']).default('public'),
  joinPolicy: z
    .enum(['open', 'approval_required', 'invite_only'])
    .default('open'),
  maxMembers: z.number().int().min(2).max(500).default(50),
  groupRules: z
    .string()
    .max(800)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  weeklyStudyTargetMinutes: z
    .number()
    .int()
    .positive()
    .max(10000)
    .nullable()
    .optional(),
  meetingSchedule: z
    .string()
    .max(160)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  allowMemberInvites: z.boolean().default(true),
});

export const communityMessageSchema = z.object({
  content: z
    .string()
    .transform(sanitizeCommunityText)
    .refine((v) => v.length >= 1, {
      message: 'Message cannot be empty.',
    })
    .refine((v) => v.length <= 2000, {
      message: 'Message cannot exceed 2000 characters.',
    }),
});

export const createCircleGoalSchema = z.object({
  title: z
    .string()
    .transform(sanitizeCommunityText)
    .refine((v) => v.length >= 3 && v.length <= 140, {
      message: 'Goal title must be between 3 and 140 characters.',
    }),
  description: z
    .string()
    .max(400)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  unit: z
    .enum(['sessions', 'minutes', 'questions', 'topics', 'days'])
    .default('sessions'),
  targetValue: z.number().int().min(1).max(100000),
  deadlineDate: z.string().nullable().optional(),
});

export const createStudyRoomSchema = z.object({
  name: z
    .string()
    .transform(sanitizeCommunityText)
    .refine((v) => v.length >= 3 && v.length <= 90, {
      message: 'Room name must be between 3 and 90 characters.',
    }),
  description: z
    .string()
    .max(400)
    .transform(sanitizeCommunityText)
    .default(''),
  visibility: z.enum(['public', 'private']).default('public'),
  subjectOrExam: z
    .string()
    .max(80)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  circleId: z.string().nullable().optional(),
  roomType: z
    .enum(['public', 'private', 'circle', 'scheduled'])
    .default('public'),
  accessPolicy: z
    .enum(['open', 'invite_only', 'circle_members'])
    .default('open'),
  maxParticipants: z.number().int().min(2).max(100).default(25),
  sessionDurationMinutes: z.number().int().min(5).max(240).default(50),
  focusDurationMinutes: z.number().int().min(5).max(180).default(25),
  breakDurationMinutes: z.number().int().min(1).max(60).default(5),
  scheduledStartAt: z.string().nullable().optional(),
  roomRules: z
    .string()
    .max(500)
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
  chatEnabled: z.boolean().default(true),
});

export const updateStudyRoomSchema = z.object({
  name: z
    .string()
    .transform(sanitizeCommunityText)
    .refine((v) => v.length >= 3 && v.length <= 90, {
      message: 'Room name must be between 3 and 90 characters.',
    })
    .optional(),
  description: z
    .string()
    .max(400)
    .transform(sanitizeCommunityText)
    .optional(),
  visibility: z.enum(['public', 'private']).optional(),
  focusDurationMinutes: z.number().int().min(5).max(180).optional(),
  breakDurationMinutes: z.number().int().min(1).max(60).optional(),
  chatEnabled: z.boolean().optional(),
});

export const createCommunityReportSchema = z.object({
  targetType: z.enum(['profile', 'circle', 'message', 'room', 'participant']),
  targetId: z.string().min(1, 'Target ID is required.'),
  reason: z.enum([
    'spam',
    'harassment',
    'inappropriate_content',
    'impersonation',
    'suspicious_activity',
    'other',
  ]),
  description: z
    .string()
    .max(600, 'Description cannot exceed 600 characters.')
    .transform(sanitizeCommunityText)
    .nullable()
    .optional(),
});

export type CreateStudyCircleInput = z.input<typeof createStudyCircleSchema>;
export type CreateStudyRoomInput = z.input<typeof createStudyRoomSchema>;
export type UpdateStudyRoomInput = z.input<typeof updateStudyRoomSchema>;
export type CreateCircleGoalInput = z.input<typeof createCircleGoalSchema>;
export type CreateCommunityReportInput = z.input<
  typeof createCommunityReportSchema
>;
