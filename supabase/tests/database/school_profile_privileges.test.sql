begin;
select plan(8);

-- Migration 42: the service role may update only the school's editable
-- profile columns.
select extensions.ok(
  has_column_privilege('service_role', 'public.schools', 'name', 'UPDATE'),
  'service_role can update schools.name'
);
select extensions.ok(
  has_column_privilege('service_role', 'public.schools', 'address', 'UPDATE'),
  'service_role can update schools.address'
);
select extensions.ok(
  has_column_privilege('service_role', 'public.schools', 'phone', 'UPDATE'),
  'service_role can update schools.phone'
);
select extensions.ok(
  has_column_privilege('service_role', 'public.schools', 'email', 'UPDATE'),
  'service_role can update schools.email'
);
select extensions.ok(
  has_column_privilege('service_role', 'public.schools', 'slug', 'UPDATE') = false,
  'service_role cannot update schools.slug'
);
select extensions.ok(
  has_column_privilege('service_role', 'public.schools', 'school_code', 'UPDATE') = false,
  'service_role cannot update schools.school_code'
);
select extensions.ok(
  has_column_privilege('service_role', 'public.schools', 'is_active', 'UPDATE') = false,
  'service_role cannot update schools.is_active'
);

-- Signed-in staff still cannot change the school row directly.
select extensions.ok(
  has_table_privilege('authenticated', 'public.schools', 'UPDATE') = false,
  'authenticated cannot update schools'
);

select * from extensions.finish();
rollback;
