import { create } from 'zustand';
import {
  verifyAdminStatus,
  type AdminAuthErrorCode,
  type AdminVerificationStatus,
} from '@/services/admin/adminAuthService';
import {
  fetchAdminAuditLogs,
  type AdminAuditLogRecord,
} from '@/services/admin/adminAuditService';
import {
  fetchAdminStudentDetail,
  fetchAdminStudents,
  updateStudentAcademicProfile,
  type AdminStudentDetail,
  type AdminStudentSummary,
  type StudentQueryFilters,
} from '@/services/admin/adminUserRepository';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useAuthStore } from '@/store/useAuthStore';
import { registerUserSessionResetHandler } from '@/services/storage/userSessionReset';

export type AdminAuthLifecycleStatus = 'idle' | 'verifying' | AdminVerificationStatus;

export interface AdminMetrics {
  totalStudents: number;
  activeStudents7d: number;
  publishedQuestions: number;
  pendingReviewQuestions: number;
}

interface AdminState {
  isAdmin: boolean;
  adminRole: 'admin' | 'super_admin' | 'content_reviewer' | null;
  adminEmail: string | null;
  adminUserId: string | null;
  isCheckingAuth: boolean;
  authCheckStatus: AdminAuthLifecycleStatus;
  authErrorCode: AdminAuthErrorCode;
  authErrorMessage: string | null;
  isLoading: boolean;
  error: string | null;

  metrics: AdminMetrics;
  students: AdminStudentSummary[];
  studentsTotal: number;
  studentsPage: number;
  selectedStudent: AdminStudentDetail | null;
  auditLogs: AdminAuditLogRecord[];

  checkAdminStatus: (options?: { force?: boolean; silentIfAuthorized?: boolean }) => Promise<boolean>;
  resetAdminAuth: () => void;
  loadAdminOverview: () => Promise<void>;
  loadStudents: (filters?: StudentQueryFilters) => Promise<void>;
  loadStudentDetail: (studentId: string) => Promise<void>;
  saveStudentAcademicProfile: (params: {
    studentId: string;
    reason: string;
    updates: {
      targetExams?: string[];
      studyHoursTarget?: number;
      stream?: string;
      graduationYear?: number;
    };
  }) => Promise<void>;
  loadAuditLogs: (options?: { actionType?: string; targetType?: string; limit?: number }) => Promise<void>;
}

export const useAdminStore = create<AdminState>((set, get) => ({
  isAdmin: false,
  adminRole: null,
  adminEmail: null,
  adminUserId: null,
  isCheckingAuth: false,
  authCheckStatus: 'idle',
  authErrorCode: null,
  authErrorMessage: null,
  isLoading: false,
  error: null,

  metrics: {
    totalStudents: 0,
    activeStudents7d: 0,
    publishedQuestions: 0,
    pendingReviewQuestions: 0,
  },
  students: [],
  studentsTotal: 0,
  studentsPage: 1,
  selectedStudent: null,
  auditLogs: [],

  resetAdminAuth: () => {
    set({
      isAdmin: false,
      adminRole: null,
      adminEmail: null,
      adminUserId: null,
      isCheckingAuth: false,
      authCheckStatus: 'idle',
      authErrorCode: null,
      authErrorMessage: null,
      isLoading: false,
      error: null,
      students: [],
      studentsTotal: 0,
      studentsPage: 1,
      selectedStudent: null,
      auditLogs: [],
    });
  },

  checkAdminStatus: async (options) => {
    const current = get();
    const activeAuthUserId = useAuthStore.getState().user?.id ?? null;
    if (
      options?.silentIfAuthorized &&
      current.isAdmin &&
      current.authCheckStatus === 'authorized' &&
      Boolean(activeAuthUserId) &&
      current.adminUserId === activeAuthUserId
    ) {
      return true;
    }

    const showLoadingSpinner = !current.isAdmin || Boolean(options?.force);
    if (showLoadingSpinner) {
      set({
        isCheckingAuth: true,
        authCheckStatus: 'verifying',
        authErrorCode: null,
        authErrorMessage: null,
        error: null,
      });
    }

    try {
      const res = await verifyAdminStatus({ force: options?.force });
      set({
        isAdmin: res.isAdmin,
        adminRole: res.role,
        adminEmail: res.email,
        adminUserId: res.userId,
        isCheckingAuth: false,
        authCheckStatus: res.status,
        authErrorCode: res.errorCode,
        authErrorMessage: res.errorMessage,
        error: res.status === 'error' ? res.errorMessage : null,
      });
      return res.isAdmin;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed checking admin authorization';
      set({
        isAdmin: false,
        adminRole: null,
        adminEmail: null,
        adminUserId: null,
        isCheckingAuth: false,
        authCheckStatus: 'error',
        authErrorCode: 'unknown',
        authErrorMessage: message,
        error: message,
      });
      return false;
    }
  },

  loadAdminOverview: async () => {
    set({ isLoading: true, error: null });
    try {
      // 1. Verify admin status without triggering an unmount loop if already authorized
      const authenticatedUserId =
        useAuthStore.getState().status === 'authenticated'
          ? useAuthStore.getState().user?.id ?? null
          : null;
      const currentAdmin = get();
      const isAdmin =
        authenticatedUserId !== null &&
        currentAdmin.isAdmin &&
        currentAdmin.authCheckStatus === 'authorized' &&
        currentAdmin.adminUserId === authenticatedUserId
          ? true
          : await get().checkAdminStatus({ silentIfAuthorized: true });
      if (!isAdmin) {
        set({ isLoading: false });
        return;
      }

      // 2. Fetch question bank stats
      const qbStore = useQuestionBankStore.getState();
      if (!qbStore.isHydrated) {
        await qbStore.loadQuestionBank();
      }
      const analytics = useQuestionBankStore.getState().analytics;

      // 3. Fetch student stats
      const studentResult = await fetchAdminStudents({ page: 1, pageSize: 10 });

      // 4. Fetch recent audit logs
      const logs = await fetchAdminAuditLogs({ limit: 10 });

      set({
        isLoading: false,
        metrics: {
          totalStudents: studentResult.total,
          activeStudents7d: studentResult.students.length,
          publishedQuestions: analytics.publishedCount,
          pendingReviewQuestions: analytics.pendingReviewCount,
        },
        students: studentResult.students,
        studentsTotal: studentResult.total,
        auditLogs: logs,
      });
    } catch (err: unknown) {
      set({ isLoading: false, error: err instanceof Error ? err.message : 'Failed loading admin overview' });
    }
  },

  loadStudents: async (filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetchAdminStudents(filters);
      set({
        isLoading: false,
        students: res.students,
        studentsTotal: res.total,
        studentsPage: res.page,
      });
    } catch (err: unknown) {
      set({ isLoading: false, error: err instanceof Error ? err.message : 'Failed loading student list' });
    }
  },

  loadStudentDetail: async (studentId: string) => {
    const previous = get().selectedStudent;
    set({
      isLoading: true,
      error: null,
      selectedStudent: previous?.student.id === studentId ? previous : null,
    });
    try {
      const detail = await fetchAdminStudentDetail(studentId);
      set({ isLoading: false, selectedStudent: detail });
    } catch (err: unknown) {
      set({
        isLoading: false,
        selectedStudent: null,
        error: err instanceof Error ? err.message : 'Failed loading student detail',
      });
    }
  },

  saveStudentAcademicProfile: async ({ studentId, reason, updates }) => {
    const { adminUserId, adminEmail } = get();
    if (!adminUserId || !adminEmail) {
      throw new Error('Admin authorization is missing.');
    }
    set({ isLoading: true, error: null });
    try {
      await updateStudentAcademicProfile({
        studentId,
        adminId: adminUserId,
        adminEmail,
        reason,
        updates,
      });
      // Refresh detail and logs
      await get().loadStudentDetail(studentId);
      const logs = await fetchAdminAuditLogs({ limit: 10 });
      set({ isLoading: false, auditLogs: logs });
    } catch (err: unknown) {
      set({ isLoading: false, error: err instanceof Error ? err.message : 'Failed saving academic profile' });
      throw err;
    }
  },

  loadAuditLogs: async (options) => {
    set({ isLoading: true, error: null });
    try {
      const logs = await fetchAdminAuditLogs(options);
      set({ isLoading: false, auditLogs: logs });
    } catch (err: unknown) {
      set({ isLoading: false, error: err instanceof Error ? err.message : 'Failed loading audit logs' });
    }
  },
}));

// Synchronously clear admin authorization and cached admin records on EVERY auth identity change
registerUserSessionResetHandler('useAdminStore', () => {
  useAdminStore.getState().resetAdminAuth();
});
