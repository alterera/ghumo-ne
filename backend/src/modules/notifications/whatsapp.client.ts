import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface WhatsAppTemplateComponent {
  type: 'header' | 'body' | 'button';
  sub_type?: 'url' | 'quick_reply' | 'copy_code';
  index?: string;
  parameters: Array<{ type: 'text'; text: string }>;
}

export interface SendTemplateInput {
  to: string;
  templateName: string;
  components: WhatsAppTemplateComponent[];
  /** Prevents duplicate sends if the request is retried. */
  idempotencyKey?: string;
}

interface AltereraSendResponse {
  data?: { id?: string; status?: string; errorMessage?: string | null };
}

/**
 * Thin client for the Alterera messaging API (POST /whatsapp/messages),
 * which wraps the WhatsApp Business Cloud API.
 */
@Injectable()
export class WhatsAppClient {
  private readonly logger = new Logger(WhatsAppClient.name);

  constructor(private readonly config: ConfigService) {}

  get enabled(): boolean {
    return this.config.get<boolean>('WHATSAPP_ENABLED', false);
  }

  async sendTemplate(input: SendTemplateInput): Promise<string | undefined> {
    const baseUrl = this.config.getOrThrow<string>('WHATSAPP_API_BASE_URL');
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-api-key': this.config.getOrThrow<string>('WHATSAPP_API_KEY'),
    };
    if (input.idempotencyKey) headers['idempotency-key'] = input.idempotencyKey;

    let res: Response;
    try {
      res = await fetch(`${baseUrl}/whatsapp/messages`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          to: input.to,
          type: 'template',
          templateName: input.templateName,
          language: this.config.get<string>('WHATSAPP_TEMPLATE_LANGUAGE', 'en'),
          components: input.components,
        }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (err) {
      this.logger.error(
        { err, template: input.templateName },
        'WhatsApp API unreachable',
      );
      throw new ServiceUnavailableException(
        'Could not send WhatsApp message. Please try again.',
      );
    }

    const raw = await res.text().catch(() => '');
    let body: AltereraSendResponse = {};
    try {
      body = JSON.parse(raw) as AltereraSendResponse;
    } catch {
      // Non-JSON (e.g. an nginx error page): logged raw below.
    }
    if (!res.ok || body.data?.status === 'failed') {
      this.logger.error(
        {
          status: res.status,
          template: input.templateName,
          reason: body.data?.errorMessage,
          // Never contains our API key; truncated to keep logs readable.
          response: raw.slice(0, 1000),
        },
        'WhatsApp send failed',
      );
      throw new ServiceUnavailableException(
        'Could not send WhatsApp message. Please try again.',
      );
    }
    return body.data?.id;
  }
}
