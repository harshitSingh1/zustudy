import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, DoorOpen, Lock, Plus, Users, X } from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { CommunityHeaderNav } from '../components/CommunityHeaderNav';
import { FOCUS_ROOM_PRESETS } from '../services/sharedRoomTimerEngine';
import { useCommunityStore } from '../stores/useCommunityStore';
import type { StudyRoomAccessPolicy, StudyRoomType } from '../types/community';

export const StudyRoomsPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentUserId, rooms, myCircles, initializeForUser, createRoom } =
    useCommunityStore();

  const isCreateMode = location.pathname === ROUTES.communityRoomCreate;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subjectOrExam, setSubjectOrExam] = useState('');
  const [roomType, setRoomType] = useState<StudyRoomType>('public');
  const [accessPolicy, setAccessPolicy] =
    useState<StudyRoomAccessPolicy>('open');
  const [circleId, setCircleId] = useState<string>('');
  const [maxParticipants, setMaxParticipants] = useState(25);
  const [focusDurationMinutes, setFocusDurationMinutes] = useState(25);
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(5);
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState(50);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [roomRules] = useState(
    'Quiet deep-work environment. Post questions during break intervals.',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    initializeForUser(
      user?.id || currentUserId || 'local_student',
      user?.fullName || 'Student',
    );
  }, [user?.id, user?.fullName, currentUserId, initializeForUser]);

  const handleApplyPreset = (preset: (typeof FOCUS_ROOM_PRESETS)[number]) => {
    setFocusDurationMinutes(preset.focusMinutes);
    setBreakDurationMinutes(preset.breakMinutes);
    setSessionDurationMinutes(preset.sessionMinutes);
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    try {
      const { room } = createRoom({
        name,
        description,
        subjectOrExam: subjectOrExam || null,
        roomType,
        accessPolicy,
        circleId: circleId || null,
        maxParticipants: Number(maxParticipants) || 25,
        focusDurationMinutes: Number(focusDurationMinutes) || 25,
        breakDurationMinutes: Number(breakDurationMinutes) || 5,
        sessionDurationMinutes: Number(sessionDurationMinutes) || 50,
        chatEnabled,
        roomRules: roomRules || null,
      });
      navigate(`/app/community/rooms/${room.id}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to create Focus Room.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
            <DoorOpen className="h-4 w-4" />
            <span>Synchronized Study Sessions</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">
            {isCreateMode
              ? 'Host a Collaborative Focus Room'
              : 'Collaborative Focus Rooms'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Distraction-free shared Pomodoro and deep-work rooms. Shared room
            attendance never inflates your private Focus Timer analytics.
          </p>
        </div>

        <div>
          {isCreateMode ? (
            <Link
              to={ROUTES.communityRooms}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Focus Rooms</span>
            </Link>
          ) : (
            <Link
              to={ROUTES.communityRoomCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              <Plus className="h-4 w-4" />
              <span>Host Focus Room</span>
            </Link>
          )}
        </div>
      </div>

      <CommunityHeaderNav />

      {errorMessage && (
        <div className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isCreateMode ? (
        <form
          onSubmit={handleCreateRoom}
          className="mx-auto max-w-3xl space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-6"
        >
          {/* Timer Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-300">
              Select Focus Interval Preset
            </label>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {FOCUS_ROOM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`rounded-lg border p-3 text-left text-xs transition-colors ${
                    focusDurationMinutes === preset.focusMinutes &&
                    breakDurationMinutes === preset.breakMinutes
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold">{preset.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">
                Room Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Morning JEE Physics Problem Solving Sprint"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Subject or Exam Focus
              </label>
              <input
                type="text"
                value={subjectOrExam}
                onChange={(e) => setSubjectOrExam(e.target.value)}
                placeholder="e.g. Electromagnetism / NEET Biology"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Room Type
              </label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as StudyRoomType)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="public">Public Study Room</option>
                <option value="circle">Study Circle Room</option>
                <option value="private">Private / Invite Room</option>
                <option value="scheduled">Scheduled Group Session</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Access Policy
              </label>
              <select
                value={accessPolicy}
                onChange={(e) =>
                  setAccessPolicy(e.target.value as StudyRoomAccessPolicy)
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="open">Open to Community</option>
                <option value="circle_members">
                  Study Circle Members Only
                </option>
                <option value="invite_only">Invite Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Link to Study Circle (Optional)
              </label>
              <select
                value={circleId}
                onChange={(e) => setCircleId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="">None (Standalone Room)</option>
                {myCircles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Focus Interval (Minutes)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={focusDurationMinutes}
                onChange={(e) =>
                  setFocusDurationMinutes(Number(e.target.value))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Break Interval (Minutes)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={breakDurationMinutes}
                onChange={(e) =>
                  setBreakDurationMinutes(Number(e.target.value))
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Max Participants (2–100)
              </label>
              <input
                type="number"
                min={2}
                max={100}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={chatEnabled}
                  onChange={(e) => setChatEnabled(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                />
                <span>Enable text study chat inside room</span>
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">
                Description & Room Etiquette
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share what chapters or problems you are working on..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Link
              to={ROUTES.communityRooms}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-cyan-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Launch Focus Room
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {rooms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center">
              <DoorOpen className="mx-auto h-8 w-8 text-slate-500" />
              <h2 className="mt-2 text-base font-bold text-white">
                No Collaborative Focus Rooms Active
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Host a public or Study Circle room with a synchronized Pomodoro
                timer.
              </p>
              <Link
                to={ROUTES.communityRoomCreate}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
              >
                <Plus className="h-4 w-4" />
                <span>Host First Focus Room</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white">
                          {room.name}
                        </span>
                        {room.isLocked && (
                          <Lock className="h-3.5 w-3.5 text-amber-400" />
                        )}
                      </div>
                      <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                        {room.roomType}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {room.description ||
                        room.roomRules ||
                        'Quiet peer accountability session'}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-cyan-400" />
                        {room.focusDurationMinutes}m focus /{' '}
                        {room.breakDurationMinutes}m break
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-emerald-400" />
                        {room.participantCount} / {room.maxParticipants}{' '}
                        participants
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                    <span className="text-slate-400">
                      Host: {room.hostDisplayName}
                    </span>
                    <Link
                      to={`/app/community/rooms/${room.id}`}
                      className="rounded-lg bg-cyan-500 px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      Enter Focus Room →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
