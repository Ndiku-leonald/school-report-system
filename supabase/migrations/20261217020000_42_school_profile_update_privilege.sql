-- Migration 42: let the trusted Settings path save the school profile.
--
-- The staff Settings page (SCHOOL_SETTINGS_MANAGE, checked in the server
-- action) updates the school's display details with the service role.
-- Migration 08 granted the service role SELECT only on public.schools, so a
-- database built from migrations rejected the save. The grant is limited to
-- the four editable profile columns; identity columns such as slug,
-- school_code, timezone and is_active stay read-only for the service role.

grant update (name, address, phone, email)
  on table public.schools to service_role;
