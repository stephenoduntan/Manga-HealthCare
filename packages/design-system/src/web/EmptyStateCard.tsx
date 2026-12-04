'use client';

import React from 'react';

export interface EmptyStateCardProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyStateCard({
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  icon,
  className = '',
}: EmptyStateCardProps) {
  return (
    <div
      className={`rounded-3xl p-8 sm:p-10 bg-[var(--surface-paper)] border border-[var(--border-mist)] text-center flex flex-col items-center justify-center space-y-3 shadow-[var(--shadow-warm-sm)] ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[var(--surface-keylime)] text-[var(--ink-forest)] flex items-center justify-center">
        {icon || (
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="9" />
            <path d="M9 12h6M12 9v6" />
          </svg>
        )}
      </div>

      <h3 className="font-serif text-xl sm:text-2xl text-[var(--ink-deep)] font-normal">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-[var(--ink-body-gray)] max-w-md">
        {description}
      </p>

      {actionLabel && (actionHref || onAction) && (
        <div className="pt-2">
          {actionHref ? (
            <a
              href={actionHref}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition"
            >
              {actionLabel}
            </a>
          ) : (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#0a3922] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#0f3e17] transition"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
