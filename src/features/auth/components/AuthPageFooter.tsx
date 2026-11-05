import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils/cn';

interface AuthPageFooterProps {
  prompt: string;
  linkLabel: string;
  linkTo: string;
  className?: string;
}

export function AuthPageFooter({ prompt, linkLabel, linkTo, className }: AuthPageFooterProps) {
  return (
    <p className={cn('text-center text-sm text-foreground-soft', className)}>
      {prompt}{' '}
      <Link to={linkTo} className="font-semibold text-primary underline-offset-4 hover:underline">
        {linkLabel}
      </Link>
    </p>
  );
}
