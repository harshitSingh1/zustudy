export type AuthStatus =
  | 'unauthenticated'
  | 'authenticated'
  | 'demo'
  | 'initializing'
  | 'email_verification_required'
  | 'session_expired';

export type LoginMode = 'password';

export type OtpVerificationFlowType = 'signup' | 'recovery';

export type PasswordStrength =
  | 'too-short'
  | 'weak'
  | 'fair'
  | 'good'
  | 'strong';

export interface SignupFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
}

export interface LoginPasswordValues {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface OtpVerifyValues {
  code: string;
}

export interface ForgotPasswordValues {
  email: string;
}

export interface ResetPasswordValues {
  newPassword: string;
  confirmPassword: string;
}
