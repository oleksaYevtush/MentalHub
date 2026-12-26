# Optional accounts

The site stays in guest mode unless both public variables in .env.example are set at build time. Use a dedicated Supabase project. Never use a secret or service role key in the browser.

1. Apply supabase/migrations/202612250001_accounts.sql in the Supabase project. Check for existing permissive policies on storage.objects before deploying.
2. In Google Cloud create a Web OAuth client. Use the exact callback URL shown in Supabase Auth under Google (https://PROJECT_REF.supabase.co/auth/v1/callback). Put the Google client ID and secret in that provider's settings only. Enable Google and disable unused sign-in methods.
3. Set the Supabase Site URL to https://mentalhub-nine.vercel.app/ and allow the exact return URLs https://mentalhub-nine.vercel.app/ and http://localhost:3000/ for development. Avoid wildcard preview hosts. Use a separate project for testing.
4. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local for development or in the Vercel environment for deployment. Restart Vite or rebuild.
5. Test with two accounts and synthetic data before enabling production. Verify that account B cannot select or delete A's rows, insert under A's ID, list or download A's avatar, or overwrite it. Check guest access, failed authorization, session refresh, logout, and duplicate saves.

## Data boundaries

Signing in does not import history. Each confirmed copy holds either a score and timestamp or a mood, note, tags and timestamp. No answers or garden layout are sent. Cloud copies are separate from device history and are not end-to-end encrypted. Clearing local history does not erase copies. Signing out leaves device history accessible. Uploaded avatars are cropped to a square and re-encoded locally as JPEG.

Before production, publish the retention and privacy terms and establish a deletion process. Remove the user's storage objects before deleting the auth user. The personal_records foreign key cascades on user deletion.

## Tests

Run npm run build and npm run e2e. The account scenario uses a separate Vite instance on port 4174 and intercepts Supabase requests in Playwright. It does not test Google, PostgreSQL policies or Storage enforcement.
