// ════════════════════════════════════════════════════════════
//  MSG91 Service — SMS OTP delivery via MSG91 Flow API
//  Uses /flow/ endpoint which works with standard templates.
// ════════════════════════════════════════════════════════════

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class Msg91Service {
  private readonly logger = new Logger(Msg91Service.name);

  private readonly authkey: string;
  private readonly templateId: string;

  constructor(
    private config: ConfigService,
    private http: HttpService,
  ) {
    this.authkey = this.config.get<string>('MSG91_AUTHKEY', '');
    this.templateId = this.config.get<string>('MSG91_SMS_TEMPLATE_ID', '');
  }

  /**
   * Send an SMS OTP via MSG91's Flow API.
   * @param phone — phone number, e.g. "+917322072676" or "917322072676"
   * @param otp   — the OTP code to deliver
   */
  async sendSmsOtp(phone: string, otp: string): Promise<boolean> {
    if (!this.authkey || !this.templateId) {
      this.logger.warn('[MSG91] Missing authkey or templateId — skipping SMS, logging OTP.');
      this.logger.warn(`[DEV] OTP for ${phone}: ${otp}`);
      return false;
    }

    // Ensure phone starts with country code (default to 91 India if bare 10 digits)
    const mobile = phone.replace(/\D/g, '');
    const fullMobile = mobile.length === 10 ? `91${mobile}` : mobile;

    // ── Attempt 1: Flow API (works with standard approved templates) ──
    const flowUrl = 'https://control.msg91.com/api/v5/flow/';
    try {
      const { data } = await firstValueFrom(
        this.http.post(
          flowUrl,
          {
            template_id: this.templateId,
            short_url: '0',
            recipients: [
              {
                mobiles: fullMobile,
                OTP: otp,
              },
            ],
          },
          {
            headers: {
              authkey: this.authkey,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      this.logger.log(`[MSG91] OTP sent to ${fullMobile} via Flow API — response: ${JSON.stringify(data)}`);
      return true;
    } catch (flowErr: any) {
      this.logger.warn(
        `[MSG91] Flow API failed for ${fullMobile}: ${flowErr?.response?.data ? JSON.stringify(flowErr.response.data) : flowErr.message}`,
      );
    }

    // ── Attempt 2: OTP API fallback ──
    const otpUrl = 'https://control.msg91.com/api/v5/otp';
    try {
      const { data } = await firstValueFrom(
        this.http.post(
          otpUrl,
          {
            template_id: this.templateId,
            mobile: fullMobile,
            otp: otp,
          },
          {
            headers: {
              authkey: this.authkey,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      this.logger.log(`[MSG91] OTP sent to ${fullMobile} via OTP API — response: ${JSON.stringify(data)}`);
      return true;
    } catch (otpErr: any) {
      this.logger.error(
        `[MSG91] OTP API also failed for ${fullMobile}: ${otpErr?.response?.data ? JSON.stringify(otpErr.response.data) : otpErr.message}`,
      );
    }

    // Fallback: log OTP so dev/staging isn't completely blocked
    this.logger.warn(`[MSG91-FALLBACK] OTP for ${phone}: ${otp}`);
    return false;
  }
}
