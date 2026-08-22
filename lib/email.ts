import https from 'node:https';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

interface MailerooApiResponse {
  success?: boolean;
  message?: string;
  data?: {
    reference_id?: string;
    reference_ids?: string[];
  };
}

/**
 * Checks whether an email address belongs to a test domain (example.com or any subdomains).
 * Returns true if the email is from example.com or invalid.
 */
export function isExampleDomain(email: string | null | undefined): boolean {
  if (!email || typeof email !== 'string') return true;
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex === -1) return true;
  const domain = trimmed.slice(atIndex + 1);
  return domain === 'example.com' || domain.endsWith('.example.com');
}

/**
 * Reliable HTTPS POST request to Maileroo API enforcing IPv4 to prevent IPv6 network routing timeouts.
 */
async function postMaileroo(
  endpoint: string,
  payload: unknown,
  apiKey: string
): Promise<{ ok: boolean; data?: MailerooApiResponse; error?: string }> {
  return new Promise((resolve) => {
    try {
      const dataString = JSON.stringify(payload);
      const url = new URL(endpoint, 'https://smtp.maileroo.com/api/v2/');

      const options: https.RequestOptions = {
        hostname: url.hostname,
        port: 443,
        path: url.pathname + url.search,
        method: 'POST',
        family: 4, // Explicitly enforce IPv4 to prevent IPv6 routing timeouts
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'Content-Length': Buffer.byteLength(dataString),
          'User-Agent': 'SocietyMaintenanceTracker/1.0',
        },
        timeout: 15000,
      };

      const req = https.request(options, (res) => {
        let responseBody = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          responseBody += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(responseBody) as MailerooApiResponse;
            const ok = Boolean(
              res.statusCode &&
                res.statusCode >= 200 &&
                res.statusCode < 300 &&
                parsed.success
            );
            resolve({ ok, data: parsed });
          } catch {
            resolve({ ok: false, error: `Invalid JSON response: ${responseBody}` });
          }
        });
      });

      req.on('timeout', () => {
        req.destroy(new Error('Maileroo request timed out after 15s'));
      });

      req.on('error', (err) => {
        resolve({ ok: false, error: err.message });
      });

      req.write(dataString);
      req.end();
    } catch (err) {
      resolve({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });
}

export async function sendEmail({ to, subject, html, text }: EmailPayload): Promise<boolean> {
  // Ensure no mail is sent to test users with example.com domain
  if (isExampleDomain(to)) {
    console.log(`[Maileroo Send Skipped] Recipient "${to}" belongs to test domain (@example.com). Skipping email delivery.`);
    return true;
  }

  const apiKey = process.env.MAILEROO_API_KEY;
  const fromEmail = process.env.MAILEROO_FROM_EMAIL || 'noreply@cbd323e7128a5e5e.maileroo.org';
  const fromName = process.env.MAILEROO_FROM_NAME || 'Society Maintenance Tracker';

  // Fallback to console logging if API key is not configured
  if (!apiKey) {
    console.log('\n================ [MAILEROO EMAIL (DEV LOG)] ================');
    console.log(`To:      ${to}`);
    console.log(`From:    ${fromName} <${fromEmail}>`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:    ${text || html.replace(/<[^>]*>?/gm, '')}`);
    console.log('============================================================\n');
    return true;
  }

  try {
    const plainText = text || html.replace(/<[^>]*>?/gm, '');

    const res = await postMaileroo(
      'emails',
      {
        from: {
          address: fromEmail,
          display_name: fromName,
        },
        to: [
          {
            address: to,
          },
        ],
        subject,
        html,
        plain: plainText,
      },
      apiKey
    );

    if (!res.ok || !res.data?.success) {
      console.warn(`[Maileroo Send Failed]`, res.error || res.data);
      return false;
    }

    console.log(`[Maileroo Sent] To: ${to} | Subject: ${subject} | Ref: ${res.data?.data?.reference_id}`);
    return true;
  } catch (error) {
    console.error('[Maileroo Sending Error]', error);
    // Never crash caller
    return false;
  }
}

export async function notifyComplaintStatusChange(
  residentEmail: string,
  complaintId: string,
  newStatus: string,
  note?: string | null
) {
  const subject = `Update on Complaint #${complaintId.slice(-6)} - Status: ${newStatus}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #1e293b; margin-top: 0;">Complaint Status Update</h2>
      <p>Hello,</p>
      <p>Your society complaint <strong>#${complaintId.slice(-6)}</strong> has been updated.</p>
      <div style="background: #f8fafc; padding: 15px; border-radius: 6px; margin: 15px 0;">
        <p style="margin: 0 0 8px 0;"><strong>New Status:</strong> <span style="color: #2563eb; font-weight: bold;">${newStatus}</span></p>
        ${note ? `<p style="margin: 0;"><strong>Admin Note:</strong> ${note}</p>` : ''}
      </div>
      <p>You can check the full history and timeline by logging into the Society Portal.</p>
      <p style="color: #64748b; font-size: 12px; margin-top: 30px;">This is an automated notification from Society Maintenance Tracker.</p>
    </div>
  `;
  const text = `Your complaint #${complaintId.slice(-6)} has been updated.\nStatus: ${newStatus}\n${note ? `Note: ${note}\n` : ''}`;

  return sendEmail({ to: residentEmail, subject, html, text });
}

export async function notifyImportantNotice(
  residentEmails: string[],
  noticeTitle: string,
  noticeContent: string
) {
  // Ensure no mail is sent to any test user whose email domain is example.com
  const eligibleEmails = residentEmails.filter((email) => email && !isExampleDomain(email));

  if (eligibleEmails.length === 0) {
    console.log(`[Maileroo Broadcast Skipped] All recipient emails (${residentEmails.length}) belong to test domain (@example.com). Skipping email dispatch.`);
    return true;
  }

  const apiKey = process.env.MAILEROO_API_KEY;
  const fromEmail = process.env.MAILEROO_FROM_EMAIL || 'noreply@cbd323e7128a5e5e.maileroo.org';
  const fromName = process.env.MAILEROO_FROM_NAME || 'Society Maintenance Tracker';
  const subject = `Important Notice: ${noticeTitle}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="display: inline-block; background: #fee2e2; color: #dc2626; padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 12px; margin-bottom: 10px;">IMPORTANT SOCIETY NOTICE</div>
      <h2 style="color: #1e293b; margin-top: 0;">${noticeTitle}</h2>
      <div style="background: #f8fafc; padding: 15px; border-radius: 6px; margin: 15px 0; white-space: pre-wrap; color: #334155;">
        ${noticeContent}
      </div>
      <p style="color: #64748b; font-size: 12px; margin-top: 30px;">Please check the Society Maintenance Tracker portal for updates.</p>
    </div>
  `;
  const text = `IMPORTANT NOTICE: ${noticeTitle}\n\n${noticeContent}`;

  if (!apiKey) {
    console.log('\n================ [MAILEROO BROADCAST (DEV LOG)] ================');
    console.log(`Recipients: ${eligibleEmails.join(', ')}`);
    console.log(`Subject:    ${subject}`);
    console.log(`Content:    ${noticeContent}`);
    console.log('=================================================================\n');
    return true;
  }

  try {
    const res = await postMaileroo(
      'emails',
      {
        from: {
          address: fromEmail,
          display_name: fromName,
        },
        to: eligibleEmails.map((email) => ({ address: email })),
        subject,
        html,
        plain: text,
      },
      apiKey
    );

    if (!res.ok || !res.data?.success) {
      console.warn('[Maileroo Broadcast Failed]', res.error || res.data);
      return false;
    }

    console.log(`[Maileroo Broadcast Sent] To ${eligibleEmails.length} residents | Ref: ${res.data?.data?.reference_id}`);
    return true;
  } catch (error) {
    console.error('[Maileroo Broadcast Error]', error);
    return false;
  }
}

