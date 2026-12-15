import { requireUserForPage } from '@/lib/auth-page';
import Header from '@/components/Header';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const analyst = await requireUserForPage();
  return (
    <>
      <Header analyst={analyst} />
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
