import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WhatsAppClient } from './whatsapp.client.js';

export interface BookingNotice {
  phone: string;
  name: string;
  reference: string;
  tripTitle: string;
  startDate: string;
  travellers: number;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly whatsapp: WhatsAppClient,
    private readonly config: ConfigService,
  ) {}

  /**
   * Sends a login code with the WhatsApp "authentication" template.
   * Meta authentication templates take the code in the body and in the copy-code button.
   * With WhatsApp disabled (local development) the code is written to the log instead.
   */
  async sendLoginOtp(
    phone: string,
    code: string,
    challengeId: string,
  ): Promise<void> {
    if (!this.whatsapp.enabled) {
      if (this.config.get('NODE_ENV') === 'production') {
        throw new Error('WHATSAPP_ENABLED must be true in production');
      }
      this.logger.warn(`[dev] OTP for ${phone}: ${code}`);
      return;
    }
    await this.whatsapp.sendTemplate({
      to: phone,
      templateName: this.config.getOrThrow<string>(
        'WHATSAPP_OTP_TEMPLATE_NAME',
      ),
      idempotencyKey: `otp-${challengeId}`,
      components: [
        { type: 'body', parameters: [{ type: 'text', text: code }] },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: code }],
        },
      ],
    });
  }

  /** Next phase: sent after a customer submits a booking. No-op until a template is configured. */
  async bookingReceived(notice: BookingNotice): Promise<void> {
    await this.sendBookingTemplate(
      'WHATSAPP_BOOKING_RECEIVED_TEMPLATE',
      notice,
      'received',
    );
  }

  /** Next phase: sent when the team confirms a booking. No-op until a template is configured. */
  async bookingConfirmed(notice: BookingNotice): Promise<void> {
    await this.sendBookingTemplate(
      'WHATSAPP_BOOKING_CONFIRMED_TEMPLATE',
      notice,
      'confirmed',
    );
  }

  private async sendBookingTemplate(
    templateKey: string,
    n: BookingNotice,
    event: string,
  ): Promise<void> {
    const template = this.config.get<string>(templateKey);
    if (!this.whatsapp.enabled || !template) return;
    try {
      await this.whatsapp.sendTemplate({
        to: n.phone,
        templateName: template,
        idempotencyKey: `booking-${event}-${n.reference}`,
        components: [
          {
            type: 'body',
            parameters: [
              n.name,
              n.reference,
              n.tripTitle,
              n.startDate,
              String(n.travellers),
            ].map((text) => ({ type: 'text' as const, text })),
          },
        ],
      });
    } catch (err) {
      // A failed notification must never fail the booking itself.
      this.logger.error(
        { err, reference: n.reference, event },
        'Booking notification failed',
      );
    }
  }
}
