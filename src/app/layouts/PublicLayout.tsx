import { Outlet } from 'react-router-dom';
import { BrandHeader } from '@/components/layout/BrandHeader';
import { useDocumentHeadSeo } from '@/hooks/useDocumentHeadSeo';

export function PublicLayout() {
  useDocumentHeadSeo();
  return (
    <div className="flex min-h-dvh flex-col">
      <BrandHeader />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
