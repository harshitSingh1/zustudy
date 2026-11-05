import { z } from 'zod';

const emailField = z
  .string()
  .min(1, 'auth.validation.emailRequired')
  .email('auth.validation.emailInvalid')
  .transform((value) => value.trim().toLowerCase());

const passwordField = z.string().min(8, 'auth.validation.passwordMinLength');

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .min(1, 'auth.validation.nameRequired')
      .transform((value) => value.trim())
      .refine((value) => value.length >= 2, 'auth.validation.nameMinLength'),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string().min(1, 'auth.validation.confirmPasswordRequired'),
    termsAccepted: z.boolean().refine((v) => v === true, 'auth.validation.termsRequired'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'auth.validation.passwordsDoNotMatch',
  });

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'auth.validation.passwordRequired'),
  rememberMe: z.boolean(),
});

export const otpEmailSchema = z.object({
  email: emailField,
});

export const otpVerifySchema = z.object({
  code: z
    .string()
    .min(1, 'auth.validation.otpRequired')
    .regex(/^\d{6}$/, 'auth.validation.otpInvalid'),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string().min(1, 'auth.validation.confirmPasswordRequired'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'auth.validation.passwordsDoNotMatch',
  });

export type SignupSchema = z.infer<typeof signupSchema>;
export type LoginSchema = z.infer<typeof loginSchema>;
export type OtpEmailSchema = z.infer<typeof otpEmailSchema>;
export type OtpVerifySchema = z.infer<typeof otpVerifySchema>;
export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;
