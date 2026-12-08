'use client';

import React, { useEffect, useState } from 'react';
import { WarmSkeleton, EmptyStateCard } from '@manga/design-system';
import {
  MapPin,
  PhoneCall,
  Plus,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Power,
  X,
} from 'lucide-react';
import {
  useAdminLocations,
  useAdminCreateLocation,
  useAdminUpdateGeneralEmergency,
  useAdminUpdateLocation,
} from '@/hooks/use-admin-queries';

export default function AdminLocationsConfigPage() {
  const { data, isLoading, error, refetch } = useAdminLocations();
  const createLocation = useAdminCreateLocation();
  const updateGeneral = useAdminUpdateGeneralEmergency();
  const updateLocation = useAdminUpdateLocation();

  const [genEmergency, setGenEmergency] = useState('112');
  const [genAmbulance, setGenAmbulance] = useState('112');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  // Add Location modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newState, setNewState] = useState('');
  const [newCities, setNewCities] = useState('');
  const [newActive, setNewActive] = useState(true);
  const [newEmerg, setNewEmerg] = useState('');
  const [newAmb, setNewAmb] = useState('');

  // Edit Location modal state
  const [editingLoc, setEditingLoc] = useState<any | null>(null);
  const [editCities, setEditCities] = useState('');
  const [editEmerg, setEditEmerg] = useState('');
  const [editAmb, setEditAmb] = useState('');

  useEffect(() => {
    if (data?.general_emergency) {
      setGenEmergency(data.general_emergency.emergency_number || '112');
      setGenAmbulance(data.general_emergency.ambulance_number || '112');
    }
  }, [data]);

  const handleSaveGeneralLines = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await updateGeneral.mutateAsync({
        emergency_number: genEmergency.trim(),
        ambulance_number: genAmbulance.trim(),
      });
      setFeedback({
        type: 'success',
        message: 'General fallback Emergency & Ambulance lines updated for all states without overrides.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update general emergency numbers.',
      });
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const cityArr = newCities
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    try {
      await createLocation.mutateAsync({
        state: newState.trim(),
        cities: cityArr.length > 0 ? cityArr : [newState.trim()],
        is_active: newActive,
        emergency_number: newEmerg.trim() || undefined,
        ambulance_number: newAmb.trim() || undefined,
      });
      setFeedback({
        type: 'success',
        message: `Added service location: ${newState.trim()}.`,
      });
      setNewState('');
      setNewCities('');
      setNewEmerg('');
      setNewAmb('');
      setIsAddOpen(false);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to create location.',
      });
    }
  };

  const handleToggleActive = async (loc: any) => {
    setFeedback(null);
    try {
      await updateLocation.mutateAsync({
        locationId: loc.id,
        is_active: !loc.is_active,
      });
      setFeedback({
        type: 'success',
        message: `${loc.state} marked as ${!loc.is_active ? 'Active' : 'Inactive'}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to update location status.',
      });
    }
  };

  const handleSaveEditLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLoc) return;
    setFeedback(null);
    const cityArr = editCities
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    try {
      await updateLocation.mutateAsync({
        locationId: editingLoc.id,
        cities: cityArr.length > 0 ? cityArr : [editingLoc.state],
        emergency_number: editEmerg.trim() || null,
        ambulance_number: editAmb.trim() || null,
      });
      setFeedback({
        type: 'success',
        message: `Updated ${editingLoc.state} cities and emergency dispatch lines.`,
      });
      setEditingLoc(null);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to save location changes.',
      });
    }
  };

  const locations = Array.isArray(data?.locations) ? data.locations : [];

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#efeeeb] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
            Regional Dispatch &amp; Coverage Governance
          </span>
          <h1 className="font-serif text-3xl text-[#080331] font-normal mt-2">
            Platform Locations &amp; Emergency Lines
          </h1>
          <p className="text-xs sm:text-sm text-[#747679] mt-1">
            Add or activate/deactivate states and configure dedicated Emergency &amp; Ambulance numbers (or fall back automatically to the general helpline).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="bg-[#0a3922] text-white px-5 py-3 rounded-full text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#0f3e17] transition shrink-0"
        >
          <Plus className="w-4 h-4 text-[#e1f4df]" />
          <span>Add Location</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#e1f4df] border-[#b1dbb8] text-[#0f3e17]'
              : 'bg-[#ffede8] border-[#ff643b]/40 text-[#c93b18]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      {/* General Emergency & Ambulance Fallback Card */}
      <form
        onSubmit={handleSaveGeneralLines}
        className="bg-[#ffede8]/70 rounded-3xl p-6 border border-[#ff643b]/30 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <PhoneCall className="w-5 h-5 text-[#ff643b]" />
          <div>
            <h2 className="font-serif text-xl text-[#080331]">
              General Emergency &amp; Ambulance Fallback Lines
            </h2>
            <p className="text-xs text-[#747679]">
              Automatically used for every state that does not have custom emergency or ambulance lines configured.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end text-xs">
          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              General Emergency Line
            </label>
            <input
              type="text"
              required
              value={genEmergency}
              onChange={(e) => setGenEmergency(e.target.value)}
              placeholder="e.g. 112"
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white font-mono font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#080331] mb-1">
              General Ambulance Line
            </label>
            <input
              type="text"
              required
              value={genAmbulance}
              onChange={(e) => setGenAmbulance(e.target.value)}
              placeholder="e.g. 112"
              className="w-full border border-neutral-200 rounded-xl px-3 py-2.5 bg-white font-mono font-bold"
            />
          </div>
          <button
            type="submit"
            disabled={updateGeneral.isPending}
            className="bg-[#0a3922] text-white px-5 py-2.5 rounded-full font-semibold hover:bg-[#0f3e17] transition disabled:opacity-50"
          >
            {updateGeneral.isPending ? 'Saving...' : 'Update General Lines'}
          </button>
        </div>
      </form>

      {/* Locations Table */}
      {isLoading ? (
        <WarmSkeleton variant="table" count={4} />
      ) : error ? (
        <EmptyStateCard
          title="Unable to load service locations"
          description={(error as Error).message}
          actionLabel="Retry"
          onAction={() => void refetch()}
        />
      ) : locations.length === 0 ? (
        <EmptyStateCard
          title="No service locations configured yet"
          description="Click Add Location above to register states and configure regional ambulance hotlines."
          actionLabel="Add Location"
          onAction={() => setIsAddOpen(true)}
        />
      ) : (
        <div className="bg-white rounded-3xl border border-[#efeeeb] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f3eb] text-[#080331] font-semibold">
                <tr>
                  <th className="p-4">State / Region</th>
                  <th className="p-4">Configured Cities</th>
                  <th className="p-4">Emergency Line</th>
                  <th className="p-4">Ambulance Line</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeeeb]">
                {locations.map((loc: any) => (
                  <tr key={loc.id} className="hover:bg-[#f8f3eb]/30 transition">
                    <td className="p-4 font-semibold text-[#080331] whitespace-nowrap">
                      <MapPin className="w-3.5 h-3.5 inline mr-1.5 text-[#0a3922]" />
                      {loc.state}
                    </td>
                    <td className="p-4 text-[#747679]">
                      {(Array.isArray(loc.cities) ? loc.cities : []).join(', ') || '—'}
                    </td>
                    <td className="p-4 font-mono">
                      <strong className="text-[#080331]">
                        {loc.effective_emergency_number}
                      </strong>
                      {!loc.emergency_number && (
                        <span className="ml-1.5 text-[10px] bg-neutral-100 text-[#747679] px-1.5 py-0.5 rounded">
                          General
                        </span>
                      )}
                    </td>
                    <td className="p-4 font-mono">
                      <strong className="text-[#080331]">
                        {loc.effective_ambulance_number}
                      </strong>
                      {!loc.ambulance_number && (
                        <span className="ml-1.5 text-[10px] bg-neutral-100 text-[#747679] px-1.5 py-0.5 rounded">
                          General
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                          loc.is_active
                            ? 'bg-[#e1f4df] text-[#0f3e17]'
                            : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
                        {loc.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLoc(loc);
                          setEditCities((Array.isArray(loc.cities) ? loc.cities : []).join(', '));
                          setEditEmerg(loc.emergency_number || '');
                          setEditAmb(loc.ambulance_number || '');
                        }}
                        className="px-3 py-1 rounded-full bg-[#ebf0f8] text-[#4865ff] font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit Lines</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleActive(loc)}
                        className={`px-3 py-1 rounded-full font-semibold inline-flex items-center gap-1 ${
                          loc.is_active
                            ? 'bg-[#ffede8] text-[#c93b18]'
                            : 'bg-[#e1f4df] text-[#0f3e17]'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{loc.is_active ? 'Deactivate' : 'Activate'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Location Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h2 className="font-serif text-xl text-[#080331]">Add Service Location</h2>
              <button type="button" onClick={() => setIsAddOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLocation} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#080331] mb-1">State Name *</label>
                <input
                  type="text"
                  required
                  value={newState}
                  onChange={(e) => setNewState(e.target.value)}
                  placeholder="e.g. Oyo"
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#080331] mb-1">
                  Cities / Hubs (comma-separated)
                </label>
                <input
                  type="text"
                  value={newCities}
                  onChange={(e) => setNewCities(e.target.value)}
                  placeholder="e.g. Ibadan, Ogbomoso"
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    State Emergency Line (Optional)
                  </label>
                  <input
                    type="text"
                    value={newEmerg}
                    onChange={(e) => setNewEmerg(e.target.value)}
                    placeholder={`Blank = General (${genEmergency})`}
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#080331] mb-1">
                    State Ambulance Line (Optional)
                  </label>
                  <input
                    type="text"
                    value={newAmb}
                    onChange={(e) => setNewAmb(e.target.value)}
                    placeholder={`Blank = General (${genAmbulance})`}
                    className="w-full border border-neutral-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 font-semibold text-[#080331] pt-1">
                <input
                  type="checkbox"
                  checked={newActive}
                  onChange={(e) => setNewActive(e.target.checked)}
                  className="accent-[#0a3922]"
                />
                <span>Make location active immediately</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-full border border-neutral-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLocation.isPending}
                  className="bg-[#0a3922] text-white px-5 py-2 rounded-full font-semibold"
                >
                  {createLocation.isPending ? 'Saving...' : 'Save Location'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Location Modal */}
      {editingLoc && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h2 className="font-serif text-xl text-[#080331]">
                Configure {editingLoc.state}
              </h2>
              <button type="button" onClick={() => setEditingLoc(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditLocation} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#080331] mb-1">
                  Cities / Areas (comma-separated)
                </label>
                <input
                  type="text"
                  value={editCities}
                  onChange={(e) => setEditCities(e.target.value)}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#080331] mb-1">
                  Custom Emergency Line (leave blank to use {genEmergency})
                </label>
                <input
                  type="text"
                  value={editEmerg}
                  onChange={(e) => setEditEmerg(e.target.value)}
                  placeholder={`General line: ${genEmergency}`}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#080331] mb-1">
                  Custom Ambulance Line (leave blank to use {genAmbulance})
                </label>
                <input
                  type="text"
                  value={editAmb}
                  onChange={(e) => setEditAmb(e.target.value)}
                  placeholder={`General line: ${genAmbulance}`}
                  className="w-full border border-neutral-200 rounded-xl px-3 py-2 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setEditingLoc(null)}
                  className="px-4 py-2 rounded-full border border-neutral-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateLocation.isPending}
                  className="bg-[#0a3922] text-white px-5 py-2 rounded-full font-semibold"
                >
                  {updateLocation.isPending ? 'Updating...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
