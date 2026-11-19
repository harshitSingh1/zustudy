import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Crown,
  Eye,
  Lock,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { CosmeticArtworkPreview } from '@/components/commerce/CosmeticArtworkPreview';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, buttonVariants } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import type {
  ZCoinRewardCatalogItem,
  ZCoinRewardCategory,
} from '@/services/commerce/commerceTypes';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import type { StudentAvatarConfig } from '@/types/domain';

const RARITY_DISPLAY: Record<
  ZCoinRewardCatalogItem['rarity'],
  { label: string; border: string; text: string }
> = {
  bronze: {
    label: 'Common',
    border: 'border-border hover:border-primary/40',
    text: 'text-foreground-muted',
  },
  silver: {
    label: 'Rare',
    border: 'border-sky-500/35 hover:border-sky-500/65',
    text: 'text-sky-600 dark:text-sky-300',
  },
  gold: {
    label: 'Epic',
    border: 'border-violet-500/40 hover:border-violet-500/75',
    text: 'text-violet-600 dark:text-violet-300',
  },
  diamond: {
    label: 'Legendary',
    border: 'border-amber-500/50 hover:border-amber-500/85',
    text: 'text-amber-600 dark:text-amber-300',
  },
};

export const RewardsShopPage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const prefersReducedMotion = useReducedMotion();
  const authUser = useAuthStore((s) => s.user);

  const profile = useGamificationStore((s) => s.profile);
  const avatarBase = profile.avatar;
  const saveAvatarCustomization = useGamificationStore(
    (s) => s.saveAvatarCustomization,
  );
  const equipReward = useGamificationStore((s) => s.equipReward);
  const entitlements = useMembershipStore((s) => s.entitlements);

  const isHydrated = useCommerceStore((s) => s.isHydrated);
  const hydrateCommerce = useCommerceStore((s) => s.hydrateCommerce);
  const wallet = useCommerceStore((s) => s.wallet);
  const flags = useCommerceStore((s) => s.flags);
  const rewardCatalog = useCommerceStore((s) => s.rewardCatalog);
  const userInventory = useCommerceStore((s) => s.userInventory);
  const redeemReward = useCommerceStore((s) => s.redeemReward);

  const [category, setCategory] = useState<'all' | ZCoinRewardCategory>('all');
  const [previewItem, setPreviewItem] = useState<ZCoinRewardCatalogItem | null>(null);
  const [confirmItem, setConfirmItem] = useState<ZCoinRewardCatalogItem | null>(null);
  const [celebrationItem, setCelebrationItem] =
    useState<ZCoinRewardCatalogItem | null>(null);
  const [isRedeeming, setIsRedeeming] = useState(false);

  useEffect(() => {
    if (!isHydrated) {
      void hydrateCommerce(authUser?.id, authUser?.fullName);
    }
  }, [isHydrated, hydrateCommerce, authUser?.id, authUser?.fullName]);

  const ownedItemIds = useMemo(
    () => new Set(userInventory.map((i) => i.rewardItemId)),
    [userInventory],
  );

  const proItems = useMemo(
    () =>
      [...rewardCatalog]
        .filter((i) => i.isActive && i.category === 'pro_membership')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [rewardCatalog],
  );

  const filteredItems = useMemo(() => {
    return [...rewardCatalog]
      .filter((item) => item.isActive)
      .filter((item) => {
        if (category === 'all') return item.category !== 'pro_membership';
        return item.category === category;
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [rewardCatalog, category]);

  const isItemEquipped = (item: ZCoinRewardCatalogItem): boolean => {
    if (item.category === 'avatar_frame') {
      return avatarBase.frameId === item.assetKey;
    }
    if (
      item.category === 'avatar_aura' ||
      item.assetKey === 'royal_scholar_brooch'
    ) {
      return avatarBase.accessory === item.assetKey;
    }
    if (item.assetKey === 'pro_commander_coat') {
      return avatarBase.outfitStyle === 'pro_commander_coat';
    }
    if (item.category === 'profile_theme' && item.linkedRewardId) {
      return profile.equippedProfileThemeId === item.linkedRewardId;
    }
    return false;
  };

  const canDirectEquip = (item: ZCoinRewardCatalogItem): boolean => {
    return (
      item.category === 'avatar_frame' ||
      item.category === 'avatar_aura' ||
      item.assetKey === 'royal_scholar_brooch' ||
      item.assetKey === 'pro_commander_coat' ||
      (item.category === 'profile_theme' && Boolean(item.linkedRewardId))
    );
  };

  const handleEquipItem = async (item: ZCoinRewardCatalogItem) => {
    try {
      if (item.category === 'avatar_frame') {
        const res = await saveAvatarCustomization({
          ...avatarBase,
          frameId: item.assetKey as StudentAvatarConfig['frameId'],
        });
        if (!res.ok) throw new Error(res.error || 'Unable to equip frame.');
      } else if (
        item.category === 'avatar_aura' ||
        item.assetKey === 'royal_scholar_brooch'
      ) {
        const res = await saveAvatarCustomization({
          ...avatarBase,
          accessory: item.assetKey as StudentAvatarConfig['accessory'],
        });
        if (!res.ok) throw new Error(res.error || 'Unable to equip accessory.');
      } else if (item.assetKey === 'pro_commander_coat') {
        const res = await saveAvatarCustomization({
          ...avatarBase,
          outfitStyle: 'pro_commander_coat',
        });
        if (!res.ok) throw new Error(res.error || 'Unable to equip outfit.');
      } else if (item.category === 'profile_theme' && item.linkedRewardId) {
        const res = await equipReward(item.linkedRewardId);
        if (!res.ok) throw new Error(res.error || 'Unable to equip theme.');
      }
      notify.success(`Equipped ${item.name} on your student profile.`);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Unable to equip item.');
    }
  };

  const previewAvatarConfig = useMemo<StudentAvatarConfig>(() => {
    const base = { ...avatarBase };
    if (!previewItem) return base;
    if (previewItem.category === 'avatar_frame') {
      return {
        ...base,
        frameId: previewItem.assetKey as StudentAvatarConfig['frameId'],
      };
    }
    if (
      previewItem.category === 'avatar_aura' ||
      previewItem.assetKey === 'royal_scholar_brooch'
    ) {
      return {
        ...base,
        accessory: previewItem.assetKey as StudentAvatarConfig['accessory'],
      };
    }
    if (previewItem.assetKey === 'pro_commander_coat') {
      return {
        ...base,
        outfitStyle: 'pro_commander_coat',
      };
    }
    return base;
  }, [avatarBase, previewItem]);

  const previewEffect =
    previewItem?.assetKey === 'effect_starlight_spark' ||
    previewItem?.assetKey === 'decor_laurel_ribbon'
      ? previewItem.assetKey
      : null;

  const profileThemePreview =
    previewItem?.assetKey === 'theme_community_scholar' ||
    previewItem?.assetKey === 'theme_pro_celestial'
      ? previewItem.assetKey
      : null;

  const categories: Array<{ id: 'all' | ZCoinRewardCategory; label: string }> = [
    { id: 'all', label: t('commerce.shop.catAll') },
    { id: 'pro_membership', label: t('commerce.shop.catPro') },
    { id: 'profile_theme', label: t('commerce.shop.catThemes') },
    { id: 'avatar_frame', label: t('commerce.shop.catFrames') },
    { id: 'avatar_aura', label: t('commerce.shop.catAuras') },
    { id: 'decoration_effect', label: t('commerce.shop.catEffects') },
    { id: 'outfit_accessory', label: t('commerce.shop.catOutfits') },
  ];

  const handleConfirmRedeem = async () => {
    if (!confirmItem) return;
    setIsRedeeming(true);
    try {
      const target = confirmItem;
      await redeemReward(target.id);
      setConfirmItem(null);
      setCelebrationItem(target);
      notify.success(
        target.category === 'pro_membership'
          ? `${target.name} activated on your account!`
          : `Unlocked ${target.name} permanently!`,
      );
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to complete redemption.',
      );
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <PageContainer className="space-y-6 pb-16" data-testid="rewards-shop-page">
      {/* Storefront Header */}
      <section className="surface-hero relative overflow-hidden rounded-3xl border border-primary/25 p-6 shadow-md sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-pink-500/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-primary">
              <ShoppingBag className="h-4 w-4" />
              <span>{t('commerce.shop.eyebrow')}</span>
            </div>
            <h1 className="font-display text-2xl font-black tracking-tight text-foreground sm:text-4xl">
              {t('commerce.shop.title')}
            </h1>
            <p className="text-sm leading-relaxed text-foreground-soft">
              {t('commerce.shop.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-2xl border border-amber-500/35 bg-surface/95 px-4 py-3 shadow-card">
              <ZCoinIcon size={28} />
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-foreground-muted">
                  {t('commerce.wallet.availableBalance')}
                </p>
                <p
                  data-testid="shop-wallet-balance"
                  className="font-mono text-2xl font-black tabular-nums text-amber-600 dark:text-amber-300"
                >
                  {wallet.balance.toLocaleString()}
                </p>
              </div>
            </div>
            <Link
              to={ROUTES.wallet}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t('nav.wallet')}
            </Link>
            <Link
              to={ROUTES.gamificationAvatar}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              Avatar Studio
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Live Avatar Preview Studio */}
      <section
        data-testid="shop-live-preview-studio"
        className="grid grid-cols-1 gap-5 rounded-2xl border border-border bg-surface p-5 shadow-card lg:grid-cols-12 items-center"
      >
        <div
          className={cn(
            'relative flex flex-col items-center justify-center rounded-2xl border p-6 transition-colors lg:col-span-4',
            profileThemePreview === 'theme_community_scholar'
              ? 'border-orange-500/40 bg-gradient-to-br from-orange-50 via-amber-50 to-stone-100 dark:from-stone-900 dark:via-orange-950/50 dark:to-slate-900'
              : profileThemePreview === 'theme_pro_celestial'
                ? 'border-indigo-400/50 bg-gradient-to-br from-[#070B1A] via-[#1E1B4B] to-[#311068]'
                : 'border-border bg-gradient-to-br from-primary/[0.06] via-background to-background',
          )}
        >
          <div className="mb-3 flex w-full items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
              <Eye className="h-3.5 w-3.5" />
              <span>{t('commerce.shop.previewAvatar')}</span>
            </span>
            {previewItem && (
              <button
                type="button"
                data-testid="shop-reset-preview-btn"
                onClick={() => setPreviewItem(null)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-foreground-muted hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t('commerce.shop.resetPreview')}</span>
              </button>
            )}
          </div>
          <StudentAvatarRenderer
            config={previewAvatarConfig}
            size="xl"
            previewEffect={previewEffect}
            profileThemePreview={profileThemePreview}
          />
          <p className="mt-3 text-[11px] font-semibold text-foreground-muted">
            {previewItem
              ? `${t('commerce.shop.previewing')}: ${isHi && previewItem.nameHi ? previewItem.nameHi : previewItem.name}`
              : 'Click Preview on any cosmetic to try it on live'}
          </p>
        </div>

        <div className="space-y-3 lg:col-span-8">
          {previewItem ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                <span className={RARITY_DISPLAY[previewItem.rarity].text}>
                  {RARITY_DISPLAY[previewItem.rarity].label}
                </span>
                <span className="text-border">·</span>
                <span className="text-foreground-muted">
                  {previewItem.category.replace(/_/g, ' ')}
                </span>
              </div>
              <h2 className="font-display text-2xl font-black tracking-tight text-foreground">
                {isHi && previewItem.nameHi ? previewItem.nameHi : previewItem.name}
              </h2>
              <p className="text-sm leading-relaxed text-foreground-soft">
                {isHi && previewItem.descriptionHi
                  ? previewItem.descriptionHi
                  : previewItem.description}
              </p>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {previewItem.category === 'pro_membership'
                  ? 'Activates full calendar months of ZUSTUDY Pro. Existing Pro duration extends automatically.'
                  : 'Permanent unlock: stays in your collection forever even if Pro expires.'}
              </p>
              {ownedItemIds.has(previewItem.id) && canDirectEquip(previewItem) && (
                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={isItemEquipped(previewItem) ? 'outline' : 'primary'}
                    disabled={isItemEquipped(previewItem)}
                    onClick={() => void handleEquipItem(previewItem)}
                  >
                    {isItemEquipped(previewItem) ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>{t('commerce.shop.equipped')}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>{t('commerce.shop.equipNow')}</span>
                      </>
                    )}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                Try Before You Redeem
              </p>
              <h2 className="font-display text-xl font-black tracking-tight text-foreground">
                Customize your scholar identity with earned Z-Coins
              </h2>
              <p className="text-sm leading-relaxed text-foreground-soft">
                Select any avatar frame, celestial aura, profile theme, particle effect, or outfit below to test it live on your own student avatar before redeeming.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Category Filter Bar */}
      <nav
        aria-label="Shop categories"
        className="flex items-center gap-1.5 overflow-x-auto border-b border-border pb-3"
      >
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            data-testid={`shop-cat-${cat.id}`}
            onClick={() => setCategory(cat.id)}
            className={cn(
              'rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap transition-colors',
              category === cat.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
            )}
          >
            {cat.label}
          </button>
        ))}
      </nav>

      {/* Dedicated ZUSTUDY Pro Passes via Z-Coins Section */}
      {(category === 'all' || category === 'pro_membership') && (
        <section
          data-testid="shop-pro-passes-section"
          className="rounded-3xl border border-amber-500/35 bg-gradient-to-br from-violet-600/[0.08] via-surface to-amber-500/[0.08] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                <Crown className="h-4 w-4" />
                <span>{t('commerce.shop.proPassesTitle')}</span>
              </div>
              <p className="mt-1 text-xs text-foreground-soft">
                {t('commerce.shop.proPassesSubtitle')}
              </p>
            </div>
            {entitlements.isPro && entitlements.expiresAt && (
              <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Active Pro until {new Date(entitlements.expiresAt).toLocaleDateString()}
              </span>
            )}
          </div>

          {!flags.enableSubscriptionCoinRedemption && (
            <div
              data-testid="shop-pro-redemption-disabled-notice"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{t('commerce.shop.proFlagDisabledBanner')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {proItems.map((item) => {
              const isProGated = !flags.enableSubscriptionCoinRedemption;
              const canAfford = wallet.balance >= item.coinPrice;
              const missingCoins = Math.max(0, item.coinPrice - wallet.balance);

              return (
                <div
                  key={item.id}
                  data-testid={`shop-item-${item.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-amber-500/30 bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-amber-500/60"
                >
                  <div>
                    <CosmeticArtworkPreview item={item} />
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className={cn('text-[11px] font-extrabold uppercase tracking-wider', RARITY_DISPLAY[item.rarity].text)}>
                        {RARITY_DISPLAY[item.rarity].label} Pass
                      </span>
                      <span className="flex items-center gap-1 font-mono text-base font-black tabular-nums text-amber-600 dark:text-amber-300">
                        <ZCoinIcon size={17} />
                        {item.coinPrice.toLocaleString()}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-black text-foreground">
                      {isHi && item.nameHi ? item.nameHi : item.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-foreground-soft">
                      {isHi && item.descriptionHi ? item.descriptionHi : item.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-border pt-3">
                    {isProGated ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled
                        className="w-full"
                        data-testid={`shop-redeem-btn-${item.id}`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Currently Paused by Admin</span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant={canAfford ? 'primary' : 'outline'}
                        size="sm"
                        disabled={!canAfford}
                        className="w-full"
                        data-testid={`shop-redeem-btn-${item.id}`}
                        onClick={() => {
                          setPreviewItem(item);
                          setConfirmItem(item);
                        }}
                      >
                        <Crown className="h-3.5 w-3.5" />
                        <span>
                          {canAfford
                            ? t('commerce.shop.redeemProNow').replace(
                                '{coins}',
                                item.coinPrice.toLocaleString(),
                              )
                            : t('commerce.shop.insufficientCoins').replace(
                                '{missing}',
                                missingCoins.toLocaleString(),
                              )}
                        </span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Collectible Cosmetics Grid */}
      {category !== 'pro_membership' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => {
            const isOwned = ownedItemIds.has(item.id);
            const equipped = isOwned && isItemEquipped(item);
            const isPreviewing = previewItem?.id === item.id;
            const canAfford = wallet.balance >= item.coinPrice;
            const missingCoins = Math.max(0, item.coinPrice - wallet.balance);
            const rarityMeta = RARITY_DISPLAY[item.rarity];

            return (
              <div
                key={item.id}
                data-testid={`shop-item-${item.id}`}
                onClick={() => setPreviewItem(item)}
                className={cn(
                  'group flex cursor-pointer flex-col justify-between rounded-2xl border-2 bg-surface p-4 transition-all duration-fast hover:-translate-y-0.5',
                  isPreviewing
                    ? 'border-primary shadow-elevated'
                    : rarityMeta.border,
                )}
              >
                <div>
                  <CosmeticArtworkPreview item={item} />

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'text-[10px] font-extrabold uppercase tracking-wider',
                        rarityMeta.text,
                      )}
                    >
                      {rarityMeta.label} · {item.category.replace(/_/g, ' ')}
                    </span>
                    <span className="flex items-center gap-1 font-mono text-sm font-black tabular-nums text-amber-600 dark:text-amber-300">
                      <ZCoinIcon size={16} />
                      {item.coinPrice.toLocaleString()}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-display text-sm font-black text-foreground">
                    {isHi && item.nameHi ? item.nameHi : item.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground-soft">
                    {isHi && item.descriptionHi ? item.descriptionHi : item.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-border pt-3">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant={isPreviewing ? 'secondary' : 'ghost'}
                      size="xs"
                      className="flex-1"
                      data-testid={`shop-preview-btn-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewItem(isPreviewing ? null : item);
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>
                        {isPreviewing
                          ? t('commerce.shop.previewing')
                          : t('commerce.shop.preview')}
                      </span>
                    </Button>

                    {isOwned && canDirectEquip(item) && (
                      <Button
                        type="button"
                        variant={equipped ? 'outline' : 'primary'}
                        size="xs"
                        className="flex-1"
                        disabled={equipped}
                        data-testid={`shop-equip-btn-${item.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleEquipItem(item);
                        }}
                      >
                        {equipped ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            <span>{t('commerce.shop.equipped')}</span>
                          </>
                        ) : (
                          <span>{t('commerce.shop.equipNow')}</span>
                        )}
                      </Button>
                    )}
                  </div>

                  {isOwned ? (
                    <div
                      data-testid={`shop-owned-${item.id}`}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/10 py-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{t('commerce.shop.ownedPermanently')}</span>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant={canAfford ? 'primary' : 'outline'}
                      size="sm"
                      disabled={!canAfford}
                      className="w-full"
                      data-testid={`shop-redeem-btn-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewItem(item);
                        setConfirmItem(item);
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {canAfford
                          ? t('commerce.shop.redeemNow').replace(
                              '{coins}',
                              item.coinPrice.toLocaleString(),
                            )
                          : t('commerce.shop.insufficientCoins').replace(
                              '{missing}',
                              missingCoins.toLocaleString(),
                            )}
                      </span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rich Confirmation Dialog with Balance Breakdown */}
      {confirmItem && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="shop-confirm-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmItem(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                {confirmItem.category === 'pro_membership'
                  ? t('commerce.shop.confirmDurationLabel')
                  : t('commerce.shop.confirmPermanentLabel')}
              </p>
              <h2 className="font-display text-lg font-black text-foreground">
                {t('commerce.shop.confirmTitle')}
              </h2>
            </div>

            <CosmeticArtworkPreview item={confirmItem} className="h-28" />

            <p className="text-xs leading-relaxed text-foreground-soft">
              {t('commerce.shop.confirmDesc')
                .replace('{coins}', confirmItem.coinPrice.toLocaleString())
                .replace('{item}', confirmItem.name)}
            </p>

            <div className="space-y-2 rounded-xl border border-border bg-background/70 p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-foreground-soft">
                  {t('commerce.shop.confirmCurrentBalance')}
                </span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  {wallet.balance.toLocaleString()} ZC
                </span>
              </div>
              <div className="flex justify-between text-amber-700 dark:text-amber-300">
                <span>{t('commerce.shop.confirmCost')}</span>
                <span className="font-mono font-black tabular-nums">
                  -{confirmItem.coinPrice.toLocaleString()} ZC
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-bold text-foreground">
                <span>{t('commerce.shop.confirmAfterBalance')}</span>
                <span
                  data-testid="shop-confirm-balance-after"
                  className="font-mono font-black tabular-nums text-emerald-600 dark:text-emerald-400"
                >
                  {Math.max(0, wallet.balance - confirmItem.coinPrice).toLocaleString()} ZC
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmItem(null)}
              >
                {t('commerce.shop.cancelButton')}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isRedeeming}
                onClick={() => void handleConfirmRedeem()}
                data-testid="shop-confirm-redeem-btn"
              >
                {t('commerce.shop.confirmButton')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Animated Unlock Celebration Modal */}
      {celebrationItem && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="shop-unlock-celebration-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCelebrationItem(null);
          }}
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md rounded-3xl border border-amber-500/45 bg-surface p-6 text-center shadow-elevated space-y-4"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-violet-600 text-white shadow-md">
              {celebrationItem.category === 'pro_membership' ? (
                <Crown className="h-6 w-6" />
              ) : (
                <Sparkles className="h-6 w-6" />
              )}
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-foreground">
                {t('commerce.shop.unlockedTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-foreground-soft">
                {(celebrationItem.category === 'pro_membership'
                  ? t('commerce.shop.unlockedProDesc')
                  : t('commerce.shop.unlockedCosmeticDesc')
                ).replace('{item}', celebrationItem.name)}
              </p>
            </div>

            <CosmeticArtworkPreview item={celebrationItem} className="h-32" />

            <div className="flex items-center justify-center gap-2.5 pt-2">
              {celebrationItem.category !== 'pro_membership' &&
                canDirectEquip(celebrationItem) && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    data-testid="shop-celebration-equip-btn"
                    onClick={async () => {
                      await handleEquipItem(celebrationItem);
                      setCelebrationItem(null);
                    }}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{t('commerce.shop.equipNow')}</span>
                  </Button>
                )}
              <Button
                type="button"
                variant={
                  celebrationItem.category === 'pro_membership' ? 'primary' : 'outline'
                }
                size="sm"
                onClick={() => setCelebrationItem(null)}
              >
                {t('commerce.shop.doneButton')}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </PageContainer>
  );
};

export default RewardsShopPage;
