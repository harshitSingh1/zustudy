import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  Check,
  DoorOpen,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { CommunityHeaderNav } from '../components/CommunityHeaderNav';
import { useCommunityStore } from '../stores/useCommunityStore';
import type {
  CommunityReportReason,
  CommunityReportTargetType,
  CommunityVisibility,
  FriendRequestPermission,
} from '../types/community';

export const CommunityHubPage: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { user } = useAuthStore();
  const { notifications } = useNotificationStore();

  const {
    currentUserId,
    myProfile,
    discoverableProfiles,
    friends,
    incomingFriendRequests,
    outgoingFriendRequests,
    blockedUsers,
    myCircles,
    discoverableCircles,
    circleInvitations,
    rooms,
    myReports,
    initializeForUser,
    refreshCommunityState,
    updateMyProfile,
    sendFriendRequest,
    respondToFriendRequest,
    cancelFriendRequest,
    removeFriend,
    blockUser,
    unblockUser,
    joinOpenCircle,
    respondToCircleInvitation,
    submitReport,
  } = useCommunityStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [examFilter, setExamFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Profile editor state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [examsInput, setExamsInput] = useState('');
  const [subjectsInput, setSubjectsInput] = useState('');
  const [visibilityInput, setVisibilityInput] =
    useState<CommunityVisibility>('members_only');
  const [discoverableInput, setDiscoverableInput] = useState(false);
  const [friendPermInput, setFriendPermInput] =
    useState<FriendRequestPermission>('everyone');
  const [presenceInput, setPresenceInput] = useState(true);

  // Direct friend request input
  const [targetUserIdInput, setTargetUserIdInput] = useState('');
  const [friendNoteInput, setFriendNoteInput] = useState('');

  // Report form state
  const [reportTargetType, setReportTargetType] =
    useState<CommunityReportTargetType>('profile');
  const [reportTargetId, setReportTargetId] = useState('');
  const [reportReason, setReportReason] =
    useState<CommunityReportReason>('spam');
  const [reportDescription, setReportDescription] = useState('');

  useEffect(() => {
    const uid = user?.id || currentUserId || 'local_student';
    const name = user?.fullName || myProfile?.displayName || 'Student';
    initializeForUser(uid, name);
  }, [user?.id, user?.fullName, currentUserId, myProfile?.displayName, initializeForUser]);

  useEffect(() => {
    if (myProfile) {
      setDisplayNameInput(myProfile.displayName);
      setBioInput(myProfile.bio ?? '');
      setExamsInput(myProfile.examInterests.join(', '));
      setSubjectsInput(myProfile.subjectInterests.join(', '));
      setVisibilityInput(myProfile.visibility);
      setDiscoverableInput(myProfile.isDiscoverable);
      setFriendPermInput(myProfile.allowFriendRequests);
      setPresenceInput(myProfile.showOnlinePresence);
    }
  }, [myProfile]);

  const handleFilterSearch = (e: React.FormEvent) => {
    e.preventDefault();
    refreshCommunityState({
      query: searchQuery,
      exam: examFilter,
      subject: subjectFilter,
      language: languageFilter,
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    try {
      updateMyProfile({
        displayName: displayNameInput,
        bio: bioInput || null,
        examInterests: examsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        subjectInterests: subjectsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        visibility: visibilityInput,
        isDiscoverable: discoverableInput,
        allowFriendRequests: friendPermInput,
        showOnlinePresence: presenceInput,
      });
      setIsEditingProfile(false);
      setFeedbackBanner('Community profile and privacy settings saved.');
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to update profile.',
      );
    }
  };

  const handleSendFriendRequestById = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setFeedbackBanner(null);
    try {
      sendFriendRequest(targetUserIdInput.trim(), friendNoteInput.trim() || null);
      setTargetUserIdInput('');
      setFriendNoteInput('');
      setFeedbackBanner('Study friend request sent.');
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Could not send friend request.',
      );
    }
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setFeedbackBanner(null);
    try {
      submitReport({
        targetType: reportTargetType,
        targetId: reportTargetId.trim(),
        reason: reportReason,
        description: reportDescription.trim() || null,
      });
      setReportTargetId('');
      setReportDescription('');
      setFeedbackBanner(
        'Safety report submitted. Our moderation log has recorded your report.',
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to submit safety report.',
      );
    }
  };

  const isDiscoverView = location.pathname.startsWith(ROUTES.communityDiscover);
  const isFriendsView = location.pathname.startsWith(ROUTES.communityFriends);
  const isInvitationsView = location.pathname.startsWith(
    ROUTES.communityInvitations,
  );
  const isNotificationsView = location.pathname.startsWith(
    ROUTES.communityNotifications,
  );
  const isReportsView = location.pathname.startsWith(ROUTES.communityReports);
  const isOverview =
    !isDiscoverView &&
    !isFriendsView &&
    !isInvitationsView &&
    !isNotificationsView &&
    !isReportsView;

  const communityNotifications = notifications.filter(
    (n) => n.category === 'community' || n.type === 'community_update',
  );

  const cloudConfigured = Boolean(getSupabaseClient());

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <Users className="h-4 w-4" />
            <span>{t('community.badge')}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {t('community.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {t('community.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsEditingProfile((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 hover:text-white"
          >
            <Shield className="h-4 w-4 text-cyan-400" />
            <span>{t('community.privacyButton')}</span>
          </button>
          <Link
            to={ROUTES.communityCircleCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Plus className="h-4 w-4" />
            <span>{t('community.createCircleCta')}</span>
          </Link>
          <Link
            to={ROUTES.communityRoomCreate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
          >
            <DoorOpen className="h-4 w-4" />
            <span>{t('community.createRoomCta')}</span>
          </Link>
        </div>
      </div>

      {/* Honest Backend & Privacy Status Notice */}
      <div className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-xs text-slate-300 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            <strong>Privacy Guard Active:</strong> Your email address, personal
            timetable, and private study analytics are never exposed to other
            students.
          </span>
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <span
            className={`h-2 w-2 rounded-full ${
              cloudConfigured ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span>
            {cloudConfigured
              ? 'Supabase Realtime Connected'
              : 'Local Workspace Mode (Connect Supabase for live multi-user sync)'}
          </span>
        </div>
      </div>

      {/* Sub-navigation */}
      <CommunityHeaderNav />

      {feedbackBanner && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <span>{feedbackBanner}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-emerald-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Community Profile & Privacy Drawer */}
      {isEditingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-xl border border-cyan-500/30 bg-slate-900/90 p-5"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Community Profile & Privacy Controls
              </h2>
              <p className="text-xs text-slate-400">
                Choose exactly what fellow students can see. Email and private
                study hours remain strictly private.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingProfile(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Public Display Name
              </label>
              <input
                type="text"
                required
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Profile Visibility
              </label>
              <select
                value={visibilityInput}
                onChange={(e) =>
                  setVisibilityInput(e.target.value as CommunityVisibility)
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="members_only">
                  Community & Circle Members Only
                </option>
                <option value="friends_only">Accepted Study Friends Only</option>
                <option value="opt_out">
                  Private / Opt-Out of Profile Viewing
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Target Exams (comma separated)
              </label>
              <input
                type="text"
                placeholder="JEE Advanced, NEET, UPSC, GATE"
                value={examsInput}
                onChange={(e) => setExamsInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Subjects of Interest (comma separated)
              </label>
              <input
                type="text"
                placeholder="Physics, Organic Chemistry, Calculus"
                value={subjectsInput}
                onChange={(e) => setSubjectsInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">
                Short Study Bio (Max 280 chars)
              </label>
              <input
                type="text"
                maxLength={280}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Preparing for upcoming mocks — morning focus sessions."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Who Can Send Friend Requests
              </label>
              <select
                value={friendPermInput}
                onChange={(e) =>
                  setFriendPermInput(e.target.value as FriendRequestPermission)
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="everyone">All Community Students</option>
                <option value="circle_members">
                  Fellow Study Circle Members Only
                </option>
                <option value="nobody">No One (Disable Friend Requests)</option>
              </select>
            </div>

            <div className="flex flex-col justify-center gap-2 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={discoverableInput}
                  onChange={(e) => setDiscoverableInput(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                />
                <span>Allow my profile to appear in student discovery</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={presenceInput}
                  onChange={(e) => setPresenceInput(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                />
                <span>Show my active presence inside Focus Rooms</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditingProfile(false)}
              className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Save Privacy & Profile
            </button>
          </div>
        </form>
      )}

      {/* OVERVIEW TAB */}
      {isOverview && (
        <div className="space-y-6">
          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">My Study Circles</div>
              <div className="mt-1 text-2xl font-bold text-white">
                {myCircles.length}
              </div>
              <Link
                to={ROUTES.communityCircles}
                className="mt-2 inline-block text-xs font-medium text-cyan-400 hover:underline"
              >
                Manage Circles →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Active Focus Rooms</div>
              <div className="mt-1 text-2xl font-bold text-white">
                {rooms.filter((r) => r.status !== 'ended').length}
              </div>
              <Link
                to={ROUTES.communityRooms}
                className="mt-2 inline-block text-xs font-medium text-cyan-400 hover:underline"
              >
                Browse Rooms →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Study Friends</div>
              <div className="mt-1 text-2xl font-bold text-white">
                {friends.length}
              </div>
              <Link
                to={ROUTES.communityFriends}
                className="mt-2 inline-block text-xs font-medium text-cyan-400 hover:underline"
              >
                {incomingFriendRequests.length > 0
                  ? `${incomingFriendRequests.length} Pending Requests →`
                  : 'View Connections →'}
              </Link>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Circle Invitations</div>
              <div className="mt-1 text-2xl font-bold text-white">
                {circleInvitations.length}
              </div>
              <Link
                to={ROUTES.communityInvitations}
                className="mt-2 inline-block text-xs font-medium text-cyan-400 hover:underline"
              >
                Open Invitations →
              </Link>
            </div>
          </div>

          {/* Two-column My Circles & Active Focus Rooms */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* My Study Circles */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  My Study Circles
                </h2>
                <Link
                  to={ROUTES.communityCircleCreate}
                  className="text-xs font-semibold text-cyan-400 hover:underline"
                >
                  + Create Circle
                </Link>
              </div>

              {myCircles.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-800 p-6 text-center">
                  <p className="text-sm font-medium text-slate-300">
                    You have not joined any Study Circles yet.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Create a circle for your target exam or discover open peer
                    groups.
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Link
                      to={ROUTES.communityCircleCreate}
                      className="rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
                    >
                      Create Study Circle
                    </Link>
                    <Link
                      to={ROUTES.communityDiscover}
                      className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300"
                    >
                      Discover Circles
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {myCircles.map((circle) => (
                    <Link
                      key={circle.id}
                      to={`/app/community/circles/${circle.id}`}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 hover:border-cyan-500/40"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">
                            {circle.name}
                          </span>
                          <span className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                            {circle.visibility}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                          {circle.description ||
                            circle.studyObjective ||
                            'Focused peer accountability group'}
                        </p>
                      </div>
                      <div className="text-right text-xs text-slate-400">
                        <div>
                          {circle.memberCount} / {circle.maxMembers} members
                        </div>
                        {circle.targetExam && (
                          <div className="text-cyan-400">{circle.targetExam}</div>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Collaborative Focus Rooms */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  Collaborative Focus Rooms
                </h2>
                <Link
                  to={ROUTES.communityRoomCreate}
                  className="text-xs font-semibold text-cyan-400 hover:underline"
                >
                  + Host Room
                </Link>
              </div>

              {rooms.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-800 p-6 text-center">
                  <p className="text-sm font-medium text-slate-300">
                    No active Focus Rooms right now.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Start a synchronized Pomodoro or deep-work room for your
                    circle or public peers.
                  </p>
                  <div className="mt-4">
                    <Link
                      to={ROUTES.communityRoomCreate}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
                    >
                      <DoorOpen className="h-3.5 w-3.5" />
                      <span>Start Focus Room</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {rooms.slice(0, 5).map((room) => (
                    <Link
                      key={room.id}
                      to={`/app/community/rooms/${room.id}`}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 hover:border-cyan-500/40"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">
                            {room.name}
                          </span>
                          <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
                            {room.focusDurationMinutes}m /{' '}
                            {room.breakDurationMinutes}m
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Host: {room.hostDisplayName} •{' '}
                          {room.subjectOrExam || 'General Focus'}
                        </p>
                      </div>
                      <div className="text-right text-xs text-slate-400">
                        <div>
                          {room.participantCount} / {room.maxParticipants}{' '}
                          joined
                        </div>
                        <div className="uppercase text-emerald-400">
                          {room.status}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DISCOVER TAB */}
      {isDiscoverView && (
        <div className="space-y-6">
          <form
            onSubmit={handleFilterSearch}
            className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-5"
          >
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-400">
                Search Circles or Students
              </label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by topic, exam, or name..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400">
                Target Exam
              </label>
              <input
                type="text"
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value)}
                placeholder="e.g. JEE, NEET, UPSC"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400">
                Subject
              </label>
              <input
                type="text"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                placeholder="e.g. Physics, Math"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-[11px] font-medium text-slate-400">
                  Language
                </label>
                <select
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                >
                  <option value="">All</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="hinglish">Hinglish</option>
                </select>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Filter
              </button>
            </div>
          </form>

          {/* Discoverable Public Study Circles */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-white">
              Discover Public Study Circles ({discoverableCircles.length})
            </h2>
            {discoverableCircles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                No matching public Study Circles found. Create one to start a
                new study group!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {discoverableCircles.map((circle) => (
                  <div
                    key={circle.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <Link
                          to={`/app/community/circles/${circle.id}`}
                          className="text-sm font-bold text-white hover:text-cyan-300"
                        >
                          {circle.name}
                        </Link>
                        <span className="rounded border border-slate-700 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                          {circle.joinPolicy.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {circle.description ||
                          circle.studyObjective ||
                          'Structured study circle'}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {circle.targetExam && (
                          <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                            {circle.targetExam}
                          </span>
                        )}
                        {circle.subjectTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
                      <span className="text-slate-400">
                        {circle.memberCount} / {circle.maxMembers} members
                      </span>
                      <div className="flex gap-2">
                        <Link
                          to={`/app/community/circles/${circle.id}`}
                          className="rounded-lg border border-slate-700 px-3 py-1 font-medium text-slate-200 hover:border-slate-600"
                        >
                          View
                        </Link>
                        {circle.joinPolicy === 'open' && (
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                joinOpenCircle(circle.id);
                                setFeedbackBanner(`Joined ${circle.name}!`);
                              } catch (err) {
                                setErrorBanner(
                                  err instanceof Error
                                    ? err.message
                                    : 'Could not join circle.',
                                );
                              }
                            }}
                            className="rounded-lg bg-cyan-500 px-3 py-1 font-semibold text-slate-950 hover:bg-cyan-400"
                          >
                            Join Circle
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Opted-in Discoverable Students */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-white">
              Opted-In Study Peers ({discoverableProfiles.length})
            </h2>
            {discoverableProfiles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                No opted-in student profiles match your current filter. Students
                only appear here when they explicitly enable profile
                discoverability.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {discoverableProfiles.map((peer) => (
                  <div
                    key={peer.userId}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">
                          {peer.displayName}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-400">
                          {peer.preferredLanguage}
                        </span>
                      </div>
                      {peer.bio && (
                        <p className="mt-1 text-xs text-slate-400">{peer.bio}</p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-1">
                        {peer.examInterests.map((exam) => (
                          <span
                            key={exam}
                            className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] text-cyan-300"
                          >
                            {exam}
                          </span>
                        ))}
                        {peer.subjectInterests.map((sub) => (
                          <span
                            key={sub}
                            className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            sendFriendRequest(peer.userId);
                            setFeedbackBanner(
                              `Friend request sent to ${peer.displayName}.`,
                            );
                          } catch (err) {
                            setErrorBanner(
                              err instanceof Error
                                ? err.message
                                : 'Cannot send request.',
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Add Study Friend</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          blockUser(peer.userId, 'Blocked from discovery');
                          setFeedbackBanner(`Blocked ${peer.displayName}.`);
                        }}
                        className="text-xs text-slate-500 hover:text-rose-400"
                      >
                        Block
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FRIENDS & REQUESTS TAB */}
      {isFriendsView && (
        <div className="space-y-6">
          {/* Send request by student ID */}
          <form
            onSubmit={handleSendFriendRequestById}
            className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-300">
                Connect with a Study Partner by User ID
              </label>
              <input
                type="text"
                required
                value={targetUserIdInput}
                onChange={(e) => setTargetUserIdInput(e.target.value)}
                placeholder="Enter peer student ID (e.g. student_arjun)"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-300">
                Study Note (optional)
              </label>
              <input
                type="text"
                value={friendNoteInput}
                onChange={(e) => setFriendNoteInput(e.target.value)}
                placeholder="Let's prepare for Physics mock tests together"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              <UserPlus className="h-4 w-4" />
              <span>Send Request</span>
            </button>
          </form>

          {/* Incoming & Outgoing Requests */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <h2 className="text-sm font-bold text-white">
                Incoming Friend Requests ({incomingFriendRequests.length})
              </h2>
              {incomingFriendRequests.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">
                  No pending incoming friend requests.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {incomingFriendRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {req.senderDisplayName}
                        </div>
                        {req.message && (
                          <div className="text-[11px] text-slate-400">
                            “{req.message}”
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            respondToFriendRequest(req.id, 'accept')
                          }
                          className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondToFriendRequest(req.id, 'decline')
                          }
                          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Decline</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <h2 className="text-sm font-bold text-white">
                Sent Friend Requests ({outgoingFriendRequests.length})
              </h2>
              {outgoingFriendRequests.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">
                  No pending outgoing requests.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {outgoingFriendRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          To: {req.recipientDisplayName} ({req.recipientId})
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Status: Pending
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => cancelFriendRequest(req.id)}
                        className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
                      >
                        Cancel Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Accepted Friends List */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="text-sm font-bold text-white">
              My Study Friends ({friends.length})
            </h2>
            {friends.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                You have not added any study friends yet. Connect with peers
                from your Study Circles or the Discover tab.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {friends.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{f.friendDisplayName}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {f.friendExamInterests.join(', ') || 'Study Peer'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => removeFriend(f.friendUserId)}
                        title="Remove Friend"
                        className="rounded border border-slate-800 p-1.5 text-slate-400 hover:text-rose-400"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* INVITATIONS TAB */}
      {isInvitationsView && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="text-base font-bold text-white">
            Study Circle Invitations ({circleInvitations.length})
          </h2>
          {circleInvitations.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              You have no pending Study Circle invitations.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {circleInvitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-4"
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      {inv.circleName}
                    </div>
                    <div className="text-xs text-slate-400">
                      Invited by {inv.inviterDisplayName}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        respondToCircleInvitation(inv.id, 'accept')
                      }
                      className="rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      Accept & Join
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        respondToCircleInvitation(inv.id, 'decline')
                      }
                      className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs text-slate-300"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* NOTIFICATIONS TAB */}
      {isNotificationsView && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-bold text-white">
              Community Activity Notifications ({communityNotifications.length})
            </h2>
          </div>
          {communityNotifications.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              No community notifications yet. Friend requests, circle
              invitations, and focus room alerts appear here.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {communityNotifications.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-3.5"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{n.titleKey}</div>
                    <div className="text-xs text-slate-400">{n.descriptionKey}</div>
                  </div>
                  {n.actionUrl && (
                    <Link
                      to={n.actionUrl}
                      className="text-xs font-semibold text-cyan-400 hover:underline"
                    >
                      {n.actionLabelKey || 'Open'}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SAFETY & REPORTS TAB */}
      {isReportsView && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSubmitReport}
            className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5"
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-bold text-white">
                Report Community Abuse or Safety Concern
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Help keep ZUSTUDY distraction-free and respectful. Reports are
              strictly confidential and only accessible to trusted moderators.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                What are you reporting?
              </label>
              <select
                value={reportTargetType}
                onChange={(e) =>
                  setReportTargetType(
                    e.target.value as CommunityReportTargetType,
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="profile">User Profile</option>
                <option value="circle">Study Circle</option>
                <option value="message">Group or Room Message</option>
                <option value="room">Focus Room</option>
                <option value="participant">Room Participant</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Target ID or Name
              </label>
              <input
                type="text"
                required
                value={reportTargetId}
                onChange={(e) => setReportTargetId(e.target.value)}
                placeholder="Enter message ID, circle ID, or user ID"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Reason
              </label>
              <select
                value={reportReason}
                onChange={(e) =>
                  setReportReason(e.target.value as CommunityReportReason)
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="spam">Spam or Promotional Links</option>
                <option value="harassment">Harassment or Bullying</option>
                <option value="inappropriate_content">
                  Inappropriate or Off-Topic Content
                </option>
                <option value="impersonation">Impersonation</option>
                <option value="suspicious_activity">Suspicious Activity</option>
                <option value="other">Other Safety Issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Additional Details (optional)
              </label>
              <textarea
                rows={3}
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Provide brief context for moderators..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              Submit Confidential Report
            </button>
          </form>

          <div className="space-y-6">
            {/* My Submitted Reports */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-sm font-bold text-white">
                My Submitted Reports ({myReports.length})
              </h2>
              {myReports.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">
                  You have not submitted any safety reports.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {myReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold uppercase text-amber-300">
                          {rep.targetType} • {rep.reason.replace('_', ' ')}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                          {rep.status}
                        </span>
                      </div>
                      <div className="mt-1 text-slate-400">
                        Target: {rep.targetId}
                      </div>
                      {rep.description && (
                        <div className="mt-1 text-slate-300">
                          {rep.description}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Blocked Users */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-sm font-bold text-white">
                Blocked Users ({blockedUsers.length})
              </h2>
              {blockedUsers.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">
                  You have no blocked users.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {blockedUsers.map((b) => (
                    <div
                      key={b.blockedId}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">
                          {b.blockedDisplayName || b.blockedId}
                        </span>
                        {b.reason && (
                          <span className="ml-2 text-slate-400">
                            ({b.reason})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => unblockUser(b.blockedId)}
                        className="rounded border border-slate-700 px-2.5 py-1 text-slate-300 hover:text-white"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
