/*
# Certification Tracker SaaS - Initial Schema

## Overview
Multi-tenant SaaS application for professionals to list their certifications.
Tenants sign up, create categories, add certifications with photos/PDFs, and share
via a public page (optionally passcode-protected). A site admin manages all tenants
and payments.

## New Tables
1. tenants — Professional accounts with public profile, plan, and passcode settings
2. categories — Certification groupings (max 10 paid, 2 preset for free)
3. issuers — Certification issuing organizations (per-tenant deduplication)
4. certifications — Individual certification records with photos and PDFs
5. certification_categories — Many-to-many join between certs and categories
6. admins — Site administrator users

## Security
- RLS enabled on all tables
- Tenants: owner (auth.uid = user_id) has full CRUD; admin can SELECT/UPDATE all
- Categories/Issuers/Certifications: owner has full CRUD via tenant ownership check;
  admin can SELECT all
- Certification_categories: owner has full CRUD via ownership chain
- Admins: only the admin user themselves or other admins can SELECT
- Public data served through SECURITY DEFINER RPC functions (bypass RLS safely)
- Passcode verification via SECURITY DEFINER RPC function
- Certification/category limits enforced via database triggers

## Functions
- handle_new_user() — trigger: creates tenant + default categories on signup
- verify_passcode(slug, passcode) — checks public page access
- get_public_tenant(slug) — returns tenant public info (excludes passcode)
- get_public_certifications(slug, passcode) — returns certs if passcode valid
- is_slug_available(slug) — checks slug availability for signup form

## Storage
- Public bucket 'certifications' for cert photos and PDFs
*/

-- ============ EXTENSIONS ============
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============ TABLES ============

CREATE TABLE IF NOT EXISTS tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  slug text UNIQUE NOT NULL,
  full_name text DEFAULT '',
  title text DEFAULT '',
  company text DEFAULT '',
  bio text DEFAULT '',
  photo_path text DEFAULT '',
  logo_path text DEFAULT '',
  is_passcode_protected boolean DEFAULT false,
  passcode text DEFAULT '',
  plan text DEFAULT 'free',
  stripe_customer_id text DEFAULT '',
  subscription_status text DEFAULT 'none',
  subscription_expires_at timestamptz,
  max_categories int DEFAULT 2,
  max_certifications int DEFAULT 5,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS issuers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(tenant_id, name)
);

CREATE TABLE IF NOT EXISTS certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  issuer_id uuid REFERENCES issuers(id) ON DELETE SET NULL,
  issue_date date,
  expiration_date date,
  description text DEFAULT '',
  photo_path text DEFAULT '',
  photo_back_path text DEFAULT '',
  pdf_path text DEFAULT '',
  is_public boolean DEFAULT true,
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS certification_categories (
  certification_id uuid NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (certification_id, category_id)
);

CREATE TABLE IF NOT EXISTS admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ============ INDEXES ============
CREATE INDEX IF NOT EXISTS idx_categories_tenant_id ON categories(tenant_id);
CREATE INDEX IF NOT EXISTS idx_issuers_tenant_id ON issuers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_certifications_tenant_id ON certifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cert_categories_cert ON certification_categories(certification_id);
CREATE INDEX IF NOT EXISTS idx_cert_categories_cat ON certification_categories(category_id);

-- ============ RLS ENABLE ============
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE issuers ENABLE ROW LEVEL SECURITY;
ALTER TABLE certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE certification_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- ============ TENANT POLICIES ============
DROP POLICY IF EXISTS "select_own_tenant" ON tenants;
CREATE POLICY "select_own_tenant" ON tenants FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_tenant" ON tenants;
CREATE POLICY "insert_own_tenant" ON tenants FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_tenant" ON tenants;
CREATE POLICY "update_own_tenant" ON tenants FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_tenant" ON tenants;
CREATE POLICY "delete_own_tenant" ON tenants FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Admin can see and update all tenants
DROP POLICY IF EXISTS "admin_select_tenants" ON tenants;
CREATE POLICY "admin_select_tenants" ON tenants FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()));

DROP POLICY IF EXISTS "admin_update_tenants" ON tenants;
CREATE POLICY "admin_update_tenants" ON tenants FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()));

-- ============ CATEGORY POLICIES ============
DROP POLICY IF EXISTS "select_own_categories" ON categories;
CREATE POLICY "select_own_categories" ON categories FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = categories.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_categories" ON categories;
CREATE POLICY "insert_own_categories" ON categories FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = categories.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_categories" ON categories;
CREATE POLICY "update_own_categories" ON categories FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = categories.tenant_id AND tenants.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = categories.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "delete_own_categories" ON categories;
CREATE POLICY "delete_own_categories" ON categories FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = categories.tenant_id AND tenants.user_id = auth.uid())
  );

-- Admin can read all categories
DROP POLICY IF EXISTS "admin_select_categories" ON categories;
CREATE POLICY "admin_select_categories" ON categories FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()));

-- ============ ISSUER POLICIES ============
DROP POLICY IF EXISTS "select_own_issuers" ON issuers;
CREATE POLICY "select_own_issuers" ON issuers FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = issuers.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_issuers" ON issuers;
CREATE POLICY "insert_own_issuers" ON issuers FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = issuers.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_issuers" ON issuers;
CREATE POLICY "update_own_issuers" ON issuers FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = issuers.tenant_id AND tenants.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = issuers.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "delete_own_issuers" ON issuers;
CREATE POLICY "delete_own_issuers" ON issuers FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = issuers.tenant_id AND tenants.user_id = auth.uid())
  );

-- ============ CERTIFICATION POLICIES ============
DROP POLICY IF EXISTS "select_own_certifications" ON certifications;
CREATE POLICY "select_own_certifications" ON certifications FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = certifications.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_certifications" ON certifications;
CREATE POLICY "insert_own_certifications" ON certifications FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = certifications.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_certifications" ON certifications;
CREATE POLICY "update_own_certifications" ON certifications FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = certifications.tenant_id AND tenants.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = certifications.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "delete_own_certifications" ON certifications;
CREATE POLICY "delete_own_certifications" ON certifications FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = certifications.tenant_id AND tenants.user_id = auth.uid())
  );

-- Admin can read all certifications
DROP POLICY IF EXISTS "admin_select_certifications" ON certifications;
CREATE POLICY "admin_select_certifications" ON certifications FOR SELECT
  TO authenticated USING (EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid()));

-- ============ CERTIFICATION_CATEGORIES POLICIES ============
DROP POLICY IF EXISTS "select_own_cert_cats" ON certification_categories;
CREATE POLICY "select_own_cert_cats" ON certification_categories FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM certifications c
      JOIN tenants t ON t.id = c.tenant_id
      WHERE c.id = certification_categories.certification_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_own_cert_cats" ON certification_categories;
CREATE POLICY "insert_own_cert_cats" ON certification_categories FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM certifications c
      JOIN tenants t ON t.id = c.tenant_id
      WHERE c.id = certification_categories.certification_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "delete_own_cert_cats" ON certification_categories;
CREATE POLICY "delete_own_cert_cats" ON certification_categories FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM certifications c
      JOIN tenants t ON t.id = c.tenant_id
      WHERE c.id = certification_categories.certification_id AND t.user_id = auth.uid()
    )
  );

-- ============ ADMIN POLICIES ============
DROP POLICY IF EXISTS "admin_select_admins" ON admins;
CREATE POLICY "admin_select_admins" ON admins FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM admins a2 WHERE a2.user_id = auth.uid()));

DROP POLICY IF EXISTS "admin_insert_admin" ON admins;
CREATE POLICY "admin_insert_admin" ON admins FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM admins a2 WHERE a2.user_id = auth.uid()));

-- ============ TRIGGERS ============

-- updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tenants_updated_at ON tenants;
CREATE TRIGGER tenants_updated_at BEFORE UPDATE ON tenants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS certifications_updated_at ON certifications;
CREATE TRIGGER certifications_updated_at BEFORE UPDATE ON certifications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- New user trigger: creates tenant + default categories
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_slug text;
  new_full_name text;
  new_tenant_id uuid;
  base_slug text;
  counter int := 0;
BEGIN
  new_full_name := new.raw_user_meta_data->>'full_name';
  new_slug := lower(coalesce(new.raw_user_meta_data->>'slug', split_part(new.email, '@', 1)));
  new_slug := regexp_replace(new_slug, '[^a-z0-9-]', '-', 'g');
  new_slug := trim(both '-' from new_slug);

  base_slug := new_slug;
  WHILE EXISTS (SELECT 1 FROM tenants WHERE slug = new_slug) LOOP
    counter := counter + 1;
    new_slug := base_slug || '-' || counter::text;
  END LOOP;

  INSERT INTO tenants (user_id, slug, full_name)
  VALUES (new.id, new_slug, new_full_name)
  RETURNING id INTO new_tenant_id;

  INSERT INTO categories (tenant_id, name, sort_order) VALUES (new_tenant_id, 'Personal', 0);
  INSERT INTO categories (tenant_id, name, sort_order) VALUES (new_tenant_id, 'Professional', 1);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Certification limit enforcement
CREATE OR REPLACE FUNCTION enforce_certification_limit()
RETURNS TRIGGER AS $$
DECLARE
  max_certs int;
BEGIN
  SELECT max_certifications INTO max_certs FROM tenants WHERE id = NEW.tenant_id;
  IF max_certs IS NOT NULL THEN
    IF (SELECT COUNT(*) FROM certifications WHERE tenant_id = NEW.tenant_id) >= max_certs THEN
      RAISE EXCEPTION 'Certification limit reached. Upgrade to a paid plan to add more certifications.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS check_certification_limit ON certifications;
CREATE TRIGGER check_certification_limit
  BEFORE INSERT ON certifications
  FOR EACH ROW EXECUTE FUNCTION enforce_certification_limit();

-- Category limit enforcement
CREATE OR REPLACE FUNCTION enforce_category_limit()
RETURNS TRIGGER AS $$
DECLARE
  max_cats int;
BEGIN
  SELECT max_categories INTO max_cats FROM tenants WHERE id = NEW.tenant_id;
  IF max_cats IS NOT NULL THEN
    IF (SELECT COUNT(*) FROM categories WHERE tenant_id = NEW.tenant_id) >= max_cats THEN
      RAISE EXCEPTION 'Category limit reached. Upgrade to a paid plan to add more categories.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS check_category_limit ON categories;
CREATE TRIGGER check_category_limit
  BEFORE INSERT ON categories
  FOR EACH ROW EXECUTE FUNCTION enforce_category_limit();

-- ============ RPC FUNCTIONS ============

-- Check slug availability (for signup form)
CREATE OR REPLACE FUNCTION is_slug_available(check_slug text)
RETURNS boolean AS $$
BEGIN
  RETURN NOT EXISTS (SELECT 1 FROM tenants WHERE slug = check_slug);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verify passcode for public page access
CREATE OR REPLACE FUNCTION verify_passcode(tenant_slug text, input_passcode text)
RETURNS boolean AS $$
DECLARE
  t record;
BEGIN
  SELECT is_passcode_protected, passcode INTO t FROM tenants WHERE slug = tenant_slug AND is_active = true;
  IF NOT FOUND THEN RETURN false; END IF;
  IF NOT t.is_passcode_protected THEN RETURN true; END IF;
  RETURN t.passcode = input_passcode;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get public tenant info (excludes passcode)
CREATE OR REPLACE FUNCTION get_public_tenant(tenant_slug text)
RETURNS TABLE (
  id uuid,
  slug text,
  full_name text,
  title text,
  company text,
  bio text,
  photo_path text,
  logo_path text,
  is_passcode_protected boolean
) AS $$
BEGIN
  RETURN QUERY
  SELECT id, slug, full_name, title, company, bio, photo_path, logo_path, is_passcode_protected
  FROM tenants
  WHERE slug = tenant_slug AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get public certifications (requires passcode if protected)
CREATE OR REPLACE FUNCTION get_public_certifications(tenant_slug text, input_passcode text DEFAULT NULL)
RETURNS TABLE (
  cert_id uuid,
  cert_name text,
  issuer_name text,
  issue_date date,
  expiration_date date,
  description text,
  photo_path text,
  photo_back_path text,
  pdf_path text,
  category_id uuid,
  category_name text,
  category_sort int,
  cert_sort int
) AS $$
DECLARE
  t record;
BEGIN
  SELECT * INTO t FROM tenants WHERE slug = tenant_slug AND is_active = true;
  IF NOT FOUND THEN RETURN; END IF;
  IF t.is_passcode_protected AND (input_passcode IS NULL OR input_passcode != t.passcode) THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT
    c.id, c.name, i.name,
    c.issue_date, c.expiration_date, c.description,
    c.photo_path, c.photo_back_path, c.pdf_path,
    cat.id, cat.name, cat.sort_order,
    c.sort_order
  FROM certifications c
  JOIN certification_categories cc ON cc.certification_id = c.id
  JOIN categories cat ON cat.id = cc.category_id
  LEFT JOIN issuers i ON i.id = c.issuer_id
  WHERE c.tenant_id = t.id AND c.is_public = true
  ORDER BY cat.sort_order, c.sort_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============ STORAGE ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('certifications', 'certifications', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to read from public bucket
DROP POLICY IF EXISTS "public_read_certifications" ON storage.objects;
CREATE POLICY "public_read_certifications" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'certifications');

-- Allow authenticated users to upload
DROP POLICY IF EXISTS "auth_upload_certifications" ON storage.objects;
CREATE POLICY "auth_upload_certifications" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'certifications');

-- Allow authenticated users to update their files
DROP POLICY IF EXISTS "auth_update_certifications" ON storage.objects;
CREATE POLICY "auth_update_certifications" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'certifications');

-- Allow authenticated users to delete their files
DROP POLICY IF EXISTS "auth_delete_certifications" ON storage.objects;
CREATE POLICY "auth_delete_certifications" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'certifications');
