'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HelpCircle } from 'lucide-react';
import { evaluateTriage, RedFlagCode } from '@manga/api-contract';
import { authorizedApiFetch, getAuthSession } from '@manga/portal-core/lib/api-client';
import {
  EmergencyTriageHaltModal,
  PatientEmergencyScreening,
} from '@manga/portal-core/components/patient/PatientEmergencyScreening';

export default function PatientTriageInterceptorPage() {
  const router = useRouter();
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [clarificationQuestion, setClarificationQuestion] = useState<string | null>(null);
  const [clarificationAnswer, setClarificationAnswer] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [haltModalOpen, setHaltModalOpen] = useState(false);
  const [flaggedSymptoms, setFlaggedSymptoms] = useState<string[]>([]);

  const runEvaluation = async (selectedCodes: string[]) => {
    setIsEvaluating(true);
    try {
      const session = getAuthSession();
      const activePatientId = session?.user?.id || session?.user?.public_id || 'PATIENT';
      const payload = {
        patient_id: activePatientId,
        selected_red_flags: selectedCodes as RedFlagCode[],
        chief_complaint: chiefComplaint.trim() || 'General clinical consultation request',
        clarification_response: clarificationAnswer || undefined,
      };

      const apiRes = await authorizedApiFetch('/api/v1/triage/evaluate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const result = apiRes.ok && apiRes.data ? apiRes.data : evaluateTriage(payload);

      if (result.status === 'HALT_AND_REDIRECT') {
        setFlaggedSymptoms(result.symptoms_flagged || selectedCodes);
        setHaltModalOpen(true);
      } else if (result.status === 'ASK_CLARIFYING_QUESTION') {
        setClarificationQuestion(
          result.clarifying_question || 'Where is the pain located and how severe is it?',
        );
      } else {
        if (result.triage_clearance_token && typeof window !== 'undefined') {
          window.sessionStorage.setItem('manga_triage_clearance_token', result.triage_clearance_token);
        }
        const nextQs = new URLSearchParams({ triage: 'cleared' });
        if (typeof window !== 'undefined') {
          const curParams = new URLSearchParams(window.location.search);
          for (const key of ['intent', 'specialty', 'followup', 'followup_addon', 'doctorId']) {
            const val = curParams.get(key);
            if (val) nextQs.set(key, val);
          }
        }
        router.push(`/book?${nextQs.toString()}`);
      }
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Emergency-Symptom Safety Screen
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Required before entering &ldquo;Talk to Doctor Now&rdquo; or booking a calendar slot.
        </p>
      </div>

      <div className="bg-white rounded-xl p-6 sm:p-8 border border-[#efeeeb] space-y-3">
        <label
          htmlFor="triage-chief-complaint"
          className="block text-xs font-semibold uppercase tracking-wider text-[#080331]"
        >
          Chief Complaint / Symptom Note
        </label>
        <textarea
          id="triage-chief-complaint"
          rows={2}
          value={chiefComplaint}
          onChange={(e) => setChiefComplaint(e.target.value)}
          placeholder="Briefly describe your symptoms (e.g. headache, cough, skin rash). Phrases like 'severe pain' will trigger a clarifying safety question."
          className="w-full text-sm border border-neutral-200 rounded-xl p-3 bg-[#f8f3eb]/20 focus:outline-none focus:border-[#4865ff]"
        />
      </div>

      {clarificationQuestion && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runEvaluation([]);
          }}
          className="bg-[#ebf0f8] rounded-xl p-6 sm:p-8 border border-[#4865ff]/30 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4865ff] uppercase tracking-wider">
            <HelpCircle className="w-4 h-4" />
            <span>Single Clarifying Question</span>
          </div>
          <p className="text-sm font-medium text-[#080331]">{clarificationQuestion}</p>
          <input
            type="text"
            value={clarificationAnswer}
            onChange={(e) => setClarificationAnswer(e.target.value)}
            placeholder="Specify anatomical location & whether there is chest pressure or breathing trouble..."
            className="w-full text-sm border border-neutral-300 rounded-xl p-3 bg-white focus:outline-none focus:border-[#4865ff]"
            required
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-[#4865ff] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider"
            >
              Submit Clarification &amp; Re-Evaluate
            </button>
          </div>
        </form>
      )}

      <PatientEmergencyScreening
        isSubmitting={isEvaluating}
        onTriagePass={() => void runEvaluation([])}
        onTriageHalt={(flags) => void runEvaluation(flags)}
      />

      <EmergencyTriageHaltModal
        isOpen={haltModalOpen}
        flaggedCodes={flaggedSymptoms}
        onClose={() => setHaltModalOpen(false)}
      />
    </div>
  );
}
