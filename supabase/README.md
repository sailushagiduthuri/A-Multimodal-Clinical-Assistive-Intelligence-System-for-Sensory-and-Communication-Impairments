# Supabase Setup for AccessOne AI

1. Create a free project at https://supabase.com.
2. Open **SQL Editor** in your Supabase dashboard and run `migrations/001_accessone_schema.sql`.
3. Under **Project Settings → API**, copy:
   - **Project URL** -> `EXPO_PUBLIC_SUPABASE_URL` (frontend) and `SUPABASE_URL` (backend)
   - **anon public key** -> `EXPO_PUBLIC_SUPABASE_ANON_KEY` (frontend) and `SUPABASE_ANON_KEY` (backend)
4. Under **Authentication → Providers → Email**:
   - Keep Email provider enabled.
   - For rapid development testing in Expo Go, you may optionally disable "Confirm email" in Supabase Auth settings, or confirm the signup email in your inbox before signing in.
