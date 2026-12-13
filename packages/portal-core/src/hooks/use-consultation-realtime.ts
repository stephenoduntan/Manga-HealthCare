'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  authorizedApiFetch,
  getApiBaseUrl,
  getAuthSession,
} from '@manga/portal-core/lib/api-client';

export interface ConsultationChatMessage {
  id: string;
  sender_id?: string;
  sender_role: string;
  sender_name?: string;
  text: string;
  timestamp: string;
}

export function useConsultationRealtime(consultationId: string | undefined) {
  const [messages, setMessages] = useState<ConsultationChatMessage[]>([]);
  const [wsConnected, setWsConnected] = useState(false);

  const loadMessages = useCallback(async () => {
    if (!consultationId) return;
    const res = await authorizedApiFetch<ConsultationChatMessage[]>(
      `/api/v1/consultations/${encodeURIComponent(consultationId)}/messages`,
    );
    if (res.ok && Array.isArray(res.data)) {
      setMessages(res.data);
    }
  }, [consultationId]);

  useEffect(() => {
    if (!consultationId) return;
    void loadMessages();

    const session = getAuthSession();
    const token = session?.access_token;
    let ws: WebSocket | null = null;

    if (token && typeof window !== 'undefined') {
      try {
        const apiUrl = new URL(getApiBaseUrl());
        const wsProtocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${wsProtocol}//${apiUrl.host}/chat?room=${encodeURIComponent(consultationId)}&token=${encodeURIComponent(token)}`;
        ws = new WebSocket(wsUrl);
        ws.onopen = () => setWsConnected(true);
        ws.onclose = () => setWsConnected(false);
        ws.onerror = () => setWsConnected(false);
        ws.onmessage = (evt) => {
          try {
            const parsed = JSON.parse(String(evt.data || '{}'));
            if (parsed?.event === 'chat_message' && parsed?.payload?.text) {
              const incoming: ConsultationChatMessage = {
                id: String(parsed.payload.id || `ws-${Date.now()}`),
                sender_id: parsed.payload.sender_id || parsed.sender_id,
                sender_role: String(parsed.payload.sender_role || parsed.sender_role || 'PATIENT'),
                sender_name: parsed.payload.sender_name,
                text: String(parsed.payload.text),
                timestamp: parsed.payload.timestamp || parsed.timestamp || new Date().toISOString(),
              };
              setMessages((prev) =>
                prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
              );
            }
          } catch {
            // ignore non-JSON frames
          }
        };
      } catch {
        // fallback polling continues
      }
    }

    const poll = window.setInterval(() => {
      void loadMessages();
    }, 6000);

    return () => {
      window.clearInterval(poll);
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
    };
  }, [consultationId, loadMessages]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!consultationId || !text.trim()) return false;
      const res = await authorizedApiFetch<ConsultationChatMessage>(
        `/api/v1/consultations/${encodeURIComponent(consultationId)}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ text: text.trim() }),
        },
      );
      if (res.ok && res.data) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.data!.id) ? prev : [...prev, res.data!],
        );
        return true;
      }
      return false;
    },
    [consultationId],
  );

  return { messages, wsConnected, sendMessage, reloadMessages: loadMessages };
}
