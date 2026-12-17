-- Migration 41: restore the execute lock on list_promotion_recommendations.
--
-- Migration 40 dropped and recreated public.list_promotion_recommendations
-- without repeating its grants, so the new function received PostgreSQL's
-- default EXECUTE grant to PUBLIC and became callable by `anon` (Supabase
-- security advisor: anon_security_definer_function_executable).
--
-- The function itself refuses anonymous callers (internal.require_promotion_reader
-- raises PROMOTION_FORBIDDEN), so no data was exposed; this restores the
-- intended outer privilege boundary used by every other promotion RPC.
--
-- Approved by the project owner on 2026-12-17 after the production
-- advisor review recorded in docs/release-qualification.md (S-L1).

revoke all on function public.list_promotion_recommendations(uuid, uuid)
  from public, anon;

grant execute on function public.list_promotion_recommendations(uuid, uuid)
  to authenticated;
