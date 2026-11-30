import { AdminStudentWorkspace } from '@/features/admin/components/AdminStudentWorkspace';
import { AdminAccountModeration } from '@/features/admin/components/AdminAccountModeration';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { studentAvatarConfigSchema } from '@/lib/validation/gamification';
import { readStudentWorkspace,type WorkspaceResult } from '@/services/admin/adminStudentWorkspace';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  GraduationCap,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AdminLeagueAttemptReset } from '@/features/admin/components/AdminLeagueAttemptReset';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';

export function AdminUserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate=useNavigate();
  const [identity,setIdentity]=useState<{id:string;data:WorkspaceResult}|null>(null);
  useEffect(()=>{let live=true;setIdentity(null);if(userId)void readStudentWorkspace(userId,'identity').then(data=>{if(live)setIdentity({id:userId,data})}).catch(()=>{});return()=>{live=false}},[userId]);
  const selectedStudent = useAdminStore((s) => s.selectedStudent);
  const isLoading = useAdminStore((s) => s.isLoading);
  const error = useAdminStore((s) => s.error);
  const loadStudentDetail = useAdminStore((s) => s.loadStudentDetail);
  const saveStudentAcademicProfile = useAdminStore((s) => s.saveStudentAcademicProfile);

  const [activeTab, setActiveTab] = useState<'overview' | 'academic' | 'activity' | 'goals' | 'competitions' | 'finance' | 'security'>('overview');

  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStream, setEditStream] = useState('');
  const [editGraduationYear, setEditGraduationYear] = useState('');
  const [editTargetHours, setEditTargetHours] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (userId) {
      void loadStudentDetail(userId);
    }
  }, [userId, loadStudentDetail]);

  function handleOpenEdit() {
    if (!selectedStudent) return;
    setEditStream(
      selectedStudent.academicProfile.stream === 'Not specified'
        ? ''
        : selectedStudent.academicProfile.stream,
    );
    setEditGraduationYear(
      selectedStudent.academicProfile.graduationYear
        ? String(selectedStudent.academicProfile.graduationYear)
        : '',
    );
    setEditTargetHours(String(selectedStudent.academicProfile.studyHoursTarget));
    setEditReason('');
    setEditError(null);
    setIsEditModalOpen(true);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !editReason.trim()) {
      setEditError('Administrative justification reason is strictly required for this audited update.');
      return;
    }
    setIsSaving(true);
    setEditError(null);
    try {
      await saveStudentAcademicProfile({
        studentId: userId,
        reason: editReason.trim(),
        updates: {
          stream: editStream.trim() || undefined,
          graduationYear: editGraduationYear ? Number(editGraduationYear) : undefined,
          studyHoursTarget: editTargetHours ? Number(editTargetHours) : undefined,
        },
      });
      setIsEditModalOpen(false);
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : 'Failed updating profile.');
    } finally {
      setIsSaving(false);
    }
  }

  function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  }

  if (isLoading && selectedStudent?.student.id !== userId) {
    return (
      <div className="space-y-6 pb-12">
        <AdminHeaderNav />
        <div className="py-16 text-center text-xs text-foreground-muted">
          Loading student profile and study activity...
        </div>
      </div>
    );
  }

  if (error && selectedStudent?.student.id !== userId) {
    return (
      <div className="space-y-6 pb-12">
        <AdminHeaderNav />
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-6 text-center space-y-3"
        >
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle className="size-4" />
            Unable to load student profile
          </div>
          <p className="text-xs text-rose-700/90 dark:text-rose-200">{error}</p>
          <div className="flex items-center justify-center gap-3 pt-1">
            {userId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadStudentDetail(userId)}
                className="text-xs"
              >
                Retry
              </Button>
            )}
            <Link
              to={ROUTES.adminUsers}
              className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <ArrowLeft className="size-3.5" />
              Back to Student Directory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedStudent || selectedStudent.student.id !== userId) {
    return (
      <div className="space-y-6 pb-12">
        <AdminHeaderNav />
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="text-sm font-semibold text-foreground">Student profile not found</p>
          <Link
            to={ROUTES.adminUsers}
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            Back to Student Directory
          </Link>
        </div>
      </div>
    );
  }

  const { student, academicProfile, activityTimeline, goalsAndProgress, dataStatus, syncWarnings } =
    selectedStudent;

  const avatar=studentAvatarConfigSchema.safeParse(identity?.id===userId?identity.data.avatar:null);
  return (
    <div className="space-y-6 pb-12">
      <AdminHeaderNav />

      {((dataStatus && dataStatus !== 'loaded') || (syncWarnings && syncWarnings.length > 0)) && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1.5"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {dataStatus === 'permission_denied'
                ? 'Permission Denied — Partial Student Telemetry'
                : dataStatus === 'missing_record'
                  ? 'Remote Student Records Incomplete (Not Zero Activity)'
                  : 'Telemetry Sync Notice'}
            </span>
          </div>
          {syncWarnings && syncWarnings.length > 0 && (
            <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
              {syncWarnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Top Breadcrumb & Student Identity Bar */}
      <div className="space-y-3">
        <Link
          to={ROUTES.adminUsers}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-soft hover:text-primary transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Back to Students
        </Link>

        <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
          <div className="flex items-center gap-3.5">
            {avatar.success ? <StudentAvatarRenderer config={avatar.data} size="lg"/> : <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-lg font-bold text-primary">{student.name.charAt(0).toUpperCase()}</div>}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold text-foreground sm:text-lg">
                  {student.name}
                </h1>
                {student.isAdmin ? (
                  <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    System Administrator
                  </span>
                ) : student.profileCompletion < 100 ? (
                  <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    Incomplete Profile ({student.profileCompletion}%)
                  </span>
                ) : (
                  <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Verified Student Account
                  </span>
                )}
                {goalsAndProgress.equippedTitleName && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <Sparkles className="size-3" />
                    {goalsAndProgress.equippedTitleName}
                  </span>
                )}
              </div>
              <p className="text-xs text-foreground-muted">
                {student.email} · Registered on {new Date(student.joinedAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenEdit}
              className="text-xs font-semibold"
            >
              <Edit3 className="mr-1.5 size-3.5" />
              Edit Academic Profile
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Detail Tabs */}
      <div className="border-b border-border">
        <nav className="flex flex-wrap gap-x-5 text-xs font-medium" aria-label="Student detail tabs">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`border-b-2 py-2.5 transition-colors ${
              activeTab === 'overview'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-foreground-soft hover:text-foreground'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('academic')}
            className={`border-b-2 py-2.5 transition-colors ${
              activeTab === 'academic'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-foreground-soft hover:text-foreground'
            }`}
          >
            Academic Profile
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`border-b-2 py-2.5 transition-colors ${
              activeTab === 'activity'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-foreground-soft hover:text-foreground'
            }`}
          >
            Study Activity ({activityTimeline.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('goals')}
            className={`border-b-2 py-2.5 transition-colors ${
              activeTab === 'goals'
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-foreground-soft hover:text-foreground'
            }`}
          >
            Goals & Progress
          </button>
          {(['competitions','finance','security'] as const).map(tab=><button key={tab} type="button" onClick={()=>setActiveTab(tab)} className={`border-b-2 py-2.5 font-semibold capitalize ${activeTab===tab?'border-primary text-primary':'border-transparent text-foreground-soft'}`}>{tab}</button>)}
        </nav>
      </div>

      {userId&&activeTab==='activity'&&<AdminStudentWorkspace key={userId+'activity'} userId={userId} sections={[{id:'study',label:'Daily study activity'},{id:'practice',label:'Subject attempts'}]}/>}
      {userId&&activeTab==='competitions'&&<><div className="grid gap-3 sm:grid-cols-3">{Object.entries(identity?.id===userId?identity.data.rating??{}:{}).map(([k,v])=><div key={k} className="rounded-xl border border-border bg-surface p-3"><p className="text-xs capitalize">{k.replace(/_/g,' ')}</p><p className="font-black">{String(v)}</p></div>)}</div><AdminStudentWorkspace key={userId+'competitions'} userId={userId} sections={[{id:'matches',label:'Knockout history'},{id:'rating',label:'Rating history'},{id:'leagues',label:'League participation'}]}/><AdminLeagueAttemptReset key={userId} userId={userId}/></>}
      {userId&&activeTab==='finance'&&<AdminStudentWorkspace key={userId+'finance'} userId={userId} sections={[{id:'membership',label:'Membership'},{id:'orders',label:'Orders'},{id:'payments',label:'Payments'},{id:'coins',label:'ZCoin ledger'}]}/>}
      {userId&&activeTab==='security'&&<><AdminStudentWorkspace key={userId+'security'} userId={userId} sections={[{id:'security',label:'Verified account metadata'}]}/>{!student.isAdmin&&<AdminAccountModeration userId={userId} name={student.name} onChanged={deleted=>{if(deleted)navigate(ROUTES.adminUsers);else void loadStudentDetail(userId)}}/>}</>}
      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">
                Total Study Time ({goalsAndProgress.studyTimeWindowLabel || 'Past 12 Months'})
              </span>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                {formatDuration(goalsAndProgress.totalStudySeconds)}
              </p>
              <p className="mt-0.5 text-[11px] text-foreground-muted">
                Lifetime: {formatDuration(goalsAndProgress.lifetimeStudySeconds)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">Current Streak</span>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-500">
                {student.currentStreak > 0 ? `🔥 ${student.currentStreak} Days` : '0 Days'}
              </p>
              <p className="mt-0.5 text-[11px] text-foreground-muted">
                Longest streak: {goalsAndProgress.longestStreak ?? student.currentStreak} Days
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">Profile Completion</span>
              <p className="mt-1 font-mono text-2xl font-bold text-sky-500">
                {student.profileCompletion}%
              </p>
              <p className="mt-0.5 text-[11px] text-foreground-muted">Academic profile status</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">XP, Level & Achievements</span>
              <p className="mt-1 font-mono text-xl font-bold text-violet-500">
                Lv {goalsAndProgress.currentLevel} · {goalsAndProgress.totalXpEarned} XP
              </p>
              <p className="mt-0.5 text-[11px] text-foreground-muted">
                {goalsAndProgress.rankName} · {goalsAndProgress.unlockedAchievementsCount}/
                {goalsAndProgress.totalAchievementsCount} Achievements
                {typeof goalsAndProgress.pinnedShowcaseBadgeCount === 'number' &&
                typeof goalsAndProgress.maxShowcaseSlots === 'number'
                  ? ` · ${goalsAndProgress.pinnedShowcaseBadgeCount}/${goalsAndProgress.maxShowcaseSlots} Pinned`
                  : ''}
              </p>
              {typeof goalsAndProgress.xpIntoCurrentLevel === 'number' &&
                typeof goalsAndProgress.nextLevelSpan === 'number' && (
                  <p className="mt-0.5 font-mono text-[10px] text-foreground-muted">
                    {goalsAndProgress.xpIntoCurrentLevel} / {goalsAndProgress.nextLevelSpan} XP (
                    {goalsAndProgress.levelProgressPercentage ?? 0}%)
                    {typeof goalsAndProgress.xpNeededForNextLevel === 'number' &&
                    goalsAndProgress.xpNeededForNextLevel > 0
                      ? ` · ${goalsAndProgress.xpNeededForNextLevel} XP remaining`
                      : ''}
                  </p>
                )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground-soft mb-2.5">
                Target Examinations & Focus
              </h2>
              <div className="flex flex-wrap gap-2">
                {academicProfile.targetExams.map((exam) => (
                  <span
                    key={exam}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                  >
                    <GraduationCap className="size-3.5" />
                    {exam}
                  </span>
                ))}
              </div>
            </div>
            {academicProfile.studyMotto && (
              <div className="border-t border-border/70 pt-2.5">
                <span className="text-[11px] font-medium text-foreground-soft">Study Motto</span>
                <p className="mt-0.5 text-xs italic text-foreground">
                  &ldquo;{academicProfile.studyMotto}&rdquo;
                </p>
              </div>
            )}
            {goalsAndProgress.pinnedShowcaseBadges &&
              goalsAndProgress.pinnedShowcaseBadges.length > 0 && (
                <div className="border-t border-border/70 pt-2.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-medium text-foreground-soft">
                      Pinned Achievement Showcase
                    </span>
                    <span className="font-mono text-[11px] text-foreground-muted">
                      {goalsAndProgress.pinnedShowcaseBadgeCount ??
                        goalsAndProgress.pinnedShowcaseBadges.length}
                      /{goalsAndProgress.maxShowcaseSlots ?? 3}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {goalsAndProgress.pinnedShowcaseBadges.map((badge) => (
                      <span
                        key={badge.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-violet-500/25 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-foreground"
                      >
                        <Award className="size-3 text-violet-500" />
                        <span>{badge.name}</span>
                        <span className="text-[10px] uppercase text-foreground-muted">
                          ({badge.rarity})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* Tab 2: Academic Profile */}
      {activeTab === 'academic' && (
        <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">Academic Information</h2>
              <p className="text-xs text-foreground-muted">
                Managed according to student onboarding and curriculum setup.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleOpenEdit} className="text-xs">
              <Edit3 className="mr-1.5 size-3.5" />
              Edit Fields
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div className="space-y-1">
              <span className="font-medium text-foreground-soft">Education Level</span>
              <p className="font-semibold text-foreground">{academicProfile.educationLevel}</p>
            </div>
            <div className="space-y-1">
              <span className="font-medium text-foreground-soft">Preparation Status</span>
              <p className="font-semibold text-foreground">
                {academicProfile.prepStatus || 'Full-time Exam Aspirant'}
              </p>
            </div>
            <div className="space-y-1">
              <span className="font-medium text-foreground-soft">College / University (Optional)</span>
              <p className="font-semibold text-foreground">
                {academicProfile.collegeName || 'Not provided'}
              </p>
            </div>
            <div className="space-y-1">
              <span className="font-medium text-foreground-soft">Academic Stream / Course</span>
              <p className="font-semibold text-foreground">{academicProfile.stream}</p>
            </div>
            <div className="space-y-1">
              <span className="font-medium text-foreground-soft">Target Exam Year</span>
              <p className="font-semibold text-foreground">{academicProfile.graduationYear || 'Not set'}</p>
            </div>
            <div className="space-y-1">
              <span className="font-medium text-foreground-soft">Daily Study Target</span>
              <p className="font-semibold text-foreground">
                {academicProfile.studyHoursTarget} Hours / day ({academicProfile.dailyTargetMinutes} min)
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-border">
            <div className="space-y-2">
              <span className="text-xs font-medium text-foreground-soft">Active Subjects</span>
              <div className="flex flex-wrap gap-1.5">
                {academicProfile.selectedSubjectNames.map((sub) => (
                  <span
                    key={sub}
                    className="rounded-md bg-surface-hover px-2.5 py-1 text-xs text-foreground font-medium"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>

            {academicProfile.favoriteSubjectNames &&
              academicProfile.favoriteSubjectNames.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border/70">
                  <span className="text-xs font-medium text-foreground-soft">
                    Favorite Subjects
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {academicProfile.favoriteSubjectNames.map((sub) => (
                      <span
                        key={sub}
                        className="rounded-md border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs text-primary font-medium"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            {academicProfile.studyMotto && (
              <div className="space-y-1 pt-2 border-t border-border/70">
                <span className="text-xs font-medium text-foreground-soft">Study Motto</span>
                <p className="text-xs font-medium text-foreground">{academicProfile.studyMotto}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Study Activity */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
        
        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-bold text-foreground mb-4">
            Chronological Study Activity Timeline
          </h2>
          {activityTimeline.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center">
              <p className="text-xs font-semibold text-foreground">No Study Activity Logged Yet</p>
              <p className="mt-1 text-[11px] text-foreground-muted">
                This student account has not recorded any timer sessions, manual logs, or practice quiz attempts yet.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activityTimeline.map((item) => {
                const isTimer = item.type === 'focus_session';
                const isManual = item.type === 'manual_session';
                const isQuiz = item.type === 'quiz_attempt';
                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-lg border border-border/80 bg-background/50 p-3 text-xs"
                  >
                    <div
                      className={`flex size-7 shrink-0 items-center justify-center rounded-md ${
                        isTimer
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : isManual
                            ? 'bg-sky-500/10 text-sky-500'
                            : isQuiz
                              ? 'bg-violet-500/10 text-violet-500'
                              : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {isTimer ? (
                        <Clock className="size-3.5" />
                      ) : isManual ? (
                        <BookOpen className="size-3.5" />
                      ) : isQuiz ? (
                        <Target className="size-3.5" />
                      ) : (
                        <CheckCircle2 className="size-3.5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <p className="font-semibold text-foreground truncate">{item.title}</p>
                        <span className="text-[11px] text-foreground-muted shrink-0">
                          {new Date(item.timestamp).toLocaleString()}
                        </span>
                      </div>
                      {item.scorePercent !== undefined && (
                        <p className="text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                          Practice Arena Score: {item.scorePercent}%
                        </p>
                      )}
                      {item.durationSeconds && (
                        <p className="text-[11px] font-mono text-foreground-soft mt-0.5">
                          Duration: {formatDuration(item.durationSeconds)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </div>
      )}

      {/* Tab 4: Goals & Progress */}
      {activeTab === 'goals' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">Daily Target</span>
              <p className="mt-1 font-mono text-xl font-bold text-foreground">
                {goalsAndProgress.dailyTargetHours}h / day
              </p>
              <p className="mt-0.5 text-[11px] text-foreground-muted">
                {goalsAndProgress.dailyTargetMinutes} min daily goal
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">Weekly Target</span>
              <p className="mt-1 font-mono text-xl font-bold text-foreground">
                {goalsAndProgress.weeklyTargetHours}h / week
              </p>
              <p className="mt-0.5 text-[11px] text-foreground-muted">
                {goalsAndProgress.weeklyTargetMinutes} min weekly goal
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">Goals & Quizzes</span>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-500">
                {goalsAndProgress.completedGoalsCount} Goals · {goalsAndProgress.totalQuizzesAttempted} Quizzes
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <span className="text-xs text-foreground-soft font-medium">XP & Badges</span>
              <p className="mt-1 font-mono text-xl font-bold text-violet-500">
                Lv {goalsAndProgress.currentLevel} · {goalsAndProgress.totalXpEarned} XP
              </p>
              <p className="mt-0.5 text-[11px] text-foreground-muted">
                {goalsAndProgress.unlockedAchievementsCount}/{goalsAndProgress.totalAchievementsCount} unlocked
                {typeof goalsAndProgress.pinnedShowcaseBadgeCount === 'number' &&
                typeof goalsAndProgress.maxShowcaseSlots === 'number'
                  ? ` · ${goalsAndProgress.pinnedShowcaseBadgeCount}/${goalsAndProgress.maxShowcaseSlots} Showcase`
                  : ''}
              </p>
              {goalsAndProgress.equippedTitleName && (
                <p className="mt-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                  {goalsAndProgress.equippedTitleName}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground-soft mb-3">
              Subject Study Distribution
            </h2>
            {goalsAndProgress.subjectDistribution.length === 0 ? (
              <p className="text-xs text-foreground-muted">No subject session breakdown logged yet.</p>
            ) : (
              <div className="space-y-2">
                {goalsAndProgress.subjectDistribution.map((item) => (
                  <div key={item.subject} className="flex items-center justify-between text-xs py-1.5 border-b border-border/60">
                    <span className="font-medium text-foreground">{item.subject}</span>
                    <span className="font-mono text-foreground-soft">{formatDuration(item.seconds)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Audited Academic Profile Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="relative w-full max-w-lg rounded-xl border border-border bg-surface p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4.5 text-primary" />
                <h3 className="text-sm font-bold text-foreground">
                  Audited Academic Profile Edit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-foreground-muted hover:text-foreground"
                aria-label="Close dialog"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Academic Stream</label>
                <Input
                  value={editStream}
                  onChange={(e) => setEditStream(e.target.value)}
                  placeholder="e.g. Science, Commerce, Arts, Engineering"
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Target Year</label>
                  <Input
                    type="number"
                    value={editGraduationYear}
                    onChange={(e) => setEditGraduationYear(e.target.value)}
                    placeholder="2027"
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Daily Study Hours Target</label>
                  <Input
                    type="number"
                    step="0.5"
                    value={editTargetHours}
                    onChange={(e) => setEditTargetHours(e.target.value)}
                    placeholder="4"
                    className="text-xs"
                  />
                </div>
              </div>

              {/* Strict Audit Reason Requirement */}
              <div className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                <label className="font-bold text-amber-700 dark:text-amber-400">
                  Administrative Reason (Strictly Required for Audit Trail) *
                </label>
                <textarea
                  required
                  rows={2}
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Explain why this student's academic profile is being modified (e.g. student support request #102, correcting wrong stream)..."
                  className="w-full rounded-md border border-border bg-background p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              {editError && (
                <p className="text-xs font-semibold text-destructive">{editError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSaving || !editReason.trim()}
                >
                  <Save className="mr-1.5 size-3.5" />
                  {isSaving ? 'Saving...' : 'Save & Log Audit Entry'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
