import { DEMO_USER_ID } from '@/lib/constants/app';
import { useAuthStore } from '@/store/useAuthStore';

export function useAuth() {
  const status = useAuthStore((s) => s.status);
  const workspaceMode = useAuthStore((s) => s.workspaceMode);
  const user = useAuthStore((s) => s.user);
  const pendingVerificationEmail = useAuthStore(
    (s) => s.pendingVerificationEmail,
  );
  const pendingRecoveryEmail = useAuthStore((s) => s.pendingRecoveryEmail);
  const isPasswordRecoveryMode = useAuthStore((s) => s.isPasswordRecoveryMode);
  const lastError = useAuthStore((s) => s.lastError);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  const initialize = useAuthStore((s) => s.initialize);
  const signUpWithEmail = useAuthStore((s) => s.signUpWithEmail);
  const signInWithPassword = useAuthStore((s) => s.signInWithPassword);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const verifyEmailOtp = useAuthStore((s) => s.verifyEmailOtp);
  const verifyRecoveryOtp = useAuthStore((s) => s.verifyRecoveryOtp);
  const resendVerificationOtp = useAuthStore((s) => s.resendVerificationOtp);
  const requestPasswordRecovery = useAuthStore((s) => s.requestPasswordRecovery);
  const updatePassword = useAuthStore((s) => s.updatePassword);
  const signOut = useAuthStore((s) => s.signOut);
  const enterLocalWorkspace = useAuthStore((s) => s.enterLocalWorkspace);
  const requestAccountDeletion = useAuthStore((s) => s.requestAccountDeletion);
  const clearError = useAuthStore((s) => s.clearError);

  const isAuthenticated = status === 'authenticated' && Boolean(user?.id);
  const isDemoMode = !isAuthenticated && status === 'local_only';
  const activeUserId = user?.id ?? DEMO_USER_ID;

  return {
    status,
    workspaceMode,
    user,
    activeUserId,
    isAuthenticated,
    isDemoMode,
    pendingVerificationEmail,
    pendingRecoveryEmail,
    isPasswordRecoveryMode,
    lastError,
    isInitialized,
    initialize,
    signUpWithEmail,
    signInWithPassword,
    signInWithGoogle,
    verifyEmailOtp,
    verifyRecoveryOtp,
    resendVerificationOtp,
    requestPasswordRecovery,
    updatePassword,
    signOut,
    enterLocalWorkspace,
    requestAccountDeletion,
    clearError,
  };
}
