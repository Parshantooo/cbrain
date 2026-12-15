import { requireUserForPage } from '@/lib/auth-page';
import { getDb, listFirms } from '@/lib/db';
import { env } from '@/lib/env';
import Header from '@/components/Header';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const analyst = await requireUserForPage();
  const otherFirms = listFirms(getDb()).filter((f) => f.slug !== analyst.firm.slug).map((f) => f.name);
  return (
    <>
      <Header analyst={analyst} otherFirms={otherFirms} model={env().GEMINI_MODEL} />
      <main className="flex flex-1 flex-col bg-slate-50">{children}</main>
    </>
  );
}
