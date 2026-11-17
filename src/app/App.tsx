import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { appRouter } from '@/app/router';
import { AppErrorBoundary } from '@/components/common/AppErrorBoundary';
import { runIdempotentUnifiedStudyMigration } from '@/services/studyTracking/studyDataMigration';

export default function App() {
  useEffect(() => {
    runIdempotentUnifiedStudyMigration();
  }, []);

  return (
    <AppErrorBoundary>
      <AppProviders>
        <RouterProvider router={appRouter} />
      </AppProviders>
    </AppErrorBoundary>
  );
}
