import { describe, it, expect } from 'vitest';
import { reconcileUnread } from '@/store/useUnreadRewardsStore';
describe('unread reward lifecycle', () => {
  it('does not mark historical items new on first use', () => {
    expect(reconcileUnread(null, ['old','new'], ['new'])).toEqual({known:['old','new'],unread:['new']});
  });
  it('does not resurrect seen items and deduplicates unlocks', () => {
    expect(reconcileUnread({known:['old'],unread:[]}, ['old','new','new'], ['old','new']).unread).toEqual(['new']);
  });
  it('drops unavailable items without a negative count', () => {
    expect(reconcileUnread({known:['old'],unread:['old']}, [], []).unread).toEqual([]);
  });
});
