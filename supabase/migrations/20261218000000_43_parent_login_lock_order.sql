-- Migration 43: fix a lock-order deadlock in parent login.
--
-- verify_parent_access locked the student's guardian rows, then (when it
-- records PARENT_LOGIN_SUCCEEDED) took a FOR KEY SHARE lock on the students
-- row through the parent_security_events.student_id foreign key.
-- update_student_guardian_relationship takes the same two locks in the
-- opposite order: students FOR UPDATE first, then the guardian rows. A login
-- and a guardian update for the same student at the same moment therefore
-- deadlocked, and Postgres cancelled one of them after deadlock_timeout.
--
-- Lock the students row (FOR KEY SHARE) before the guardian rows, so both
-- functions use the same order: students, then student_guardians. The rest of
-- the function is unchanged from Migration 36.

create or replace function public.verify_parent_access(
  access_code_lookup_hash text,
  pin_text text,
  client_key_hash text
)
returns table(ok boolean, session_token text, retry_after_seconds integer)
language plpgsql
volatile
security definer
set search_path = pg_catalog, public, internal, extensions
as $$
declare
  limit_row public.parent_access_rate_limits%rowtype;
  credential public.student_access_credentials%rowtype;
  generated_token text;
  normalized_hash text := lower(btrim(access_code_lookup_hash));
  client_hash text := lower(btrim(client_key_hash));
  pin_ok boolean := false;
  request_limit integer := 60;
begin
  if normalized_hash !~ '^[0-9a-f]{64}$' or pin_text is null or length(pin_text) <> 8
    or pin_text !~ '^[0-9]{8}$' or client_key_hash is null
    or length(client_hash) <> 64 then
    return query select false, null::text, 0;
    return;
  end if;

  insert into public.parent_access_rate_limits(client_key_hash)
    values (client_hash)
    on conflict on constraint parent_access_rate_limits_client_key_hash_key do nothing;
  select * into limit_row from public.parent_access_rate_limits
    where parent_access_rate_limits.client_key_hash = client_hash for update;
  if limit_row.window_started_at + interval '15 minutes' <= now() then
    update public.parent_access_rate_limits
      set window_started_at = now(), request_count = 0, last_failed_at = null
      where id = limit_row.id;
    select * into limit_row from public.parent_access_rate_limits where id = limit_row.id;
  end if;
  if limit_row.request_count >= request_limit then
    perform internal.record_parent_security_event(
      'PARENT_LOGIN_RATE_LIMITED', null, null, null, client_hash,
      jsonb_build_object('window_seconds', 900, 'request_limit', request_limit)
    );
    return query select false, null::text,
      greatest(1, ceil(extract(epoch from (limit_row.window_started_at + interval '15 minutes' - now())))::integer);
    return;
  end if;
  update public.parent_access_rate_limits set request_count = request_count + 1,
    updated_at = now() where id = limit_row.id;

  select * into credential from public.student_access_credentials access_credential
    where access_credential.access_code_lookup_hash = normalized_hash for update;
  if not found then
    perform extensions.crypt(pin_text, extensions.gen_salt('bf', 12));
    perform internal.record_parent_security_event(
      'PARENT_LOGIN_FAILED_UNKNOWN_CODE', null, null, null, client_hash, '{}'
    );
    update public.parent_access_rate_limits set last_failed_at = now(), updated_at = now()
      where id = limit_row.id;
    return query select false, null::text, 0;
    return;
  end if;

  if credential.is_active and (credential.expires_at is null or credential.expires_at > now())
    and (credential.locked_until is null or credential.locked_until <= now()) then
    pin_ok := extensions.crypt(pin_text, credential.pin_hash) = credential.pin_hash;
  else
    perform extensions.crypt(pin_text, extensions.gen_salt('bf', 12));
  end if;

  if not pin_ok then
    if credential.is_active and (credential.locked_until is null or credential.locked_until <= now()) then
      update public.student_access_credentials
      set failed_attempts = failed_attempts + 1,
          locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end,
          updated_at = now()
      where id = credential.id;
      select * into credential from public.student_access_credentials where id = credential.id;
    end if;
    perform internal.record_parent_security_event(
      'PARENT_LOGIN_FAILED', credential.id, credential.student_id, null,
      client_hash, '{}'
    );
    update public.parent_access_rate_limits set last_failed_at = now(), updated_at = now()
      where id = limit_row.id;
    return query select false, null::text, 0;
    return;
  end if;

  -- Stage 7 guardian mutations lock relationship rows. Take the same rows
  -- before the final eligibility decision so removal-first and login-first
  -- outcomes are deterministic under READ COMMITTED.
  perform 1 from public.students student
  where student.id = credential.student_id
  for key share;
  perform 1
  from public.student_guardians link
  where link.student_id = credential.student_id
  for update;
  if not internal.parent_has_report_eligibility(credential.student_id) then
    perform internal.record_parent_security_event(
      'PARENT_LOGIN_FAILED', credential.id, credential.student_id, null,
      client_hash, jsonb_build_object('reason', 'eligibility_required')
    );
    update public.parent_access_rate_limits set last_failed_at = now(), updated_at = now()
      where id = limit_row.id;
    return query select false, null::text, 0;
    return;
  end if;

  generated_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.parent_access_sessions(
    student_access_credential_id, session_token_hash, expires_at, last_seen_at
  ) values (
    credential.id, internal.parent_session_token_hash(generated_token),
    now() + interval '2 hours', now()
  );
  update public.student_access_credentials set failed_attempts = 0,
    locked_until = null, last_used_at = now(), updated_at = now()
    where id = credential.id;
  perform internal.record_parent_security_event(
    'PARENT_LOGIN_SUCCEEDED', credential.id, credential.student_id, null,
    client_hash, '{}'
  );
  return query select true, generated_token, 0;
end;
$$;
