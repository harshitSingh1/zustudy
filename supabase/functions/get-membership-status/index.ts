// Edge Function: get-membership-status
// Returns the authenticated user's authoritative membership entitlement,
// membership periods history, and purchase orders snapshot.

import {
  corsHeaders,
  getAuthenticatedUser,
  getServiceSupabase,
  jsonResponse,
} from '../_shared/commerce.ts';

declare const Deno: {
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    const supabase = getServiceSupabase();
    const [{ data: entitlement }, { data: periods }, { data: orders }] =
      await Promise.all([
        supabase
          .from('user_membership_entitlements')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('membership_periods')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('membership_purchase_orders')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

    return jsonResponse({
      userId: user.id,
      entitlement: entitlement ?? {
        user_id: user.id,
        tier: 'free',
        status: 'active',
        source: 'default_free',
      },
      periods: periods ?? [],
      orders: orders ?? [],
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to fetch membership status.' },
      500,
    );
  }
});
