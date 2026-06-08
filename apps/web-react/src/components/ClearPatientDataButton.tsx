import React, { useState } from 'react';
import type { Patient, ResourceType } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';

interface ClearPatientDataButtonProps {
  onDataCleared?: () => void;
}

const RESOURCE_TYPES: ResourceType[] = ['Observation', 'Condition', 'MedicationRequest', 'CarePlan', 'DiagnosticReport'];

export function ClearPatientDataButton({ onDataCleared }: ClearPatientDataButtonProps) {
  const medplum = useMedplum();
  const profile = useMedplumProfile() as Patient;
  const [open, setOpen] = useState(false);
  const [resourceCounts, setResourceCounts] = useState<Record<string, number>>({});
  const [counting, setCounting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openModal = async () => {
    setOpen(true);
    setCounting(true);
    if (!profile?.id) { setCounting(false); return; }
    const ref = `Patient/${profile.id}`;
    const counts: Record<string, number> = {};
    await Promise.all(
      RESOURCE_TYPES.map(async rt => {
        try {
          const bundle = await medplum.search(rt, { patient: ref, _summary: 'count' });
          counts[rt] = bundle.total || 0;
        } catch { counts[rt] = 0; }
      })
    );
    setResourceCounts(counts);
    setCounting(false);
  };

  const handleDelete = async () => {
    if (!profile?.id) { toast.error('Profile not found'); return; }
    setDeleting(true);
    const ref = `Patient/${profile.id}`;
    let totalDeleted = 0;
    try {
      for (const [rt, count] of Object.entries(resourceCounts)) {
        if (count === 0) continue;
        const bundle = await medplum.search(rt as ResourceType, { patient: ref, _count: 1000 });
        const toDelete = (bundle.entry || []).map(e => ({ resourceType: e.resource!.resourceType, id: e.resource!.id! }));
        for (let i = 0; i < toDelete.length; i += 100) {
          const batch = toDelete.slice(i, i + 100);
          const result = await medplum.executeBatch({
            resourceType: 'Bundle', type: 'batch',
            entry: batch.map(r => ({ request: { method: 'DELETE', url: `${r.resourceType}/${r.id}` } })),
          });
          totalDeleted += (result.entry || []).filter(e => e.response?.status?.startsWith('2')).length;
        }
      }
      toast.success(`Deleted ${totalDeleted} records`);
      setOpen(false);
      onDataCleared?.();
    } catch (err) {
      toast.error('Failed to delete some records');
    } finally {
      setDeleting(false);
    }
  };

  const totalCount = Object.values(resourceCounts).reduce((s, c) => s + c, 0);

  return (
    <>
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<Trash2 size={14} />} className="text-red-500 border-red-200 hover:bg-red-50">
        Drop All Data
      </Button>

      <Dialog open={open} onClose={() => !deleting && setOpen(false)} title="Drop All Patient Data">
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            This permanently deletes all health records for this patient. This cannot be undone.
          </p>

          {counting ? (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <div className="w-4 h-4 border-2 border-slate-300 border-t-teal-500 rounded-full animate-spin" />
              Counting resources…
            </div>
          ) : (
            <div className="bg-red-50 rounded-lg p-4 space-y-2 border border-red-100">
              <p className="text-xs font-semibold text-red-700 uppercase tracking-wide">Resources to delete</p>
              {Object.entries(resourceCounts)
                .filter(([, c]) => c > 0)
                .map(([rt, c]) => (
                  <div key={rt} className="flex justify-between text-sm">
                    <span className="text-slate-600">{rt}</span>
                    <span className="font-semibold text-red-600">{c}</span>
                  </div>
                ))}
              {totalCount === 0 && <p className="text-sm text-slate-400">No resources found</p>}
              {totalCount > 0 && (
                <div className="flex justify-between text-sm font-bold pt-2 border-t border-red-200">
                  <span>Total</span>
                  <span className="text-red-600">{totalCount}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={deleting}>Cancel</Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              loading={deleting}
              disabled={totalCount === 0}
              leftIcon={<Trash2 size={14} />}
            >
              Delete All
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
