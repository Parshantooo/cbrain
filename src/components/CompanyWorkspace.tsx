'use client';

import { useState } from 'react';
import Chat from './Chat';
import FlagLog from './FlagLog';
import FlagDialog from './FlagDialog';

export default function CompanyWorkspace({ ticker, companyName, firmName }: { ticker: string; companyName: string; firmName: string }) {
  const [excerpt, setExcerpt] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <Chat ticker={ticker} companyName={companyName} firmName={firmName} onFlag={setExcerpt} />
      <FlagLog ticker={ticker} firmName={firmName} refreshKey={refreshKey} />
      {excerpt !== null && (
        <FlagDialog ticker={ticker} companyName={companyName} firmName={firmName} excerpt={excerpt}
          onClose={() => setExcerpt(null)}
          onSaved={() => { setExcerpt(null); setRefreshKey((k) => k + 1); }} />
      )}
    </div>
  );
}
