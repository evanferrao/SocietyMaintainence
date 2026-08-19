export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: EmailPayload): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Society Tracker <onboarding@resend.dev>';

  // Fallback to console logging if API key is not configured or in dev
  if (!apiKey) {
    console.log('\n================ [EMAIL NOTIFICATION (DEV LOG)] ================');
    console.log(`To:      ${to}`);
    console.log(`From:    ${from}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:    ${text || html.replace(/<[^>]*>?/gm, '')}`);
    console.log('================================================================\n');
    return true;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.warn(`[Resend Email Failed] Status ${res.status}: ${err}`);
      return false;
    }

    console.log(`[Email Sent Successfully] To: ${to} | Subject: ${subject}`);
    return true;
  } catch (error) {
    console.error('[Email Sending Error]', error);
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

  for (const email of residentEmails) {
    await sendEmail({ to: email, subject, html, text });
  }
}
