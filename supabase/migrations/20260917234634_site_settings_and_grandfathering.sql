/*
# Site Settings + Payments Toggle with Grandfathering

## Overview
Adds a site_settings table to store global configuration (payments_enabled, payments_enabled_at).
Adds an is_grandfathered column to tenants so accounts created before payments are
turned on are permanently free.

## New Tables
- site_settings (id, payments_enabled, payments_enabled_at, updated_at, updated_by)
  - Single-row table (id=1) for global settings

## Modified Tables
- tenants: added is_grandfathered boolean (default false)
  - When payments are turned ON, all existing tenants get is_grandfathered=true
  - Grandfathered tenants never get billed, even if their plan is 'paid'

## New Functions
- get_site_settings() — returns the settings row (SECURITY DEFINER, public read)
- toggle_payments(enabled boolean) — toggles payments on/off, grandfathers existing
  tenants when turning ON (SECURITY DEFINER, admin-only via RLS)

## Security
- site_settings: RLS enabled, admin-only read/write
- get_site_settings RPC: public (anon+authenticated) so the frontend can check
  whether to show the Stripe upgrade button
- toggle_payments RPC: admin-only (checks admins table)
*/

CREATE TABLE IF NOT EXISTS site_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  payments_enabled boolean NOT NULL DEFAULT false,
  payments_enabled_at timestamptz,
  updated_at timestamptz DEFAULT now(),
  updated_by uuid
);

-- Ensure single row exists
INSERT INTO site_settings (id, payments_enabled)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can read/write site_settings directly
DROP POLICY IF EXISTS "admin_select_site_settings" ON site_settings;
CREATE POLICY "admin_select_site_settings" ON site_settings FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()));

DROP POLICY IF EXISTS "admin_update_site_settings" ON site_settings;
CREATE POLICY "admin_update_site_settings" ON site_settings FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()));

-- Add is_grandfathered column to tenants
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS is_grandfathered boolean DEFAULT false;

-- RPC: get_site_settings (public read — needed so frontend knows if payments are on)
CREATE OR REPLACE FUNCTION get_site_settings()
RETURNS TABLE (
  payments_enabled boolean,
  payments_enabled_at timestamptz
) AS $$
BEGIN
  RETURN QUERY
  SELECT s.payments_enabled, s.payments_enabled_at
  FROM site_settings s
  WHERE s.id = 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- RPC: toggle_payments (admin-only)
CREATE OR REPLACE FUNCTION toggle_payments(enabled boolean)
RETURNS boolean AS $$
DECLARE
  is_admin boolean;
  current_state boolean;
BEGIN
  SELECT EXISTS(SELECT 1 FROM admins WHERE admins.user_id = auth.uid()) INTO is_admin;
  IF NOT is_admin THEN
    RAISE EXCEPTION 'Only administrators can toggle payments';
  END IF;

  SELECT payments_enabled INTO current_state FROM site_settings WHERE id = 1;

  IF enabled AND NOT COALESCE(current_state, false) THEN
    -- Turning payments ON: grandfather all existing tenants
    UPDATE tenants SET is_grandfathered = true WHERE is_grandfathered = false;
    UPDATE site_settings SET payments_enabled = true, payments_enabled_at = now(), updated_at = now(), updated_by = auth.uid()
    WHERE id = 1;
  ELSIF NOT enabled AND COALESCE(current_state, false) THEN
    -- Turning payments OFF
    UPDATE site_settings SET payments_enabled = false, payments_enabled_at = NULL, updated_at = now(), updated_by = auth.uid()
    WHERE id = 1;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Revoke EXECUTE on toggle_payments from anon (admin-only)
REVOKE EXECUTE ON FUNCTION toggle_payments(boolean) FROM anon;

-- Keep get_site_settings callable by everyone (it's read-only public info)
