import { Sparkles } from 'lucide-react';
import { StudentAvatarRenderer } from './StudentAvatarRenderer';
import { profileRewardTheme, profileRewardTitleClass } from './profileRewardStyles';
import type { RewardItemDefinition, StudentAvatarConfig } from '@/types/domain';
export function ActualRewardPreview({ reward, avatar, name, large = false }: { reward: RewardItemDefinition; avatar: StudentAvatarConfig; name: string; large?: boolean }) {
  const config: StudentAvatarConfig = { ...avatar };
  if (reward.category === 'avatar_frame') config.frameId = reward.assetKey as StudentAvatarConfig['frameId'];
  if (reward.category === 'avatar_accessory') config.accessory = reward.assetKey as StudentAvatarConfig['accessory'];
  if (reward.category === 'showcase_slot') return <div className="grid w-full max-w-[180px] grid-cols-3 gap-1.5" aria-label={reward.name}>{Array.from({length: Number(reward.assetKey) || 6},(_,i)=><div key={i} className="flex aspect-square items-center justify-center rounded-lg border-2 border-amber-500/40 bg-amber-500/10 text-xs font-black text-amber-700 dark:text-amber-300">{i+1}</div>)}</div>;
  if (reward.category === 'profile_title') return <span className={profileRewardTitleClass}><Sparkles className="size-3 text-amber-500"/>{name}</span>;
  if (reward.category === 'profile_theme') return <div className={`flex w-full min-w-0 items-center gap-2 rounded-xl border-2 bg-gradient-to-br p-3 ${profileRewardTheme(reward.id)}`}><StudentAvatarRenderer config={avatar} size="sm"/><span className="break-words text-xs font-black">{name}</span></div>;
  return <StudentAvatarRenderer config={config} size={large ? 'lg' : 'md'}/>;
}
