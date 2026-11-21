import { create } from 'zustand';
import {
  buildResolvedEntitlements,
  evaluateFeatureGate,
  isDevMembershipOverrideAllowed,
} from '../services/membership/entitlementService';
import {
  createDefaultFreeMembershipRecord,
  fetchUserMembershipEntitlement,
  readDevMembershipOverride,
  writeDevMembershipOverride,
} from '../services/membership/membershipRepository';
import type {
  FeatureGateEvaluation,
  MembershipFeaturePolicy,
  MembershipTier,
  ProFeatureKey,
  ResolvedUserEntitlements,
  UserMembershipEntitlementRecord,
} from '../services/membership/membershipTypes';

interface MembershipState {
  record: UserMembershipEntitlementRecord;
  entitlements: ResolvedUserEntitlements;
  effectiveTier: MembershipTier;
  devOverrideTier: MembershipTier | null;
  isLoading: boolean;
  isHydrated: boolean;
  activeDialogFeature: ProFeatureKey | null;
  activeDialogContextTitle: string | null;

  hydrateMembership: (userId?: string | null) => Promise<ResolvedUserEntitlements>;
  setMembershipRecord: (record: UserMembershipEntitlementRecord) => void;
  setDevOverrideTier: (tier: MembershipTier | null) => void;
  resetMembershipToGuest: () => void;

  openProFeatureDialog: (featureKey: ProFeatureKey, contextTitle?: string | null) => void;
  closeProFeatureDialog: () => void;
  openProDialog: (featureKey?: ProFeatureKey, contextTitle?: string | null) => void;
  closeProDialog: () => void;

  isPro: () => boolean;
  isFree: () => boolean;
  getEffectiveTier: () => MembershipTier;
  getPolicy: () => MembershipFeaturePolicy;
  checkFeatureGate: (featureKey: ProFeatureKey) => FeatureGateEvaluation;
}

const initialDevOverride = readDevMembershipOverride();
const initialRecord = createDefaultFreeMembershipRecord('guest');
const initialEntitlements = buildResolvedEntitlements({
  userId: 'guest',
  record: initialRecord,
  devOverrideTier: initialDevOverride,
});

// An older session's entitlement fetch must never overwrite the currently
// signed-in account's Free/Pro tier after a rapid account switch.
let membershipHydrationEpoch = 0;

export const useMembershipStore = create<MembershipState>((set, get) => ({
  record: initialRecord,
  entitlements: initialEntitlements,
  effectiveTier: initialEntitlements.effectiveTier,
  devOverrideTier: initialEntitlements.devOverrideTier,
  isLoading: false,
  isHydrated: false,
  activeDialogFeature: null,
  activeDialogContextTitle: null,

  hydrateMembership: async (userId?: string | null) => {
    const requestEpoch = ++membershipHydrationEpoch;
    set({ isLoading: true });
    try {
      const record = await fetchUserMembershipEntitlement(userId);
      if (requestEpoch !== membershipHydrationEpoch) return get().entitlements;
      const devOverrideTier = readDevMembershipOverride();
      const entitlements = buildResolvedEntitlements({
        userId: record.userId,
        record,
        devOverrideTier,
      });
      set({
        record,
        entitlements,
        effectiveTier: entitlements.effectiveTier,
        devOverrideTier: entitlements.devOverrideTier,
        isLoading: false,
        isHydrated: true,
      });
      return entitlements;
    } catch {
      if (requestEpoch !== membershipHydrationEpoch) return get().entitlements;
      const fallbackRecord = createDefaultFreeMembershipRecord(userId ?? 'guest');
      const devOverrideTier = readDevMembershipOverride();
      const entitlements = buildResolvedEntitlements({
        userId: fallbackRecord.userId,
        record: fallbackRecord,
        devOverrideTier,
      });
      set({
        record: fallbackRecord,
        entitlements,
        effectiveTier: entitlements.effectiveTier,
        devOverrideTier: entitlements.devOverrideTier,
        isLoading: false,
        isHydrated: true,
      });
      return entitlements;
    }
  },

  setMembershipRecord: (record: UserMembershipEntitlementRecord) => {
    ++membershipHydrationEpoch;
    const devOverrideTier = get().entitlements.devOverrideTier;
    const entitlements = buildResolvedEntitlements({
      userId: record.userId,
      record,
      devOverrideTier,
    });
    set({
      record,
      entitlements,
      effectiveTier: entitlements.effectiveTier,
      devOverrideTier: entitlements.devOverrideTier,
      isHydrated: true,
    });
  },

  setDevOverrideTier: (tier: MembershipTier | null) => {
    if (!isDevMembershipOverrideAllowed()) {
      return;
    }
    const persisted = writeDevMembershipOverride(tier);
    const currentRecord = get().record;
    const entitlements = buildResolvedEntitlements({
      userId: currentRecord.userId,
      record: currentRecord,
      devOverrideTier: persisted,
    });
    set({
      entitlements,
      effectiveTier: entitlements.effectiveTier,
      devOverrideTier: entitlements.devOverrideTier,
    });
  },

  resetMembershipToGuest: () => {
    ++membershipHydrationEpoch;
    const guestRecord = createDefaultFreeMembershipRecord('guest');
    const devOverrideTier = readDevMembershipOverride();
    const entitlements = buildResolvedEntitlements({
      userId: 'guest',
      record: guestRecord,
      devOverrideTier,
    });
    set({
      record: guestRecord,
      entitlements,
      effectiveTier: entitlements.effectiveTier,
      devOverrideTier: entitlements.devOverrideTier,
      isLoading: false,
      isHydrated: true,
    });
  },

  openProFeatureDialog: (featureKey: ProFeatureKey, contextTitle?: string | null) => {
    set({
      activeDialogFeature: featureKey,
      activeDialogContextTitle: contextTitle ?? null,
    });
  },

  closeProFeatureDialog: () => {
    set({
      activeDialogFeature: null,
      activeDialogContextTitle: null,
    });
  },

  openProDialog: (featureKey?: ProFeatureKey, contextTitle?: string | null) => {
    set({
      activeDialogFeature: featureKey ?? 'full_topic_question_bank',
      activeDialogContextTitle: contextTitle ?? null,
    });
  },

  closeProDialog: () => {
    set({
      activeDialogFeature: null,
      activeDialogContextTitle: null,
    });
  },

  isPro: () => get().entitlements.isPro,
  isFree: () => get().entitlements.isFree,
  getEffectiveTier: () => get().entitlements.effectiveTier,
  getPolicy: () => get().entitlements.policy,
  checkFeatureGate: (featureKey: ProFeatureKey) =>
    evaluateFeatureGate(featureKey, get().entitlements.effectiveTier),
}));
