import { useId } from 'react';
import { Sparkles } from 'lucide-react';
import { FRAME_STYLES, renderAccessory, renderAvatarFrame } from './StudentAvatarRenderer';
import { profileRewardTheme, profileRewardTitleClass } from './profileRewardStyles';
import type { AvatarAccessoryStyle, AvatarFrameId, RewardItemDefinition } from '@/types/domain';

export function RewardItemArtwork({ reward, name }: { reward: RewardItemDefinition; name: string }) {
  const id = 'reward-metal-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (reward.category === 'avatar_frame') {
    const frameId = reward.assetKey as AvatarFrameId;
    const frame = FRAME_STYLES[frameId] ?? FRAME_STYLES.frame_starter_ring;
    return <svg data-testid="reward-artwork-frame" role="img" aria-label={name} viewBox="-4 -4 128 128" className="size-24 overflow-visible drop-shadow-md sm:size-28">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor={frame.outerStroke ?? frame.stroke}/><stop offset=".23" stopColor="#fff"/><stop offset=".38" stopColor={frame.stroke}/><stop offset=".72" stopColor={frame.stroke}/><stop offset="1" stopColor={frame.outerStroke ?? frame.stroke}/></linearGradient></defs>
      {renderAvatarFrame(frameId, `url(#${id})`)}
    </svg>;
  }
  if (reward.category === 'avatar_accessory') {
    const asset = reward.assetKey as AvatarAccessoryStyle;
    const aura = asset === 'cosmic_aura' || asset === 'starlight_particles';
    return <svg data-testid="reward-artwork-accessory" role="img" aria-label={name} viewBox={aura ? '14 10 92 90' : '61 85 28 28'} className="size-24 overflow-visible drop-shadow-lg sm:size-28">{renderAccessory(asset)}</svg>;
  }
  if (reward.category === 'profile_title') return <span className={profileRewardTitleClass}><Sparkles className="size-3 shrink-0 text-amber-500"/><span className="break-words">{name}</span></span>;
  if (reward.category === 'profile_theme') return <div data-testid="reward-artwork-theme" role="img" aria-label={name} className={`relative h-20 w-full max-w-40 overflow-hidden rounded-xl border-2 bg-gradient-to-br shadow-md ${profileRewardTheme(reward.id)}`}><div aria-hidden="true" className="absolute inset-x-3 top-3 h-2 rounded-full bg-current opacity-15"/><div aria-hidden="true" className="absolute inset-x-3 bottom-4 h-6 rounded-md border border-current opacity-20"/><Sparkles aria-hidden="true" className="absolute right-3 top-6 size-6 text-amber-500"/></div>;
  if (reward.category === 'showcase_slot') return <div role="img" aria-label={name} className="grid w-28 grid-cols-3 gap-1.5">{Array.from({length:Number(reward.assetKey)||6},(_,i)=><span key={i} className="flex aspect-square items-center justify-center rounded-lg border border-amber-500/50 bg-gradient-to-br from-amber-100 to-amber-400 text-xs font-black text-amber-900 shadow-sm">{i+1}</span>)}</div>;
  return null;
}
