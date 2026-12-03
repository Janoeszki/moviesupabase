-- Found by the Supabase security advisor (Database → Advisors):
-- every function in the "public" schema is also reachable as an API call
-- (/rest/v1/rpc/handle_new_user). Our trigger function should ONLY run from
-- the trigger, never from a browser. So we take away the right to call it.
-- The trigger keeps working: triggers don't need EXECUTE rights.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
