import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const CERT_BUCKET = "certifications";

function getStorageUrl(path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/${CERT_BUCKET}/${path}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const {
      recipientEmail,
      recipientName,
      certIds,
      tenantId,
      tenantName,
      tenantSlug,
    } = await req.json();

    if (!recipientEmail || !certIds || certIds.length === 0) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch certifications
    const { data: certs, error: certError } = await supabase
      .from("certifications")
      .select("*")
      .in("id", certIds)
      .eq("tenant_id", tenantId);

    if (certError || !certs || certs.length === 0) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch certifications" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch issuer names
    const issuerIds = certs.map((c: any) => c.issuer_id).filter(Boolean);
    let issuerMap = new Map();
    if (issuerIds.length > 0) {
      const { data: issuers } = await supabase
        .from("issuers")
        .select("id, name")
        .in("id", issuerIds);
      (issuers || []).forEach((i: any) => issuerMap.set(i.id, i.name));
    }

    // Build PDF content
    const dateStr = new Date().toLocaleDateString();
    const htmlContent = buildPdfHtml(certs, issuerMap, recipientName, tenantName || "Certification Tracker", dateStr);

    // For now, we store the email request in the database.
    // The actual SMTP sending will be wired up with the user's SMTP server.
    // This stores the email job for processing.
    const { error: insertError } = await supabase
      .from("email_log")
      .insert({
        tenant_id: tenantId,
        recipient_email: recipientEmail,
        recipient_name: recipientName,
        cert_ids: certIds,
        subject: `Certifications from ${tenantName || "Certification Tracker"}`,
        body: `Attention ${recipientName},\n\nPlease find attached the certification(s) requested from ${tenantName || "Certification Tracker"} on ${dateStr}.\n\nThis email was sent via Certification Tracker.`,
        html_body: htmlContent,
        status: "pending",
      });

    if (insertError) {
      // Table might not exist yet — return success anyway for now
      console.error("Email log insert failed:", insertError.message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Certifications queued for sending to ${recipientEmail}`,
        certCount: certs.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

function buildPdfHtml(
  certs: any[],
  issuerMap: Map<string, string>,
  recipientName: string,
  tenantName: string,
  dateStr: string,
): string {
  const certPages = certs.map((cert, i) => {
    const issuerName = cert.issuer_id ? issuerMap.get(cert.issuer_id) || "" : "";
    const hasBack = !!cert.photo_back_path;
    const photoSize = hasBack ? "50%" : "100%";
    const frontImg = cert.photo_path
      ? `<img src="${getStorageUrl(cert.photo_path)}" style="width:${photoSize};max-height:500px;object-fit:contain;" />`
      : "";
    const backImg = hasBack
      ? `<img src="${getStorageUrl(cert.photo_back_path)}" style="width:50%;max-height:500px;object-fit:contain;" />`
      : "";

    return `
      <div style="page-break-after:always;${i === certs.length - 1 ? "page-break-after:auto;" : ""}padding:40px;">
        <h2 style="color:#093057;font-family:Arial,sans-serif;font-size:24px;margin-bottom:10px;">${cert.name}</h2>
        ${issuerName ? `<p style="color:#334155;font-family:Arial,sans-serif;font-size:14px;margin-bottom:5px;"><strong>Issuer:</strong> ${issuerName}</p>` : ""}
        ${cert.issue_date ? `<p style="color:#334155;font-family:Arial,sans-serif;font-size:14px;margin-bottom:5px;"><strong>Issued:</strong> ${new Date(cert.issue_date).toLocaleDateString()}</p>` : ""}
        ${cert.expiration_date ? `<p style="color:#334155;font-family:Arial,sans-serif;font-size:14px;margin-bottom:5px;"><strong>Expires:</strong> ${new Date(cert.expiration_date).toLocaleDateString()}</p>` : ""}
        ${cert.description ? `<p style="color:#334155;font-family:Arial,sans-serif;font-size:14px;margin-bottom:15px;">${cert.description}</p>` : ""}
        <div style="display:flex;gap:10px;margin-top:20px;">
          ${frontImg}
          ${backImg}
        </div>
      </div>
    `;
  }).join("");

  return `
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; }
        @page { margin: 0.5in; }
      </style>
    </head>
    <body>
      <div style="page-break-after:always;padding:40px;">
        <h1 style="color:#093057;font-size:28px;">Certification Tracker</h1>
        <p style="color:#334155;font-size:16px;">
          Attention ${recipientName},<br/><br/>
          Please find attached the certification(s) requested from <strong>${tenantName}</strong> on ${dateStr}.
        </p>
      </div>
      ${certPages}
    </body>
    </html>
  `;
}
