# Supabase database migrations

The ordered migration files in `migrations/` create the database schema,
constraints, triggers, Row Level Security policies, and secure RPC functions.

## Apply with the Supabase Dashboard

1. Open your Supabase project.
2. Open **SQL Editor**.
3. Run each file in filename order:
   1. `202612290001_extensions_types.sql`
   2. `202612290002_schema.sql`
   3. `202612290003_helpers_triggers.sql`
   4. `202612290004_rls.sql`
   5. `202612290005_secure_functions.sql`
   6. `202612290006_auth_profiles.sql`
   7. `202612290007_class_management.sql`
   8. `202612290008_anonymous_feed.sql`
   9. `202612290009_realtime_feed.sql`
  10. `202612290010_replies_suggestions.sql`
  11. `202612290011_guest_post_rate_limit.sql`
4. Confirm every statement completed without errors.
5. Open **Database → Tables** and confirm the tables exist.
6. Open **Authentication → Policies** or the table editor and confirm RLS is enabled.

Run the migrations in a development Supabase project first. Do not run them
against production until they have been reviewed and tested.

## Apply with Supabase CLI

If Supabase CLI is installed and linked to a project:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

The CLI reads the ordered files from `supabase/migrations/`.

`202612290006_auth_profiles.sql` adds secure username availability, profile
creation, and username update RPCs. Apply it after the base schema/RLS
migrations.

`202612290007_class_management.sql` adds revocable invite state, a hash-free
class directory view, secure class creation/manage RPCs, and code-only joining.

`202612290008_anonymous_feed.sql` adds post categories and secure
`create_post`, `delete_own_post`, `report_post`, and category-aware
`get_class_feed` RPCs.

`202612290009_realtime_feed.sql` enables posts for Supabase Realtime and adds
the secure `get_post_public` RPC.

`202612290010_replies_suggestions.sql` adds reply RPCs, reply rate limiting,
reply reporting/deletion, and category-aware feed filters.

`202612290011_guest_post_rate_limit.sql` adds a 10-post-per-hour rate limit
for authenticated guest profiles.

## Initial class creation

Class creation is intentionally not exposed to normal users. Create a class
through the Supabase Dashboard SQL Editor using a bcrypt hash:

```sql
INSERT INTO public.classes(name, invite_code_hash)
VALUES (
  'IT Class',
  crypt('A_LONG_RANDOM_INVITE_CODE', gen_salt('bf'))
);
```

Use a long, random invite code. Never store or display the plain code in
application data. The join RPC compares the entered code against the hash.

## Initial admin provisioning

An initial class admin must be provisioned through a trusted Supabase
Dashboard/SQL session. A normal authenticated user cannot assign their own
admin role.

Example:

```sql
INSERT INTO public.class_members(class_id, profile_id, role)
VALUES ('CLASS_UUID', 'PROFILE_UUID', 'admin');
```

The profile must already exist and the class must already exist. After an
initial admin exists, existing admins can call `set_class_admin` to promote or
demote other members. The last admin cannot be removed or demoted.

## Security checks after migration

Test with at least two authenticated users and two classes:

- A user cannot select another user's profile row.
- A user cannot select a class they do not belong to.
- A user cannot read posts from another class.
- A user cannot insert a post with another profile ID.
- A user cannot insert a post in a class they do not belong to.
- A normal member cannot update own role to admin.
- A normal member cannot direct-insert class_members.
- A normal member cannot select report details for another reporter.
- A normal member cannot direct-update/delete moderation actions.
- A class admin can moderate only their own class.
- A class admin cannot moderate another class.
- A deleted/authentication-disabled account cannot use auth profile helpers.
