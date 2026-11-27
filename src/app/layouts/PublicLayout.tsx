import { Outlet } from 'react-router-dom';
import { BrandHeader } from '@/components/layout/BrandHeader';
import { useDocumentHeadSeo } from '@/hooks/useDocumentHeadSeo';

export function PublicLayout() {
  useDocumentHeadSeo();
  return (
    <div className="flex min-h-svh min-w-0 max-w-full flex-col overflow-x-clip">
      <BrandHeader />
      <main id="main-content" className="min-w-0 flex-1 overflow-x-clip">
        <Outlet />
      </main>
    </div>
  );
}
