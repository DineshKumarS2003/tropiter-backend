import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

export type ResendSendInput = {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  tags?: { name: string; value: string }[];
};

@Injectable()
export class ResendProvider {
  private readonly logger = new Logger(ResendProvider.name);
  private readonly client: Resend | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    this.client = apiKey ? new Resend(apiKey) : null;

    const fromEmail =
      this.config.get<string>('MAIL_FROM_EMAIL') ?? 'onboarding@resend.dev';
    const fromName = this.config.get<string>('MAIL_FROM_NAME') ?? 'Tropiter';
    this.from = `${fromName} <${fromEmail}>`;
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  async send(input: ResendSendInput): Promise<{ providerMessageId: string }> {
    if (!this.client) {
      throw new Error('RESEND_API_KEY is not configured');
    }

    const replyTo =
      input.replyTo ?? this.config.get<string>('MAIL_REPLY_TO') ?? undefined;

    const { data, error } = await this.client.emails.send({
      from: this.from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo,
      tags: input.tags,
    });

    if (error) {
      this.logger.error(
        `Resend send failed: ${error.message}`,
        JSON.stringify(error),
      );
      throw new Error(error.message);
    }

    const providerMessageId = data?.id ?? '';
    this.logger.log(
      `Email sent providerMessageId=${providerMessageId} to=${input.to.join(',')}`,
    );
    return { providerMessageId };
  }
}
