'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Laptop, LogOut, RefreshCw, Smartphone, Trash2 } from 'lucide-react';
import { clearAuthSession, logoutAuthorizedSession } from '@manga/portal-core/lib/api-client';
import {
  usePatientSessions,
  useRevokeOtherSessions,
  useRevokeSpecificSession,
} from '@manga/portal-core/hooks/use-portal-queries';

interface DeviceManagementPanelProps {
  sessionUser: any;
  fallbackRoleCode: string;
  loginPath: string;
  onFeedback: (fb: { type: 'success' | 'error'; message: string } | null) => void;
}

type ConfirmAction =
  | { kind: 'SIGN_OUT_CURRENT'; deviceLabel: string }
  | { kind: 'REMOVE_DEVICE'; sessionId: string; deviceLabel: string }
  | { kind: 'REMOVE_ALL_OTHERS'; count: number }
  | null;

export function DeviceManagementPanel({
  sessionUser,
  fallbackRoleCode,
  loginPath,
  onFeedback,
}: DeviceManagementPanelProps) {
  const router = useRouter();
  const {
    data: sessionsData,
    isLoading: sessionsLoading,
    error: sessionsError,
    refetch,
  } = usePatientSessions(true);
  const revokeOtherMutation = useRevokeOtherSessions();
  const revokeSpecificMutation = useRevokeSpecificSession();

  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [processing, setProcessing] = useState(false);

  const deviceSessions: any[] =
    Array.isArray(sessionsData?.sessions) && sessionsData.sessions.length > 0
      ? sessionsData.sessions
      : sessionsData?.current_session
      ? [sessionsData.current_session]
      : [];

  const otherDevicesCount = deviceSessions.filter((d) => !d.is_current).length;

  const handleConfirm = async () => {
    if (!confirmAction) return;
    onFeedback(null);
    setProcessing(true);

    try {
      if (confirmAction.kind === 'SIGN_OUT_CURRENT') {
        await logoutAuthorizedSession();
        clearAuthSession();
        setConfirmAction(null);
        router.replace(loginPath);
        return;
      }

      if (confirmAction.kind === 'REMOVE_DEVICE') {
        const res: any = await revokeSpecificMutation.mutateAsync(confirmAction.sessionId);
        onFeedback({
          type: 'success',
          message: res?.message || `Removed ${confirmAction.deviceLabel} from your account.`,
        });
      } else if (confirmAction.kind === 'REMOVE_ALL_OTHERS') {
        const res: any = await revokeOtherMutation.mutateAsync();
        onFeedback({
          type: 'success',
          message: res?.message || 'Removed all other devices from your account.',
        });
      }
      setConfirmAction(null);
    } catch (err: any) {
      onFeedback({
        type: 'error',
        message: err?.message || 'Unable to update device session.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-[#080331]">Device Management</h2>
          <p className="text-xs text-[#747679] mt-1">
            Review every device signed into your account. You can remove any past device you no longer use, or sign out of this currently active device.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-3.5 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331] inline-flex items-center gap-1.5 hover:bg-[#f8f3eb]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${sessionsLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {otherDevicesCount > 0 && (
            <button
              type="button"
              disabled={revokeOtherMutation.isPending}
              onClick={() =>
                setConfirmAction({ kind: 'REMOVE_ALL_OTHERS', count: otherDevicesCount })
              }
              className="px-4 py-2 rounded-full bg-[#ffede8] border border-[#ff643b]/35 text-xs font-semibold text-[#c93b18] hover:bg-[#ff643b] hover:text-white transition disabled:opacity-50"
            >
              Remove All Other Devices
            </button>
          )}
        </div>
      </div>

      {sessionsLoading ? (
        <p className="text-xs text-[#747679]">Checking active device sessions...</p>
      ) : sessionsError ? (
        <div className="p-4 rounded-xl bg-[#ffede8] border border-[#ff643b]/40 text-xs text-[#c93b18] flex items-center justify-between gap-3">
          <span>{(sessionsError as Error).message || 'Unable to load device sessions.'}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-3 py-1 rounded-full bg-white border border-[#ff643b]/40 font-semibold shrink-0"
          >
            Retry
          </button>
        </div>
      ) : deviceSessions.length === 0 ? (
        <p className="text-xs text-[#747679]">No device sessions recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {deviceSessions.map((dev: any) => {
            const isMobile = /android|ios|iphone|ipad|mobile/i.test(
              `${dev.os || ''} ${dev.device_label || ''}`,
            );
            const DeviceIcon = isMobile ? Smartphone : Laptop;
            const label = dev.device_label || 'Web Browser Session';

            return (
              <div
                key={dev.id || label}
                className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                  dev.is_current
                    ? 'bg-[#e1f4df]/45 border-[#b1dbb8]'
                    : 'bg-[#f8f3eb]/45 border-[#efeeeb]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      dev.is_current
                        ? 'bg-[#0a3922] text-white'
                        : 'bg-white border border-neutral-200 text-[#080331]'
                    }`}
                  >
                    <DeviceIcon className="w-5 h-5" />
                  </div>
                  <div className="text-xs">
                    <strong className="text-[#080331] block">{label}</strong>
                    <span className={dev.is_current ? 'text-[#0f3e17]' : 'text-[#747679]'}>
                      {dev.is_current
                        ? `Signed in as ${sessionUser?.name || 'User'} (${
                            sessionUser?.public_id || fallbackRoleCode
                          })`
                        : `Last active ${
                            dev.last_active_at
                              ? new Date(dev.last_active_at).toLocaleString()
                              : 'Recently'
                          }`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {dev.is_current ? (
                    <>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#e1f4df] text-[#0f3e17] border border-[#b1dbb8]">
                        Current Active Device
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ kind: 'SIGN_OUT_CURRENT', deviceLabel: label })
                        }
                        className="px-3.5 py-1.5 rounded-full bg-white border border-[#ff643b]/40 text-xs font-semibold text-[#c93b18] inline-flex items-center gap-1.5 hover:bg-[#ffede8]"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          kind: 'REMOVE_DEVICE',
                          sessionId: dev.id,
                          deviceLabel: label,
                        })
                      }
                      className="px-3.5 py-1.5 rounded-full bg-white border border-[#ff643b]/40 text-xs font-semibold text-[#c93b18] inline-flex items-center gap-1.5 hover:bg-[#ffede8]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Device</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Device Action Confirmation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#efeeeb] shadow-2xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-full bg-[#ffede8] text-[#c93b18] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-serif text-xl text-[#080331]">
                {confirmAction.kind === 'SIGN_OUT_CURRENT'
                  ? 'Confirm Sign Out of Active Device'
                  : confirmAction.kind === 'REMOVE_ALL_OTHERS'
                  ? 'Confirm Remove Other Devices'
                  : 'Confirm Remove Device'}
              </h3>
              <p className="text-xs text-[#747679] leading-relaxed">
                {confirmAction.kind === 'SIGN_OUT_CURRENT'
                  ? `Are you sure you want to sign out of ${confirmAction.deviceLabel}? You will need to sign in again with OTP to continue.`
                  : confirmAction.kind === 'REMOVE_ALL_OTHERS'
                  ? `Are you sure you want to remove all ${confirmAction.count} other device(s) associated with your account?`
                  : `Are you sure you want to remove "${confirmAction.deviceLabel}" from your account? It will no longer stay associated with this session.`}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-semibold text-[#080331] hover:bg-[#f8f3eb]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => void handleConfirm()}
                className="px-5 py-2 rounded-full bg-[#c93b18] text-white text-xs font-semibold hover:bg-[#a82c0e] disabled:opacity-50"
              >
                {processing
                  ? 'Processing...'
                  : confirmAction.kind === 'SIGN_OUT_CURRENT'
                  ? 'Sign Out'
                  : 'Remove Device'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
