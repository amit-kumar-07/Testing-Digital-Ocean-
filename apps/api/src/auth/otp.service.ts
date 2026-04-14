import { Injectable } from '@nestjs/common';

@Injectable()
export class OtpService {
  /** Generate a random 4-digit OTP */
  generate(length = 4): string {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
      otp += digits[Math.floor(Math.random() * digits.length)];
    }
    return otp;
  }

  /** Dev-mode stub code (always accepted) */
  readonly DEV_CODE = '1234';
}
