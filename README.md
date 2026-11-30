# NeuroBloom 🌸

NeuroBloom is an eight-month AI and machine learning workspace for two friends. The catalogue covers Python libraries, mathematics, machine learning, deep learning, generative AI and NLP with 17 individually tracked Coursera courses. The weekly plan reserves Monday through Friday for learning and practice, and Saturday and Sunday for revision and self-assessment.

## Run locally

Requires Node.js 22.18 or later and npm.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open [the local dashboard](http://localhost:3000). The preview starts at zero and saves course checklists, study sessions and sample kudos in this browser. Signed-in learners keep independent Supabase journals and can invite a real partner. [The welcome page](http://localhost:3000/welcome) explains the workspace.

Open **Explore 3D Tree** on the dashboard to orbit the sakura, inspect course milestones and jump to their checklists. In a local development run (`npm run dev`), the expanded garden includes a **Preview bloom** slider. **Use my progress** restores the live growth value. The slider changes only the illustration. WebGL fallback, reduced motion and keyboard course selection are supported.

The focus timer keeps its deadline across navigation and reloads. You can save elapsed whole minutes at any time after the first minute. Use Ctrl/Cmd + K to find a course, switch pages or log a session. Overall growth starts with the fraction of completed learning items. Practice contributes up to 20% of the remaining distance over 336 hours (32 weeks at 10.5 hours). Checking off all items reaches 100%. Course percentages measure checklist completion.

## Connect Supabase

1. Add your project URL, publishable key, and local origin to `.env.local`. The application uses the publishable key with the signed-in learner’s own session and database policies.
2. Open **Connect** on the Supabase project and copy the PostgreSQL **Session pooler** URI for port 5432. Replace the password placeholder with the percent-encoded database password. Save the URI as `SUPABASE_DB_URL` in the ignored `.env.local` file. In **Database Settings → SSL Configuration**, download the root certificate and set `SUPABASE_DB_CA_FILE` to its local path. [Supabase PostgreSQL TLS](https://supabase.com/docs/guides/platform/ssl-enforcement)
3. Run `npm run db:migrate` from this directory. The command verifies the target project, applies the migrations as one transaction, records their versions and verifies the catalogue and Realtime publication. An alternative is linking the official Supabase CLI and running `supabase db push --remote`. The second migration seeds the catalogue, so no separate seed step is required. [Supabase migration workflow](https://supabase.com/docs/guides/deployment/database-migrations)
4. In Supabase Auth, enable the email provider and confirmation. Set **Site URL** to the deployment’s canonical origin and add `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback` to **Redirect URLs**. Use the same local host and port in the browser, `.env.local`, and the allowlist. [Supabase redirect configuration](https://supabase.com/docs/guides/auth/redirect-urls)
5. Configure custom SMTP before inviting a friend outside the Supabase project team. Supabase’s default mail service limits recipients to team addresses. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

The default Supabase confirmation template supports clicking the link in the browser that initiated the request. For **Forgot password**, NeuroBloom uses email OTP sign-in (`signInWithOtp` + `verifyOtp`): ensure the Supabase **Magic Link** template in **Authentication → Email Templates** includes `{{ .Token }}` so users see their one-time code, and optionally set confirmation / magic-link URLs to `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email` so links also work across devices. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)

Keep `.env.local` out of version control and leave `SUPABASE_DB_URL` out of Vercel. A Supabase secret or service-role key is unnecessary. Use `npm run db:seed` to regenerate the idempotent catalogue SQL from the source JSON before its first application. For an already-deployed catalogue, put subsequent changes in a new migration.

## Deploy to Vercel

1. Create or link a Vercel project with the Next.js preset. Deploy from the Git repository or use the Vercel CLI.
2. In Vercel project settings, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL` for the intended environment. Use the actual HTTPS domain in the last setting and add its callback URL in Supabase Auth. Use a stable domain for invitations and recovery links.
3. Deploy. With Vercel CLI access, use `vercel link`, then `vercel deploy` for a preview and `vercel deploy --prod` for production. Verify email flows at your configured canonical URL. [Vercel CLI deployment and verification](https://vercel.com/docs/projects/deploy-from-cli)

## Verify the core workflows

```powershell
npm run typecheck
npm test
npm run build
```

The database test runs the production migrations in a local PostgreSQL engine. It tests owner-only access with three user identities, duplicate prevention, note privacy, independent progress, expiring and single-use invitations, the two-person limit, revocation, leaving, achievements, and private Realtime signal authorization. It uses local stand-ins for Supabase Auth and the Realtime service.

On a test project with the migrations applied, `npm run test:hosted` uses a temporary `NEUROBLOOM_TEST_ADMIN_KEY` from the invoking shell to create and clean up three disposable Auth users. It verifies hosted sign-in, saved records, invitation acceptance, row isolation and delivery of a live Realtime event. It skips email delivery. Keep that administrative key out of Vercel and version control.

On a configured Supabase deployment, use two separate browser profiles to confirm the hosted workflows:

1. Register and confirm both accounts. Sign in as each learner, change a profile and complete a topic as learner A. Sign out and back in to verify persistence.
2. Open **Study Together** as A, generate an invitation, and accept it as B. Keep both shared dashboards open.
3. Update a topic as each learner. Check both open dashboards for the new totals without refreshing, and confirm their private course checklists remain independent.
4. Log study time, schedule and complete a revision, save a note, and update a project. Cross-check the analytics against the saved records. Check email recovery using the configured SMTP.
5. Open the app signed out and in a third account to verify that private and shared views require the right session and group membership.

## Data and application layout

- `app/` contains Next.js routes for the public preview, sign-in, workspace, invitation acceptance and the authenticated partner-summary endpoint.
- `components/` contains the workspace UI, accessible dialogs, learning forms and analytics charts.
- `lib/catalog-source.json` is the curriculum source. Signed-in learners read the normalized catalogue from PostgreSQL.
- `supabase/migrations/` contains the relational schema, RLS, transactional invite functions, event triggers and the idempotent catalogue seed.

Topics and tasks count once each. A module is complete when all of its items are complete, and a course is complete when all its modules are complete. Revised topics count towards completion. Study streaks use consecutive days with logged time. The weekly planner uses Monday as the start of the week. Partners see summaries, profile details, achievements and deliberately shared completed-project titles. Personal notes, repository details and individual checklists are private. PostgreSQL triggers signal permitted subscribers through Supabase Realtime private Broadcast channels. The signal carries an empty payload and recipients fetch the latest authorized data.

The course links point to Coursera. The checklists, practice exercises and self-quiz prompts are original to NeuroBloom.

## Artwork

The welcome-page artwork is [sakura-garden.webp](public/sakura-garden.webp), generated with the built-in image tool and optimized for the app. The generation prompt was:

> Create a wide landscape dashboard banner illustration for a refined, calming Japanese cherry blossom learning app. Composition essential: left 50 percent is plain flat pale blush (#fce9ed), nearly empty negative space for UI overlay; right 50 percent has a beautiful close foreground cherry blossom branch hanging inward from upper RIGHT corner, gorgeously detailed soft powder-pink delicate petals and warm fine branches. In the lower right, show a serene misty pale rose Japanese landscape with a few hill silhouettes and a small elegant old Japanese stone lantern and a soft trail of petals, pale peach light. Art style: high-end Japanese editorial illustration, watercolor / subtly textured matte gouache, gentle contemporary soft studio animation art with gorgeous layered lighting and botanical detail. The full scene should stay airy and very light pastel, stronger berry pinks and plum-brown restrained to the branch and flowers in far right; no grey, no green, no people, no text, no lettering, no framing. Aspect ratio about 3:1, design motif on far right held in middle vertically for cropping to banner.
