export enum MailTemplateId {
  EMAIL_VERIFY_OTP = 'email_verify_otp',
  PASSWORD_RESET_OTP = 'password_reset_otp',
  WELCOME = 'welcome',
}

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  template: MailTemplateId;
  context: Record<string, unknown>;
  replyTo?: string;
  tags?: { name: string; value: string }[];
};

export type SendEmailResult = {
  providerMessageId: string;
};
