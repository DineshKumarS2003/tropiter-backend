import { MailTemplateId } from '../mail.types';

type RenderedTemplate = {
  html: string;
  text: string;
};

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function renderEmailVerifyOtp(context: Record<string, unknown>): RenderedTemplate {
  const fullName = asString(context.fullName, 'there');
  const otp = asString(context.otp);
  const expiresInMinutes = asNumber(context.expiresInMinutes, 10);
  const appName = asString(context.appName, 'Tropiter');

  const text = [
    `Hi ${fullName},`,
    '',
    `Your ${appName} verification code is: ${otp}`,
    '',
    `This code expires in ${expiresInMinutes} minutes.`,
    '',
    'If you did not create an account, ignore this email.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; color: #1a1a1a; line-height: 1.5;">
    <h2 style="margin-bottom: 8px;">Verify your email</h2>
    <p>Hi ${fullName}, your ${appName} verification code is:</p>
    <p style="font-size: 32px; letter-spacing: 6px; font-family: Consolas, monospace; font-weight: bold; margin: 24px 0;">${otp}</p>
    <p>This code expires in ${expiresInMinutes} minutes.</p>
    <p>If you did not create an account, ignore this email.</p>
  </body>
</html>`;

  return { html, text };
}

function renderPasswordResetOtp(
  context: Record<string, unknown>,
): RenderedTemplate {
  const fullName = asString(context.fullName, 'there');
  const otp = asString(context.otp);
  const expiresInMinutes = asNumber(context.expiresInMinutes, 10);
  const appName = asString(context.appName, 'Tropiter');

  const text = [
    `Hi ${fullName},`,
    '',
    `Your ${appName} password reset code is: ${otp}`,
    '',
    `This code expires in ${expiresInMinutes} minutes.`,
    '',
    'Changing your password will sign out other sessions.',
    'If you did not request a password reset, ignore this email.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; color: #1a1a1a; line-height: 1.5;">
    <h2 style="margin-bottom: 8px;">Reset your password</h2>
    <p>Hi ${fullName}, your ${appName} password reset code is:</p>
    <p style="font-size: 32px; letter-spacing: 6px; font-family: Consolas, monospace; font-weight: bold; margin: 24px 0;">${otp}</p>
    <p>This code expires in ${expiresInMinutes} minutes.</p>
    <p>Changing your password will sign out other sessions.</p>
    <p>If you did not request a password reset, ignore this email.</p>
  </body>
</html>`;

  return { html, text };
}

function renderWelcome(context: Record<string, unknown>): RenderedTemplate {
  const fullName = asString(context.fullName, 'there');
  const appName = asString(context.appName, 'Tropiter');

  const text = [
    `Hi ${fullName},`,
    '',
    `Welcome to ${appName}! Your email is verified and your account is ready.`,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; color: #1a1a1a; line-height: 1.5;">
    <h2 style="margin-bottom: 8px;">Welcome to ${appName}</h2>
    <p>Hi ${fullName}, your email is verified and your account is ready.</p>
  </body>
</html>`;

  return { html, text };
}

export function renderMailTemplate(
  template: MailTemplateId,
  context: Record<string, unknown>,
): RenderedTemplate {
  switch (template) {
    case MailTemplateId.EMAIL_VERIFY_OTP:
      return renderEmailVerifyOtp(context);
    case MailTemplateId.PASSWORD_RESET_OTP:
      return renderPasswordResetOtp(context);
    case MailTemplateId.WELCOME:
      return renderWelcome(context);
    default:
      throw new Error(`Unsupported mail template: ${template}`);
  }
}
