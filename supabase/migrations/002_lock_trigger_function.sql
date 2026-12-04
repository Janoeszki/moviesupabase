-- Found by the Supabase Security Advisor (Advisors → Security Advisor):
-- by default anon and authenticated may EXECUTE every new function in the
-- "public" schema, which makes it callable as POST /rest/v1/rpc/<name>.
-- A SECURITY DEFINER function also runs with its owner's rights (it skips RLS).
-- Our trigger function should ONLY run from
-- the trigger, never from a browser. So we take away the right to call it.
-- The trigger keeps working: triggers don't need EXECUTE rights.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
