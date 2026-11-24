import { screen, fireEvent, waitFor, configure, getConfig } from '@testing-library/react';
import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSupabaseClientForTesting } from '@/lib/supabase/client';
import {
  clearAuthRateLimitsForTesting,
  OAUTH_INTENDED_PATH_STORAGE_KEY,
} from '@/services/auth/authService';
import {
  isUnsafeRawErrorMessage,
  maskEmailAddress,
  resolveLocalizedAuthErrorMessage,
  translateAuthError,
} from '@/services/auth/authErrorHandler';
import { signupSchema } from '@/features/auth/schemas/authSchemas';
import { getCurrentSession } from '@/features/auth/services/session';
import { useAuthStore } from '@/store/useAuthStore';
import { enMessages } from '@/i18n/locales/en/common';
import { hiMessages } from '@/i18n/locales/hi/common';
import { hinglishMessages } from '@/i18n/locales/hinglish/common';
import { renderRoute } from './renderRoute';

describe('Prompt 24.1 — Authentication Pages, Checkbox Boolean Validation, OTP Verification, Recovery & Friendly Error Handling', () => {
  // UI transitions include async form validation and lazy route loading.
  // Vitest's testTimeout does not extend Testing Library's default 1s wait.
  // Scope a bounded wait to this suite, preserving all behavioral assertions.
  const previousAsyncTimeout = getConfig().asyncUtilTimeout;
  beforeAll(() => configure({ asyncUtilTimeout: 10000 }));
  afterAll(() => configure({ asyncUtilTimeout: previousAsyncTimeout }));

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearAuthRateLimitsForTesting();
    setSupabaseClientForTesting(null);
    useAuthStore.getState().resetForTesting();
  });

  describe('1. Authentication Page Rendering & Navigation Links', () => {
    it('renders the login page with heading and without any Email OTP sign-in tab', async () => {
      renderRoute('/login');
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Welcome back to your study space.',
        }),
      ).toBeInTheDocument();

      // Verify Email OTP sign-in option is completely removed
      expect(
        screen.queryByRole('radio', { name: /Sign in with email OTP/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(/Sign in with email OTP/i),
      ).not.toBeInTheDocument();
    });

    it('renders the signup page with heading', async () => {
      renderRoute('/signup');
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Your study journey starts here.',
        }),
      ).toBeInTheDocument();
    });

    it('renders the forgot password page with heading', async () => {
      renderRoute('/forgot-password');
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Forgot your password?',
        }),
      ).toBeInTheDocument();
    });

    it('renders the verify email page with heading and 6 OTP digit inputs', async () => {
      useAuthStore.setState({
        status: 'email_verification_required',
        pendingVerificationEmail: 'student@example.com',
      });
      renderRoute('/verify');
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Verify your email.',
        }),
      ).toBeInTheDocument();
      const inputs = await screen.findAllByRole('textbox');
      expect(inputs).toHaveLength(6);
      expect(screen.getByTestId('masked-destination-email')).toHaveTextContent(
        's***t@example.com',
      );
    });

    it('renders the reset password page with heading', async () => {
      renderRoute('/reset-password');
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Set a new password.',
        }),
      ).toBeInTheDocument();
    });

    it('provides navigation links between login, signup, forgot password, and reset password', async () => {
      const loginView = renderRoute('/login');
      expect(
        await screen.findByRole('link', { name: 'Create an account' }),
      ).toHaveAttribute('href', '/signup');
      expect(
        screen.getByRole('link', { name: 'Forgot password?' }),
      ).toHaveAttribute('href', '/forgot-password');
      loginView.unmount();

      const signupView = renderRoute('/signup');
      expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute(
        'href',
        '/login',
      );
      signupView.unmount();

      const forgotView = renderRoute('/forgot-password');
      expect(
        await screen.findByRole('link', { name: 'Back to sign in' }),
      ).toHaveAttribute('href', '/login');
      forgotView.unmount();

      const resetView = renderRoute('/reset-password');
      expect(
        await screen.findByRole('link', { name: 'Back to sign in' }),
      ).toHaveAttribute('href', '/login');
      resetView.unmount();
    });
  });

  describe('2. Signup Checkbox Boolean Validation & Schema Enforcement', () => {
    it('rejects string values ("on", "true") in signupSchema and accepts only boolean true', () => {
      const withStringOn = signupSchema.safeParse({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword123!',
        confirmPassword: 'StrongPassword123!',
        termsAccepted: 'on',
      });
      expect(withStringOn.success).toBe(false);
      if (!withStringOn.success) {
        expect(withStringOn.error.issues[0]?.message).toBe(
          'auth.validation.termsRequired',
        );
      }

      const withBooleanFalse = signupSchema.safeParse({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword123!',
        confirmPassword: 'StrongPassword123!',
        termsAccepted: false,
      });
      expect(withBooleanFalse.success).toBe(false);

      const withBooleanTrue = signupSchema.safeParse({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword123!',
        confirmPassword: 'StrongPassword123!',
        termsAccepted: true,
      });
      expect(withBooleanTrue.success).toBe(true);
    });

    it('blocks signup with a friendly message when Terms checkbox is unchecked, and submits a real boolean when checked', async () => {
      const mockSignUp = vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'uuid-signup-1',
            email: 'aarav.sharma@example.com',
            email_confirmed_at: null,
            confirmed_at: null,
          },
          session: null,
        },
        error: null,
      });

      setSupabaseClientForTesting({
        auth: { signUp: mockSignUp },
      } as never);

      renderRoute('/signup');

      fireEvent.change(await screen.findByLabelText('Full name'), {
        target: { value: 'Aarav Sharma' },
      });
      fireEvent.change(screen.getByLabelText('Email address'), {
        target: { value: 'aarav.sharma@example.com' },
      });
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'StrongPassword123!' },
      });
      fireEvent.change(screen.getByLabelText('Confirm password'), {
        target: { value: 'StrongPassword123!' },
      });

      // Submit while Terms checkbox is unchecked
      const createBtn = screen.getByRole('button', { name: 'Create account' });
      fireEvent.click(createBtn);

      expect(
        await screen.findByText(
          'Please accept the Terms and Privacy Policy to continue.',
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/expected boolean, received string/i),
      ).not.toBeInTheDocument();
      expect(mockSignUp).not.toHaveBeenCalled();

      // Check the Terms checkbox (produces boolean true) and submit
      const termsCheckbox = screen.getByRole('checkbox');
      fireEvent.click(termsCheckbox);
      expect(termsCheckbox).toHaveAttribute('aria-checked', 'true');

      // React Hook Form finishes asynchronous validation before the submit
      // button is enabled again. Re-query the live button rather than reusing
      // the element from the first (invalid) submission.
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
        expect(screen.queryByText(
          'Please accept the Terms and Privacy Policy to continue.',
        )).not.toBeInTheDocument();
      });
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
      await waitFor(() => {
        expect(mockSignUp).toHaveBeenCalledTimes(1);
      });

      // Navigates to Verify Email page with masked email
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Verify your email.',
        }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('masked-destination-email')).toHaveTextContent(
        'a***a@example.com',
      );
      expect(mockSignUp).toHaveBeenCalledTimes(1);
    });

    it('validates email, name, and password mismatch fields on signup', async () => {
      renderRoute('/signup');

      const nameInput = await screen.findByLabelText('Full name');
      fireEvent.change(nameInput, { target: { value: 'A' } });
      fireEvent.blur(nameInput);
      expect(
        await screen.findByText('Name must be at least 2 characters.'),
      ).toBeInTheDocument();

      const emailInput = screen.getByLabelText('Email address');
      fireEvent.change(emailInput, { target: { value: 'not-an-email' } });
      fireEvent.blur(emailInput);
      expect(
        await screen.findByText('Please enter a valid email address.'),
      ).toBeInTheDocument();
    });
  });

  describe('3. Password Visibility, Unverified Login Handling & Google OAuth Disabled Error', () => {
    it('toggles password visibility on the login page', async () => {
      renderRoute('/login');

      const passwordInput = await screen.findByLabelText('Password');
      expect(passwordInput).toHaveAttribute('type', 'password');

      fireEvent.click(screen.getByLabelText('Show password'));
      expect(passwordInput).toHaveAttribute('type', 'text');

      fireEvent.click(screen.getByLabelText('Hide password'));
      expect(passwordInput).toHaveAttribute('type', 'password');
    });

    it('renders a friendly message and never raw JSON when Google OAuth provider is disabled in Supabase', async () => {
      const mockSignInWithOAuth = vi.fn().mockResolvedValue({
        data: { url: null },
        error: {
          message:
            '{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}',
        },
      });

      setSupabaseClientForTesting({
        auth: { signInWithOAuth: mockSignInWithOAuth },
      } as never);

      renderRoute('/login');

      const googleBtn = await screen.findByRole('button', {
        name: 'Continue with Google',
      });
      fireEvent.click(googleBtn);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'Google sign-in is not available at the moment. Please use email and password.',
      );
      expect(alert.textContent).not.toContain('validation_failed');
      expect(alert.textContent).not.toContain('Unsupported provider');
      expect(alert.textContent).not.toContain('{');
    });

    it('catches disabled Google OAuth provider during signup without sending duplicate authorize fetch requests', async () => {
      const mockSignInWithOAuth = vi.fn().mockResolvedValue({
        data: { url: null },
        error: {
          message:
            '{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}',
        },
      });

      const originalFetch = window.fetch;
      const fetchSpy = vi.fn();
      window.fetch = fetchSpy as unknown as typeof window.fetch;

      setSupabaseClientForTesting({
        auth: { signInWithOAuth: mockSignInWithOAuth },
      } as never);

      try {
        renderRoute('/signup');

        const googleBtn = await screen.findByRole('button', {
          name: 'Continue with Google',
        });
        fireEvent.click(googleBtn);

        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent(
          'Google sign-in is not available at the moment. Please use email and password.',
        );
        expect(alert.textContent).not.toContain('validation_failed');
        expect(alert.textContent).not.toContain('Unsupported provider');
        expect(fetchSpy).not.toHaveBeenCalled();
      } finally {
        window.fetch = originalFetch;
      }
    });

    it('offers email verification and code resend when an unverified user tries to sign in', async () => {
      const mockSignIn = vi.fn().mockResolvedValue({
        data: { user: null, session: null },
        error: {
          code: 'email_not_confirmed',
          message: 'Email not confirmed',
        },
      });
      const mockResend = vi.fn().mockResolvedValue({ data: {}, error: null });

      setSupabaseClientForTesting({
        auth: {
          signInWithPassword: mockSignIn,
          resend: mockResend,
        },
      } as never);

      renderRoute('/login');

      fireEvent.change(await screen.findByLabelText('Email address'), {
        target: { value: 'pending.student@example.com' },
      });
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'StrongPassword123!' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

      expect(
        await screen.findByText(/Please verify your email address before signing in/i),
      ).toBeInTheDocument();

      const verifyActionBtn = screen.getByRole('button', {
        name: 'Verify email or resend code',
      });
      fireEvent.click(verifyActionBtn);

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Verify your email.',
        }),
      ).toBeInTheDocument();
      expect(mockResend).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'signup',
          email: 'pending.student@example.com',
        }),
      );
    });
  });

  describe('4. Forgot Password: Email OTP Verification + Set New Password Flow', () => {
    it('completes Step A (request recovery code), Step B (verify recovery OTP without logging into workspace), and Step C (set new password and return to sign-in)', async () => {
      let recoverySessionEstablished = false;
      const mockResetPasswordForEmail = vi
        .fn()
        .mockResolvedValue({ data: {}, error: null });
      const mockVerifyOtp = vi.fn().mockImplementation(async () => {
        recoverySessionEstablished = true;
        return {
          data: {
            user: {
              id: 'uuid-recovery-1',
              email: 'student.recover@example.com',
              email_confirmed_at: '2026-11-07T00:00:00Z',
            },
            session: {
              user: {
                id: 'uuid-recovery-1',
                email: 'student.recover@example.com',
              },
            },
          },
          error: null,
        };
      });
      const mockUpdateUser = vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'uuid-recovery-1',
            email: 'student.recover@example.com',
          },
        },
        error: null,
      });
      const mockSignOut = vi.fn().mockImplementation(async () => {
        recoverySessionEstablished = false;
        return { error: null };
      });

      setSupabaseClientForTesting({
        auth: {
          resetPasswordForEmail: mockResetPasswordForEmail,
          verifyOtp: mockVerifyOtp,
          getSession: vi.fn().mockImplementation(async () => ({
            data: {
              session: recoverySessionEstablished
                ? {
                    user: {
                      id: 'uuid-recovery-1',
                      email: 'student.recover@example.com',
                    },
                  }
                : null,
            },
            error: null,
          })),
          updateUser: mockUpdateUser,
          signOut: mockSignOut,
        },
      } as never);

      renderRoute('/forgot-password');

      // Step A: Request recovery code
      fireEvent.change(await screen.findByLabelText('Email address'), {
        target: { value: 'student.recover@example.com' },
      });
      fireEvent.click(
        screen.getByRole('button', { name: 'Send recovery code' }),
      );

      // Step B: Verify recovery OTP screen
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Verify password recovery code.',
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Password Recovery Mode: Verifying this code lets you set a new password/i),
      ).toBeInTheDocument();

      // Enter 6-digit recovery OTP via paste on first digit box
      const digitInputs = screen.getAllByRole('textbox');
      expect(digitInputs).toHaveLength(6);
      fireEvent.paste(digitInputs[0]!, {
        clipboardData: { getData: () => '654321' },
      });

      clearAuthRateLimitsForTesting();
      fireEvent.click(
        screen.getByRole('button', { name: 'Verify recovery code' }),
      );

      await waitFor(() => {
        expect(mockVerifyOtp).toHaveBeenCalledWith({
          email: 'student.recover@example.com',
          token: '654321',
          type: 'recovery',
        });
      });

      // Recovery OTP verification must NOT sign the user into the normal workspace
      expect(useAuthStore.getState().isPasswordRecoveryMode).toBe(true);
      expect(getCurrentSession()).toBeNull();

      // Step C: Set new password screen
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Set a new password.',
        }),
      ).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText('New password'), {
        target: { value: 'NewStrongPassword99!' },
      });
      fireEvent.change(screen.getByLabelText('Confirm new password'), {
        target: { value: 'NewStrongPassword99!' },
      });

      clearAuthRateLimitsForTesting();
      fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));

      await waitFor(() => {
        expect(mockUpdateUser).toHaveBeenCalledWith({
          password: 'NewStrongPassword99!',
        });
      });

      // The API call above starts the final async recovery cleanup; it does not
      // guarantee that sign-out, identity cleanup and route navigation have finished.
      // Allow the full transition on slower CI/Windows workers while still asserting
      // the same visible destination and recovery-session security guarantees.
      expect(
        await screen.findByRole(
          'heading',
          { level: 1, name: 'Welcome back to your study space.' },
          { timeout: 10000 },
        ),
      ).toBeInTheDocument();
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(recoverySessionEstablished).toBe(false);
      expect(useAuthStore.getState().isPasswordRecoveryMode).toBe(false);
      expect(getCurrentSession()).toBeNull();
    });

    it('blocks password update on /reset-password when recovery OTP was not verified', async () => {
      setSupabaseClientForTesting({
        auth: {
          getSession: vi
            .fn()
            .mockResolvedValue({ data: { session: null }, error: null }),
          updateUser: vi.fn(),
        },
      } as never);

      renderRoute('/reset-password');

      expect(
        await screen.findByText(
          'Please verify your email recovery code first before setting a new password.',
        ),
      ).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText('New password'), {
        target: { value: 'NewStrongPassword99!' },
      });
      fireEvent.change(screen.getByLabelText('Confirm new password'), {
        target: { value: 'NewStrongPassword99!' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));

      expect(
        await screen.findByRole('alert'),
      ).toHaveTextContent(
        'Your password recovery session has expired or was not verified. Please request a new recovery code.',
      );
    });
  });

  describe('5. Centralized Error Handler, Email Masking & Multi-Locale Translation', () => {
    it('masks email addresses in a privacy-conscious manner', () => {
      expect(maskEmailAddress('aarav.sharma@example.com')).toBe(
        'a***a@example.com',
      );
      expect(maskEmailAddress('ab@example.com')).toBe('a***@example.com');
    });

    it('never exposes raw JSON, SQL/RLS errors, or Zod internal messages in English, Hindi, or Hinglish', () => {
      const rawProviderJson =
        '{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}';
      const rawZodBoolean = 'Invalid input: expected boolean, received string';
      const rawSqlError =
        'new row violates row-level security policy for table "user_subjects"';

      expect(isUnsafeRawErrorMessage(rawProviderJson)).toBe(true);
      expect(isUnsafeRawErrorMessage(rawZodBoolean)).toBe(true);
      expect(isUnsafeRawErrorMessage(rawSqlError)).toBe(true);

      const enMsg = resolveLocalizedAuthErrorMessage(
        rawProviderJson,
        (key) => enMessages[key],
      );
      const hiMsg = resolveLocalizedAuthErrorMessage(
        rawProviderJson,
        (key) => hiMessages[key],
      );
      const hinglishMsg = resolveLocalizedAuthErrorMessage(
        rawProviderJson,
        (key) => hinglishMessages[key],
      );

      expect(enMsg).toBe(
        'Google sign-in is not available at the moment. Please use email and password.',
      );
      expect(hiMsg).toContain('Google साइन-इन');
      expect(hinglishMsg).toContain('Google sign-in abhi available nahi hai');

      const sqlMapped = translateAuthError(new Error(rawSqlError));
      expect(sqlMapped.code).toBe('UNKNOWN_AUTH_ERROR');
      expect(sqlMapped.message).toBe(
        'We could not complete your request right now. Please try again.',
      );
    });
  });

  describe('6. Prompt 24.2 — Fix Signup OTP Verification & Supabase Auth Error Diagnosis', () => {
    it('uses type: email for signup OTP verification and preserves leading zeros as strings', async () => {
      const mockVerifyOtp = vi.fn().mockResolvedValue({
        data: {
          user: {
            id: 'uuid-leading-zero',
            email: 'student.zero@example.com',
            email_confirmed_at: '2026-11-07T12:00:00Z',
            confirmed_at: '2026-11-07T12:00:00Z',
          },
          session: {
            user: {
              id: 'uuid-leading-zero',
              email: 'student.zero@example.com',
            },
          },
        },
        error: null,
      });

      setSupabaseClientForTesting({
        auth: { verifyOtp: mockVerifyOtp },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: 'uuid-leading-zero' },
                error: null,
              }),
            }),
          }),
        }),
      } as never);

      useAuthStore.setState({
        status: 'email_verification_required',
        pendingVerificationEmail: 'student.zero@example.com',
      });

      renderRoute('/verify');

      // Verify masked email displays the pending signup email
      expect(screen.getByTestId('masked-destination-email')).toHaveTextContent(
        's***o@example.com',
      );

      // Input 6-digit OTP with leading zeros: "012345"
      const digitInputs = screen.getAllByRole('textbox');
      expect(digitInputs).toHaveLength(6);
      fireEvent.change(digitInputs[0]!, { target: { value: '0' } });
      fireEvent.change(digitInputs[1]!, { target: { value: '1' } });
      fireEvent.change(digitInputs[2]!, { target: { value: '2' } });
      fireEvent.change(digitInputs[3]!, { target: { value: '3' } });
      fireEvent.change(digitInputs[4]!, { target: { value: '4' } });
      fireEvent.change(digitInputs[5]!, { target: { value: '5' } });

      clearAuthRateLimitsForTesting();
      fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));

      await waitFor(() => {
        expect(mockVerifyOtp).toHaveBeenCalledWith({
          email: 'student.zero@example.com',
          token: '012345',
          type: 'email', // CRITICAL: Must be 'email', NOT deprecated 'signup'
        });
      });

      expect(useAuthStore.getState().status).toBe('authenticated');
      expect(useAuthStore.getState().user?.email).toBe('student.zero@example.com');
    });

    it('distinguishes GoTrue composite error ("Token has expired or is invalid") as invalid OTP rather than expired', () => {
      // Real Supabase GoTrue response when token comparison fails
      const rawGoTrueComposite = {
        code: 400,
        error_code: 'otp_expired',
        msg: 'Token has expired or is invalid',
      };

      const translated = translateAuthError(rawGoTrueComposite, {
        flow: 'signup_otp',
      });

      expect(translated.code).toBe('INVALID_OTP');
      expect(translated.message).toBe(
        'That verification code is invalid or has already been used. Please check the 6 digits and try again.',
      );
      expect(translated.messageKey).toBe('auth.errors.invalidSignupOtp');
    });

    it('identifies genuine OTP expiry when explicitly expired without "or is invalid"', () => {
      const genuineExpiredError = {
        code: 400,
        error_code: 'otp_expired',
        msg: 'Token has expired',
      };

      const translated = translateAuthError(genuineExpiredError, {
        flow: 'signup_otp',
      });

      expect(translated.code).toBe('OTP_EXPIRED');
      expect(translated.message).toBe(
        'This verification code has expired. Please request a new 6-digit code.',
      );
      expect(translated.messageKey).toBe('auth.errors.expiredSignupOtp');
    });

    it('identifies already confirmed email and displays friendly guidance to sign in', () => {
      const alreadyConfirmedError = {
        code: 400,
        error_code: 'email_already_confirmed',
        msg: 'Email is already confirmed',
      };

      const translated = translateAuthError(alreadyConfirmedError, {
        flow: 'signup_otp',
      });

      expect(translated.code).toBe('EMAIL_ALREADY_CONFIRMED');
      expect(translated.message).toBe(
        'This email has already been verified. Please sign in with your password.',
      );
      expect(translated.messageKey).toBe('auth.errors.emailAlreadyConfirmed');
    });

    it('clears previous OTP value and shows invalidation notice when resending verification code', async () => {
      const mockResend = vi.fn().mockResolvedValue({ data: {}, error: null });

      setSupabaseClientForTesting({
        auth: { resend: mockResend },
      } as never);

      useAuthStore.setState({
        status: 'email_verification_required',
        pendingVerificationEmail: 'resend.test@example.com',
      });

      renderRoute('/verify');

      // Student typed an old or wrong 6-digit code
      const digitInputs = screen.getAllByRole('textbox');
      fireEvent.change(digitInputs[0]!, { target: { value: '9' } });
      expect(digitInputs[0]).toHaveValue('9');

      // Click resend after cooldown
      clearAuthRateLimitsForTesting();
      const resendBtn = screen.getByRole('button', { name: 'Resend code' });
      fireEvent.click(resendBtn);

      await waitFor(() => {
        expect(mockResend).toHaveBeenCalledWith(
          expect.objectContaining({
            email: 'resend.test@example.com',
            type: 'signup',
          }),
        );
      });

      // OTP inputs should be cleared so the student enters the fresh code
      expect(digitInputs[0]).toHaveValue('');

      // Notice should inform student that previous codes are invalidated
      expect(
        await screen.findByText(
          /If you requested multiple codes, please enter the code from the most recent email/i,
        ),
      ).toBeInTheDocument();
    });

    it('blocks submission and guides the user when no pending email is associated with verification', async () => {
      useAuthStore.setState({
        status: 'unauthenticated',
        pendingVerificationEmail: null,
      });

      renderRoute('/verify');

      expect(
        screen.getByText(
          'No pending verification email found. Please sign up or sign in to continue.',
        ),
      ).toBeInTheDocument();

      const digitInputs = screen.getAllByRole('textbox');
      fireEvent.change(digitInputs[0]!, { target: { value: '1' } });
      fireEvent.change(digitInputs[1]!, { target: { value: '2' } });
      fireEvent.change(digitInputs[2]!, { target: { value: '3' } });
      fireEvent.change(digitInputs[3]!, { target: { value: '4' } });
      fireEvent.change(digitInputs[4]!, { target: { value: '5' } });
      fireEvent.change(digitInputs[5]!, { target: { value: '6' } });

      fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));

      // Alert displays friendly message, no unhandled crash or mock fallback call
      expect(
        await screen.findByRole('alert'),
      ).toHaveTextContent(
        'No pending verification email found. Please sign up or sign in to continue.',
      );
    });

    it('distributes pasted or autofilled multi-digit string with leading zeros correctly in OTPInput', async () => {
      useAuthStore.setState({
        status: 'email_verification_required',
        pendingVerificationEmail: 'autofill@example.com',
      });

      renderRoute('/verify');

      const digitInputs = screen.getAllByRole('textbox');
      // Simulate mobile browser autofill inserting 6 digits into the first box
      fireEvent.change(digitInputs[0]!, { target: { value: '007890' } });

      expect(digitInputs[0]).toHaveValue('0');
      expect(digitInputs[1]).toHaveValue('0');
      expect(digitInputs[2]).toHaveValue('7');
      expect(digitInputs[3]).toHaveValue('8');
      expect(digitInputs[4]).toHaveValue('9');
      expect(digitInputs[5]).toHaveValue('0');
    });
  });

  describe('7. Google OAuth PKCE Callback, Session Creation & Accurate Error Handling', () => {
    it('exchanges PKCE authorization code on /auth/callback, establishes authenticated store state, and redirects to intended destination', async () => {
      const mockUser = {
        id: 'uuid-google-pkce-1',
        email: 'priya.google@example.com',
        email_confirmed_at: '2026-11-19T00:00:00.000Z',
        created_at: '2026-11-19T00:00:00.000Z',
        last_sign_in_at: '2026-11-19T00:00:00.000Z',
        user_metadata: {
          full_name: 'Priya Verma',
          avatar_url: 'https://lh3.googleusercontent.com/a/avatar',
        },
        app_metadata: { provider: 'google' },
      };

      const exchangeCodeForSession = vi.fn().mockResolvedValue({
        data: {
          session: { access_token: 'pkce-access-token', user: mockUser },
          user: mockUser,
        },
        error: null,
      });

      setSupabaseClientForTesting({
        auth: {
          exchangeCodeForSession,
          getSession: vi.fn().mockResolvedValue({
            data: { session: null },
            error: null,
          }),
          onAuthStateChange: vi.fn().mockReturnValue({
            data: { subscription: { unsubscribe: vi.fn() } },
          }),
        },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: 'uuid-google-pkce-1' },
                error: null,
              }),
            }),
          }),
        }),
      } as never);

      window.sessionStorage.setItem(
        OAUTH_INTENDED_PATH_STORAGE_KEY,
        '/app/dashboard',
      );

      renderRoute('/auth/callback?code=valid-pkce-code-123');

      await waitFor(() => {
        expect(exchangeCodeForSession).toHaveBeenCalledTimes(1);
        expect(exchangeCodeForSession).toHaveBeenCalledWith(
          'valid-pkce-code-123',
        );
      });

      await waitFor(() => {
        expect(useAuthStore.getState().status).toBe('authenticated');
        expect(useAuthStore.getState().user?.id).toBe('uuid-google-pkce-1');
        expect(useAuthStore.getState().user?.provider).toBe('google');
      });
    });

    it('deduplicates concurrent PKCE code exchanges for the same single-use code (React StrictMode safety)', async () => {
      const mockUser = {
        id: 'uuid-google-dedupe-1',
        email: 'dedupe@example.com',
        email_confirmed_at: '2026-11-19T00:00:00.000Z',
        created_at: '2026-11-19T00:00:00.000Z',
        last_sign_in_at: '2026-11-19T00:00:00.000Z',
        user_metadata: { full_name: 'Rohan Das' },
        app_metadata: { provider: 'google' },
      };

      const exchangeCodeForSession = vi.fn().mockResolvedValue({
        data: { session: { user: mockUser }, user: mockUser },
        error: null,
      });

      setSupabaseClientForTesting({
        auth: {
          exchangeCodeForSession,
          onAuthStateChange: vi.fn().mockReturnValue({
            data: { subscription: { unsubscribe: vi.fn() } },
          }),
        },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: 'uuid-google-dedupe-1' },
                error: null,
              }),
            }),
          }),
        }),
      } as never);

      const [first, second] = await Promise.all([
        useAuthStore
          .getState()
          .completeOAuthCallback({ search: '?code=strict-mode-code', hash: '' }),
        useAuthStore
          .getState()
          .completeOAuthCallback({ search: '?code=strict-mode-code', hash: '' }),
      ]);

      expect(exchangeCodeForSession).toHaveBeenCalledTimes(1);
      expect(first.id).toBe('uuid-google-dedupe-1');
      expect(second.id).toBe('uuid-google-dedupe-1');
    });

    it('rejects implicit hash bearer tokens strictly (PKCE-only) and never calls setSession', async () => {
      const setSession = vi.fn();

      setSupabaseClientForTesting({
        auth: {
          setSession,
          getSession: vi.fn().mockResolvedValue({
            data: { session: null },
            error: null,
          }),
          onAuthStateChange: vi.fn().mockReturnValue({
            data: { subscription: { unsubscribe: vi.fn() } },
          }),
        },
      } as never);

      await expect(
        useAuthStore.getState().completeOAuthCallback({
          search: '',
          hash: '#access_token=injected-access&refresh_token=injected-refresh',
        }),
      ).rejects.toThrow(/could not establish your session/i);

      expect(setSession).not.toHaveBeenCalled();
      expect(useAuthStore.getState().status).toBe('unauthenticated');
      expect(useAuthStore.getState().user).toBeNull();
    });

    it('persists authenticated session across reload and clears auth state cleanly on logout', async () => {
      const mockUser = {
        id: 'uuid-google-persist-1',
        email: 'persist@example.com',
        email_confirmed_at: '2026-11-19T00:00:00.000Z',
        created_at: '2026-11-19T00:00:00.000Z',
        last_sign_in_at: '2026-11-19T00:00:00.000Z',
        user_metadata: { full_name: 'Neha Rao' },
        app_metadata: { provider: 'google' },
      };

      let activeSession: { user: typeof mockUser } | null = null;
      const exchangeCodeForSession = vi.fn().mockImplementation(async () => {
        activeSession = { user: mockUser };
        return {
          data: { session: activeSession, user: mockUser },
          error: null,
        };
      });
      const getSession = vi.fn().mockImplementation(async () => ({
        data: { session: activeSession },
        error: null,
      }));
      const signOut = vi.fn().mockImplementation(async () => {
        activeSession = null;
        return { error: null };
      });

      setSupabaseClientForTesting({
        auth: {
          exchangeCodeForSession,
          getSession,
          signOut,
          onAuthStateChange: vi.fn().mockReturnValue({
            data: { subscription: { unsubscribe: vi.fn() } },
          }),
        },
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: 'uuid-google-persist-1' },
                error: null,
              }),
            }),
          }),
        }),
      } as never);

      await useAuthStore
        .getState()
        .completeOAuthCallback({ search: '?code=persist-pkce-code', hash: '' });
      expect(useAuthStore.getState().status).toBe('authenticated');

      // Simulate full page reload: reset in-memory Zustand state and re-run initialize()
      useAuthStore.getState().resetForTesting();
      expect(useAuthStore.getState().user).toBeNull();
      await useAuthStore.getState().initialize();
      expect(useAuthStore.getState().status).toBe('authenticated');
      expect(useAuthStore.getState().user?.id).toBe('uuid-google-persist-1');

      // Logout clears both Supabase session and local store state
      await useAuthStore.getState().signOut();
      expect(signOut).toHaveBeenCalledTimes(1);
      expect(useAuthStore.getState().status).toBe('unauthenticated');
      expect(useAuthStore.getState().user).toBeNull();
    });

    it('shows a specific PKCE verification error instead of blaming user cancellation when exchangeCodeForSession fails', async () => {
      const exchangeCodeForSession = vi.fn().mockResolvedValue({
        data: { session: null, user: null },
        error: {
          code: 'invalid_grant',
          message: 'both auth code and code verifier should be non-empty',
        },
      });

      setSupabaseClientForTesting({
        auth: {
          exchangeCodeForSession,
          onAuthStateChange: vi.fn().mockReturnValue({
            data: { subscription: { unsubscribe: vi.fn() } },
          }),
        },
      } as never);

      renderRoute('/auth/callback?code=broken-verifier-code');

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'Google sign-in verification expired or could not be completed. Please start Google sign-in again from this browser tab.',
      );
      expect(alert.textContent).not.toContain('cancelled');
      expect(alert.textContent).not.toContain('code verifier');
    });

    it('distinguishes explicit access_denied cancellation from missing callback session failures', async () => {
      setSupabaseClientForTesting({
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: { session: null },
            error: null,
          }),
          onAuthStateChange: vi.fn().mockReturnValue({
            data: { subscription: { unsubscribe: vi.fn() } },
          }),
        },
      } as never);

      // Missing code / missing session should NOT say the user cancelled
      renderRoute('/auth/callback');
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'Google sign-in could not establish your session. Please try again or sign in with email and password.',
      );
      expect(alert.textContent).not.toContain('cancelled');

      // Explicit access_denied translates to cancellation
      const cancelErr = translateAuthError(
        { code: 'access_denied', message: 'User denied access' },
        { flow: 'oauth' },
      );
      expect(cancelErr.code).toBe('OAUTH_PROVIDER_ERROR');
      expect(cancelErr.messageKey).toBe('auth.errors.oauthCancelled');
    });
  });
});
