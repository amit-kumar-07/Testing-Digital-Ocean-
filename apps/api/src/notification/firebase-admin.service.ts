// ════════════════════════════════════════════════════════════
//  Firebase Admin Service — singleton wrapper around firebase-admin SDK
//  Initialises from FIREBASE_SERVICE_ACCOUNT env var (base64-encoded JSON)
// ════════════════════════════════════════════════════════════

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as admin from 'firebase-admin';

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseAdminService.name);
  private app: admin.app.App | null = null;

  onModuleInit() {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) {
      this.logger.warn(
        'FIREBASE_SERVICE_ACCOUNT env not set — push notifications disabled',
      );
      return;
    }

    try {
      // Accept base64-encoded JSON or plain JSON
      let json: string;
      try {
        json = Buffer.from(raw, 'base64').toString('utf-8');
        JSON.parse(json); // validate
      } catch {
        json = raw; // already plain JSON
      }

      const serviceAccount = JSON.parse(json);
      this.app = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      this.logger.log('Firebase Admin SDK initialised ✓');
    } catch (e) {
      this.logger.error('Failed to initialise Firebase Admin SDK', e);
    }
  }

  get isReady(): boolean {
    return !!this.app;
  }

  /** Send a push notification to a single device token */
  async sendToDevice(
    fcmToken: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ): Promise<boolean> {
    if (!this.app) return false;

    try {
      const message: admin.messaging.Message = {
        token: fcmToken,
        notification: { title, body },
        data: data ?? {},
        android: {
          priority: 'high',
          notification: {
            channelId: 'quickcuts_default',
            sound: 'default',
          },
        },
      };

      const messageId = await this.app.messaging().send(message);
      this.logger.log(`[FCM] Sent to ${fcmToken.slice(0, 12)}…: ${messageId}`);
      return true;
    } catch (e: any) {
      // Handle invalid / expired tokens
      if (
        e?.code === 'messaging/registration-token-not-registered' ||
        e?.code === 'messaging/invalid-registration-token'
      ) {
        this.logger.warn(`[FCM] Token invalid/expired: ${fcmToken.slice(0, 12)}…`);
        // Could optionally clear the token from DB here
      } else {
        this.logger.error(`[FCM] Failed to send: ${e?.message ?? e}`);
      }
      return false;
    }
  }
}
