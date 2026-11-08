import { z } from 'zod';

const emailField = z
  .string()
  .min(1, 'auth.validation.emailRequired')
  .email('auth.validation.emailInvalid');

const passwordField = z
  .string()
  .min(1, 'auth.validation.passwordRequired')
  .min(8, 'auth.validation.passwordMinLength');

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .min(1, 'auth.validation.nameRequired')
      .min(2, 'auth.validation.nameMinLength'),
    email: emailField,
    password: passwordField,
    confirmPassword: z
      .string()
      .min(1, 'auth.validation.confirmPasswordRequired'),
    termsAccepted: z
      .boolean({ message: 'auth.validation.termsRequired' })
      .refine((val) => val === true, 'auth.validation.termsRequired'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'auth.validation.passwordsDoNotMatch',
    path: ['confirmPassword'],
  });

export type SignupSchema = z.infer<typeof signupSchema>;

export const loginPasswordSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'auth.validation.passwordRequired'),
  rememberMe: z.boolean().optional(),
});

export type LoginPasswordSchema = z.infer<typeof loginPasswordSchema>;

export const otpVerifySchema = z.object({
  code: z
    .string()
    .min(1, 'auth.validation.otpRequired')
    .length(6, 'auth.validation.otpInvalid')
    .regex(/^\d{6}$/, 'auth.validation.otpInvalid'),
});

export type OtpVerifySchema = z.infer<typeof otpVerifySchema>;

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: passwordField,
    confirmPassword: z
      .string()
      .min(1, 'auth.validation.confirmPasswordRequired'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'auth.validation.passwordsDoNotMatch',
    path: ['confirmPassword'],
  });

export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;
