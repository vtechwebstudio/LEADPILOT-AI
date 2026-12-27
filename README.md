# LeadPilot AI

A TypeScript customer support and lead-management workspace for small businesses. The application includes a responsive marketing site, Supabase email/password authentication and row-level-security-backed records, lead qualification, conversation history, analytics, profile configuration, and server-side Google Gemini endpoints.

## Requirements

- Node.js 20.19+ (or a supported current LTS release)
- A Supabase project for accounts and saved workspace data
- A Google AI Studio API key to enable Gemini features

## Run locally

1. Install dependencies:

   ```sh
   npm install
   ```

2. If you do not already have a project-root `.env`, copy `.env.example` to `.env`. Otherwise, add the required entries to your existing file; do not overwrite existing credentials.
3. Configure Supabase and Gemini as described below.
4. Start the app:

   ```sh
   npm run dev
   ```

   Open `http://localhost:3001`.

The server serves the Vite development app and the authenticated `/api/*` routes from the same origin. If Supabase or Gemini is not configured, the application shows an explicit setup or API error instead of simulating a successful login or AI response.

## Supabase setup

1. Create a Supabase project and open **SQL Editor**.
2. Run [`supabase/schema.sql`](./supabase/schema.sql). This creates profiles, leads, conversations, and messages; adds indexes and ownership triggers; enables RLS; and creates user-scoped policies.
3. In **Project Settings → API** (or the project **Connect** dialog), copy the project URL and the public publishable key into `.env`:

   ```dotenv
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_project_key
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_project_key
   ```

   The same **publishable** key is used in both entries: the `SUPABASE_*` value is read by the server to validate bearer tokens, and the `VITE_SUPABASE_*` value is intentionally public client configuration. This app's Supabase RLS policies enforce user data access. The legacy `SUPABASE_ANON_KEY` and `VITE_SUPABASE_ANON_KEY` names remain supported as fallbacks. Never put a `sb_secret_` or `service_role` key in a `VITE_` variable or in this app.
4. In **Authentication → URL Configuration**, add your local URL and the production origin to the allowed redirect URLs. Configure email confirmation to match your account policy.
5. Create an account from `/signup`. The database trigger creates the user profile. Configure your business and assistant instructions in **Settings**.

## Gemini setup

1. Create an API key in Google AI Studio.
2. Set `GEMINI_API_KEY` in the server `.env` (do **not** use a `VITE_` prefix).
3. Optionally select an available model with `GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`).
4. Restart the server. AI chat, lead qualification, and conversation summaries require a valid authenticated Supabase session and a configured Gemini key.

The Gemini key is read only by the Express server. The API routes validate the user’s Supabase access token before making provider requests, enforce request-size limits, return clear configuration and provider errors, and do not use a privileged database key.

## Features and data behavior

- Email/password sign-up, login, logout, and protected `/app/*` routes use Supabase Auth.
- Leads support create, edit, delete confirmation, search, priority/status filtering, and detail review. AI-generated lead fields remain editable before saving.
- AI chat saves conversation messages in Supabase; saved conversations can be reviewed and summarized. The API does not expose a customer-facing public chatbot.
- Overview and analytics use records from the signed-in user’s workspace. Empty workspaces show helpful empty states rather than fabricated analytics.
- The landing page dashboard illustration is explicitly labeled **Preview · sample data**. Pricing cards are informational UI only; payment processing and billing are not integrated.
- Dashboard rows, profile and messages are isolated with Supabase RLS. The app uses the anon key and never requests service-role credentials.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Express + Vite development server |
| `npm run typecheck` | Type-check client and server TypeScript projects |
| `npm run lint` | Run ESLint |
| `npm run build` | Type-check and create the production client and server builds |
| `npm start` | Serve the built app and API in production |

## Deployment

Deploy to a Node.js host that supports a persistent Express process (for example, a container or Node application service):

1. Set the build command to `npm ci && npm run build`.
2. Set the start command to `npm start`.
3. Set `NODE_ENV=production` and `PORT` if required by the host.
4. Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `GEMINI_API_KEY` in the host environment. Existing projects may use the matching `*_ANON_KEY` aliases instead. `GEMINI_MODEL` is optional.
5. Add the deployed origin to the Supabase Auth redirect allowlist.
6. Apply database changes via the Supabase SQL Editor or your reviewed migration process. Do not expose `.env` or commit real credentials.

The client uses the public Supabase URL/key at build time; set the `VITE_` variables in the build environment as well as the server environment. API keys and provider requests stay server-side.

## Notes

- The app does not ship a local/demo account, canned AI responses, or fake persistence.
- Paid-plan cards do not initiate checkout; add a billing provider and server-side subscription validation before selling plans.
- Browser testing of real authentication, RLS operations, and Gemini responses requires valid credentials and a configured Supabase project.
