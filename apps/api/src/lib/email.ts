import type { Bindings } from '../env';

export function passwordResetConfigured(env: Bindings): boolean {
  return env.RETURN_RESET_TOKEN === '1' || Boolean(env.RESEND_API_KEY);
}

export async function sendPasswordResetEmail(env: Bindings, to: string, resetUrl: string): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  const from = env.EMAIL_FROM || 'ProgressStack <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Reset your ProgressStack password',
      text: `Reset your ProgressStack password using this link (expires in 1 hour):\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    }),
  });
  return res.ok;
}
