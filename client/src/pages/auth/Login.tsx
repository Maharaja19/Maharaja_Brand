import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Phone, Mail, Lock, Unlock, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Image } from '../../components/ui/Image';
import { useAuthStore } from '../../store/authStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import { cn } from '../../lib/utils';
import type { Language } from '@maharaja-brands/shared';

const SHOP_INFO = {
  name: { ta: 'மகாராஜா பிராண்ட்', en: 'Maharaja Brands' },
  tagline: { ta: 'தரமான மளிகை & பலசரக்கு', en: 'Quality Spices & Groceries' },
  phone: '9486611573',
};

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguageStore();
  const { sendOTP, verifyOTP, isLoading } = useAuthStore();
  const lang = language as Language;

  const from = (location.state as any)?.from || '/';

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('9486611573');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  const t = {
    ta: {
      title: 'உள்நுழை',
      subtitle: 'உங்கள் மொபைல் எண்ணை உள்ளிடவும்',
      enterOtp: 'OTP ஐ உள்ளிடவும்',
      sendOtp: 'OTP அனுப்பு',
      verifyOtp: 'சரிபார்க்கு',
      back: 'பின்',
      phoneRequired: 'தொலைபேசி எண் தேவை',
      invalidPhone: 'தவறான தொலைபேசி எண்',
      otpRequired: 'OTP தேவை',
      invalidOtp: 'தவறான OTP',
      otpSent: 'OTP அனுப்பப்பட்டது',
      resendOtp: 'OTP மீண்டும் அனுப்பு',
      demoNotice: 'டெமோ: எந்த 6 இலக்க OTP-ஐയും ஏற்கப்படுகிறது',
    },
    en: {
      title: 'Login',
      subtitle: 'Enter your mobile number',
      enterOtp: 'Enter OTP',
      sendOtp: 'Send OTP',
      verifyOtp: 'Verify',
      back: 'Back',
      phoneRequired: 'Phone number is required',
      invalidPhone: 'Invalid phone number',
      otpRequired: 'OTP is required',
      invalidOtp: 'Invalid OTP',
      otpSent: 'OTP sent',
      resendOtp: 'Resend OTP',
      demoNotice: 'Demo: Any 6-digit OTP accepted',
    },
  }[language as 'ta' | 'en'];

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!phone.trim()) {
      setError(t.phoneRequired);
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''))) {
      setError(t.invalidPhone);
      return;
    }

    try {
      await sendOTP(phone);
      setOtpSent(true);
      setStep('otp');
    } catch (error) {
      setError(error instanceof Error ? error.message : t.invalidPhone);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!otp.trim() || otp.length !== 6) {
      setError(t.otpRequired);
      return;
    }

    try {
      await verifyOTP(phone, otp);
      navigate(from, { replace: true });
    } catch (error) {
      setError(error instanceof Error ? error.message : t.invalidOtp);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    try {
      await sendOTP(phone);
      setOtpSent(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to resend OTP');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Image
            src="/shop-logo.png"
            alt="Maharaja Brands"
            width={80}
            height={80}
            className="mx-auto mb-4 rounded-xl border-2 border-gold-500 p-2 bg-white"
          />
          <h1 className="text-2xl font-extrabold text-primary">{SHOP_INFO.name[language as 'ta' | 'en']}</h1>
          <p className="text-gold-600 font-semibold mt-1">{SHOP_INFO.tagline[language as 'ta' | 'en']}</p>
        </div>

        {/* Login Card */}
        <div className="card p-6 lg:p-8 space-y-6">
          <div className="text-center mb-4">
            <h2 className="heading-3 text-primary">{t.title}</h2>
            <p className="text-text-muted mt-1">{step === 'phone' ? t.subtitle : t.enterOtp}</p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <Input
                label={language === 'ta' ? 'மொபைல் எண்' : 'Mobile Number'}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={language === 'ta' ? '9486611573' : '9486611573'}
                required
                autoComplete="tel"
              />
              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    {language === 'ta' ? 'அனுப்புகிறது...' : 'Sending...'}
                  </>
                ) : (
                  t.sendOtp
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="text-center mb-4">
                <p className="text-sm text-text-muted mb-2">{t.demoNotice}</p>
                <p className="text-sm text-text-muted">
                  {language === 'ta'
                    ? `OTP அனுப்பப்பட்டது: ${phone.slice(0, 5)}****${phone.slice(-2)}`
                    : `OTP sent to ${phone.slice(0, 5)}****${phone.slice(-2)}`}
                </p>
              </div>
              <Input
                label={t.enterOtp}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder={language === 'ta' ? '0 0 0 0 0 0' : '0 0 0 0 0 0'}
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                style={{ letterSpacing: '0.5em', textAlign: 'center', fontSize: '1.5rem' } as React.CSSProperties}
              />
              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    {language === 'ta' ? 'சரிபார்க்கிறது...' : 'Verifying...'}
                  </>
                ) : (
                  t.verifyOtp
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleResendOtp}
                disabled={isLoading}
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                {t.resendOtp}
              </Button>
            </form>
          )}

          <div className="pt-4 text-center">
            <button
              onClick={() => { setStep('phone'); setOtp(''); setError(null); }}
              className="text-text-muted hover:text-primary text-sm font-medium"
            >
              {t.back}
            </button>
          </div>
        </div>

        {/* Contact Info */}
        <div className="mt-8 text-center space-y-2 text-sm text-text-muted">
          <p className="font-medium">{SHOP_INFO.name[language as 'ta' | 'en']}</p>
          <p className="flex items-center justify-center gap-1">
            <Phone className="w-4 h-4" />
            <span>{SHOP_INFO.phone}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { AlertCircle, Loader2, RotateCcw, Truck } from 'lucide-react';
import { Store } from 'lucide-react';