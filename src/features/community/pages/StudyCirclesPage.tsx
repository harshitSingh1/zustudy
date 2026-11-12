import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, ShieldCheck, Users, X } from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { CommunityHeaderNav } from '../components/CommunityHeaderNav';
import { useCommunityStore } from '../stores/useCommunityStore';
import type {
  StudyCircleJoinPolicy,
  StudyCircleVisibility,
} from '../types/community';

export const StudyCirclesPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    currentUserId,
    myCircles,
    discoverableCircles,
    initializeForUser,
    createCircle,
    joinOpenCircle,
    requestToJoinCircle,
  } = useCommunityStore();

  const isCreateMode = location.pathname === ROUTES.communityCircleCreate;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetExam, setTargetExam] = useState('');
  const [subjectTagsInput, setSubjectTagsInput] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<
    'en' | 'hi' | 'hinglish'
  >('en');
  const [studyObjective, setStudyObjective] = useState('');
  const [visibility, setVisibility] =
    useState<StudyCircleVisibility>('public');
  const [joinPolicy, setJoinPolicy] =
    useState<StudyCircleJoinPolicy>('open');
  const [maxMembers, setMaxMembers] = useState(50);
  const [weeklyTargetMinutes, setWeeklyTargetMinutes] = useState(300);
  const [groupRules, setGroupRules] = useState(
    '1. Stay focused on syllabus topics.\n2. Respect all fellow students.\n3. No spam or external promotional links.',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    initializeForUser(
      user?.id || currentUserId || 'local_student',
      user?.fullName || 'Student',
    );
  }, [user?.id, user?.fullName, currentUserId, initializeForUser]);

  const handleCreateCircle = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    try {
      const created = createCircle({
        name,
        description,
        targetExam: targetExam || null,
        subjectTags: subjectTagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        preferredLanguage,
        studyObjective: studyObjective || null,
        visibility,
        joinPolicy,
        maxMembers: Number(maxMembers) || 50,
        weeklyStudyTargetMinutes: Number(weeklyTargetMinutes) || null,
        groupRules: groupRules || null,
      });
      navigate(`/app/community/circles/${created.id}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to create Study Circle.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-cyan-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Peer Accountability Groups</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-foreground">
            {isCreateMode ? 'Create a New Study Circle' : 'Study Circles'}
          </h1>
          <p className="mt-1 text-sm text-foreground-soft">
            Organize exam- and subject-specific study circles with shared goals,
            moderated discussion, and focus rooms.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isCreateMode ? (
            <Link
              to={ROUTES.communityCircles}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-surface-hover"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Study Circles</span>
            </Link>
          ) : (
            <Link
              to={ROUTES.communityCircleCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
            >
              <Plus className="h-4 w-4" />
              <span>Create Study Circle</span>
            </Link>
          )}
        </div>
      </div>

      <CommunityHeaderNav />

      {errorMessage && (
        <div className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-600 dark:text-rose-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {statusMessage && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-emerald-600 dark:text-emerald-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isCreateMode ? (
        <form
          onSubmit={handleCreateCircle}
          className="mx-auto max-w-3xl space-y-4 rounded-xl border border-border bg-surface p-6 shadow-card"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-foreground-soft">
                Circle Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. JEE Advanced Physics & Calculus Cohort"
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3.5 py-2 text-sm text-foreground"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-foreground-soft">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what members study together and how the circle collaborates..."
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated p-3 text-sm text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Target Exam / Course
              </label>
              <input
                type="text"
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value)}
                placeholder="e.g. JEE Main & Advanced"
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Subject Tags (comma separated)
              </label>
              <input
                type="text"
                value={subjectTagsInput}
                onChange={(e) => setSubjectTagsInput(e.target.value)}
                placeholder="Physics, Mechanics, Calculus"
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Visibility
              </label>
              <select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as StudyCircleVisibility)
                }
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              >
                <option value="public">Public (Discoverable)</option>
                <option value="unlisted">Unlisted (Direct Link Only)</option>
                <option value="private">Private (Members & Invites Only)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Join Policy
              </label>
              <select
                value={joinPolicy}
                onChange={(e) =>
                  setJoinPolicy(e.target.value as StudyCircleJoinPolicy)
                }
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              >
                <option value="open">Open Join</option>
                <option value="approval_required">Approval Required</option>
                <option value="invite_only">Invite Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Preferred Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(
                    e.target.value as 'en' | 'hi' | 'hinglish',
                  )
                }
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Maximum Members (2–500)
              </label>
              <input
                type="number"
                min={2}
                max={500}
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Study Objective
              </label>
              <input
                type="text"
                value={studyObjective}
                onChange={(e) => setStudyObjective(e.target.value)}
                placeholder="Complete 5 mock papers and daily revision"
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-soft">
                Weekly Study Target (Minutes)
              </label>
              <input
                type="number"
                min={30}
                max={10000}
                value={weeklyTargetMinutes}
                onChange={(e) => setWeeklyTargetMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-foreground-soft">
                Circle Ground Rules
              </label>
              <textarea
                rows={3}
                value={groupRules}
                onChange={(e) => setGroupRules(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated p-3 text-xs text-foreground"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Link
              to={ROUTES.communityCircles}
              className="rounded-lg border border-border bg-surface-elevated px-4 py-2 text-xs font-semibold text-foreground-soft hover:text-foreground"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
            >
              Create Study Circle
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-8">
          {/* My Study Circles */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-foreground">
              My Joined Study Circles ({myCircles.length})
            </h2>
            {myCircles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <Users className="mx-auto h-8 w-8 text-muted" />
                <p className="mt-2 text-sm font-semibold text-foreground">
                  No joined Study Circles yet
                </p>
                <p className="mt-1 text-xs text-foreground-soft">
                  Create your own Study Circle or join a public circle below.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {myCircles.map((circle) => (
                  <div
                    key={circle.id}
                    className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-card"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <Link
                          to={`/app/community/circles/${circle.id}`}
                          className="text-base font-bold text-foreground hover:text-sky-600 dark:hover:text-cyan-300"
                        >
                          {circle.name}
                        </Link>
                        <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 text-[10px] uppercase text-foreground-soft">
                          {circle.visibility}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-foreground-soft">
                        {circle.description ||
                          circle.studyObjective ||
                          'Focused peer study circle'}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {circle.targetExam && (
                          <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                            {circle.targetExam}
                          </span>
                        )}
                        {circle.subjectTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-surface-elevated px-2 py-0.5 text-[10px] text-foreground-soft"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="text-foreground-soft">
                        {circle.memberCount} / {circle.maxMembers} members
                      </span>
                      <Link
                        to={`/app/community/circles/${circle.id}`}
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-500/25 dark:bg-cyan-500/15 dark:text-cyan-300 dark:hover:bg-cyan-500/25"
                      >
                        Open Workspace →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Public Discoverable Circles */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-foreground">
              Open & Discoverable Study Circles ({discoverableCircles.length})
            </h2>
            {discoverableCircles.length === 0 ? (
              <p className="text-xs text-foreground-soft">
                No public circles available yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {discoverableCircles.map((circle) => {
                  const isAlreadyMember = myCircles.some(
                    (c) => c.id === circle.id,
                  );
                  return (
                    <div
                      key={circle.id}
                      className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-card"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-foreground">
                            {circle.name}
                          </span>
                          <span className="rounded bg-surface-elevated px-2 py-0.5 text-[10px] uppercase text-foreground-soft">
                            {circle.joinPolicy.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-foreground-soft">
                          {circle.description}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                        <span className="text-foreground-soft">
                          {circle.memberCount} / {circle.maxMembers} members
                        </span>
                        {isAlreadyMember ? (
                          <Link
                            to={`/app/community/circles/${circle.id}`}
                            className="font-semibold text-sky-600 hover:underline dark:text-cyan-400"
                          >
                            Joined • Open →
                          </Link>
                        ) : circle.joinPolicy === 'open' ? (
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                joinOpenCircle(circle.id);
                                setStatusMessage(`Joined ${circle.name}!`);
                              } catch (err) {
                                setErrorMessage(
                                  err instanceof Error
                                    ? err.message
                                    : 'Could not join circle.',
                                );
                              }
                            }}
                            className="rounded-lg bg-sky-600 px-3 py-1 font-semibold text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950"
                          >
                            Join Circle
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                requestToJoinCircle(
                                  circle.id,
                                  'Interested in joining this study cohort',
                                );
                                setStatusMessage('Join request submitted!');
                              } catch (err) {
                                setErrorMessage(
                                  err instanceof Error
                                    ? err.message
                                    : 'Could not request join.',
                                );
                              }
                            }}
                            className="rounded-lg border border-sky-500/40 px-3 py-1 font-semibold text-sky-700 dark:border-cyan-500/40 dark:text-cyan-300"
                          >
                            Request to Join
                          </button>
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
    </div>
  );
};
