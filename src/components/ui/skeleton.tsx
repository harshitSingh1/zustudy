import { cn } from '@/lib/utils/cn';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn('skeleton-shimmer rounded-md bg-surface-hover', className)} />;
}

export function TextSkeleton({ lines = 3, className }: SkeletonProps & { lines?: number }) {
  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-2.5', className)}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={cn('h-3.5', index === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

export function AvatarSkeleton({ className }: SkeletonProps) {
  return <Skeleton className={cn('size-10 rounded-full', className)} />;
}

export function CircularSkeleton({ className }: SkeletonProps) {
  return <Skeleton className={cn('size-24 rounded-full', className)} />;
}

export function CardSkeleton({ className }: SkeletonProps) {
  return (
    <div aria-busy="true" className={cn('flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card sm:p-6', className)}>
      <div className="flex items-center gap-3">
        <AvatarSkeleton />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <TextSkeleton lines={2} />
    </div>
  );
}
