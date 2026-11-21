import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  DoorOpen,
  Plus,
  Search,
  Users,
  Mail,
  UserPlus,
  ShieldCheck,
  Clock,
  Lock,
  Globe,
  Trash2,
  Edit2,
  AlertTriangle,
  X,
  Check,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useAdminStore } from '@/store/useAdminStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { useTranslation } from '@/hooks/useTranslation';
import { ProBadge } from '@/components/membership/ProBadge';
import { UsageLimitIndicator } from '@/components/membership/UsageLimitIndicator';
import { UpgradePrompt } from '@/components/membership/UpgradePrompt';
import {
  FREE_MAX_ACTIVE_STUDY_ROOMS,
  PRO_MAX_ACTIVE_STUDY_ROOMS,
} from '@/services/membership/membershipPolicy';
import { useCommunityStore } from '../stores/useCommunityStore';
import { CommunityHeader } from '../components/CommunityHeader';
import type { StudyRoomRecord } from '../types/community';

export const CommunityHubPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const { isAdmin } = useAdminStore();
  const isProMember = useMembershipStore((s) => s.entitlements.isPro);
  const openProFeatureDialog = useMembershipStore((s) => s.openProFeatureDialog);

  const {
    currentUserId,
    myProfile,
    discoverRooms,
    myCreatedRooms,
    myJoinedRooms,
    publicCreatedCount,
    privateCreatedCount,
    friends,
    incomingFriendRequests,
    outgoingFriendRequests,
    roomInvitationsReceived,
    roomInvitationsSent,
    overviewMetrics,
    initializeForUser,
    refreshCommunityState,
    createRoom,
    updateRoom,
    deleteRoom,
    sendFriendRequestByStudentId,
    respondToFriendRequest,
    cancelFriendRequest,
    removeFriend,
    respondToRoomInvitation,
    cancelRoomInvitation,
  } = useCommunityStore();

  // Navigation tab: 'discover' | 'my_rooms' | 'friends' | 'invitations'
  const [activeTab, setActiveTab] = useState<'discover' | 'my_rooms' | 'friends' | 'invitations'>('discover');
  useEffect(() => {
    const tab = new URLSearchParams(location.search).get('tab');
    if (tab === 'invitations' || tab === 'friends' || tab === 'my_rooms' || tab === 'discover') {
      setActiveTab(tab);
    }
  }, [location.search]);

  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Create Room modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createVisibility, setCreateVisibility] = useState<'public' | 'private'>('public');
  const [createFocusMinutes, setCreateFocusMinutes] = useState(25);
  const [createBreakMinutes, setCreateBreakMinutes] = useState(5);

  // Edit Room modal state
  const [editingRoom, setEditingRoom] = useState<StudyRoomRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editVisibility, setEditVisibility] = useState<'public' | 'private'>('public');
  const [editFocusMinutes, setEditFocusMinutes] = useState(25);
  const [editBreakMinutes, setEditBreakMinutes] = useState(5);

  // Delete Room confirmation modal state
  const [deletingRoom, setDeletingRoom] = useState<StudyRoomRecord | null>(null);

  // Add Friend state
  const [targetFriendId, setTargetFriendId] = useState('');
  const [friendMessage, setFriendMessage] = useState('');
  const [myStudentId, setMyStudentId] = useState<string | null>(null);

  useEffect(() => {
    const uid = user?.id || currentUserId || 'local_student';
    const name = user?.fullName || myProfile?.displayName || 'Student';
    initializeForUser(uid, name);
  }, [user?.id, user?.fullName, currentUserId, myProfile?.displayName, initializeForUser]);

  // Global online indicators are derived from short-lived server heartbeats.
  // Refresh while Friends is open, even if no friendship event fires.
  useEffect(() => {
    if (activeTab !== 'friends' || !user?.id) return;
    const refresh = () => {
      void useCommunityStore.getState().syncCommunityFromSupabase();
    };
    refresh();
    const interval = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(interval);
  }, [activeTab, user?.id]);

  useEffect(() => {
    if (activeTab !== 'friends' || !user?.id) return;
    const client = getSupabaseClient();
    if (!client) return;
    let cancelled = false;
    void client.rpc('get_my_permanent_student_id').then(({ data, error }) => {
      if (!cancelled && !error) setMyStudentId(data);
    });
    return () => { cancelled = true; };
  }, [activeTab, user?.id]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    refreshCommunityState({ query: searchQuery });
  };

  const totalActiveOwnedRooms = publicCreatedCount + privateCreatedCount;
  const maxAllowedRooms = isProMember
    ? PRO_MAX_ACTIVE_STUDY_ROOMS
    : FREE_MAX_ACTIVE_STUDY_ROOMS;

  const handleOpenCreate = () => {
    setErrorBanner(null);
    setCreateName('');
    setCreateDescription('');
    setCreateVisibility('public');
    setCreateFocusMinutes(25);
    setCreateBreakMinutes(5);
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setFeedbackBanner(null);
    try {
      const res = createRoom(
        {
          name: createName,
          description: createDescription,
          visibility: createVisibility,
          roomType: createVisibility,
          focusDurationMinutes: createFocusMinutes,
          breakDurationMinutes: createBreakMinutes,
          sessionDurationMinutes: createFocusMinutes * 2,
        },
        { isAdmin },
      );
      setIsCreateOpen(false);
      setFeedbackBanner(`Study Room "${res.room.name}" created!`);
      navigate(`/app/community/rooms/${res.room.id}`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to create study room.');
    }
  };

  const handleOpenEdit = (room: StudyRoomRecord) => {
    setEditingRoom(room);
    setEditName(room.name);
    setEditDescription(room.description);
    setEditVisibility(room.visibility);
    setEditFocusMinutes(room.focusDurationMinutes);
    setEditBreakMinutes(room.breakDurationMinutes);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    setErrorBanner(null);
    try {
      updateRoom(
        editingRoom.id,
        {
          name: editName,
          description: editDescription,
          visibility: editVisibility,
          focusDurationMinutes: editFocusMinutes,
          breakDurationMinutes: editBreakMinutes,
        },
        { isAdmin },
      );
      setEditingRoom(null);
      setFeedbackBanner('Study Room updated successfully.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update study room.');
    }
  };

  const handleDeleteConfirm = () => {
    if (!deletingRoom) return;
    setErrorBanner(null);
    try {
      deleteRoom(deletingRoom.id, { isAdmin });
      setDeletingRoom(null);
      setFeedbackBanner('Study Room deleted.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to delete room.');
    }
  };

  const handleSendFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetFriendId.trim()) return;
    setErrorBanner(null);
    void sendFriendRequestByStudentId(targetFriendId.trim(), friendMessage.trim() || null)
      .then((result) => {
        if (!result.ok) {
          setErrorBanner(result.error ?? 'Unable to send friend request.');
          return;
        }
        setTargetFriendId('');
        setFriendMessage('');
        setFeedbackBanner('Friend request delivered.');
      })
      .catch((err) => setErrorBanner(
        err instanceof Error ? err.message : 'Unable to send friend request.',
      ));
  };

  const totalInvitationsCount =
    roomInvitationsReceived.filter((i) => i.status === 'pending').length +
    incomingFriendRequests.length;

  return (
    <div data-testid="community-hub-page" className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* 1. Header with gaming lobby visual & 4 real status metrics */}
      <div data-tour-target="community.header">
        <CommunityHeader metrics={overviewMetrics} />
      </div>

      {/* Banners */}
      {feedbackBanner && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <span>{feedbackBanner}</span>
          <button type="button" onClick={() => setFeedbackBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {errorBanner && (
        <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-800 dark:text-rose-300">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. Unified Navigation Bar: Discover | My Rooms | Friends | Invitations */}
      <div
        data-tour-target="community.tabs"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b-2 border-slate-900 pb-4 dark:border-sky-500/30"
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Discover */}
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === 'discover'
                ? 'border-2 border-slate-900 bg-sky-500 text-white shadow-[2px_2px_0px_0px_#0284c7] dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300 dark:shadow-[2px_2px_0px_0px_#38bdf8]'
                : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>{t('community.tabs.discover') || 'Discover'}</span>
          </button>

          {/* My Rooms */}
          <button
            type="button"
            onClick={() => setActiveTab('my_rooms')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === 'my_rooms'
                ? 'border-2 border-slate-900 bg-violet-600 text-white shadow-[2px_2px_0px_0px_#7c3aed] dark:border-violet-400 dark:bg-violet-500/20 dark:text-violet-300 dark:shadow-[2px_2px_0px_0px_#8b5cf6]'
                : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
            }`}
          >
            <DoorOpen className="h-4 w-4" />
            <span>{t('community.tabs.myRooms') || 'My Rooms'}</span>
            <span className="rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-bold dark:bg-white/10">
              {myCreatedRooms.length + myJoinedRooms.length}
            </span>
          </button>

          {/* Friends */}
          <button
            type="button"
            onClick={() => setActiveTab('friends')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === 'friends'
                ? 'border-2 border-slate-900 bg-emerald-600 text-white shadow-[2px_2px_0px_0px_#059669] dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300 dark:shadow-[2px_2px_0px_0px_#34d399]'
                : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>{t('community.tabs.friends') || 'Friends'}</span>
            <span className="rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-bold dark:bg-white/10">
              {friends.length}
            </span>
          </button>

          {/* Invitations */}
          <button
            type="button"
            onClick={() => setActiveTab('invitations')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === 'invitations'
                ? 'border-2 border-slate-900 bg-amber-500 text-slate-950 shadow-[2px_2px_0px_0px_#d97706] dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-300 dark:shadow-[2px_2px_0px_0px_#fbbf24]'
                : 'border border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
            }`}
          >
            <Mail className="h-4 w-4" />
            <span>{t('community.tabs.invitations') || 'Invitations'}</span>
            {totalInvitationsCount > 0 && (
              <span className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {totalInvitationsCount}
              </span>
            )}
          </button>
        </div>

        {/* Study Room Quota Indicator + Create Study Room CTA */}
        <div className="flex flex-wrap items-center gap-2.5">
          <UsageLimitIndicator
            isPro={isProMember}
            used={isProMember ? totalActiveOwnedRooms : publicCreatedCount}
            max={maxAllowedRooms}
            label={
              isProMember
                ? t('membership.usage.studyRooms.pro', {
                    used: totalActiveOwnedRooms,
                    max: PRO_MAX_ACTIVE_STUDY_ROOMS,
                  })
                : t('membership.usage.studyRooms.free', {
                    used: publicCreatedCount,
                    max: FREE_MAX_ACTIVE_STUDY_ROOMS,
                  })
            }
            onExplorePro={() => openProFeatureDialog('multi_study_rooms')}
          />

          <button
            type="button"
            data-tour-target="community.create-room"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[3px_3px_0px_0px_#0284c7] transition-transform hover:-translate-y-0.5 active:translate-y-0 dark:border-sky-400 dark:shadow-[3px_3px_0px_0px_#38bdf8]"
          >
            <Plus className="h-4 w-4" />
            <span>{t('community.createRoomBtn') || 'Create Study Room'}</span>
          </button>
        </div>
      </div>

      {/* 3. TAB 1: DISCOVER STUDY ROOMS */}
      {activeTab === 'discover' && (
        <div className="space-y-6">
          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('community.searchPlaceholder') || 'Search rooms by name or Room ID...'}
                className="w-full rounded-xl border-2 border-slate-900 bg-surface pl-10 pr-4 py-2.5 text-xs font-medium text-foreground placeholder:text-muted focus:border-sky-500 focus:outline-none dark:border-sky-500/40"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border-2 border-slate-900 bg-surface-elevated px-4 py-2.5 text-xs font-bold text-foreground hover:bg-surface-hover dark:border-sky-500/40"
            >
              {t('common.search') || 'Search'}
            </button>
          </form>

          {/* Rooms Grid */}
          {discoverRooms.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-border p-12 text-center">
              <Compass className="mx-auto h-12 w-12 text-muted" />
              <h3 className="mt-3 text-base font-bold text-foreground">{t('community.room.noRooms') || 'No Study Rooms Found'}</h3>
              <p className="mt-1 text-xs text-foreground-soft">
                {searchQuery
                  ? `No study rooms matched "${searchQuery}". Check the Room ID or try another name.`
                  : 'No active public rooms at the moment. Be the first to create one!'}
              </p>
              <button
                type="button"
                onClick={handleOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-sky-500 px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0px_0px_#0284c7]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('community.createRoomBtn') || 'Create Study Room'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {discoverRooms.map((room) => {
                const isHost = room.hostId === currentUserId;
                const isJoined = myJoinedRooms.some((r) => r.id === room.id);

                return (
                  <div
                    key={room.id}
                    className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 p-5 transition-transform hover:-translate-y-1 ${
                      room.isOfficialAdmin
                        ? 'border-indigo-600 bg-gradient-to-b from-indigo-50/50 to-surface shadow-[4px_4px_0px_0px_#4f46e5] dark:border-indigo-400 dark:from-indigo-950/20 dark:to-surface dark:shadow-[4px_4px_0px_0px_#818cf8]'
                        : 'border-slate-900 bg-surface shadow-[4px_4px_0px_0px_#0284c7] dark:border-sky-500/40 dark:shadow-[4px_4px_0px_0px_#38bdf8]'
                    }`}
                  >
                    <div>
                      {/* Badge row */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {room.isOfficialAdmin && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                              <ShieldCheck className="h-3 w-3" />
                              <span>{t('community.room.officialAdmin') || 'Official Admin Room'}</span>
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              room.visibility === 'public'
                                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {room.visibility === 'public' ? (
                              <Globe className="h-3 w-3" />
                            ) : (
                              <Lock className="h-3 w-3" />
                            )}
                            <span>{room.visibility === 'public' ? (t('community.room.public') || 'Public') : (t('community.room.private') || 'Private')}</span>
                          </span>
                        </div>
                        <span className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-foreground-soft">
                          {room.id}
                        </span>
                      </div>

                      {/* Room Name & Host */}
                      <h3 className="mt-3 text-base font-black text-foreground">
                        {room.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-foreground-soft">
                        Host: <span className="font-bold text-foreground">{room.hostDisplayName}</span>
                        {room.hostLevel && (
                          <span className="ml-1 text-[10px] text-muted">(Lv.{room.hostLevel})</span>
                        )}
                      </p>

                      {/* Description */}
                      {room.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-foreground-soft">
                          {room.description}
                        </p>
                      )}

                      {/* Study interval & participants info */}
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-[11px] font-medium text-foreground-soft">
                        <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-1">
                          <Clock className="h-3 w-3 text-sky-600 dark:text-cyan-400" />
                          <span>{room.focusDurationMinutes}m Focus / {room.breakDurationMinutes}m Break</span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-surface-elevated px-2 py-1">
                          <Users className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                          <span>{room.participantCount} Active</span>
                        </span>
                      </div>
                    </div>

                    {/* Join / Enter action */}
                    <div className="mt-5 pt-3">
                      <Link
                        to={`/app/community/rooms/${room.id}`}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-900 py-2.5 text-xs font-black uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_#0284c7] active:translate-y-0 dark:border-sky-400 dark:shadow-[2px_2px_0px_0px_#38bdf8] ${
                          isHost || isJoined
                            ? 'bg-violet-600 text-white hover:bg-violet-700'
                            : 'bg-sky-500 text-white hover:bg-sky-600'
                        }`}
                      >
                        <DoorOpen className="h-4 w-4" />
                        <span>{isHost ? (t('community.room.enter') || 'Enter As Host') : isJoined ? (t('community.room.enter') || 'Re-enter Room') : (t('community.room.join') || 'Join Room')}</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. TAB 2: MY ROOMS */}
      {activeTab === 'my_rooms' && (
        <div className="space-y-8">
          {/* Creation quota limit info */}
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-slate-900 bg-surface p-5 shadow-[4px_4px_0px_0px_#0284c7] sm:flex-row sm:items-center sm:justify-between dark:border-sky-500/40 dark:shadow-[4px_4px_0px_0px_#38bdf8]">
            <div className="space-y-0.5">
              <h3 className="text-sm font-black text-foreground">Room Hosting Limits</h3>
              <p className="text-xs text-foreground-soft">
                {isAdmin
                  ? 'Administrator account: Unlimited public and private rooms with official verification.'
                  : 'Standard account: Max 1 active Public room and 1 active Private room (max 2 total).'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-bold text-foreground">
                <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
                <span>Public: {publicCreatedCount}/{isAdmin ? '∞' : '1'}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-bold text-foreground">
                <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>Private: {privateCreatedCount}/{isAdmin ? '∞' : '1'}</span>
              </div>
            </div>
          </div>

          {/* Rooms Hosted by You */}
          <div className="space-y-4">
            <h3 className="text-base font-black text-foreground">{t('community.metrics.myRooms') || 'Rooms Hosted by You'} ({myCreatedRooms.length})</h3>
            {myCreatedRooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-foreground-soft">
                You are not hosting any active study rooms. Click &ldquo;Create Study Room&rdquo; to start one.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {myCreatedRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-slate-900 bg-surface p-5 shadow-[4px_4px_0px_0px_#7c3aed] dark:border-violet-500/40 dark:shadow-[4px_4px_0px_0px_#8b5cf6]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            room.visibility === 'public'
                              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {room.visibility === 'public' ? (
                            <Globe className="h-3 w-3" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                          <span>{room.visibility === 'public' ? (t('community.room.public') || 'Public') : (t('community.room.private') || 'Private')}</span>
                        </span>
                        <span className="font-mono text-[10px] text-foreground-soft">{room.id}</span>
                      </div>
                      <h4 className="mt-2 text-base font-black text-foreground">{room.name}</h4>
                      <p className="mt-1 text-xs text-foreground-soft line-clamp-2">
                        {room.description || 'No description provided.'}
                      </p>
                      <div className="mt-3 text-[11px] text-muted">
                        {room.focusDurationMinutes}m Focus • {room.participantCount} active participants
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2 border-t border-border pt-4">
                      <Link
                        to={`/app/community/rooms/${room.id}`}
                        className="flex-1 rounded-xl border-2 border-slate-900 bg-violet-600 py-2 text-center text-xs font-bold text-white shadow-[2px_2px_0px_0px_#7c3aed] hover:bg-violet-700"
                      >
                        {t('community.room.enter') || 'Enter'}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(room)}
                        title={t('community.room.edit') || 'Edit Room'}
                        className="rounded-xl border border-border bg-surface-elevated p-2 text-foreground-soft hover:text-foreground"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingRoom(room)}
                        title={t('community.room.delete') || 'Delete Room'}
                        className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rooms You Have Joined */}
          <div className="space-y-4">
            <h3 className="text-base font-black text-foreground">{t('community.metrics.joined') || 'Rooms You Have Joined'} ({myJoinedRooms.length})</h3>
            {myJoinedRooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-foreground-soft">
                You haven&apos;t joined any rooms yet. Explore the Discover tab to find active study squads.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {myJoinedRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-slate-900 bg-surface p-5 shadow-[4px_4px_0px_0px_#0284c7] dark:border-sky-500/40 dark:shadow-[4px_4px_0px_0px_#38bdf8]"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] text-foreground-soft">{room.id}</span>
                        <span className="text-[11px] font-bold text-foreground-soft">Host: {room.hostDisplayName}</span>
                      </div>
                      <h4 className="mt-2 text-base font-black text-foreground">{room.name}</h4>
                      <p className="mt-1 text-xs text-foreground-soft line-clamp-2">
                        {room.description || 'No description provided.'}
                      </p>
                    </div>
                    <div className="mt-5 border-t border-border pt-4">
                      <Link
                        to={`/app/community/rooms/${room.id}`}
                        className="block w-full rounded-xl border-2 border-slate-900 bg-sky-500 py-2 text-center text-xs font-bold text-white shadow-[2px_2px_0px_0px_#0284c7] hover:bg-sky-600"
                      >
                        {t('community.room.enter') || 'Enter Room'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. TAB 3: FRIENDS */}
      {activeTab === 'friends' && (
        <div className="space-y-8">
          <div className="rounded-xl border border-border bg-surface p-4 text-xs">
            <div className="font-bold text-foreground">Your permanent Student ID</div>
            <div className="mt-2 flex items-center gap-2">
              <span className="font-mono text-sm font-black text-foreground">
                {myStudentId || 'Syncing…'}
              </span>
              {myStudentId && (
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText(myStudentId)}
                  className="rounded-lg border border-border bg-surface-elevated px-3 py-1 font-semibold"
                >
                  Copy ID
                </button>
              )}
            </div>
            <p className="mt-1 text-foreground-soft">Share this ID so friends can find you without your account UUID.</p>
          </div>
          {/* Add Friend by ID */}
          <form
            onSubmit={handleSendFriend}
            className="flex flex-col gap-3 rounded-2xl border-2 border-slate-900 bg-surface p-5 shadow-[4px_4px_0px_0px_#059669] sm:flex-row sm:items-center dark:border-emerald-500/40 dark:shadow-[4px_4px_0px_0px_#34d399]"
          >
            <div className="flex-1 space-y-1">
              <label htmlFor="student-id-input" className="text-xs font-bold text-foreground">{t('community.friends.addFriend') || 'Send Friend Request by Student ID'}</label>
              <div className="flex gap-2">
                <input
                  id="student-id-input"
                  type="text"
                  required
                  value={targetFriendId}
                  onChange={(e) => setTargetFriendId(e.target.value)}
                  placeholder="Enter permanent Student ID (e.g. zs100001)"
                  className="flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
                <input
                  type="text"
                  value={friendMessage}
                  onChange={(e) => setFriendMessage(e.target.value)}
                  placeholder="Optional study note..."
                  className="flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground hidden sm:block"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-900 bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-[2px_2px_0px_0px_#059669] hover:bg-emerald-700"
            >
              <UserPlus className="h-4 w-4" />
              <span>{t('community.friends.sendRequest') || 'Add Friend'}</span>
            </button>
          </form>

          {/* Friends List */}
          <div className="space-y-4">
            <h3 className="text-base font-black text-foreground">{t('community.tabs.friends') || 'Your Study Friends'} ({friends.length})</h3>
            {friends.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-foreground-soft">
                {t('community.friends.noFriends') || 'No study friends added yet. Connect with peers from your Study Rooms!'}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {friends.map((f) => {
                  const friendUserId = f.userAId === currentUserId ? f.userBId : f.userAId;
                  const friendName = f.friendDisplayName || (f.userAId === currentUserId ? f.userBDisplayName : f.userADisplayName) || 'Learner';

                  return (
                    <div
                      key={f.id}
                      className="flex items-center justify-between rounded-xl border-2 border-slate-900 bg-surface p-4 shadow-[2px_2px_0px_0px_#059669] dark:border-emerald-500/40"
                    >
                      <div>
                        <div className="text-xs font-black text-foreground">{friendName}</div>
                        <div className="font-mono text-[10px] text-foreground-soft">Student ID: {f.friendStudentId || 'Syncing…'}</div>
                        <div className="mt-1 text-[10px] font-semibold text-foreground-soft">
                          <span aria-hidden="true" className={f.friendIsOnline ? 'text-emerald-500' : 'text-slate-400'}>●</span>{' '}
                          {f.friendIsOnline ? 'Online' : 'Offline'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFriend(friendUserId)}
                        className="rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10"
                      >
                        {t('community.friends.remove') || 'Remove'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. TAB 4: INVITATIONS */}
      {activeTab === 'invitations' && (
        <div className="space-y-8">
          {/* Incoming Room Invitations */}
          <div className="space-y-4">
            <h3 className="text-base font-black text-foreground">
              {t('community.invitations.received') || 'Study Room Invitations'} ({roomInvitationsReceived.filter((i) => i.status === 'pending').length})
            </h3>
            {roomInvitationsReceived.filter((i) => i.status === 'pending').length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-foreground-soft">
                {t('community.invitations.noReceived') || 'No pending room invitations.'}
              </div>
            ) : (
              <div className="space-y-3">
                {roomInvitationsReceived
                  .filter((i) => i.status === 'pending')
                  .map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-col gap-3 rounded-xl border-2 border-slate-900 bg-surface p-4 shadow-[3px_3px_0px_0px_#d97706] sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/40"
                    >
                      <div>
                        <div className="text-xs font-bold text-foreground">
                          <span className="text-amber-600 dark:text-amber-400">{inv.inviterDisplayName}</span> invited you to study in{' '}
                          <span className="font-black">&ldquo;{inv.roomName}&rdquo;</span>
                        </div>
                        <div className="text-[10px] text-muted">Room ID: {inv.roomId}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setErrorBanner(null);
                            void respondToRoomInvitation(inv.id, 'accept')
                              .then(() => navigate(`/app/community/rooms/${inv.roomId}`))
                              .catch((err) => setErrorBanner(
                                err instanceof Error ? err.message : 'Unable to accept room invitation.',
                              ));
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{t('community.invitations.join') || 'Accept & Enter'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setErrorBanner(null);
                            void respondToRoomInvitation(inv.id, 'decline')
                              .catch((err) => setErrorBanner(
                                err instanceof Error ? err.message : 'Unable to decline invitation.',
                              ));
                          }}
                          className="rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-foreground-soft hover:text-foreground"
                        >
                          {t('community.friends.decline') || 'Decline'}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Incoming Friend Requests */}
          <div className="space-y-4">
            <h3 className="text-base font-black text-foreground">
              {t('community.friends.requests') || 'Friend Requests'} ({incomingFriendRequests.length})
            </h3>
            {incomingFriendRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-foreground-soft">
                No pending friend requests.
              </div>
            ) : (
              <div className="space-y-3">
                {incomingFriendRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col gap-3 rounded-xl border-2 border-slate-900 bg-surface p-4 shadow-[3px_3px_0px_0px_#059669] sm:flex-row sm:items-center sm:justify-between dark:border-emerald-500/40"
                  >
                    <div>
                      <div className="text-xs font-bold text-foreground">
                        <span className="text-emerald-600 dark:text-emerald-400">{req.senderDisplayName}</span> wants to connect as a study friend
                      </div>
                      {req.message && (
                        <p className="mt-1 text-xs text-foreground-soft italic">&ldquo;{req.message}&rdquo;</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => respondToFriendRequest(req.id, 'accept')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{t('community.friends.accept') || 'Accept'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToFriendRequest(req.id, 'decline')}
                        className="rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-foreground-soft hover:text-foreground"
                      >
                        {t('community.friends.decline') || 'Decline'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outgoing Invitations & Requests */}
          <div className="space-y-4">
            <h3 className="text-base font-black text-foreground">{t('community.invitations.sent') || 'Sent Requests'} ({outgoingFriendRequests.length + roomInvitationsSent.filter((i) => i.status === 'pending').length})</h3>
            <div className="space-y-2">
              {roomInvitationsSent
                .filter((i) => i.status === 'pending')
                .map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface p-3 text-xs"
                  >
                    <div>
                      <span>Room Invite to {inv.inviteeDisplayName || inv.inviteeId} for &ldquo;{inv.roomName}&rdquo;</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorBanner(null);
                        void cancelRoomInvitation(inv.id)
                          .catch((err) => setErrorBanner(
                            err instanceof Error ? err.message : 'Unable to cancel Study Room invitation.',
                          ));
                      }}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      {t('community.friends.cancel') || 'Cancel'}
                    </button>
                  </div>
                ))}
              {outgoingFriendRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface p-3 text-xs"
                >
                  <div>
                    <span>Friend request to {req.recipientId}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => cancelFriendRequest(req.id)}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    {t('community.friends.cancel') || 'Cancel'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CREATE ROOM MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border-2 border-slate-900 bg-surface p-6 shadow-[6px_6px_0px_0px_#0284c7] dark:border-sky-400 dark:shadow-[6px_6px_0px_0px_#38bdf8]">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-black text-foreground">{t('community.modal.createTitle') || 'Create Study Room'}</h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg p-1 text-foreground-soft hover:bg-surface-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {/* Room Name */}
              <div>
                <label htmlFor="create-room-name-input" className="block text-xs font-bold text-foreground">{t('community.modal.roomName') || 'Room Name'} * (3-90 characters)</label>
                <input
                  id="create-room-name-input"
                  type="text"
                  required
                  minLength={3}
                  maxLength={90}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder={t('community.modal.roomNamePlaceholder') || 'e.g. Organic Chemistry Sprint, JEE Math Grind...'}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
              </div>

              {/* Description / Etiquette */}
              <div>
                <label htmlFor="create-room-desc-input" className="block text-xs font-bold text-foreground">{t('community.modal.description') || 'Description / Etiquette (Optional)'}</label>
                <textarea
                  id="create-room-desc-input"
                  maxLength={400}
                  rows={2}
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  placeholder={t('community.modal.descriptionPlaceholder') || 'Quiet study atmosphere. Drop doubts during 5-minute break...'}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
              </div>

              {/* Visibility */}
              <div>
                <span className="block text-xs font-bold text-foreground">{t('community.modal.visibility') || 'Visibility'}</span>
                <div className="mt-1 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    data-testid="create-room-visibility-public"
                    onClick={() => setCreateVisibility('public')}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-xs font-bold transition-all ${
                      createVisibility === 'public'
                        ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        : 'border-border bg-surface-elevated text-foreground-soft'
                    }`}
                  >
                    <Globe className="h-4 w-4" />
                    <span>
                      {t('community.room.public') || 'Public'} (
                      {isProMember
                        ? `${totalActiveOwnedRooms}/${PRO_MAX_ACTIVE_STUDY_ROOMS}`
                        : `${publicCreatedCount}/${FREE_MAX_ACTIVE_STUDY_ROOMS}`}
                      )
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="create-room-visibility-private"
                    onClick={() => {
                      if (!isProMember && !isAdmin) {
                        openProFeatureDialog('private_study_rooms');
                        return;
                      }
                      setCreateVisibility('private');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-xs font-bold transition-all ${
                      createVisibility === 'private'
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-border bg-surface-elevated text-foreground-soft'
                    }`}
                  >
                    <Lock className="h-4 w-4 text-amber-500" />
                    <span>{t('community.room.private') || 'Private'}</span>
                    {!isProMember && !isAdmin ? (
                      <ProBadge size="xs" showIcon={false} />
                    ) : null}
                  </button>
                </div>
                {!isAdmin && !isProMember && publicCreatedCount >= FREE_MAX_ACTIVE_STUDY_ROOMS && (
                  <div className="mt-2.5">
                    <UpgradePrompt
                      compact
                      featureKey="multi_study_rooms"
                      title={t('membership.prompt.studyRooms.quotaTitle')}
                      description={t('membership.prompt.studyRooms.quotaDescription')}
                    />
                  </div>
                )}
              </div>

              {/* Study & Break Intervals */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="create-room-focus-minutes-input" className="block text-xs font-bold text-foreground">Focus Duration</label>
                  <select
                    id="create-room-focus-minutes-input"
                    value={createFocusMinutes}
                    onChange={(e) => setCreateFocusMinutes(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                  >
                    <option value={15}>15 mins</option>
                    <option value={25}>25 mins (Pomodoro)</option>
                    <option value={45}>45 mins</option>
                    <option value={50}>50 mins (Deep Study)</option>
                    <option value={90}>90 mins (Marathon)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="create-room-break-minutes-input" className="block text-xs font-bold text-foreground">Break Duration</label>
                  <select
                    id="create-room-break-minutes-input"
                    value={createBreakMinutes}
                    onChange={(e) => setCreateBreakMinutes(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                  >
                    <option value={3}>3 mins</option>
                    <option value={5}>5 mins (Standard)</option>
                    <option value={10}>10 mins</option>
                    <option value={15}>15 mins</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-elevated"
                >
                  {t('community.modal.cancel') || 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="rounded-xl border-2 border-slate-900 bg-sky-500 px-5 py-2 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#0284c7] hover:bg-sky-600"
                >
                  {t('community.createRoomBtn') || 'Create & Enter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ROOM MODAL */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border-2 border-slate-900 bg-surface p-6 shadow-[6px_6px_0px_0px_#7c3aed] dark:border-violet-400">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-black text-foreground">{t('community.modal.editTitle') || 'Edit Study Room'}</h3>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="rounded-lg p-1 text-foreground-soft hover:bg-surface-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="edit-room-name-input" className="block text-xs font-bold text-foreground">{t('community.modal.roomName') || 'Room Name'}</label>
                <input
                  id="edit-room-name-input"
                  type="text"
                  required
                  minLength={3}
                  maxLength={90}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
              </div>

              <div>
                <label htmlFor="edit-room-desc-input" className="block text-xs font-bold text-foreground">{t('community.modal.description') || 'Description / Etiquette'}</label>
                <textarea
                  id="edit-room-desc-input"
                  maxLength={400}
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-foreground"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-foreground">{t('community.modal.visibility') || 'Visibility'}</span>
                <div className="mt-1 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEditVisibility('public')}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-xs font-bold ${
                      editVisibility === 'public'
                        ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        : 'border-border bg-surface-elevated text-foreground-soft'
                    }`}
                  >
                    <Globe className="h-4 w-4" />
                    <span>{t('community.room.public') || 'Public'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        !isProMember &&
                        !isAdmin &&
                        editingRoom.visibility !== 'private'
                      ) {
                        openProFeatureDialog('private_study_rooms');
                        return;
                      }
                      setEditVisibility('private');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-xs font-bold ${
                      editVisibility === 'private'
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-border bg-surface-elevated text-foreground-soft'
                    }`}
                  >
                    <Lock className="h-4 w-4" />
                    <span>{t('community.room.private') || 'Private'}</span>
                    {!isProMember &&
                    !isAdmin &&
                    editingRoom.visibility !== 'private' ? (
                      <ProBadge size="xs" showIcon={false} />
                    ) : null}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-elevated"
                >
                  {t('community.modal.cancel') || 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="rounded-xl border-2 border-slate-900 bg-violet-600 px-5 py-2 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_0px_#7c3aed] hover:bg-violet-700"
                >
                  {t('community.modal.saveChanges') || 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE ROOM CONFIRMATION MODAL */}
      {deletingRoom && (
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
                onClick={() => setDeletingRoom(null)}
                className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground hover:bg-surface-elevated"
              >
                {t('community.modal.cancel') || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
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
