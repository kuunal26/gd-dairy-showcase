'use client';

import { appCheckHeader } from './appCheck';

/**
 * GD Dairy & GD Gramshakti FPC — Production OTP Gateway Service
 * Strictly dispatches and verifies OTPs via hardened Vercel serverless proxy.
 * Zero client-side API keys and zero static/test OTP bypasses.
 */

const PROXY_BASE = 'https://YOUR-SERVER.vercel.app/api';

export interface SendOtpResponse {
  success: boolean;
  message: string;
  requestId?: string;
}

export interface VerifyOtpResponse {
  verified: boolean;
  message: string;
  verificationToken?: string;
  firebaseCustomToken?: string;
  uid?: string;
}

export function normalizeIndianPhone10(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  const clean = digits.length > 10 && digits.startsWith('91') ? digits.slice(-10) : digits;
  return clean;
}

/**
 * Dispatch a 6-digit SMS OTP via server-side Fast2SMS proxy.
 */
export async function sendFast2SmsOtp(phone: string): Promise<SendOtpResponse> {
  const cleanPhone = normalizeIndianPhone10(phone);

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return {
      success: false,
      message: 'Please enter a valid 10-digit Indian mobile number.',
    };
  }

  try {
    const res = await fetch(`${PROXY_BASE}/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await appCheckHeader()) },
      body: JSON.stringify({ phone: cleanPhone }),
    });
    const data = await res.json();

    if (res.ok && data.success) {
      return {
        success: true,
        message: `OTP sent to +91 ${cleanPhone} via SMS.`,
        requestId: data.requestId || undefined,
      };
    }

    return {
      success: false,
      message: data.error || 'Failed to send OTP SMS. Please try again.',
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Unable to reach OTP service.',
    };
  }
}

/**
 * Verify a 6-digit SMS OTP via server-side Fast2SMS proxy (fail-closed).
 */
export async function verifyFast2SmsOtp(
  phone: string,
  otpCode: string
): Promise<VerifyOtpResponse> {
  const cleanPhone = normalizeIndianPhone10(phone);
  const cleanCode = String(otpCode || '').replace(/\D/g, '').trim();

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return {
      verified: false,
      message: 'Invalid 10-digit mobile number.',
    };
  }

  if (cleanCode.length < 4 || cleanCode.length > 6) {
    return {
      verified: false,
      message: 'Please enter the 6-digit OTP sent to your mobile.',
    };
  }

  try {
    const res = await fetch(`${PROXY_BASE}/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await appCheckHeader()) },
      body: JSON.stringify({ phone: cleanPhone, code: cleanCode }),
    });
    const data = await res.json();

    if (res.ok && data.verified) {
      return {
        verified: true,
        message: data.message || 'Mobile verified successfully!',
        verificationToken: data.verificationToken,
        firebaseCustomToken: data.firebaseCustomToken,
        uid: data.uid,
      };
    }

    return {
      verified: false,
      message: data.error || 'Incorrect or expired OTP. Please request a fresh code.',
    };
  } catch (err: any) {
    return {
      verified: false,
      message: err?.message || 'Verification service unavailable.',
    };
  }
}
