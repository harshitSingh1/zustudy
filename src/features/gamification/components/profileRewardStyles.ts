export function profileRewardTheme(themeId?: string) {
  if (themeId === 'reward_theme_sakura_dawn') return 'from-rose-100 via-orange-50 to-fuchsia-100 border-rose-400/50 dark:from-rose-950 dark:via-fuchsia-950 dark:to-violet-950 dark:border-rose-400/50';
  if (themeId === 'reward_theme_amethyst_eclipse') return 'from-violet-100 via-indigo-100 to-sky-100 border-violet-500/50 dark:from-violet-950 dark:via-indigo-950 dark:to-slate-950 dark:border-violet-400/50';
  if (themeId === 'reward_theme_pro_celestial') return 'from-violet-100 via-indigo-50 to-cyan-100 border-violet-500/50 dark:from-violet-950 dark:via-indigo-950 dark:to-cyan-950 dark:border-violet-400/50';
  return themeId === 'reward_theme_grandmaster_gold'
      ? 'from-amber-100 via-orange-50/90 to-yellow-100/90 border-amber-500/40 dark:from-amber-950/90 dark:via-slate-900 dark:to-yellow-950/80 dark:border-amber-500/40'
      : themeId === 'reward_theme_community_scholar'
        ? 'from-orange-100 via-stone-50 to-amber-50/90 border-orange-500/40 dark:from-stone-900 dark:via-orange-950/70 dark:to-slate-900 dark:border-orange-500/40'
        : themeId === 'reward_theme_aurora_horizon'
          ? 'from-emerald-50 via-cyan-50/85 to-indigo-50/90 border-emerald-500/35 dark:from-emerald-950/85 dark:via-teal-950/80 dark:to-indigo-950/85 dark:border-emerald-500/40'
          : themeId === 'reward_theme_midnight_scholar'
            ? 'from-indigo-50 via-slate-50 to-violet-50/90 border-indigo-500/35 dark:from-slate-900 dark:via-indigo-950 dark:to-violet-950 dark:border-indigo-500/40'
            : 'from-sky-50 via-white to-indigo-50/85 border-slate-900/15 dark:from-sky-950/90 dark:via-slate-900 dark:to-indigo-950/85 dark:border-slate-700/80';
}
export const profileRewardTitleClass = 'inline-flex items-center gap-1 rounded-xl border border-amber-500/35 bg-white/85 px-2.5 py-1 text-xs font-bold text-amber-800 dark:border-amber-500/30 dark:bg-slate-800/85 dark:text-amber-300';
