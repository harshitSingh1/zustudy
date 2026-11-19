import React, { useState } from 'react';
import { Download, Plus, Save, ShoppingBag, Trophy, Users } from 'lucide-react';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import {
  SUPPORTED_COSMETIC_ASSET_KEYS,
  type AdminActorMeta,
} from '@/services/commerce/commerceRepository';
import type {
  CoinRewardConfigRecord,
  ReferralStatus,
  ZCoinRewardCategory,
  ZCoinRewardCatalogItem,
} from '@/services/commerce/commerceTypes';
import { useCommerceStore } from '@/store/useCommerceStore';

export const AdminZCoinsRewardsTab: React.FC<{
  mode: 'zcoins' | 'league' | 'referrals' | 'catalog' | 'ledger';
  admin: AdminActorMeta;
}> = ({ mode, admin }) => {
  const coinRewardConfigs = useCommerceStore((s) => s.coinRewardConfigs);
  const leagueRewardSnapshots = useCommerceStore((s) => s.leagueRewardSnapshots);
  const allReferralAttributions = useCommerceStore(
    (s) => s.allReferralAttributions,
  );
  const rewardCatalog = useCommerceStore((s) => s.rewardCatalog);
  const allCoinLedger = useCommerceStore((s) => s.allCoinLedger);
  const activeUserId = useCommerceStore((s) => s.activeUserId);

  const adminUpdateCoinRewardConfig = useCommerceStore(
    (s) => s.adminUpdateCoinRewardConfig,
  );
  const adminCreateCoinAdjustment = useCommerceStore(
    (s) => s.adminCreateCoinAdjustment,
  );
  const adminUpdateRewardItem = useCommerceStore((s) => s.adminUpdateRewardItem);
  const adminUpdateReferralStatus = useCommerceStore(
    (s) => s.adminUpdateReferralStatus,
  );

  const [draftAmounts, setDraftAmounts] = useState<Record<string, string>>({});
  const [adjUserId, setAdjUserId] = useState(activeUserId);
  const [adjAmount, setAdjAmount] = useState('100');
  const [adjReason, setAdjReason] = useState('');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [editingCatalogId, setEditingCatalogId] = useState<string | null>(null);
  const [editItemDraft, setEditItemDraft] = useState<ZCoinRewardCatalogItem | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('500');
  const [newItemCategory, setNewItemCategory] =
    useState<ZCoinRewardCategory>('avatar_frame');
  const [newItemRarity, setNewItemRarity] =
    useState<ZCoinRewardCatalogItem['rarity']>('gold');
  const [newItemAssetKey, setNewItemAssetKey] = useState<string>(
    SUPPORTED_COSMETIC_ASSET_KEYS[2],
  );

  const handleSaveConfig = async (cfg: CoinRewardConfigRecord) => {
    const val =
      draftAmounts[cfg.rewardKey] !== undefined
        ? Number(draftAmounts[cfg.rewardKey])
        : cfg.coinAmount;
    try {
      await adminUpdateCoinRewardConfig({
        rewardKey: cfg.rewardKey,
        coinAmount: Math.round(val),
        isEnabled: cfg.isEnabled,
        admin,
      });
      notify.success(`Updated ${cfg.label} to ${val} Z-Coins.`);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Unable to save rule.');
    }
  };

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjReason.trim()) {
      notify.error('Mandatory audit reason required for ledger adjustments.');
      return;
    }
    try {
      await adminCreateCoinAdjustment({
        targetUserId: adjUserId.trim(),
        amount: Number(adjAmount),
        reason: adjReason.trim(),
        admin,
      });
      setAdjReason('');
      notify.success('Compensating Z-Coin ledger entry created.');
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Adjustment failed.');
    }
  };

  const handleExportLedgerCsv = () => {
    const csv = [
      'id,user_id,transaction_type,amount,balance_after,description,created_at',
      ...allCoinLedger.map(
        (e) =>
          `${e.id},${e.userId},${e.transactionType},${e.amount},${e.balanceAfter},"${e.description.replace(/"/g, '""')}",${e.createdAt}`,
      ),
    ].join('\n');
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'zustudy-zcoin-ledger.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify.success('Z-Coin ledger CSV exported.');
    } catch {
      notify.info(`Exported ${allCoinLedger.length} ledger rows.`);
    }
  };

  if (mode === 'zcoins' || mode === 'league') {
    const configs = coinRewardConfigs.filter((c) =>
      mode === 'league'
        ? c.category === 'weekly_league' ||
          c.category === 'biweekly_league' ||
          c.rewardKey === 'first_league_participation'
        : c.category === 'onboarding' ||
          c.category === 'referral' ||
          c.category === 'general',
    );
    const snapshots = Object.values(leagueRewardSnapshots);

    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            {mode === 'league' ? (
              <Trophy className="h-4 w-4 text-amber-500" />
            ) : (
              <ZCoinIcon size={18} />
            )}
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
              {mode === 'league'
                ? 'Weekly & Biweekly League Z-Coin Reward Configuration'
                : 'Core Z-Coins Earn Rules Configuration'}
            </h2>
          </div>
          <p className="text-xs text-foreground-soft">
            {mode === 'league'
              ? 'Changes apply only to future League seasons. Active seasons remain locked to their frozen reward snapshot.'
              : 'Configure platform-wide Z-Coins earned for signup, referrals, and milestones.'}
          </p>

          <div className="divide-y divide-border rounded-xl border border-border">
            {configs.map((cfg) => (
              <div
                key={cfg.rewardKey}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-foreground">{cfg.label}</p>
                  <p className="font-mono text-[11px] text-foreground-muted">
                    {cfg.rewardKey}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    value={
                      draftAmounts[cfg.rewardKey] !== undefined
                        ? draftAmounts[cfg.rewardKey]
                        : String(cfg.coinAmount)
                    }
                    onChange={(e) =>
                      setDraftAmounts((prev) => ({
                        ...prev,
                        [cfg.rewardKey]: e.target.value,
                      }))
                    }
                    className="h-8 w-24 font-mono text-xs"
                  />
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => void handleSaveConfig(cfg)}
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {mode === 'league' && (
          <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              Frozen Season Reward Snapshots ({snapshots.length})
            </h3>
            {snapshots.length === 0 ? (
              <p className="text-xs text-foreground-muted">
                Snapshots are frozen automatically when a Weekly or Biweekly season activates.
              </p>
            ) : (
              <div className="divide-y divide-border rounded-xl border border-border text-xs">
                {snapshots.map((snap) => (
                  <div
                    key={snap.seasonId}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <span className="font-mono font-bold">
                      {snap.seasonId} ({snap.leagueType})
                    </span>
                    <span className="font-mono text-[11px] text-foreground-soft">
                      Sub +{snap.submissionCoins} / 1st +{snap.rank1Coins} / 2nd +
                      {snap.rank2Coins} / 3-10 +{snap.rank3To10Coins}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  if (mode === 'referrals') {
    return (
      <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
            Referral Monitoring & Anti-Abuse Review ({allReferralAttributions.length})
          </h2>
        </div>

        {allReferralAttributions.length === 0 ? (
          <p className="text-xs text-foreground-muted">
            No referral attributions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                  <th className="px-3.5 py-2">Inviter</th>
                  <th className="px-3.5 py-2">Invitee</th>
                  <th className="px-3.5 py-2">Code</th>
                  <th className="px-3.5 py-2">Status</th>
                  <th className="px-3.5 py-2 text-right">Review Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {allReferralAttributions.map((attr) => (
                  <tr key={attr.id}>
                    <td className="px-3.5 py-2 font-mono text-[11px]">
                      {attr.inviterUserId}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-[11px]">
                      {attr.inviteeLabel || attr.inviteeUserId}
                    </td>
                    <td className="px-3.5 py-2 font-mono">{attr.referralCode}</td>
                    <td className="px-3.5 py-2 font-bold uppercase">
                      {attr.status}
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <select
                        value={attr.status}
                        onChange={(e) =>
                          void adminUpdateReferralStatus({
                            attributionId: attr.id,
                            status: e.target.value as ReferralStatus,
                            reason: 'Admin fraud review update',
                            admin,
                          })
                        }
                        className="h-7 rounded border border-border bg-background px-2 text-[11px]"
                      >
                        <option value="pending">pending</option>
                        <option value="qualified">qualified</option>
                        <option value="rewarded">rewarded</option>
                        <option value="under_review">under_review</option>
                        <option value="rejected">rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (mode === 'catalog') {
    const handleCreateCatalogItem = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newItemName.trim() || !newItemDesc.trim()) {
        notify.error('Provide both an item name and description.');
        return;
      }
      try {
        const cleanId = `shop_custom_${Date.now().toString(36)}`;
        await adminUpdateRewardItem({
          item: {
            id: cleanId,
            category: newItemCategory,
            name: newItemName.trim(),
            nameHi: newItemName.trim(),
            description: newItemDesc.trim(),
            descriptionHi: newItemDesc.trim(),
            coinPrice: Math.max(1, Math.round(Number(newItemPrice) || 500)),
            rarity: newItemRarity,
            assetKey: newItemAssetKey,
            linkedRewardId: null,
            linkedPlanCode: null,
            isActive: true,
            requiresFeatureFlag: null,
            displayOrder: rewardCatalog.length + 10,
          },
          admin,
        });
        setNewItemName('');
        setNewItemDesc('');
        notify.success('New Rewards Shop item published.');
      } catch (err) {
        notify.error(err instanceof Error ? err.message : 'Unable to add item.');
      }
    };

    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
              Add Validated Cosmetic Reward
            </h2>
          </div>
          <p className="text-xs text-foreground-soft">
            New cosmetic entries must bind to a supported renderer asset key so live avatar preview and student inventory remain consistent.
          </p>
          <form
            onSubmit={(e) => void handleCreateCatalogItem(e)}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
          >
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Item Name
              </label>
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="e.g. Prism Crown Frame"
                className="h-9 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Description
              </label>
              <Input
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                placeholder="Concise cosmetic description"
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Category & Rarity
              </label>
              <div className="flex gap-1.5">
                <select
                  value={newItemCategory}
                  onChange={(e) =>
                    setNewItemCategory(e.target.value as ZCoinRewardCategory)
                  }
                  className="h-9 flex-1 rounded-lg border border-border bg-background px-2 text-xs"
                >
                  <option value="avatar_frame">Frame</option>
                  <option value="avatar_aura">Aura</option>
                  <option value="profile_theme">Theme</option>
                  <option value="decoration_effect">Effect</option>
                  <option value="outfit_accessory">Outfit</option>
                </select>
                <select
                  value={newItemRarity}
                  onChange={(e) =>
                    setNewItemRarity(
                      e.target.value as ZCoinRewardCatalogItem['rarity'],
                    )
                  }
                  className="h-9 w-24 rounded-lg border border-border bg-background px-2 text-xs"
                >
                  <option value="bronze">Common</option>
                  <option value="silver">Rare</option>
                  <option value="gold">Epic</option>
                  <option value="diamond">Legendary</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Asset & Z-Coins
              </label>
              <div className="flex gap-1.5">
                <select
                  value={newItemAssetKey}
                  onChange={(e) => setNewItemAssetKey(e.target.value)}
                  className="h-9 flex-1 rounded-lg border border-border bg-background px-2 font-mono text-[11px]"
                >
                  {SUPPORTED_COSMETIC_ASSET_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={1}
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="h-9 w-20 font-mono text-xs"
                />
              </div>
            </div>
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </Button>
          </form>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
              Rewards Shop Catalog Management ({rewardCatalog.length})
            </h2>
          </div>

          <div className="divide-y divide-border rounded-xl border border-border">
            {rewardCatalog.map((item) => {
              const isEditing = editingCatalogId === item.id && editItemDraft;
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <Input
                        value={editItemDraft.name}
                        onChange={(e) =>
                          setEditItemDraft({ ...editItemDraft, name: e.target.value })
                        }
                        className="h-8 text-xs font-bold"
                      />
                      <Input
                        value={editItemDraft.description}
                        onChange={(e) =>
                          setEditItemDraft({
                            ...editItemDraft,
                            description: e.target.value,
                          })
                        }
                        className="h-8 text-xs sm:col-span-2"
                      />
                      <div className="flex gap-1.5">
                        <Input
                          type="number"
                          min={1}
                          value={editItemDraft.coinPrice}
                          onChange={(e) =>
                            setEditItemDraft({
                              ...editItemDraft,
                              coinPrice: Math.max(1, Math.round(Number(e.target.value) || 1)),
                            })
                          }
                          className="h-8 w-24 font-mono text-xs"
                        />
                        <select
                          value={editItemDraft.rarity}
                          onChange={(e) =>
                            setEditItemDraft({
                              ...editItemDraft,
                              rarity: e.target.value as ZCoinRewardCatalogItem['rarity'],
                            })
                          }
                          className="h-8 rounded-lg border border-border bg-background px-2 text-xs"
                        >
                          <option value="bronze">Common</option>
                          <option value="silver">Rare</option>
                          <option value="gold">Epic</option>
                          <option value="diamond">Legendary</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-foreground">{item.name}</p>
                      <p className="text-[11px] text-foreground-soft truncate">
                        {item.description}
                      </p>
                      <p className="font-mono text-[10px] text-foreground-muted mt-0.5">
                        {item.category} / {item.rarity} / {item.assetKey}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <Button
                          type="button"
                          size="xs"
                          variant="primary"
                          onClick={async () => {
                            try {
                              await adminUpdateRewardItem({
                                item: editItemDraft,
                                admin,
                              });
                              setEditingCatalogId(null);
                              setEditItemDraft(null);
                              notify.success(`Saved ${editItemDraft.name}.`);
                            } catch (err) {
                              notify.error(
                                err instanceof Error ? err.message : 'Unable to save item.',
                              );
                            }
                          }}
                        >
                          <Save className="h-3.5 w-3.5" />
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => {
                            setEditingCatalogId(null);
                            setEditItemDraft(null);
                          }}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <span className="font-mono font-bold tabular-nums text-foreground">
                          {item.coinPrice.toLocaleString()} ZC
                        </span>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setEditingCatalogId(item.id);
                            setEditItemDraft({ ...item });
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant={item.isActive ? 'outline' : 'secondary'}
                          onClick={() =>
                            void adminUpdateRewardItem({
                              item: { ...item, isActive: !item.isActive },
                              admin,
                            })
                          }
                        >
                          {item.isActive ? 'Active' : 'Hidden'}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // mode === 'ledger'
  const filteredLedger = allCoinLedger.filter((entry) => {
    if (!ledgerSearch.trim()) return true;
    const q = ledgerSearch.trim().toLowerCase();
    return (
      entry.userId.toLowerCase().includes(q) ||
      entry.transactionType.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
          Compensating Z-Coin Adjustment (Append-Only Ledger)
        </h2>
        <form
          onSubmit={(e) => void handleAdjustment(e)}
          className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Student User ID
            </label>
            <Input
              value={adjUserId}
              onChange={(e) => setAdjUserId(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Amount (+ Credit / - Debit)
            </label>
            <Input
              type="number"
              value={adjAmount}
              onChange={(e) => setAdjAmount(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Mandatory Reason
            </label>
            <Input
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="e.g. Manual contest correction"
              className="text-xs"
            />
          </div>
          <Button type="submit" size="sm">
            Record Adjustment
          </Button>
        </form>
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
            Immutable Coin Ledger ({filteredLedger.length})
          </h2>
          <div className="flex items-center gap-2">
            <Input
              value={ledgerSearch}
              onChange={(e) => setLedgerSearch(e.target.value)}
              placeholder="Search user or type..."
              className="h-8 w-48 text-xs"
            />
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={handleExportLedgerCsv}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        <div className="max-h-80 overflow-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                <th className="px-3.5 py-2">Date</th>
                <th className="px-3.5 py-2">User</th>
                <th className="px-3.5 py-2">Type</th>
                <th className="px-3.5 py-2">Description</th>
                <th className="px-3.5 py-2 text-right">Amount</th>
                <th className="px-3.5 py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLedger.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-3.5 py-2 font-mono text-[11px] tabular-nums">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="px-3.5 py-2 font-mono text-[11px]">
                    {entry.userId}
                  </td>
                  <td className="px-3.5 py-2 font-mono text-[11px]">
                    {entry.transactionType}
                  </td>
                  <td className="px-3.5 py-2">{entry.description}</td>
                  <td
                    className={`px-3.5 py-2 text-right font-mono font-bold tabular-nums ${
                      entry.amount > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                  </td>
                  <td className="px-3.5 py-2 text-right font-mono font-bold tabular-nums">
                    {entry.balanceAfter}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
