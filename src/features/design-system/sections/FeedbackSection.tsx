import { BookOpen, Inbox, Trophy } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarGroup } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CircularProgress } from '@/components/ui/circular-progress';
import { EmptyState } from '@/components/ui/empty-state';
import { notify } from '@/components/ui/notify';
import { ProgressBar, type ProgressTone } from '@/components/ui/progress';
import { CardSkeleton, CircularSkeleton, TextSkeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ShowcaseSection } from '@/features/design-system/components/ShowcaseSection';
import { getInitials } from '@/lib/utils/initials';

const tones: ProgressTone[] = ['primary', 'secondary', 'success', 'warning', 'achievement', 'accent', 'danger'];

const sampleRows = [
  { topic: 'Kinematics', subject: 'Physics', score: 82 },
  { topic: 'Organic reactions', subject: 'Chemistry', score: 64 },
  { topic: 'Cell division', subject: 'Biology', score: 91 },
];

export function FeedbackSection() {
  return (
    <div className="flex flex-col gap-12">
      <ShowcaseSection id="progress" title="Progress" description="Linear and circular progress expose their value to assistive technology.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card variant="minimal" className="flex flex-col gap-5">
            {tones.map((tone, index) => (
              <ProgressBar key={tone} label={tone} value={20 + index * 11} tone={tone} />
            ))}
          </Card>
          <Card variant="minimal" className="flex flex-wrap items-center justify-around gap-6">
            <CircularProgress value={64} label="Syllabus covered" tone="primary" />
            <CircularProgress value={88} label="Streak goal" tone="achievement" size={128} strokeWidth={10} />
            <CircularProgress value={3} max={5} label="Mock tests" valueText="3 of 5" tone="success" size={72} strokeWidth={6} />
          </Card>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="avatars" title="Avatars" description="Images fall back to initials, then to a generic icon.">
        <div className="flex flex-wrap items-center gap-8">
          <div className="flex items-center gap-3">
            <Avatar size="sm">
              <AvatarFallback>{getInitials('Ananya Iyer')}</AvatarFallback>
            </Avatar>
            <Avatar size="md">
              <AvatarFallback>{getInitials('Rohan Verma')}</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarFallback>{getInitials('Study buddy')}</AvatarFallback>
            </Avatar>
            <Avatar size="xl">
              <AvatarFallback />
            </Avatar>
          </div>
          <AvatarGroup max={3} size="md">
            {['Ananya Iyer', 'Rohan Verma', 'Meera Nair', 'Kabir Singh', 'Ishaan Gupta'].map((name) => (
              <Avatar key={name} size="md">
                <AvatarFallback>{getInitials(name)}</AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="loading" title="Loading and skeletons" description="Skeletons mirror the shape of the content they replace. Shimmer stops when reduced motion is on.">
        <div className="grid gap-6 lg:grid-cols-3">
          <CardSkeleton />
          <Card variant="minimal" className="flex flex-col gap-4">
            <TextSkeleton lines={4} />
          </Card>
          <Card variant="minimal" className="flex items-center justify-around gap-6">
            <CircularSkeleton />
            <div className="flex flex-col items-center gap-3">
              <Spinner size="lg" label="Loading your plan" />
              <Spinner size="sm" />
            </div>
          </Card>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="table" title="Table" description="Tables scroll horizontally on small screens and keep headers readable.">
        <Table regionLabel="Recent practice results">
          <TableHeader>
            <TableRow>
              <TableHead>Topic</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead className="text-right">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sampleRows.map((row) => (
              <TableRow key={row.topic}>
                <TableCell className="font-medium">{row.topic}</TableCell>
                <TableCell className="text-foreground-soft">{row.subject}</TableCell>
                <TableCell className="numeric-tabular text-right">{row.score}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ShowcaseSection>

      <ShowcaseSection id="empty" title="Empty state" description="Configurable icon, title, description and actions. Copy comes from the calling screen.">
        <EmptyState
          icon={<Inbox className="size-6" />}
          title="Nothing scheduled yet"
          description="Plans you add will appear here so you can see the day at a glance."
          primaryAction={<Button>Add a plan</Button>}
          secondaryAction={<Button variant="ghost">Learn more</Button>}
        />
      </ShowcaseSection>

      <ShowcaseSection id="feedback-toasts" title="Notifications" description="Toasts confirm results briefly. Errors stay until dismissed.">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => notify.success('Session saved', { description: 'Your 25 minute focus block is logged.' })}>
            Success toast
          </Button>
          <Button variant="outline" onClick={() => notify.info('Reminder set', { description: 'We will nudge you at 7:00 PM.' })}>
            Info toast
          </Button>
          <Button variant="outline" onClick={() => notify.warning('Exam in 3 days', { description: 'Two topics are still open.' })}>
            Warning toast
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              notify.error('Could not sync changes', {
                description: 'Check your connection and try again.',
                action: { label: 'Retry', onClick: () => notify.info('Retrying') },
              })
            }
          >
            Error toast
          </Button>
          <Button variant="achievement" leadingIcon={<Trophy className="size-4" aria-hidden="true" />} onClick={() => notify.success('Badge unlocked', { description: 'Consistent for seven days.' })}>
            Achievement toast
          </Button>
          <Button variant="ghost" leadingIcon={<BookOpen className="size-4" aria-hidden="true" />} onClick={() => notify.dismiss()}>
            Dismiss all
          </Button>
        </div>
      </ShowcaseSection>
    </div>
  );
}
