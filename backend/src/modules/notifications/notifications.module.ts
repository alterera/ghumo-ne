import { Global, Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { WhatsAppClient } from './whatsapp.client.js';

@Global()
@Module({
  providers: [WhatsAppClient, NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
