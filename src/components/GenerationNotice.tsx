import React, { useEffect, useRef } from 'react';

export type ServiceState = 'checking' | 'ready' | 'missing' | 'offline';

interface GenerationNoticeProps {
  service: ServiceState;
  onCheck: () => void;
  error?: string | null;
  onRetry?: () => void;
}

export function GenerationNotice({ service, onCheck, error, onRetry }: GenerationNoticeProps) {
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) notice.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);
  if (service === 'ready' && !error) return null;
  const failed = service === 'ready' && error;
  const message = service === 'checking'
    ? 'Checking the voice service…'
    : service === 'missing'
      ? 'The studio needs a Gemini API key on the server. You can still edit your script and play saved takes.'
      : 'The studio cannot reach the voice service. You can still edit your script and play saved takes.';
  return (
    <div
      ref={notice}
      role={failed ? 'alert' : 'status'}
      className={`my-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs ${failed
        ? 'border-red-800 bg-red-950/50 text-red-100'
        : 'border-amber-800 bg-amber-950/30 text-amber-100'}`}
    >
      <span className="min-w-0 break-words">{failed || message}</span>
      {service !== 'checking' && (
        <button
          type="button"
          className="shrink-0 rounded-md bg-slate-800 border border-slate-500 text-slate-100 px-3 py-1.5 cursor-pointer hover:bg-slate-700"
          onClick={failed ? onRetry : onCheck}
        >
          {failed ? 'Retry' : 'Check again'}
        </button>
      )}
    </div>
  );
}
