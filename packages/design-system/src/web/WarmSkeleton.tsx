'use client';

import React from 'react';

export interface WarmSkeletonProps {
  variant?: 'cards' | 'lines' | 'table';
  count?: number;
  className?: string;
}

export function WarmSkeleton({
  variant = 'lines',
  count = 3,
  className = '',
}: WarmSkeletonProps) {
  if (variant === 'cards') {
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-3xl p-6 bg-[var(--surface-paper)] border border-[var(--border-mist)] animate-pulse space-y-3"
          >
            <div className="h-3 w-24 rounded-full bg-[#e6dfd3] dark:bg-[#262a33]" />
            <div className="h-8 w-32 rounded-xl bg-[#efe9de] dark:bg-[#2e3440]" />
            <div className="h-2.5 w-40 rounded-full bg-[#f3eee5] dark:bg-[#262a33]" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        className={`rounded-3xl p-6 bg-[var(--surface-paper)] border border-[var(--border-mist)] animate-pulse space-y-3 ${className}`}
      >
        <div className="h-5 w-48 rounded-lg bg-[#e6dfd3] dark:bg-[#2e3440]" />
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="h-12 w-full rounded-2xl bg-[#f3eee5] dark:bg-[#262a33]"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl p-6 bg-[var(--surface-paper)] border border-[var(--border-mist)] animate-pulse space-y-3 ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`h-4 rounded-full bg-[#efe9de] dark:bg-[#262a33] ${
            idx === 0 ? 'w-3/4' : idx === count - 1 ? 'w-1/2' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}
