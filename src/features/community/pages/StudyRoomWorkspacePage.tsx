import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Coffee,
  Lock,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
  Unlock,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { communityRepository } from '../repositories/communityRepository';
import {
  buildSafePresencePayload,
  subscribeToStudyRoomRealtime,
  type RealtimeChannelConnectionState,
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
  const { roomId = '' } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const {
    currentUserId,
    myProfile,
    initializeForUser,
    joinRoom,
    leaveRoom,
    controlRoomTimer,
    setRoomLockState,
    removeRoomParticipant,
    sendRoomMessage,
  } = useCommunityStore();

  const [room, setRoom] = useState<StudyRoomRecord | null>(null);
  const [session, setSession] = useState<SharedRoomSessionRecord | null>(null);
  const [members, setMembers] = useState<StudyRoomMemberRecord[]>([]);
  const [messages, setMessages] = useState<CommunityChatMessage[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeChannelConnectionState>('backend_unavailable');

  const [personalGoalInput, setPersonalGoalInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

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
  }, [user?.id, user?.fullName, currentUserId, myProfile?.displayName, initializeForUser]);

  useEffect(() => {
    if (!roomId) return;
    try {
      joinRoom(roomId);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to join room.',
      );
    }
    loadRoomState();
  }, [roomId, currentUserId, joinRoom, loadRoomState]);

  // 1-second authoritative clock tick (derived from session timestamps)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Realtime subscription with automatic cleanup on unmount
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
      onSessionUpdated: () => loadRoomState(),
      onMessageReceived: () => loadRoomState(),
      onStatusChanged: (status) => setRealtimeStatus(status),
    });

    return () => {
      unsubscribe();
    };
  }, [roomId, currentUserId, myProfile, members, loadRoomState]);

  if (!room || !session) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center">
          <h2 className="text-lg font-bold text-white">
            Focus Room Not Found or Ended
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            This collaborative focus room is unavailable or requires Study
            Circle membership.
          </p>
          <Link
            to={ROUTES.communityRooms}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Focus Rooms</span>
          </Link>
        </div>
      </div>
    );
  }

  const snapshot = computeSharedTimerSnapshot(session, nowMs);
  const myMember = members.find((m) => m.userId === currentUserId);
  const canControlTimer =
    room.hostId === currentUserId ||
    myMember?.role === 'host' ||
    myMember?.role === 'moderator';

  const handleTimerAction = (action: SharedRoomHostAction) => {
    setErrorBanner(null);
    try {
      const updated = controlRoomTimer(room.id, action, session.version);
      setSession(updated);
      setNowMs(Date.now());
      loadRoomState();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to update shared timer.',
      );
    }
  };

  const handleSetPersonalGoal = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      joinRoom(room.id, personalGoalInput);
      setPersonalGoalInput('');
      loadRoomState();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to update session goal.',
      );
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    try {
      sendRoomMessage(room.id, chatInput);
      setChatInput('');
      loadRoomState();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to send room message.',
      );
    }
  };

  const handleLeaveRoom = () => {
    leaveRoom(room.id);
    navigate(ROUTES.communityRooms);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Room Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-4 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <Link
              to={ROUTES.communityRooms}
              className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Focus Rooms</span>
            </Link>
            <span>•</span>
            <span className="uppercase">{room.roomType}</span>
            <span>•</span>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
              Sync: {realtimeStatus.replace('_', ' ')}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">{room.name}</h1>
          <p className="text-xs text-slate-400">
            Host: {room.hostDisplayName} •{' '}
            {room.subjectOrExam || 'Focused Academic Study'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canControlTimer && (
            <button
              type="button"
              onClick={() => {
                setRoomLockState(room.id, !room.isLocked);
                loadRoomState();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500/40"
            >
              {room.isLocked ? (
                <>
                  <Unlock className="h-3.5 w-3.5 text-amber-400" />
                  <span>Unlock Room</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Lock Room</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleLeaveRoom}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Leave Room</span>
          </button>
        </div>
      </div>

      {/* Personal Analytics Separation Notice */}
      <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cyan-400" />
          <span>
            <strong>Analytics Integrity:</strong> Shared Focus Room timers are
            for group synchronization only and never artificially inflate your
            private Focus Timer analytics.
          </span>
        </div>
        <Link
          to={ROUTES.focus}
          className="font-semibold text-cyan-400 hover:underline"
        >
          Personal Focus Timer →
        </Link>
      </div>

      {errorBanner && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            aria-label="Dismiss error alert"
            onClick={() => setErrorBanner(null)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Authoritative Shared Countdown & Host Controls */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 text-center sm:p-8">
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300"
            >
              <span>Phase: {snapshot.phase}</span>
              <span>•</span>
              <span>Cycle #{snapshot.cycleNumber}</span>
            </div>

            <div
              role="timer"
              aria-live="polite"
              aria-atomic="true"
              aria-label={`Shared focus room countdown ${snapshot.formattedCountdown}`}
              data-testid="shared-room-countdown"
              className="mt-5 font-mono text-6xl font-extrabold tracking-tight text-white sm:text-7xl"
            >
              {snapshot.formattedCountdown}
            </div>

            <div className="mx-auto mt-4 h-2 max-w-md overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-cyan-500 transition-all"
                style={{ width: `${snapshot.progressPercent}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-slate-400">
              Configured: {session.focusDurationMinutes}m Focus /{' '}
              {session.breakDurationMinutes}m Break • Version v{session.version}
            </p>

            {/* Host / Moderator Timer Controls */}
            {canControlTimer ? (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 border-t border-slate-800 pt-5">
                {snapshot.phase === 'idle' && (
                  <button
                    type="button"
                    onClick={() => handleTimerAction('start_focus')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                  >
                    <Play className="h-4 w-4" />
                    <span>Start Focus Interval</span>
                  </button>
                )}

                {(snapshot.phase === 'focus' || snapshot.phase === 'break') && (
                  <button
                    type="button"
                    onClick={() => handleTimerAction('pause')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Pause className="h-4 w-4" />
                    <span>Pause Timer</span>
                  </button>
                )}

                {snapshot.phase === 'paused' && (
                  <button
                    type="button"
                    onClick={() => handleTimerAction('resume')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <Play className="h-4 w-4" />
                    <span>Resume Timer</span>
                  </button>
                )}

                {snapshot.phase !== 'completed' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleTimerAction('start_break')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/40"
                    >
                      <Coffee className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Switch to Break</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTimerAction('next_focus_cycle')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/40"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Next Focus Cycle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTimerAction('end_session')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300"
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>End Session</span>
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="mt-5 text-xs text-slate-400">
                Synchronized with Room Host ({room.hostDisplayName}). Only the
                host or room moderator can change timer phases.
              </div>
            )}
          </div>

          {/* Personal Session Intention */}
          <form
            onSubmit={handleSetPersonalGoal}
            className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={personalGoalInput}
              onChange={(e) => setPersonalGoalInput(e.target.value)}
              placeholder={
                myMember?.personalStudyGoal
                  ? `Current intention: ${myMember.personalStudyGoal}`
                  : 'Set your personal study target for this room session...'
              }
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-lg bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/30"
            >
              Update Intention
            </button>
          </form>

          {/* Room Discussion Chat */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="text-sm font-bold text-white">
              Focus Room Check-in Chat
            </h2>
            {!room.chatEnabled ? (
              <p className="mt-2 text-xs text-slate-400">
                Chat is disabled in this quiet study room.
              </p>
            ) : (
              <>
                <div className="mt-3 max-h-60 space-y-2 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-3">
                  {messages.length === 0 ? (
                    <p className="text-center text-xs text-slate-500">
                      Share your current study task or encourage fellow peers
                      during break intervals.
                    </p>
                  ) : (
                    messages.map((msg) => (
                      <div key={msg.id} className="text-xs">
                        <span className="font-bold text-cyan-300">
                          {msg.senderDisplayName}:{' '}
                        </span>
                        <span className="text-slate-200">{msg.content}</span>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={2000}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Post a brief study check-in..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Active Room Participants & Host Moderation */}
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white">
                Participants ({members.length}/{room.maxParticipants})
              </h2>
            </div>
          </div>

          <div className="space-y-2.5">
            {members.map((p) => (
              <div
                key={p.userId}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-white">
                    <span>{p.displayName}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-cyan-300">
                      {p.role}
                    </span>
                  </div>
                  {p.personalStudyGoal && (
                    <div className="mt-1 text-[11px] text-slate-400">
                      Goal: {p.personalStudyGoal}
                    </div>
                  )}
                </div>

                {canControlTimer && p.userId !== room.hostId && (
                  <button
                    type="button"
                    onClick={() => {
                      removeRoomParticipant(
                        room.id,
                        p.userId,
                        'Removed by room host',
                      );
                      loadRoomState();
                    }}
                    title="Remove Participant"
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {room.roomRules && (
            <div className="border-t border-slate-800 pt-4">
              <div className="text-xs font-bold text-slate-300">
                Room Etiquette
              </div>
              <p className="mt-1 text-xs text-slate-400">{room.roomRules}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
