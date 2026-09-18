/*
# Email Log Table

1. New Tables
- email_log — stores email jobs for the SMTP sending process
  - id (uuid, primary key)
  - tenant_id (uuid, references tenants)
  - recipient_email (text)
  - recipient_name (text)
  - cert_ids (text[])
  - subject (text)
  - body (text)
  - html_body (text)
  - status (text: pending/sent/failed)
  - sent_at (timestamptz)
  - error_message (text)
  - created_at (timestamptz)

2. Security
- RLS enabled
- Tenants can only see their own email logs
- INSERT only (no public read needed from frontend)
*/

CREATE TABLE IF NOT EXISTS email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES tenants(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  recipient_name text DEFAULT '',
  cert_ids text[] DEFAULT '{}',
  subject text DEFAULT '',
  body text DEFAULT '',
  html_body text DEFAULT '',
  status text DEFAULT 'pending',
  sent_at timestamptz,
  error_message text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_email_log" ON email_log;
CREATE POLICY "select_own_email_log" ON email_log FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = email_log.tenant_id AND tenants.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_email_log" ON email_log;
CREATE POLICY "insert_own_email_log" ON email_log FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM tenants WHERE tenants.id = email_log.tenant_id AND tenants.user_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_email_log_tenant ON email_log(tenant_id);
CREATE INDEX IF NOT EXISTS idx_email_log_status ON email_log(status);
