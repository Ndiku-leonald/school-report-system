begin;
select plan(4);

-- Migration 41 regression: the recreated promotion read RPC must not fall
-- back to PostgreSQL's default PUBLIC execute grant.
select extensions.ok(
  has_function_privilege('anon', 'public.list_promotion_recommendations(uuid,uuid)', 'EXECUTE') = false,
  'anon cannot execute list_promotion_recommendations'
);
select extensions.ok(
  has_function_privilege('authenticated', 'public.list_promotion_recommendations(uuid,uuid)', 'EXECUTE'),
  'authenticated can execute list_promotion_recommendations'
);

-- Schema-wide guard: nothing in the API-exposed public schema may be
-- executable by anonymous visitors, whether granted directly or via PUBLIC.
select extensions.is(
  (
    select coalesce(string_agg(p.oid::regprocedure::text, ', ' order by 1), '')
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and has_function_privilege('anon', p.oid, 'EXECUTE')
      and not exists (
        select 1 from pg_depend d
        where d.objid = p.oid and d.deptype = 'e'
      )
  ),
  '',
  'no public-schema function is executable by anon'
);
select extensions.is(
  (
    select coalesce(string_agg(p.oid::regprocedure::text, ', ' order by 1), '')
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and exists (
        select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
        where acl.grantee = 0 and acl.privilege_type = 'EXECUTE'
      )
  ),
  '',
  'no public-schema SECURITY DEFINER function grants EXECUTE to PUBLIC'
);

select * from extensions.finish();
rollback;
