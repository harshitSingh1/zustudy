import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Coffee,
  Copy,
  DoorOpen,
  Edit2,
  LogOut,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Trash2,
  UserPlus,
  Users,
  X,
  Check,
  BookOpen,
  AlertTriangle,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminStore } from '@/store/useAdminStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useFocusStore } from '@/store/useFocusStore';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { createDefaultAvatarConfig } from '@/services/gamification/rewardEngine';
import { communityRepository } from '../repositories/communityRepository';
import {
  buildSafePresencePayload,
  subscribeToStudyRoomRealtime,
  touchStudyRoomMembership,
} from '../services/roomPresenceService';
import {
  computeSharedTimerSnapshot,
  type SharedRoomHostAction,
} from '../services/sharedRoomTimerEngine';
import { useCommunityStore } from '../stores/useCommunityStore';
import type {
  CommunityChatMessage,
  SharedRoomSessionRecord,
  StudyRoomMemberRecord,
  StudyRoomRecord,
} from '../types/community';

export const StudyRoomWorkspacePage: React.FC = () => {
  const { t } = useTranslation();
  const { roomId = '' } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { isAdmin } = useAdminStore();
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);
  const onboardingProfile = useOnboardingStore((s) => s.profile);
  const loadOnboarding = useOnboardingStore((s) => s.load);
  const { logManualStudySession } = useFocusStore();

  const {
    currentUserId,
    myProfile,
    friends,
    incomingFriendRequests,
    outgoingFriendRequests,
    initializeForUser,
    syncRoomDetail,
    joinRoom,
    leaveRoom,
    controlRoomTimer,
    updateRoom,
    deleteRoom,
    sendRoomMessageConfirmed,
    inviteToRoom,
    setParticipantActiveSubject,
    recordRoomStudyMinutes,
    sendFriendRequestConfirmed,
  } = useCommunityStore();

  const [room, setRoom] = useState<StudyRoomRecord | null>(null);
  const [session, setSession] = useState<SharedRoomSessionRecord | null>(null);
  const [members, setMembers] = useState<StudyRoomMemberRecord[]>([]);
  const [messages, setMessages] = useState<CommunityChatMessage[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Three primary tabs: 'focus' (default) | 'participants' | 'discussion'
  const [activeTab, setActiveTab] = useState<'focus' | 'participants' | 'discussion'>('focus');

  // Chat input
  const [chatInput, setChatInput] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Invite friends dialog
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  // Edit Room Modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Delete Room Modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Subject study tracking state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [focusPhaseStartMs, setFocusPhaseStartMs] = useState<number | null>(null);

  // User enrolled subjects computed from repository or profile with sensible fallback
  const userEnrolledSubjects = useMemo(() => {
    if (subjectsWithMetrics && subjectsWithMetrics.length > 0) {
      return subjectsWithMetrics.map((sm) => ({
        id: sm.subject.id,
        name: sm.subject.name,
        subjectKey: sm.subject.subjectKey,
        category: String(sm.subject.category),
        colorKey: String(sm.subject.colorKey),
        iconKey: String(sm.subject.iconKey),
        priority: String(sm.subject.priority),
        dailyTargetMinutes: sm.subject.dailyTargetMinutes,
      }));
    }
    if (onboardingProfile?.subjects && onboardingProfile.subjects.length > 0) {
      return onboardingProfile.subjects.map((sub, idx) => ({
        id: sub.id || `profile-subject-${idx}`,
        name: sub.name,
        subjectKey: sub.subjectKey || sub.name.toLowerCase(),
        category: String(sub.category || 'core'),
        colorKey: String(sub.colorKey || 'sky'),
        iconKey: String(sub.iconKey || 'book'),
        priority: String(sub.priority || 'high'),
        dailyTargetMinutes: sub.dailyTargetMinutes || 60,
      }));
    }
    return [
      { id: 'sub-math', name: 'Mathematics', subjectKey: 'math', category: 'core', colorKey: 'sky', iconKey: 'calculator', priority: 'high', dailyTargetMinutes: 60 },
      { id: 'sub-phys', name: 'Physics', subjectKey: 'physics', category: 'core', colorKey: 'violet', iconKey: 'atom', priority: 'high', dailyTargetMinutes: 60 },
      { id: 'sub-chem', name: 'Chemistry', subjectKey: 'chemistry', category: 'core', colorKey: 'emerald', iconKey: 'flask', priority: 'medium', dailyTargetMinutes: 45 },
      { id: 'sub-eng', name: 'English & Verbal', subjectKey: 'english', category: 'humanities', colorKey: 'amber', iconKey: 'book', priority: 'medium', dailyTargetMinutes: 45 },
      { id: 'sub-gs', name: 'General Studies & GK', subjectKey: 'general_studies', category: 'competitive', colorKey: 'rose', iconKey: 'globe', priority: 'low', dailyTargetMinutes: 30 },
    ];
  }, [subjectsWithMetrics, onboardingProfile?.subjects]);

  const loadRoomState = useCallback(() => {
    const uid = user?.id || currentUserId || 'local_student';
    const foundRoom = communityRepository.getRoomById(uid, roomId);
    setRoom(foundRoom);
    if (!foundRoom) return;

    const foundSession = communityRepository.getRoomSession(roomId);
    setSession(foundSession);
    const joinedMembers = communityRepository.getRoomMembers(roomId);
    setMembers(joinedMembers);

    try {
      setMessages(communityRepository.listRoomMessages(uid, roomId));
    } catch {
      setMessages([]);
    }
  }, [user?.id, currentUserId, roomId]);

  useEffect(() => {
    const uid = user?.id || currentUserId || 'local_student';
    const name = user?.fullName || myProfile?.displayName || 'Student';
    initializeForUser(uid, name);
    void loadOnboarding();
    void loadSubjects();
  }, [user?.id, user?.fullName, currentUserId, myProfile?.displayName, initializeForUser, loadOnboarding, loadSubjects]);

  useEffect(() => {
    if (!roomId) return;
    try {
      joinRoom(roomId);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to join room.');
    }
    loadRoomState();
    void syncRoomDetail(roomId).then(() => {
      loadRoomState();
    });
  }, [roomId, currentUserId, joinRoom, loadRoomState, syncRoomDetail]);

  useEffect(() => {
    if (!roomId) return;
    if (activeTab === 'participants' || activeTab === 'discussion') {
      void syncRoomDetail(roomId).then(() => {
        loadRoomState();
      });
    }
  }, [activeTab, roomId, syncRoomDetail, loadRoomState]);

  // Clock tick & Auto-transition watcher
  useEffect(() => {
    const interval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      // Check auto-transition
      if (session && session.status === 'running' && session.phaseEndsAt) {
        const endsMs = new Date(session.phaseEndsAt).getTime();
        if (currentNow >= endsMs) {
          // Time expired! Auto transition
          const isHost = room?.hostId === currentUserId;
          // If we were in Focus phase and transitioning to break, commit study time
          if (session.phase === 'focus' && focusPhaseStartMs && selectedSubjectId) {
            const minutes = Math.max(1, Math.round((currentNow - focusPhaseStartMs) / (60 * 1000)));
            const sub = userEnrolledSubjects.find((s) => s.id === selectedSubjectId);
            const subName = sub?.name || 'General Studies';
            const nowIso = new Date().toISOString();

            recordRoomStudyMinutes({
              roomId,
              subjectId: selectedSubjectId,
              subjectName: subName,
              minutes,
              startedAt: new Date(focusPhaseStartMs).toISOString(),
              endedAt: nowIso,
            });

            // Commit session to personal focus records
            logManualStudySession({
              subjectId: selectedSubjectId,
              subjectName: subName,
              durationMinutes: minutes,
              localDate: nowIso.slice(0, 10),
              sessionTitle: `Study Room: ${room?.name ?? 'Room'}`,
            });
            setFocusPhaseStartMs(null);
          }

          // Trigger transition
          if (isHost) {
            const nextAction: SharedRoomHostAction =
              session.phase === 'focus' ? 'start_break' : 'next_focus_cycle';
            try {
              const updated = controlRoomTimer(roomId, nextAction, session.version);
              setSession(updated);
              if (nextAction === 'next_focus_cycle') {
                setFocusPhaseStartMs(Date.now());
              }
            } catch {
              // ignore race
            }
          }
        }
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [session, room, currentUserId, roomId, focusPhaseStartMs, selectedSubjectId, userEnrolledSubjects, recordRoomStudyMinutes, logManualStudySession, controlRoomTimer]);

  // Leaving via sidebar, browser back, or a link should also mark the
  // membership as left, not only clicking the explicit Leave button.
  // The pathname guard avoids React Strict Mode effect-cleanup false exits.
  useEffect(() => {
    const openedRoomId = roomId;
    return () => {
      if (!openedRoomId || typeof window === 'undefined') return;
      const expectedPath = '/app/community/rooms/' + openedRoomId;
      const path = window.location.pathname;
      if (path !== expectedPath && !path.startsWith(expectedPath + '/')) {
        useCommunityStore.getState().leaveRoom(openedRoomId);
      }
    };
  }, [roomId]);

  // Periodic server heartbeat prevents membership from remaining "joined"
  // indefinitely after a crash, tab close, or network loss. It never uses
  // beforeunload, which is unreliable on mobile and in modern browsers.
  useEffect(() => {
    if (!roomId || !user?.id) return;
    let cancelled = false;
    const pulse = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const result = await touchStudyRoomMembership(roomId);
        if (!cancelled && result.expiredCount > 0) {
          await syncRoomDetail(roomId);
          if (!cancelled) loadRoomState();
        }
      } catch (error) {
        console.warn('[room] Could not refresh server membership:', error);
      }
    };
    const initial = window.setTimeout(() => void pulse(), 1500);
    const interval = window.setInterval(() => void pulse(), 30_000);
    document.addEventListener('visibilitychange', pulse);
    return () => {
      cancelled = true;
      window.clearTimeout(initial);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', pulse);
    };
  }, [roomId, user?.id, syncRoomDetail, loadRoomState]);

  // Realtime subscription
  useEffect(() => {
    if (!roomId || !myProfile) return;
    const myMember = members.find((m) => m.userId === currentUserId);
    const presencePayload = buildSafePresencePayload({
      userId: currentUserId,
      displayName: myProfile.displayName,
      role: myMember?.role ?? 'participant',
      personalStudyGoal: myMember?.personalStudyGoal ?? null,
      showOnlinePresence: myProfile.showOnlinePresence,
    });

    const unsubscribe = subscribeToStudyRoomRealtime({
      roomId,
      currentUserPresence: presencePayload,
      onSessionUpdated: () => {
        void syncRoomDetail(roomId).then(() => loadRoomState());
      },
      onMembersUpdated: () => {
        void syncRoomDetail(roomId).then(() => loadRoomState());
      },
      onMessageReceived: () => {
        void syncRoomDetail(roomId).then(() => loadRoomState());
      },
    });

    return () => {
      unsubscribe();
    };
  }, [roomId, currentUserId, myProfile, members, loadRoomState, syncRoomDetail]);

  if (!room || !session) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <div className="rounded-2xl border-2 border-slate-900 bg-surface p-8 text-center shadow-[4px_4px_0px_0px_#0284c7] dark:border-sky-500/40">
          <h2 className="text-lg font-black text-foreground">Study Room Not Found or Ended</h2>
          <p className="mt-1 text-xs text-foreground-soft">
            This Study Room does not exist, has ended, or requires an active invitation.
          </p>
          <Link
            to={ROUTES.community}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-sky-500 px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0px_0px_#0284c7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Community</span>
          </Link>
        </div>
      </div>
    );
  }

  const snapshot = computeSharedTimerSnapshot(session, nowMs);
  const myMember = members.find((m) => m.userId === currentUserId);
  const isHost = room.hostId === currentUserId;
  const canControlTimer = isHost || myMember?.role === 'host' || myMember?.role === 'moderator' || isAdmin;

  const handleTimerAction = (action: SharedRoomHostAction) => {
    setErrorBanner(null);
    try {
      const updated = controlRoomTimer(room.id, action, session.version);
      setSession(updated);
      setNowMs(Date.now());

      if (action === 'start_focus' || action === 'next_focus_cycle') {
        setFocusPhaseStartMs(Date.now());
      } else if (action === 'pause' || action === 'start_break' || action === 'end_session') {
        // Track study time if focus was running
        if (focusPhaseStartMs && selectedSubjectId) {
          const minutes = Math.max(1, Math.round((Date.now() - focusPhaseStartMs) / (60 * 1000)));
          const sub = userEnrolledSubjects.find((s) => s.id === selectedSubjectId);
          const subName = sub?.name || 'General Studies';
          const nowIso = new Date().toISOString();

          recordRoomStudyMinutes({
            roomId: room.id,
            subjectId: selectedSubjectId,
            subjectName: subName,
            minutes,
            startedAt: new Date(focusPhaseStartMs).toISOString(),
            endedAt: nowIso,
          });

          logManualStudySession({
            subjectId: selectedSubjectId,
            subjectName: subName,
            durationMinutes: minutes,
            localDate: nowIso.slice(0, 10),
            sessionTitle: `Study Room: ${room.name}`,
          });
          setFocusPhaseStartMs(null);
        }
      }

      loadRoomState();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update shared timer.');
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setErrorBanner(null);
    const result = await sendRoomMessageConfirmed(room.id, chatInput);
    if (result.ok) {
      setChatInput('');
      loadRoomState();
    } else {
      setErrorBanner(result.error ?? 'Unable to send message.');
    }
  };

  const handleCopyRoomId = () => {
    navigator.clipboard.writeText(room.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    const sub = userEnrolledSubjects.find((s) => s.id === subjectId);
    setParticipantActiveSubject(room.id, subjectId || null, sub?.name || null);
    if (snapshot.phase === 'focus' && !focusPhaseStartMs) {
      setFocusPhaseStartMs(Date.now());
    }
  };

  const handleLeave = () => {
    leaveRoom(room.id);
    navigate(ROUTES.community);
  };

  const handleOpenEdit = () => {
    setEditName(room.name);
    setEditDescription(room.description);
    setIsEditOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      updateRoom(room.id, { name: editName, description: editDescription }, { isAdmin });
      setIsEditOpen(false);
      setFeedbackBanner('Room details updated.');
      loadRoomState();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update room.');
    }
  };

  const handleDeleteRoom = () => {
    try {
      deleteRoom(room.id, { isAdmin });
      navigate(ROUTES.community);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete room.');
    }
  };

  // Sort participants according to exact requirements:
  // 1) Host at top
  // 2) Others by XP descending
  // 3) Then by today's room study time descending
  // 4) Then alphabetically by name
  const sortedParticipants = [...members].sort((a, b) => {
    if (a.userId === room.hostId) return -1;
    if (b.userId === room.hostId) return 1;

    const aXp = a.userTotalXp ?? 0;
    const bXp = b.userTotalXp ?? 0;
    if (bXp !== aXp) return bXp - aXp;

    const aTime = a.todayStudyMinutes ?? 0;
    const bTime = b.todayStudyMinutes ?? 0;
    if (bTime !== aTime) return bTime - aTime;

    return a.displayName.localeCompare(b.displayName);
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* ROOM HEADER */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-slate-900 bg-surface p-5 shadow-[4px_4px_0px_0px_#0284c7] dark:border-sky-500/40 dark:shadow-[4px_4px_0px_0px_#38bdf8]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={ROUTES.community}
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:underline dark:text-cyan-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t('community.workspace.back') || 'Study Community'}</span>
              </Link>
              <span className="text-muted">•</span>
              <span className="font-mono text-xs font-bold text-foreground-soft">ID: {room.id}</span>
              <button
                type="button"
                onClick={handleCopyRoomId}
                title="Copy Room ID"
                className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-0.5 text-[10px] font-bold text-foreground hover:bg-surface-hover"
              >
                {copiedId ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedId ? (t('community.room.copied') || 'Copied') : (t('community.room.copyId') || 'Copy')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-foreground">{room.name}</h1>
              {(isHost || isAdmin) && (
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  title="Edit Description / Name"
                  className="rounded-lg p-1 text-foreground-soft hover:bg-surface-elevated hover:text-foreground"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <p className="text-xs text-foreground-soft">
              {t('community.workspace.host') || 'Host'}: <span className="font-bold text-foreground">{room.hostDisplayName}</span>
              {room.description && <span> · {room.description}</span>}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsInviteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-sky-500 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#0284c7] hover:bg-sky-600"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{t('community.workspace.inviteFriends') || 'Invite Friends'}</span>
            </button>
            {(isHost || isAdmin) && (
              <button
                type="button"
                onClick={() => setIsDeleteOpen(true)}
                title="Delete Room"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleLeave}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-bold text-foreground-soft hover:bg-surface-hover hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t('community.workspace.exitRoom') || 'Exit Room'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Banners */}
      {feedbackBanner && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
          <span>{feedbackBanner}</span>
          <button type="button" onClick={() => setFeedbackBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {errorBanner && (
        <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-800 dark:text-rose-300">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* THREE PRIMARY TABS: Focus Room | Participants | Discussion */}
      <div className="flex items-center gap-2 border-b-2 border-slate-900 pb-3 dark:border-sky-500/30">
        <button
          type="button"
          onClick={() => setActiveTab('focus')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all ${
            activeTab === 'focus'
              ? 'border-2 border-slate-900 bg-sky-500 text-white shadow-[2px_2px_0px_0px_#0284c7] dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300 dark:shadow-[2px_2px_0px_0px_#38bdf8]'
              : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
          }`}
        >
          <DoorOpen className="h-4 w-4" />
          <span>{t('community.tabs.focusRoom') || 'Focus Room'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('participants')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all ${
            activeTab === 'participants'
              ? 'border-2 border-slate-900 bg-violet-600 text-white shadow-[2px_2px_0px_0px_#7c3aed] dark:border-violet-400 dark:bg-violet-500/20 dark:text-violet-300 dark:shadow-[2px_2px_0px_0px_#8b5cf6]'
              : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>{t('community.tabs.participants') || 'Participants'} ({members.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('discussion')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all ${
            activeTab === 'discussion'
              ? 'border-2 border-slate-900 bg-emerald-600 text-white shadow-[2px_2px_0px_0px_#059669] dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300 dark:shadow-[2px_2px_0px_0px_#34d399]'
              : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>{t('community.tabs.discussion') || 'Discussion'} ({messages.length})</span>
        </button>
      </div>

      {/* TAB CONTENT */}

      {/* TAB 1: FOCUS ROOM (Multiplayer Timer + Individual Subject Tracker) */}
      {activeTab === 'focus' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left 2 Columns: Circular Glowing Ring Timer */}
          <div className="lg:col-span-2 space-y-6">
            <div className="relative overflow-hidden rounded-3xl border-2 border-sky-200 bg-gradient-to-br from-white via-sky-50/60 to-indigo-50/40 p-8 text-center text-slate-900 shadow-[6px_6px_0px_0px_#0284c7] dark:border-sky-400 dark:bg-gradient-to-br dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900 dark:text-white dark:shadow-[6px_6px_0px_0px_#38bdf8]">
              {/* Background ambient light effects */}
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-400/15 blur-3xl dark:bg-cyan-500/20" />
              <div className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-indigo-400/15 blur-3xl dark:bg-violet-500/25" />

              {/* Phase indicator badge */}
              <div
                role="status"
                aria-live="polite"
                className={`relative z-10 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-black uppercase tracking-wider ${
                  snapshot.phase === 'focus'
                    ? 'border-sky-400 bg-sky-100 text-sky-900 dark:border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-300'
                    : snapshot.phase === 'break'
                    ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <span>{t('community.workspace.phase') || 'Phase'}: {snapshot.phase}</span>
                <span>•</span>
                <span>{t('community.workspace.cycle') || 'Cycle'} #{snapshot.cycleNumber}</span>
              </div>

              {/* Circular Animation for Time Flow */}
              <div className="relative mx-auto mt-6 flex items-center justify-center">
                {/* Ambient pulse glow when timer is actively running */}
                {(snapshot.phase === 'focus' || snapshot.phase === 'break') && (
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 m-auto h-56 w-56 rounded-full blur-2xl transition-opacity animate-pulse ${
                      snapshot.phase === 'break'
                        ? 'bg-amber-400/20 dark:bg-amber-500/25'
                        : 'bg-sky-400/20 dark:bg-cyan-500/25'
                    }`}
                  />
                )}

                <svg
                  className="relative -rotate-90 transform"
                  width="280"
                  height="280"
                  viewBox="0 0 280 280"
                >
                  {/* Background track circle */}
                  <circle
                    cx="140"
                    cy="140"
                    r="115"
                    className="stroke-sky-100/90 dark:stroke-slate-800/80 transition-colors"
                    strokeWidth="14"
                    fill="transparent"
                  />
                  {/* Flowing animated progress ring */}
                  <circle
                    cx="140"
                    cy="140"
                    r="115"
                    className={`transition-all duration-1000 ease-linear ${
                      snapshot.phase === 'break'
                        ? 'stroke-amber-500 dark:stroke-amber-400'
                        : snapshot.phase === 'focus'
                        ? 'stroke-sky-500 dark:stroke-cyan-400'
                        : 'stroke-slate-300 dark:stroke-slate-600'
                    }`}
                    strokeWidth="14"
                    strokeDasharray={722.566}
                    strokeDashoffset={
                      722.566 - (722.566 * Math.max(0, Math.min(100, snapshot.progressPercent))) / 100
                    }
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>

                {/* Centered Countdown & Meta inside the circular ring */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                  <div
                    role="timer"
                    aria-live="polite"
                    aria-label={`Study room countdown ${snapshot.formattedCountdown}`}
                    data-testid="shared-room-countdown"
                    className="font-mono text-5xl font-black tracking-tight text-slate-900 dark:text-white sm:text-6xl"
                  >
                    {snapshot.formattedCountdown}
                  </div>
                  <span className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {snapshot.phase === 'focus'
                      ? t('community.workspace.deepFocus') || 'Deep Focus'
                      : snapshot.phase === 'break'
                      ? t('community.workspace.restBreak') || 'Rest Break'
                      : snapshot.phase === 'paused'
                      ? t('community.workspace.timerPaused') || 'Timer Paused'
                      : t('community.workspace.intervalReady') || 'Interval Ready'}
                  </span>
                  <span className="mt-0.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {t('community.workspace.elapsed', { percent: Math.round(snapshot.progressPercent) }) || `${Math.round(snapshot.progressPercent)}% elapsed`}
                  </span>
                </div>
              </div>

              <p className="relative z-10 mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                Configured: {session.focusDurationMinutes}m Focus / {session.breakDurationMinutes}m Break • Version v{session.version}
              </p>

              {/* Host Controls */}
              {canControlTimer ? (
                <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2.5 border-t border-slate-200/80 pt-6 dark:border-white/10">
                  {snapshot.phase === 'idle' && (
                    <button
                      type="button"
                      onClick={() => handleTimerAction('start_focus')}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-sky-500 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#0284c7] hover:bg-sky-400 dark:bg-cyan-400 dark:text-slate-950 dark:shadow-[2px_2px_0px_0px_#0284c7] dark:hover:bg-cyan-300"
                    >
                      <Play className="h-4 w-4" />
                      <span>{t('community.workspace.startFocus') || 'Start Focus Interval'}</span>
                    </button>
                  )}

                  {(snapshot.phase === 'focus' || snapshot.phase === 'break') && (
                    <button
                      type="button"
                      onClick={() => handleTimerAction('pause')}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-amber-500 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#d97706] hover:bg-amber-400 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
                    >
                      <Pause className="h-4 w-4" />
                      <span>{t('community.workspace.pauseTimer') || 'Pause Timer'}</span>
                    </button>
                  )}

                  {snapshot.phase === 'paused' && (
                    <button
                      type="button"
                      onClick={() => handleTimerAction('resume')}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-emerald-600 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#059669] hover:bg-emerald-500 dark:bg-emerald-400 dark:text-slate-950 dark:hover:bg-emerald-300"
                    >
                      <Play className="h-4 w-4" />
                      <span>{t('community.workspace.resumeTimer') || 'Resume Timer'}</span>
                    </button>
                  )}

                  {snapshot.phase !== 'completed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleTimerAction('start_break')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/80 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                      >
                        <Coffee className="h-4 w-4 text-amber-500 dark:text-amber-300" />
                        <span>{t('community.workspace.switchToBreak') || 'Switch to Break'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTimerAction('next_focus_cycle')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/80 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                      >
                        <RotateCcw className="h-4 w-4 text-sky-600 dark:text-cyan-300" />
                        <span>{t('community.workspace.nextCycle') || 'Next Focus Cycle'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTimerAction('end_session')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300 dark:hover:bg-rose-500/30"
                      >
                        <Square className="h-4 w-4" />
                        <span>{t('community.workspace.endSession') || 'End Session'}</span>
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="relative z-10 mt-5 text-xs text-slate-500 dark:text-slate-400">
                  {t('community.workspace.hostSynced', { host: room.hostDisplayName }) || `Timer is host-synchronized (${room.hostDisplayName}). You follow along automatically!`}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: "What are you studying?" individual subject tracker */}
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-sky-200 bg-white p-5 shadow-[4px_4px_0px_0px_#0284c7] dark:border-sky-500/40 dark:bg-surface">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-sky-700 dark:text-cyan-400">
                <BookOpen className="h-4 w-4" />
                <span>{t('community.workspace.whatAreYouStudying') || 'What are you studying?'}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-foreground-soft">
                {t('community.workspace.subjectDesc') || 'Select your enrolled subject to credit study minutes to your personal dashboard and streaks during focus phases.'}
              </p>

              <div className="mt-4 space-y-2">
                {userEnrolledSubjects.map((sub) => {
                  const isSelected = selectedSubjectId === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectSubject(sub.id)}
                      className={`flex w-full items-center justify-between rounded-xl border-2 p-3 text-left transition-all ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50 shadow-[2px_2px_0px_0px_#0284c7] dark:border-cyan-400 dark:bg-cyan-500/15'
                          : 'border-slate-200 bg-slate-50/70 hover:border-sky-300 hover:bg-sky-50/40 text-slate-800 dark:border-border dark:bg-surface-elevated dark:text-foreground dark:hover:border-border-strong'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-slate-900 dark:text-foreground">{sub.name}</div>
                        <div className="text-[10px] text-slate-500 dark:text-muted capitalize">
                          {sub.category || 'Core Subject'} • {sub.dailyTargetMinutes ? `${sub.dailyTargetMinutes}m daily target` : 'Daily Target'}
                        </div>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-sky-600 dark:text-cyan-400" />}
                    </button>
                  );
                })}
              </div>

              {selectedSubjectId ? (
                <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <span className="font-bold">{t('community.workspace.activeTracking') || 'Active Tracking'}: </span>
                  {t('community.workspace.activeTrackingMsg') || 'Focus minutes in this room will automatically record to'}{' '}
                  <span className="font-semibold underline">
                    {userEnrolledSubjects.find((s) => s.id === selectedSubjectId)?.name || 'your subject'}
                  </span>
                  .
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                  {t('community.workspace.selectSubjectPrompt') || 'Select a subject above to track your minutes.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PARTICIPANTS TAB */}
      {activeTab === 'participants' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-foreground">
              {t('community.tabs.participants') || 'Room Participants'} ({members.length}/{room.maxParticipants})
            </h3>
            <span className="text-xs text-foreground-soft">
              Ranked by XP and today&apos;s study time
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sortedParticipants.map((p) => {
              const isThisHost = p.userId === room.hostId;
              const isMe = p.userId === currentUserId;
              const isAlreadyFriend = friends.some(
                (f) => f.userAId === p.userId || f.userBId === p.userId,
              );
              const hasOutgoingPending = outgoingFriendRequests.some(
                (r) => r.recipientId === p.userId && r.status === 'pending',
              );
              const hasIncomingPending = incomingFriendRequests.some(
                (r) => r.senderId === p.userId && r.status === 'pending',
              );

              return (
                <div
                  key={p.userId}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-4 ${
                    isThisHost
                      ? 'border-indigo-600 bg-indigo-50/40 shadow-[3px_3px_0px_0px_#4f46e5] dark:border-indigo-400 dark:bg-indigo-950/20'
                      : 'border-slate-900 bg-surface shadow-[3px_3px_0px_0px_#0284c7] dark:border-sky-500/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0">
                      <StudentAvatarRenderer
                        config={p.avatarConfig ?? createDefaultAvatarConfig()}
                        size="md"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-black text-foreground">
                        <span className="truncate">{p.displayName}</span>
                        {isThisHost && (
                          <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                            {' '}{t('community.workspace.host') || 'Host'}
                          </span>
                        )}
                        {isMe && (
                          <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[9px] font-bold text-muted">
                            {t('community.workspace.youBadge') || 'You'}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-foreground-soft">
                        <span>Lv. {p.userLevel ?? 1}</span>
                        <span>•</span>
                        <span>{p.userTotalXp ?? 0} XP</span>
                        <span>•</span>
                        <span>{p.todayStudyMinutes ?? 0}m studied today</span>
                      </div>
                      {p.activeSubjectName && (
                        <div className="mt-1 text-[10px] font-bold text-sky-600 dark:text-cyan-400">
                          {t('community.workspace.studyingBadge') || 'Studying'}: {p.activeSubjectName}
                        </div>
                      )}
                    </div>
                  </div>

                  {!isMe && (
                    <div className="mt-3 border-t border-border pt-2">
                      {isAlreadyFriend ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          <Check className="h-3.5 w-3.5" />
                          <span>Friends</span>
                        </span>
                      ) : hasOutgoingPending ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                          <span>Friend Request Pending</span>
                        </span>
                      ) : hasIncomingPending ? (
                        <Link
                          to={ROUTES.communityFriendsRequests}
                          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          <span>Respond to Friend Request</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            setErrorBanner(null);
                            const result = await sendFriendRequestConfirmed(
                              p.userId,
                              `Met in Study Room "${room.name}"`,
                            );
                            if (result.ok) {
                              setFeedbackBanner(`Friend request sent to ${p.displayName}.`);
                            } else {
                              setErrorBanner(
                                result.error ?? `Could not send friend request to ${p.displayName}.`,
                              );
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:underline dark:text-cyan-400"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>{t('community.workspace.addFriendAction') || 'Add Friend'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: DISCUSSION TAB */}
      {activeTab === 'discussion' && (
        <div className="rounded-2xl border-2 border-slate-900 bg-surface p-5 shadow-[4px_4px_0px_0px_#059669] dark:border-emerald-500/40">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-sm font-black text-foreground">{t('community.tabs.discussion') || 'Study Room Chat'}</h3>
            <span className="text-[11px] text-muted">Strict academic moderation active</span>
          </div>

          <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto rounded-xl border border-border bg-surface-elevated p-4">
            {messages.length === 0 ? (
              <p className="text-center text-xs text-muted py-8">
                No messages yet. Post doubts, questions, or cheers during break intervals!
              </p>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="text-xs">
                  <span className="font-bold text-sky-600 dark:text-cyan-400">
                    {msg.senderDisplayName}:{' '}
                  </span>
                  <span className="text-foreground">{msg.content}</span>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
            <input
              type="text"
              required
              maxLength={2000}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={t('community.workspace.chatPlaceholder') || 'Ask a question or encourage your peers...'}
              className="flex-1 rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-xs text-foreground focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-emerald-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#059669] hover:bg-emerald-700"
            >
              <Send className="h-4 w-4" />
              <span>{t('community.workspace.send') || 'Send'}</span>
            </button>
          </form>
        </div>
      )}

      {/* INVITE FRIENDS DIALOG */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border-2 border-slate-900 bg-surface p-6 shadow-[6px_6px_0px_0px_#0284c7] dark:border-sky-400">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-black text-foreground">{t('community.workspace.inviteFriends') || 'Invite Friends to Room'}</h3>
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="rounded-lg p-1 text-foreground-soft hover:bg-surface-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {friends.length === 0 ? (
                <p className="text-xs text-muted text-center py-4">
                  You don&apos;t have any friends added yet. Share your Room ID: <span className="font-mono font-bold text-foreground">{room.id}</span>
                </p>
              ) : (
                friends.map((f) => {
                  const friendId = f.userAId === currentUserId ? f.userBId : f.userAId;
                  const friendName = f.friendDisplayName || (f.userAId === currentUserId ? f.userBDisplayName : f.userADisplayName) || 'Learner';

                  return (
                    <div
                      key={f.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated p-3 text-xs"
                    >
                      <span className="font-bold text-foreground">{friendName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorBanner(null);
                          void inviteToRoom(room.id, friendId)
                            .then(() => {
                              setFeedbackBanner(`Invitation delivered to ${friendName}.`);
                              setIsInviteOpen(false);
                            })
                            .catch((err) => setErrorBanner(
                              err instanceof Error ? err.message : 'Unable to deliver invitation.',
                            ));
                        }}
                        className="rounded-lg bg-sky-500 px-3 py-1 text-xs font-bold text-white hover:bg-sky-600"
                      >
                        {t('community.workspace.inviteFriends') || 'Invite'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* EDIT ROOM MODAL */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border-2 border-slate-900 bg-surface p-6 shadow-[6px_6px_0px_0px_#0284c7] dark:border-sky-400">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-black text-foreground">{t('community.modal.editTitle') || 'Edit Study Room'}</h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="rounded-lg p-1 text-foreground-soft hover:bg-surface-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="edit-study-room-name-input" className="block text-xs font-bold text-foreground">{t('community.modal.roomName') || 'Room Name'}</label>
                <input
                  id="edit-study-room-name-input"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
              </div>

              <div>
                <label htmlFor="edit-study-room-desc-input" className="block text-xs font-bold text-foreground">{t('community.modal.description') || 'Description / Etiquette'}</label>
                <textarea
                  id="edit-study-room-desc-input"
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-elevated"
                >
                  {t('community.modal.cancel') || 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="rounded-xl border-2 border-slate-900 bg-sky-500 px-5 py-2 text-xs font-bold text-white shadow-[2px_2px_0px_0px_#0284c7]"
                >
                  {t('community.modal.saveChanges') || 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE ROOM MODAL */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border-2 border-rose-600 bg-surface p-6 shadow-[6px_6px_0px_0px_#e11d48]">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
              <h3 className="text-base font-black">{t('community.modal.deleteTitle') || 'Delete Study Room?'}</h3>
            </div>
            <p className="mt-3 text-xs font-medium leading-relaxed text-foreground-soft">
              {t('community.modal.deleteConfirm') || 'Delete this Study Room? All room messages, invitations, memberships, and room history will be permanently deleted.'}
            </p>
            <div className="mt-2 rounded-lg bg-surface-elevated p-3 text-[11px] text-muted">
              Note: Your personal study logs, focus minutes, and earned XP are permanently preserved in your personal progress.
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-elevated"
              >
                {t('community.modal.cancel') || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleDeleteRoom}
                className="rounded-xl border-2 border-slate-900 bg-rose-600 px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#e11d48] hover:bg-rose-700"
              >
                {t('community.modal.deleteBtn') || 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
