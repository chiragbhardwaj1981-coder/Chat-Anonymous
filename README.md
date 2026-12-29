# Anonymous Class

Anonymous Class is a mobile-first class community application planned around
anonymous usernames, class invite codes, public class feeds, suggestions,
replies, reports, and moderation.

This repository contains the Phase 1 project setup, Phase 2 Supabase
integration boundary, Phase 3 database schema/security migrations, and
Phase 4 authentication/profile implementation. Authentication UI is connected
to Supabase Auth, while class joining, posts, replies, reports, moderation,
and realtime remain future phases.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, copy the environment template with:

```powershell
Copy-Item .env.example .env
```

The `.env` file must contain real Supabase project values before Auth or
database services can connect. The project builds without them, but the
session provider reports a configuration error.

## Supabase setup

1. Create a Supabase project.
2. Open **Project Settings → API**.
3. Copy the project URL and the **anon/public** API key.
4. Add those values to `.env`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

5. Restart the Vite development server after changing `.env`.

The frontend uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
The anon/public key is intended for browser use, but database authorization
must still be enforced by Row Level Security.

Never place a Supabase service-role key in:

- frontend source code
- `VITE_*` environment variables
- browser bundles
- public repository files

The service-role key bypasses RLS and must remain on a trusted server only.
No service-role key is used by this project.

## Database schema and security migrations

The database foundation is in `supabase/migrations/`:

- `202612290001_extensions_types.sql` — pgcrypto and enum types
- `202612290002_schema.sql` — tables, UUID keys, foreign keys, constraints, indexes
- `202612290003_helpers_triggers.sql` — auth/profile helpers, updated timestamps,
  profile identity protection, target validation, and last-admin protection
- `202612290004_rls.sql` — Row Level Security policies
- `202612290005_secure_functions.sql` — invite joining, class feed/replies,
  role changes, report review, and moderation RPCs

Apply the files in filename order in a development Supabase project. See
`supabase/README.md` for Dashboard/CLI steps, initial class creation, initial
admin provisioning, and security test cases.

The schema keeps `profiles.auth_user_id` private by allowing a user to select
only their own profile row. Public usernames are returned by secure class
RPCs that explicitly verify class membership. The public feed RPC joins
profiles with a security-definer function, but it checks the caller's class
membership before returning rows.

Base table RLS policies:

- profiles: own select/insert/update only
- classes: members can select own class
- class_members: own membership or class admin select
- posts: visible posts for own-class members; admins can see all statuses
- replies: visible replies for own-class members; admins can see all statuses
- post_reports: reporter or class admin select; member insert with own reporter
- moderation_actions: class admin select only

Direct insert/update/delete policies are intentionally absent from
class_members, classes, moderation_actions, and moderation-sensitive tables.
Normal users cannot assign themselves admin. Class joining uses
`join_class_with_invite`, which validates a bcrypt invite-code hash and inserts
the caller as a member. Existing admins use `set_class_admin`; a normal user
cannot call it successfully. Moderation and report review use secure RPCs
that verify the caller is an admin for the target class.

Report details are visible only to the reporter and class admins. The report
insert policy verifies the target post/reply belongs to the reported class.
The target validation trigger provides a second database-level check.

The public feed/reply RPCs are security-definer functions with explicit
membership checks. They are granted only to authenticated users. They return
anonymous usernames for classmates, never authentication IDs or emails.

The Phase 4 migration `202612290006_auth_profiles.sql` adds secure username
availability, profile creation, and username update RPCs. Apply it after the
base schema/RLS migrations.

The Phase 5 migration `202612290007_class_management.sql` adds:

- revocable invite-code state
- hash-free class directory view
- `get_my_classes`
- `create_class`
- `regenerate_class_invite`
- `revoke_class_invite`
- `update_class_name`
- `archive_class`
- code-only `join_class_with_invite`

The join RPC scans active class hash records and compares the entered code
with bcrypt hashes. It does not require a class ID. The class ID is not
hardcoded in frontend code.

## Anonymous class feed

The Phase 6 migration `202612290008_anonymous_feed.sql` adds:

- `post_category` enum: general, suggestion, question, announcement
- category column on posts
- category-aware `get_class_feed`
- secure `create_post`
- secure `delete_own_post`
- secure `report_post`

The feed page:

- uses the selected class ID from class selection
- falls back to the first active joined class
- loads real Supabase posts only
- displays anonymous usernames only
- supports message/suggestion post kinds
- supports General/Suggestion/Question/Announcement categories
- limits post content to 4000 characters
- paginates with Load more
- displays timestamps
- has loading skeletons, empty, error, and no-class states
- creates posts through `create_post`
- reports posts through `report_post`
- deletes only the caller's own post through `delete_own_post`

The feed RPC returns anonymous username and public profile ID. It never
returns email or authentication ID. Direct profile reads remain own-row only.

Own-post deletion is a soft delete:

- visibility becomes `removed`
- `removed_at` is set
- the post disappears from the public feed
- other users cannot delete it

Report details are private to the reporter and class admins. Duplicate reports
for the same post/account are rejected by the database unique constraint.

Authenticated live feed operations require a real test account/profile and a
real joined class. Anonymous denials were tested against the live project.
Real authenticated create/delete/report tests require a real test account
because the project does not create fake users or fake production messages.

### Supabase integration files

- `src/lib/env.ts` validates the presence of frontend environment variables.
- `src/lib/supabase.ts` creates one typed reusable Supabase browser client.
- `src/types/database.ts` contains planned database entity types.
- `src/features/auth/services/authService.ts` wraps official Supabase Auth methods.
- `src/features/database/services/databaseService.ts` wraps future table reads.
- `src/features/auth/components/AuthProvider.tsx` restores session state and exposes loading/error state.
- `src/features/auth/hooks/useAuth.ts` provides typed access to the session context.

The database service currently contains read methods for planned public profile,
post, and reply tables. Those tables are not created yet, so live reads will
fail until the database foundation and RLS policies are implemented.

## Scripts

```bash
npm run dev        # Start the Vite development server
npm run build      # Type-check and create a production build
npm run typecheck  # Run TypeScript project checks
npm run lint       # Run ESLint
npm run lint:fix   # Run ESLint with safe fixes
npm run preview    # Preview the production build
```

## Initial routes

- `/` — landing page
- `/feed` — protected real Supabase class feed
- `/posts/:postId` — protected post detail/replies page
- `/classes` — protected class selection
- `/join` — protected invite-code join page
- `/admin/classes` — protected class management
- `/profile` — protected profile settings page
- `/home` — redirects to `/`
- any unmatched route — not found page

## Privacy

Anonymous Class is designed so classmates see anonymous usernames, not real
names or emails. Anonymity is between classmates, not necessarily from the
platform operator or service providers. The application does not claim to be
untraceable. Supabase, Vercel, email providers, infrastructure logs, and the
platform operator may process account or technical data.

## Automatic anonymous sessions

The application creates a Supabase Anonymous Sign-In session automatically
when the app loads. It does not ask for email, phone number, or real name.

The AuthProvider:

- restores an existing anonymous session
- creates a new anonymous session when no session exists
- signs out an existing email/password session
- creates a random anonymous profile username
- creates the caller's profile through a secure RPC
- exposes loading/error/session state

The profile page loads only the caller's own profile, displays the anonymous
username, and allows username generation, availability checking, and saving.
Email and authentication IDs are never displayed.

Persistent browser sessions use Supabase's supported browser persistence,
token refresh, and URL session detection. Anonymous sessions may not be
recoverable across devices or browsers. Clearing browser storage or using a
different device/browser may create a new anonymous identity.

Anonymity from classmates is not platform anonymity. The platform operator,
Supabase, Vercel, network providers, and infrastructure logs may process
account, IP, authentication, database, or technical data. Anonymous Class
does not claim to be untraceable.

## Current phase limitations

- Automatic Supabase Anonymous Sign-In is enabled.
- Email/password signup/login pages and methods have been removed.
- Supabase email provider is disabled in project Auth configuration.
- Anonymous sessions may not recover across devices/browsers.
- Live anonymous flow requires Supabase Anonymous Sign-In to be enabled.
- Database migrations must be applied to a Supabase project.
- Class feed uses real Supabase data only.
- Live two-guest create/reply/feed/rate tests passed.
- Authenticated two-browser realtime testing requires two separate browser sessions.
- No direct messaging
