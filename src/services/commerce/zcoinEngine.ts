import type {
  CoinLedgerEntry,
  CoinRewardConfigRecord,
  CoinWalletRecord,
  LeagueSeasonRewardSnapshot,
  ZCoinTransactionType,
} from './commerceTypes';

export function createEmptyCoinWallet(userId: string): CoinWalletRecord {
  return {
    userId,
    balance: 0,
    lifetimeEarned: 0,
    lifetimeSpent: 0,
    firstLeagueBonusClaimed: false,
    signupBonusClaimed: false,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Reconciles a wallet strictly from its immutable append-only ledger.
 * Guarantees balance = SUM(credits) - SUM(debits).
 */
export function reconcileWalletFromLedger(
  userId: string,
  entries: readonly CoinLedgerEntry[],
): CoinWalletRecord {
  const userEntries = [...entries]
    .filter((e) => e.userId === userId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  let balance = 0;
  let lifetimeEarned = 0;
  let lifetimeSpent = 0;
  let signupBonusClaimed = false;
  let firstLeagueBonusClaimed = false;
  let updatedAt = new Date().toISOString();

  for (const entry of userEntries) {
    balance += entry.amount;
    if (entry.amount > 0) {
      lifetimeEarned += entry.amount;
    } else if (entry.amount < 0) {
      lifetimeSpent += Math.abs(entry.amount);
    }
    if (entry.transactionType === 'signup_bonus') {
      signupBonusClaimed = true;
    }
    if (entry.transactionType === 'first_league_participation') {
      firstLeagueBonusClaimed = true;
    }
    updatedAt = entry.createdAt;
  }

  return {
    userId,
    balance: Math.max(0, balance),
    lifetimeEarned,
    lifetimeSpent,
    firstLeagueBonusClaimed,
    signupBonusClaimed,
    updatedAt,
  };
}

/**
 * Applies a single atomic, idempotent ledger mutation in memory.
 * Throws if a debit would make the wallet balance negative.
 */
export function applyLedgerMutation(params: {
  wallet: CoinWalletRecord;
  existingLedger: readonly CoinLedgerEntry[];
  transactionType: ZCoinTransactionType;
  amount: number;
  referenceType: string;
  referenceId: string;
  idempotencyKey: string;
  description: string;
  metadata?: Record<string, unknown>;
  createdBy?: string | null;
  nowIso?: string;
}): {
  wallet: CoinWalletRecord;
  entry: CoinLedgerEntry;
  wasDuplicate: boolean;
} {
  if (!Number.isInteger(params.amount) || params.amount === 0) {
    throw new Error('Z-Coin ledger amount must be a non-zero integer.');
  }

  const existing = params.existingLedger.find(
    (e) => e.idempotencyKey === params.idempotencyKey,
  );
  if (existing) {
    return {
      wallet: params.wallet,
      entry: existing,
      wasDuplicate: true,
    };
  }

  const nextBalance = params.wallet.balance + params.amount;
  if (nextBalance < 0) {
    throw new Error(
      `Insufficient Z-Coins balance. Available: ${params.wallet.balance}, required: ${Math.abs(params.amount)}.`,
    );
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const entry: CoinLedgerEntry = {
    id: `zcl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    userId: params.wallet.userId,
    transactionType: params.transactionType,
    amount: params.amount,
    balanceAfter: nextBalance,
    referenceType: params.referenceType,
    referenceId: params.referenceId,
    idempotencyKey: params.idempotencyKey,
    description: params.description,
    metadata: params.metadata ?? {},
    createdBy: params.createdBy ?? null,
    createdAt: nowIso,
  };

  const nextWallet: CoinWalletRecord = {
    ...params.wallet,
    balance: nextBalance,
    lifetimeEarned:
      params.amount > 0
        ? params.wallet.lifetimeEarned + params.amount
        : params.wallet.lifetimeEarned,
    lifetimeSpent:
      params.amount < 0
        ? params.wallet.lifetimeSpent + Math.abs(params.amount)
        : params.wallet.lifetimeSpent,
    signupBonusClaimed:
      params.transactionType === 'signup_bonus'
        ? true
        : params.wallet.signupBonusClaimed,
    firstLeagueBonusClaimed:
      params.transactionType === 'first_league_participation'
        ? true
        : params.wallet.firstLeagueBonusClaimed,
    updatedAt: nowIso,
  };

  return {
    wallet: nextWallet,
    entry,
    wasDuplicate: false,
  };
}

/**
 * Builds a frozen League Season reward snapshot from active admin reward configs.
 */
export function buildSeasonRewardSnapshot(params: {
  seasonId: string;
  leagueType: 'weekly' | 'biweekly';
  configs: readonly CoinRewardConfigRecord[];
}): LeagueSeasonRewardSnapshot {
  const prefix = params.leagueType === 'weekly' ? 'weekly_league' : 'biweekly_league';
  const getVal = (key: CoinRewardConfigRecord['rewardKey'], fallback: number): number => {
    const found = params.configs.find((c) => c.rewardKey === key);
    if (!found) return fallback;
    if (!found.isEnabled) return 0;
    return Math.max(0, Math.round(found.coinAmount));
  };

  return {
    seasonId: params.seasonId,
    leagueType: params.leagueType,
    submissionCoins: getVal(
      `${prefix}_submission` as CoinRewardConfigRecord['rewardKey'],
      10,
    ),
    firstParticipationCoins: getVal('first_league_participation', 50),
    rank1Coins: getVal(`${prefix}_rank_1` as CoinRewardConfigRecord['rewardKey'], 700),
    rank2Coins: getVal(`${prefix}_rank_2` as CoinRewardConfigRecord['rewardKey'], 300),
    rank3To10Coins: getVal(
      `${prefix}_rank_3_to_10` as CoinRewardConfigRecord['rewardKey'],
      100,
    ),
    frozenAt: new Date().toISOString(),
    finalizedAt: null,
  };
}

/**
 * Computes the rank bonus Z-Coins for a finalized rank under a frozen season snapshot.
 */
export function resolveLeagueRankCoinBonus(
  rank: number,
  snapshot: LeagueSeasonRewardSnapshot,
): number {
  if (rank === 1) return snapshot.rank1Coins;
  if (rank === 2) return snapshot.rank2Coins;
  if (rank >= 3 && rank <= 10) return snapshot.rank3To10Coins;
  return 0;
}
