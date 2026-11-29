import { useEffect, useRef } from 'react';
import { useUnreadRewardsStore } from '@/store/useUnreadRewardsStore';
import { useAuthStore } from '@/store/useAuthStore';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { useTranslation } from '@/hooks/useTranslation';
export function NewUnlockTag({ itemId }: { itemId: string }) {
  const { language } = useTranslation();
  const userId = useAuthStore(s => s.user?.id) ?? DEMO_USER_ID;
  const isNew = useUnreadRewardsStore(s => s.userId === userId && s.unread.includes(itemId));
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!isNew || !ref.current || typeof IntersectionObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clear = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; };
    let visible = false;
    const schedule = () => {
      clear();
      if (visible && document.visibilityState === 'visible') timer = setTimeout(() => {
        useUnreadRewardsStore.getState().markSeen(userId, itemId);
      }, 1800);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.9);
      schedule();
    }, { threshold: 0.9 });
    observer.observe(ref.current);
    document.addEventListener('visibilitychange', schedule);
    return () => { clear(); observer.disconnect(); document.removeEventListener('visibilitychange', schedule); };
  }, [isNew, userId, itemId]);
  if (!isNew) return null;
  return <span ref={ref} data-testid={`new-unlock-${itemId}`} className="inline-flex w-fit shrink-0 rounded-full relative overflow-hidden border border-red-300/80 bg-gradient-to-b from-rose-400 via-red-600 to-red-800 px-2.5 py-0.5 text-[10px] font-black italic uppercase tracking-widest text-white shadow-[0_2px_8px_rgba(239,68,68,0.55)] before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:rounded-full before:bg-white/20 motion-safe:animate-[pulse_2s_ease-in-out_infinite]">{language === 'hi' ? 'नया' : 'NEW'}</span>;
}
