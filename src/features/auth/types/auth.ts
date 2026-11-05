export type LoginMode = 'password' | 'otp';

export interface SignupFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
}

export interface LoginFormValues {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface OtpFormValues {
  email: string;
  code: string;
}

export interface ForgotPasswordFormValues {
  email: string;
}

export interface ResetPasswordFormValues {
  password: string;
  confirmPassword: string;
}

export type PasswordStrength = 'too-short' | 'weak' | 'fair' | 'good' | 'strong';
