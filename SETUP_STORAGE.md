# Hybrid Storage System Setup Guide

This guide will help you set up the Supabase database for the Zen Focus App's hybrid storage system.

## Prerequisites

- Supabase account (you already have one at https://xweeptmbycbwnmhlywgo.supabase.co)
- Access to Supabase SQL Editor

## Step 1: Run the Database Migration

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project: `xweeptmbycbwnmhlywgo`

2. **Navigate to SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Run the Migration Script**
   - Open the file: `supabase-migration.sql` (in your project root)
   - Copy ALL the contents
   - Paste into the SQL Editor
   - Click "Run" button (or press Ctrl+Enter)

4. **Verify Tables Created**
   - Go to "Table Editor" in the left sidebar
   - You should see 3 new tables:
     - `profiles`
     - `tasks`
     - `focus_sessions`

## Step 2: Verify Row Level Security (RLS)

1. Click on each table in the Table Editor
2. Look for the "RLS" badge - it should show "Enabled"
3. Click "View Policies" to see the security rules

## Step 3: Test the Database

You can test with sample queries in the SQL Editor:

```sql
-- Check if tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';

-- This should return: profiles, tasks, focus_sessions
```

## Step 4: Test Authentication (Optional)

If you want to test with a real user:

1. Go to "Authentication" → "Users" in Supabase dashboard
2. Click "Add User" → "Create new user"
3. Enter email and password
4. The `profiles` table should automatically create a profile for this user (thanks to the trigger)

## How the Hybrid Storage Works

### Offline Mode
- All data is saved to browser's localStorage immediately
- App works perfectly without internet
- Changes are queued for sync

### Online Mode
- Data syncs to Supabase automatically
- localStorage acts as a fast cache
- Supabase provides backup and multi-device sync

### Sync Triggers
- App launch
- Window focus
- Network reconnection
- After data changes (debounced 2 seconds)

## Troubleshooting

### Error: "relation 'profiles' does not exist"
- The migration didn't run successfully
- Re-run the migration script
- Check for error messages in SQL Editor

### Error: "new row violates row-level security policy"
- User is not authenticated
- RLS policies require authentication
- Sign in first before creating data

### Sync Status Shows "Error"
- Check browser console for error messages
- Verify Supabase URL and API key in `.env.local`
- Check network connection

## Files Created

- `supabase-migration.sql` - Database schema
- `lib/types.ts` - TypeScript type definitions
- `lib/hybridStorage.ts` - Main storage service
- `hooks/useHybridStorage.ts` - React hooks
- `components/SyncStatusIndicator.tsx` - Sync status UI

## Next Steps

1. Run the migration (Step 1 above)
2. Start the dev server: `npm run dev`
3. Create a user profile in the app
4. Add tasks and complete Pomodoro sessions
5. Check Supabase Table Editor to see data syncing!

## Monitoring Sync Status

Look for the sync indicator in the top-right corner:
- 🟢 Green "Synced" - Everything is up to date
- 🔵 Blue "Syncing..." - Currently syncing
- 🟡 Yellow "X pending" - Offline changes waiting to sync
- 🔴 Red "Offline" - No internet connection
- 🟠 Orange "Sync Error" - Something went wrong

Click the indicator to manually trigger a sync!
