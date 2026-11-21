import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/services/membership/membershipRepository', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/membership/membershipRepository')>();
  return {
    ...actual,
    fetchUserMembershipEntitlement: vi.fn(),
  };
});

import {
  createDefaultFreeMembershipRecord,
  fetchUserMembershipEntitlement,
} from '@/services/membership/membershipRepository';
import { useMembershipStore } from '@/store/useMembershipStore';
import type { UserMembershipEntitlementRecord } from '@/services/membership/membershipTypes';

const mockedFetch = vi.mocked(fetchUserMembershipEntitlement);

describe('Free/Pro account-switch isolation', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    useMembershipStore.getState().resetMembershipToGuest();
  });

  it('ignores a delayed Pro response from a different account', async () => {
    let resolveFirst!: (record: UserMembershipEntitlementRecord) => void;
    const delayed = new Promise<UserMembershipEntitlementRecord>((resolve) => {
      resolveFirst = resolve;
    });
    mockedFetch.mockImplementation(async (userId) => {
      if (userId === 'account-a') return delayed;
      return createDefaultFreeMembershipRecord('account-b');
    });

    const first = useMembershipStore.getState().hydrateMembership('account-a');
    const second = useMembershipStore.getState().hydrateMembership('account-b');

    await second;
    resolveFirst({
      ...createDefaultFreeMembershipRecord('account-a'),
      tier: 'pro',
      status: 'active',
    });
    await first;

    const state = useMembershipStore.getState();
    expect(state.record.userId).toBe('account-b');
    expect(state.entitlements.effectiveTier).toBe('free');
    expect(state.isLoading).toBe(false);
    expect(state.isHydrated).toBe(true);
  });

  it('does not restore a stale Pro result after resetting the session to guest', async () => {
    let resolveFetch!: (record: UserMembershipEntitlementRecord) => void;
    mockedFetch.mockImplementation(() =>
      new Promise<UserMembershipEntitlementRecord>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    const pending = useMembershipStore.getState().hydrateMembership('account-a');
    useMembershipStore.getState().resetMembershipToGuest();
    resolveFetch({
      ...createDefaultFreeMembershipRecord('account-a'),
      tier: 'pro',
    });
    await pending;
    expect(useMembershipStore.getState().record.userId).toBe('guest');
    expect(useMembershipStore.getState().entitlements.effectiveTier).toBe('free');
  });
});
