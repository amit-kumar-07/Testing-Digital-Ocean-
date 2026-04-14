import {
  Controller,
  Post,
  Delete,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  sendOtpSchema,
  verifyOtpSchema,
  refreshTokenSchema,
} from '@quick-cuts/shared';
import { ZodPipe } from '../common/pipes/zod.pipe';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('otp/send')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send OTP to phone number' })
  async sendOtp(
    @Body(new ZodPipe(sendOtpSchema)) body: { phone: string; role: string },
  ) {
    return this.auth.sendOtp(body.phone, body.role as any);
  }

  @Post('otp/verify')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP and get tokens' })
  async verifyOtp(
    @Body(new ZodPipe(verifyOtpSchema))
    body: { phone: string; code: string; role: string },
  ) {
    return this.auth.verifyOtp(body.phone, body.code, body.role as any);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(
    @Body(new ZodPipe(refreshTokenSchema)) body: { refreshToken: string },
  ) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  async logout(@Body('refreshToken') refreshToken: string) {
    await this.auth.logout(refreshToken);
  }

  @Delete('delete-account')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Permanently delete user account and all data' })
  async deleteAccount(@CurrentUser('id') userId: string) {
    await this.auth.deleteAccount(userId);
    return { success: true, message: 'Account permanently deleted' };
  }
}