'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { trackMarketingEvent } from '@manga/portal-core/lib/analytics';

export interface FAQItem {
  question: string;
  answer: string;
  category?: string;
}

export function InteractiveFAQAccordion({
  eyebrow = 'FREQUENTLY ASKED QUESTIONS',
  title,
  subtitle,
  faqs,
  injectJsonLd = true,
  defaultOpenIndex = 0,
  variant = 'light',
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  faqs: FAQItem[];
  injectJsonLd?: boolean;
  defaultOpenIndex?: number | null;
  variant?: 'light' | 'dark';
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpenIndex);
  const isDark = variant === 'dark';

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <div className="space-y-6">
      {injectJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      <div className="space-y-2 max-w-2xl text-center mx-auto mb-8 md:mb-12">
        {/* <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          {eyebrow}
        </span> */}
        <h2
          className={`font-serif text-3xl sm:text-4xl font-normal leading-tight ${
            isDark ? 'text-white' : 'text-[#080331]'
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={`text-sm leading-relaxed ${
              isDark ? 'text-[#9ab0a4]' : 'text-[#747679]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-4 mx-auto">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={faq.question}
              className={`rounded-3xl p-4 sm:p-6 border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark
                  ? 'bg-[#071910] border-white/10 hover:bg-[#0b2317]'
                  : 'bg-[#f5f5f5] border-[#efeeeb] hover:bg-white'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  const next = isOpen ? null : idx;
                  setOpenIndex(next);
                  trackMarketingEvent('faq_toggle', {
                    faq_index: idx,
                    opened: !isOpen,
                  });
                }}
                className="w-full text-left flex items-start justify-between gap-4 group cursor-pointer"
              >
                <span
                  className={`font-serif text-lg sm:text-2xl font-normal transition-colors ${
                    isDark
                      ? 'text-white group-hover:text-[#b1dbb8]'
                      : 'text-[#080331] group-hover:text-[#0f3e17]'
                  }`}
                >
                  {faq.question}
                </span>
                <span
                  className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                    isDark
                      ? isOpen
                        ? 'bg-[#e1f4df] text-[#000a05] border-transparent rotate-180'
                        : 'bg-white/10 text-white border-white/15'
                      : isOpen
                      ? 'bg-[#0a3922] text-white border-[#efeeeb] rotate-180'
                      : 'bg-[#f8f3eb] text-[#080331] border-[#efeeeb]'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </button>

              {isOpen && (
                <div
                  className={`pt-3 pr-10 text-xs sm:text-sm leading-relaxed ${
                    isDark ? 'text-[#b8c7bf]' : 'text-[#5a5c63]'
                  }`}
                >
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
