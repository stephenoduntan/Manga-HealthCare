'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ backgroundColor: '#f8f3eb', color: '#080331', fontFamily: 'sans-serif', padding: '2rem' }}>
        <div style={{ maxWidth: '32rem', margin: '4rem auto', background: '#fff', borderRadius: '24px', padding: '2rem' }}>
          <h2 style={{ marginTop: 0 }}>Admin Operations Error</h2>
          <p style={{ fontSize: '0.875rem', color: '#747679' }}>
            The incident has been safely recorded in Sentry.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              backgroundColor: '#0a3922',
              color: '#fff',
              border: 'none',
              borderRadius: '9999px',
              padding: '0.75rem 1.5rem',
              cursor: 'pointer',
            }}
          >
            Reload Console
          </button>
        </div>
      </body>
    </html>
  );
}
