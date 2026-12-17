import nodemailer from 'nodemailer';

export interface EmailDeliveryResult {
  sent: boolean;
  configured: boolean;
  message: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT || '587');
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim(),
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER?.trim(),
      pass: process.env.SMTP_PASS?.trim(),
    },
  });
}

export async function sendTwoFactorCodeEmail(
  toEmail: string,
  code: string,
  userName: string
): Promise<EmailDeliveryResult> {
  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[Triveni 2FA Dev Notice] 6-digit verification code for ${toEmail}: ${code}`);
    }
    return {
      sent: false,
      configured: false,
      message: 'SMTP email settings are not configured yet. Configure SMTP_* variables in Secrets to deliver verification codes by email.',
    };
  }

  try {
    const transporter = createTransporter();
    const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || 'no-reply@trivenigroups.in';

    await transporter.sendMail({
      from: `"Triveni Admin Security" <${from}>`,
      to: toEmail,
      subject: 'Your Triveni Admin 6-Digit Verification Code',
      text: `Hello ${userName},\n\nYour 6-digit verification code for the Triveni Groups Admin Console is: ${code}\n\nThis code expires in 10 minutes. If you did not attempt to sign in, please reset your password immediately.`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #0a2463; margin-top: 0;">Triveni Admin Verification</h2>
          <p style="color: #334155;">Hello ${userName},</p>
          <p style="color: #334155;">Enter the following 6-digit code to complete your sign-in:</p>
          <div style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0a2463; background: #f8fafc; border: 1px solid #d4af37; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
            ${code}
          </div>
          <p style="color: #64748b; font-size: 12px;">This code expires in 10 minutes.</p>
        </div>
      `,
    });

    return {
      sent: true,
      configured: true,
      message: `A 6-digit verification code has been sent to ${toEmail}.`,
    };
  } catch (err) {
    console.error('Failed to send 2FA email:', err);
    return {
      sent: false,
      configured: true,
      message: 'Failed to deliver verification email via SMTP. Check your SMTP credentials.',
    };
  }
}

export async function sendSmtpTestEmail(toEmail: string): Promise<EmailDeliveryResult> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      configured: false,
      message: 'SMTP_HOST, SMTP_USER, and SMTP_PASS must be set in environment secrets first.',
    };
  }
  try {
    const transporter = createTransporter();
    await transporter.verify();
    const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || 'no-reply@trivenigroups.in';
    await transporter.sendMail({
      from: `"Triveni Admin Security" <${from}>`,
      to: toEmail,
      subject: 'Triveni Admin SMTP Test Successful',
      text: 'Your SMTP configuration for Triveni Groups Admin 2FA email verification is working properly.',
    });
    return {
      sent: true,
      configured: true,
      message: `Test email delivered successfully to ${toEmail}.`,
    };
  } catch (err: any) {
    return {
      sent: false,
      configured: true,
      message: err?.message || 'SMTP verification failed.',
    };
  }
}
