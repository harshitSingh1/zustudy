import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Crown,
  DoorOpen,
  LogOut,
  MessageSquare,
  Plus,
  Send,
  Shield,
  Target,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { CommunityHeaderNav } from '../components/CommunityHeaderNav';
import { communityRepository } from '../repositories/communityRepository';
import { getCirclePermissionsForRole } from '../services/circlePermissions';
import { useCommunityStore } from '../stores/useCommunityStore';
import type {
  CommunityChatMessage,
  StudyCircleGoalRecord,
  StudyCircleJoinRequestRecord,
  StudyCircleMemberRecord,
  StudyCircleRecord,
  StudyCircleRole,
} from '../types/community';

export const StudyCircleDetailPage: React.FC = () => {
  const { circleId = '' } = useParams<{ circleId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const {
    currentUserId,
    rooms,
    initializeForUser,
    inviteToCircle,
    respondToCircleJoinRequest,
    leaveCircle,
    transferCircleOwnership,
    updateCircleMemberRole,
    removeCircleMember,
    createCircleGoal,
    contributeToCircleGoal,
    sendCircleMessage,
    deleteCircleMessage,
  } = useCommunityStore();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'discussion' | 'members' | 'rooms'
  >(location.pathname.endsWith('/members') ? 'members' : 'overview');

  const [circle, setCircle] = useState<StudyCircleRecord | null>(null);
  const [members, setMembers] = useState<StudyCircleMemberRecord[]>([]);
  const [messages, setMessages] = useState<CommunityChatMessage[]>([]);
  const [goals, setGoals] = useState<StudyCircleGoalRecord[]>([]);
  const [joinRequests, setJoinRequests] = useState<
    StudyCircleJoinRequestRecord[]
  >([]);

  const [messageInput, setMessageInput] = useState('');
  const [inviteeInput, setInviteeInput] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState(20);
  const [goalUnit, setGoalUnit] = useState<
    'sessions' | 'minutes' | 'questions' | 'topics' | 'days'
  >('sessions');

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const loadCircleDetails = useCallback(() => {
    const uid = user?.id || currentUserId || 'local_student';
    const found = communityRepository.getCircleById(uid, circleId);
    setCircle(found);
    if (!found) return;

    try {
      const mList = communityRepository.getCircleMembers(uid, circleId);
      setMembers(mList);
      const gList = communityRepository.listCircleGoals(uid, circleId);
      setGoals(gList);

      const myMember = mList.find((m) => m.userId === uid);
      if (myMember) {
        setMessages(communityRepository.listCircleMessages(uid, circleId));
        const perms = getCirclePermissionsForRole(myMember.role);
        if (perms.canApproveJoinRequests) {
          setJoinRequests(
            communityRepository.listCircleJoinRequests(uid, circleId),
          );
        } else {
          setJoinRequests([]);
        }
      }
    } catch {
      // non-member viewing public overview
    }
  }, [user?.id, currentUserId, circleId]);

  useEffect(() => {
    initializeForUser(
      user?.id || currentUserId || 'local_student',
      user?.fullName || 'Student',
    );
  }, [user?.id, user?.fullName, currentUserId, initializeForUser]);

  useEffect(() => {
    loadCircleDetails();
  }, [loadCircleDetails, location.pathname]);

  if (!circle) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <CommunityHeaderNav />
        <div className="rounded-xl border border-border bg-surface p-8 text-center shadow-card">
          <h2 className="text-lg font-bold text-foreground">
            Study Circle Not Found or Private
          </h2>
          <p className="mt-1 text-xs text-foreground-soft">
            This circle may be private or no longer active.
          </p>
          <Link
            to={ROUTES.communityCircles}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Study Circles</span>
          </Link>
        </div>
      </div>
    );
  }

  const myMemberRecord = members.find((m) => m.userId === currentUserId);
  const myPermissions = getCirclePermissionsForRole(
    myMemberRecord?.role ?? null,
  );
  const circleRooms = rooms.filter((r) => r.circleId === circle.id);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    try {
      sendCircleMessage(circle.id, messageInput);
      setMessageInput('');
      loadCircleDetails();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to send message.',
      );
    }
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    try {
      createCircleGoal(circle.id, {
        title: goalTitle,
        targetValue: Number(goalTarget) || 10,
        unit: goalUnit,
      });
      setGoalTitle('');
      setFeedbackBanner('Group accountability goal created.');
      loadCircleDetails();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to create circle goal.',
      );
    }
  };

  const handleInviteStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    try {
      inviteToCircle(circle.id, inviteeInput.trim());
      setInviteeInput('');
      setFeedbackBanner('Circle invitation sent.');
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to invite student.',
      );
    }
  };

  const handleLeaveCircle = () => {
    setErrorBanner(null);
    try {
      leaveCircle(circle.id);
      navigate(ROUTES.communityCircles);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Cannot leave Study Circle.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Circle Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs text-foreground-soft">
            <Link
              to={ROUTES.communityCircles}
              className="inline-flex items-center gap-1 text-sky-600 hover:underline dark:text-cyan-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Study Circles</span>
            </Link>
            <span>/</span>
            <span className="uppercase">{circle.visibility}</span>
            {myMemberRecord && (
              <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-700 dark:bg-cyan-500/20 dark:text-cyan-300">
                Role: {myMemberRecord.role}
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-foreground">{circle.name}</h1>
          <p className="mt-1 text-sm text-foreground-soft">
            {circle.description ||
              circle.studyObjective ||
              'Collaborative peer study circle'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={ROUTES.communityRoomCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
          >
            <DoorOpen className="h-4 w-4" />
            <span>Start Circle Focus Room</span>
          </Link>
          {myMemberRecord && (
            <button
              type="button"
              onClick={handleLeaveCircle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground-soft hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave Circle</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
            activeTab === 'overview'
              ? 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300'
              : 'border border-border bg-surface text-foreground-soft hover:text-foreground'
          }`}
        >
          <Target className="h-3.5 w-3.5" />
          <span>Overview & Goals ({goals.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('discussion')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
            activeTab === 'discussion'
              ? 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300'
              : 'border border-border bg-surface text-foreground-soft hover:text-foreground'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Group Discussion ({messages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
            activeTab === 'members'
              ? 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300'
              : 'border border-border bg-surface text-foreground-soft hover:text-foreground'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>
            Members & Roles ({members.length}/{circle.maxMembers})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('rooms')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
            activeTab === 'rooms'
              ? 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300'
              : 'border border-border bg-surface text-foreground-soft hover:text-foreground'
          }`}
        >
          <DoorOpen className="h-3.5 w-3.5" />
          <span>Focus Rooms ({circleRooms.length})</span>
        </button>
      </div>

      {errorBanner && (
        <div className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {feedbackBanner && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">
          <span>{feedbackBanner}</span>
          <button type="button" onClick={() => setFeedbackBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* OVERVIEW & SHARED ACCOUNTABILITY GOALS */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-card">
            <h2 className="text-sm font-bold text-foreground">Circle Guidelines</h2>
            <p className="whitespace-pre-line text-xs text-foreground-soft">
              {circle.groupRules ||
                'Respect fellow students and stay focused on academic milestones.'}
            </p>
            {circle.weeklyStudyTargetMinutes && (
              <div className="rounded-lg border border-border bg-surface-elevated p-3 text-xs">
                <div className="text-foreground-soft">Weekly Circle Target</div>
                <div className="mt-0.5 font-bold text-sky-700 dark:text-cyan-300">
                  {circle.weeklyStudyTargetMinutes} minutes / week
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-2">
            <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
              <h2 className="text-base font-bold text-foreground">
                Shared Accountability Goals
              </h2>
              <p className="text-xs text-foreground-soft">
                Aggregate group milestones without exposing private student
                analytics.
              </p>

              {myPermissions.canManageGroupGoals && (
                <form
                  onSubmit={handleCreateGoal}
                  className="mt-4 grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface-elevated p-3 sm:grid-cols-4"
                >
                  <input
                    type="text"
                    required
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="New group goal (e.g. Solve 100 PYQs)"
                    className="rounded border border-border bg-surface px-3 py-1.5 text-xs text-foreground sm:col-span-2"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(Number(e.target.value))}
                      className="w-20 rounded border border-border bg-surface px-2 py-1.5 text-xs text-foreground"
                    />
                    <select
                      value={goalUnit}
                      onChange={(e) =>
                        setGoalUnit(
                          e.target.value as
                            | 'sessions'
                            | 'minutes'
                            | 'questions'
                            | 'topics'
                            | 'days',
                        )
                      }
                      className="flex-1 rounded border border-border bg-surface px-2 py-1.5 text-xs text-foreground"
                    >
                      <option value="sessions">Sessions</option>
                      <option value="minutes">Minutes</option>
                      <option value="questions">Questions</option>
                      <option value="topics">Topics</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Goal</span>
                  </button>
                </form>
              )}

              {goals.length === 0 ? (
                <p className="mt-4 text-xs text-foreground-soft">
                  No group goals created yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {goals.map((goal) => {
                    const pct = Math.min(
                      100,
                      Math.round((goal.currentValue / goal.targetValue) * 100),
                    );
                    return (
                      <div
                        key={goal.id}
                        className="rounded-lg border border-border bg-surface-elevated p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">
                            {goal.title}
                          </span>
                          <span className="text-xs font-semibold text-sky-700 dark:text-cyan-300">
                            {goal.currentValue} / {goal.targetValue} {goal.unit}{' '}
                            ({pct}%)
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface">
                          <div
                            className="h-full bg-sky-600 transition-all dark:bg-cyan-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {myMemberRecord && goal.status !== 'completed' && (
                          <div className="mt-3 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                contributeToCircleGoal(goal.id, 1);
                                loadCircleDetails();
                              }}
                              className="rounded border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:border-cyan-500/40 dark:bg-cyan-500/10 dark:text-cyan-300"
                            >
                              + Log +1 {goal.unit}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GROUP DISCUSSION TAB */}
      {activeTab === 'discussion' && (
        <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <h2 className="text-base font-bold text-foreground">
            Moderated Study Discussion
          </h2>
          <p className="text-xs text-foreground-soft">
            Share syllabus notes, concept doubts, and session recaps. Raw HTML
            is stripped automatically.
          </p>

          <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto rounded-lg border border-border bg-surface-elevated p-4">
            {messages.length === 0 ? (
              <p className="text-center text-xs text-muted">
                No messages in this Study Circle yet. Start the academic
                discussion below!
              </p>
            ) : (
              messages.map((msg) => {
                const canDelete =
                  msg.senderId === currentUserId ||
                  myMemberRecord?.role === 'owner' ||
                  myMemberRecord?.role === 'admin' ||
                  myMemberRecord?.role === 'moderator';

                return (
                  <div
                    key={msg.id}
                    className="flex items-start justify-between rounded-lg border border-border bg-surface p-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sky-700 dark:text-cyan-300">
                          {msg.senderDisplayName}
                        </span>
                        <span className="text-[10px] text-muted">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 text-foreground">{msg.content}</p>
                    </div>
                    {canDelete && !msg.isDeleted && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteCircleMessage(msg.id, 'Removed in circle');
                          loadCircleDetails();
                        }}
                        title="Remove Message"
                        className="text-muted hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {myPermissions.canSendMessages && (
            <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
              <input
                type="text"
                required
                maxLength={2000}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Write a study update or question for the circle..."
                className="flex-1 rounded-lg border border-border bg-surface-elevated px-3.5 py-2 text-xs text-foreground"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Post</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* MEMBERS & ROLES TAB */}
      {activeTab === 'members' && (
        <div className="space-y-6">
          {/* Invite Member */}
          {(myPermissions.canInviteMembers || circle.allowMemberInvites) && (
            <form
              onSubmit={handleInviteStudent}
              className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label className="block text-xs font-medium text-foreground-soft">
                  Invite Student to Study Circle by User ID
                </label>
                <input
                  type="text"
                  required
                  value={inviteeInput}
                  onChange={(e) => setInviteeInput(e.target.value)}
                  placeholder="Enter student user ID"
                  className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950"
              >
                <UserPlus className="h-4 w-4" />
                <span>Send Invite</span>
              </button>
            </form>
          )}

          {/* Join Requests Queue */}
          {myPermissions.canApproveJoinRequests && joinRequests.length > 0 && (
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <h2 className="text-sm font-bold text-foreground">
                Pending Join Requests ({joinRequests.length})
              </h2>
              <div className="mt-3 space-y-2">
                {joinRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated p-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-foreground">
                        {req.requesterDisplayName}
                      </div>
                      {req.note && (
                        <div className="text-foreground-soft">{req.note}</div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          respondToCircleJoinRequest(req.id, 'approve');
                          loadCircleDetails();
                        }}
                        className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-1 text-emerald-700 dark:text-emerald-300"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          respondToCircleJoinRequest(req.id, 'reject');
                          loadCircleDetails();
                        }}
                        className="inline-flex items-center gap-1 rounded bg-surface px-2.5 py-1 text-foreground-soft"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Member Roster */}
          <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
            <h2 className="text-base font-bold text-foreground">
              Circle Member Roster ({members.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {members.map((m) => (
                <div
                  key={m.userId}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-surface-elevated p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-2.5">
                    {m.role === 'owner' ? (
                      <Crown className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Shield className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                    )}
                    <div>
                      <div className="text-xs font-bold text-foreground">
                        {m.displayName}{' '}
                        {m.userId === currentUserId && '(You)'}
                      </div>
                      <div className="text-[11px] uppercase text-foreground-soft">
                        {m.role}
                      </div>
                    </div>
                  </div>

                  {myMemberRecord && m.userId !== currentUserId && (
                    <div className="flex flex-wrap items-center gap-2">
                      {myMemberRecord.role === 'owner' && (
                        <>
                          <select
                            value={m.role}
                            onChange={(e) => {
                              updateCircleMemberRole(
                                circle.id,
                                m.userId,
                                e.target.value as StudyCircleRole,
                              );
                              loadCircleDetails();
                            }}
                            className="rounded border border-border bg-surface px-2 py-1 text-xs text-foreground"
                          >
                            <option value="admin">Admin</option>
                            <option value="moderator">Moderator</option>
                            <option value="member">Member</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              transferCircleOwnership(circle.id, m.userId);
                              loadCircleDetails();
                              setFeedbackBanner(
                                `Transferred circle ownership to ${m.displayName}.`,
                              );
                            }}
                            className="rounded border border-amber-500/40 px-2.5 py-1 text-[11px] text-amber-700 dark:text-amber-300"
                          >
                            Make Owner
                          </button>
                        </>
                      )}
                      {myPermissions.canRemoveMembers && m.role !== 'owner' && (
                        <button
                          type="button"
                          onClick={() => {
                            removeCircleMember(circle.id, m.userId);
                            loadCircleDetails();
                          }}
                          className="rounded border border-rose-500/40 px-2.5 py-1 text-[11px] text-rose-700 dark:text-rose-300"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CIRCLE FOCUS ROOMS TAB */}
      {activeTab === 'rooms' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Circle Collaborative Focus Rooms ({circleRooms.length})
            </h2>
            <Link
              to={ROUTES.communityRoomCreate}
              className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950"
            >
              + Create Circle Room
            </Link>
          </div>
          {circleRooms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-foreground-soft">
              No active Focus Rooms linked to this circle yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {circleRooms.map((room) => (
                <Link
                  key={room.id}
                  to={`/app/community/rooms/${room.id}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface p-4 shadow-card hover:border-sky-500/40"
                >
                  <div>
                    <div className="font-bold text-foreground">{room.name}</div>
                    <div className="text-xs text-foreground-soft">
                      {room.focusDurationMinutes}m focus /{' '}
                      {room.breakDurationMinutes}m break
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-sky-600 dark:text-cyan-400">
                    Enter Room →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
