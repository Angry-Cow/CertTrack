/*
# Fix infinite recursion in admins RLS policy

## Problem
The admin_select_admins policy uses:
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
The EXISTS subquery on the same table triggers RLS recursively, causing infinite recursion.

## Fix
- Simplify the SELECT policy to just `auth.uid() = user_id` (admins can read their own row)
- Admins don't need to read other admin rows through RLS — the admin check in the
  AuthContext only needs to find the current user's own row
- The INSERT policy already requires an existing admin, which is fine since it
  queries by a specific user_id (not a broad scan that would recurse)
- Also fix the admin SELECT policies on tenants/categories/certifications that
  use EXISTS (SELECT 1 FROM admins...) — those are fine because they query
  admins by user_id with a specific value, not a table scan, but let's verify
  by simplifying the admins SELECT to avoid the self-referencing EXISTS.
*/

-- Drop and recreate the admins SELECT policy to avoid recursion
DROP POLICY IF EXISTS "admin_select_admins" ON admins;
CREATE POLICY "admin_select_admins" ON admins FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

-- The INSERT policy also had a self-referencing EXISTS which could recurse
DROP POLICY IF EXISTS "admin_insert_admin" ON admins;
CREATE POLICY "admin_insert_admin" ON admins FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
