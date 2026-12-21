import { AppError } from '../middleware/errorHandler';

export interface SmsSendResult {
  sent: boolean;
  provider: string;
  messageId?: string;
}

export interface SmsProvider {
  readonly name: string;
  isConfigured(): boolean;
  sendOtp(phone: string, otp: string): Promise<SmsSendResult>;
}

/**
 * Default unconfigured provider.
 * Refuses to fake SMS delivery when no real SMS/DLT provider is configured.
 */
class UnconfiguredSmsProvider implements SmsProvider {
  readonly name = 'unconfigured';

  isConfigured(): boolean {
    return false;
  }

  async sendOtp(_phone: string, _otp: string): Promise<SmsSendResult> {
    throw new AppError(
      503,
      'SMS_NOT_CONFIGURED',
      'SMS OTP provider is not configured. Configure SMS_PROVIDER credentials before sending OTPs.'
    );
  }
}

let activeProvider: SmsProvider = new UnconfiguredSmsProvider();

export function getSmsProvider(): SmsProvider {
  return activeProvider;
}

export function setSmsProvider(provider: SmsProvider): void {
  activeProvider = provider;
}

export function resetSmsProvider(): void {
  activeProvider = new UnconfiguredSmsProvider();
}
