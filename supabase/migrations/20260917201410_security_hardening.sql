/*
# Security Hardening: Fix search_path and EXECUTE permissions

1. Set search_path on all SECURITY DEFINER functions to prevent search_path injection
2. Revoke EXECUTE from anon and authenticated on internal trigger functions
   (enforce_certification_limit, enforce_category_limit, handle_new_user, update_updated_at)
   These are trigger functions and should not be callable via REST API.
3. Keep EXECUTE on public-facing RPC functions (is_slug_available, verify_passcode,
   get_public_tenant, get_public_certifications) as they are intentionally public.
*/

-- Fix search_path on all functions
ALTER FUNCTION public.update_updated_at() SET search_path = public;
ALTER FUNCTION public.handle_new_user() SET search_path = public, auth;
ALTER FUNCTION public.enforce_certification_limit() SET search_path = public;
ALTER FUNCTION public.enforce_category_limit() SET search_path = public;
ALTER FUNCTION public.is_slug_available(check_slug text) SET search_path = public;
ALTER FUNCTION public.verify_passcode(tenant_slug text, input_passcode text) SET search_path = public;
ALTER FUNCTION public.get_public_tenant(tenant_slug text) SET search_path = public;
ALTER FUNCTION public.get_public_certifications(tenant_slug text, input_passcode text) SET search_path = public;

-- Revoke EXECUTE on internal trigger functions from anon and authenticated
REVOKE EXECUTE ON FUNCTION public.update_updated_at() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_certification_limit() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_category_limit() FROM anon, authenticated;
