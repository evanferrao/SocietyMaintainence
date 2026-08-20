export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

const MAILEROO_API_URL = 'https://smtp.maileroo.com/api/v2/emails';

export async function sendEmail({ to, subject, html, text }: EmailPayload): Promise<boolean> {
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

    const res = await fetch(MAILEROO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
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
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      console.warn(`[Maileroo Send Failed] Status ${res.status}:`, data);
      return false;
    }

    console.log(`[Maileroo Sent] To: ${to} | Subject: ${subject} | Ref: ${data?.data?.reference_id}`);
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
  const apiKey = process.env.MAILEROO_API_KEY;
  const fromEmail = process.env.MAILEROO_FROM_EMAIL || 'noreply@cbd323e7128a5e5e.maileroo.org';
  const fromName = process.env.MAILEROO_FROM_NAME || 'Society Maintenance Tracker';
  const subject = `⚠️ Important Notice: ${noticeTitle}`;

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
    console.log(`Recipients: ${residentEmails.join(', ')}`);
    console.log(`Subject:    ${subject}`);
    console.log(`Content:    ${noticeContent}`);
    console.log('=================================================================\n');
    return true;
  }

  try {
    const res = await fetch(MAILEROO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: {
          address: fromEmail,
          display_name: fromName,
        },
        to: residentEmails.map((email) => ({ address: email })),
        subject,
        html,
        plain: text,
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      console.warn('[Maileroo Broadcast Failed]', data);
      return false;
    }

    console.log(`[Maileroo Broadcast Sent] To ${residentEmails.length} residents | Ref: ${data?.data?.reference_id}`);
    return true;
  } catch (error) {
    console.error('[Maileroo Broadcast Error]', error);
    return false;
  }
}
