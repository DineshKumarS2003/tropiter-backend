import { Injectable, Logger } from '@nestjs/common';
import { renderMailTemplate } from './templates/email-templates';
import { ResendProvider } from './providers/resend.provider';
import { SendEmailInput, SendEmailResult } from './mail.types';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly resendProvider: ResendProvider) {}

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    const recipients = Array.isArray(input.to) ? input.to : [input.to];
    const rendered = renderMailTemplate(input.template, input.context);

    try {
      const result = await this.resendProvider.send({
        to: recipients,
        subject: input.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: input.replyTo,
        tags: input.tags,
      });

      this.logger.log(
        `Mail delivered template=${input.template} to=${recipients.join(',')} id=${result.providerMessageId}`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        `Mail delivery failed template=${input.template} to=${recipients.join(',')}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
