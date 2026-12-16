'use client';

import { useMemo, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import Chat from './Chat';
import CompanyBrain from './CompanyBrain';
import FlagDialog from './FlagDialog';
import { chatRequestBody } from '@/lib/chat-request';

export default function CompanyWorkspace({ ticker, companyName, firmName }: { ticker: string; companyName: string; firmName: string }) {
  const [excerpt, setExcerpt] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const transport = useMemo(
    () => new DefaultChatTransport({
      api: '/api/chat',
      prepareSendMessagesRequest: ({ messages }) => ({ body: chatRequestBody(messages, ticker) }),
    }),
    [ticker],
  );
  const { messages, sendMessage, status, setMessages, error, stop } = useChat({ transport });
  const latest = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="flex flex-col gap-5 p-3 sm:p-5 lg:min-h-0 lg:flex-1 lg:flex-row">
      <Chat ticker={ticker} companyName={companyName} firmName={firmName} messages={messages} status={status} error={error}
        onSend={(text) => { void sendMessage({ text }); }}
        onNewSession={() => { stop(); setMessages([]); }}
        onFlag={setExcerpt} />
      <CompanyBrain ticker={ticker} firmName={firmName} latest={latest} refreshKey={refreshKey} />
      {excerpt !== null && (
        <FlagDialog ticker={ticker} companyName={companyName} firmName={firmName} excerpt={excerpt}
          onClose={() => setExcerpt(null)}
          onSaved={() => { setExcerpt(null); setRefreshKey((k) => k + 1); }} />
      )}
    </div>
  );
}
