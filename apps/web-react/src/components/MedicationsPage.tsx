import React, { useEffect, useState } from 'react';
import { useCopilotReadable } from '@copilotkit/react-core';
import { getReferenceString } from '@medplum/core';
import type { CarePlan, MedicationRequest } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { Pill } from 'lucide-react';
import { Badge } from './ui/badge';
import { Card, CardBody } from './ui/card';
import { cn } from './ui/cn';

const STATUS_COLORS: Record<string, 'green' | 'blue' | 'red' | 'yellow' | 'gray'> = {
  active: 'green', completed: 'blue', stopped: 'red', draft: 'yellow',
};

function MedCard({ med }: { med: MedicationRequest }) {
  const name = med.medicationCodeableConcept?.text || 'Unknown Medication';
  const dosage = med.dosageInstruction?.[0];
  const dosageText = dosage?.text ||
    (dosage?.doseAndRate?.[0]?.doseQuantity?.value
      ? `${dosage.doseAndRate[0].doseQuantity.value} ${dosage.doseAndRate[0].doseQuantity.unit || ''}`
      : null);

  return (
    <Card className="hover:shadow-card-hover transition-shadow duration-200">
      <CardBody>
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-teal-50 flex-shrink-0 mt-0.5">
            <Pill size={16} className="text-teal-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 leading-snug">{name}</h3>
              <Badge color={STATUS_COLORS[med.status || ''] || 'gray'}>{med.status}</Badge>
            </div>
            {dosageText && <p className="text-sm text-slate-500 mt-1">{dosageText}</p>}
            {med.authoredOn && (
              <p className="text-xs text-slate-400 mt-1.5">
                Prescribed {new Date(med.authoredOn).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

export function MedicationsPage({ filter: initialFilter = 'active' }: { filter?: string }) {
  const medplum = useMedplum();
  const patient = useMedplumProfile();
  const subject = patient ? getReferenceString(patient) : undefined;
  const [filter, setFilter] = useState(initialFilter);
  const [medications, setMedications] = useState<MedicationRequest[] | undefined>(undefined);
  const [carePlans, setCarePlans] = useState<CarePlan[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  useCopilotReadable({ description: 'Current page context', value: { page: 'medications' } });
  useCopilotReadable({ description: `Patient's medications (filter: ${filter})`, value: medications || [] });
  useCopilotReadable({ description: "Patient's care plans", value: carePlans || [] });

  useEffect(() => {
    let cancelled = false;
    if (!patient) { setIsLoading(true); return; }
    if (!subject) { setMedications([]); setCarePlans([]); setIsLoading(false); return; }

    setIsLoading(true);
    const params: Record<string, string> = { subject, _sort: '-_lastUpdated', _count: '1000' };
    if (filter === 'active') params.status = 'active';

    Promise.all([
      medplum.searchResources('MedicationRequest', params),
      medplum.searchResources('CarePlan', { subject, status: 'active', _sort: '-_lastUpdated', _count: '1000' }),
    ])
      .then(([meds, plans]) => {
        if (!cancelled) { setMedications(meds); setCarePlans(plans); setIsLoading(false); }
      })
      .catch(() => { if (!cancelled) { setMedications([]); setCarePlans([]); setIsLoading(false); } });
    return () => { cancelled = true; };
  }, [medplum, patient, subject, filter]);

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Medications</h1>
          <p className="text-sm text-slate-500 mt-0.5">View and ask questions about your medications</p>
        </div>
        <div className="flex gap-2">
          {['active', 'all'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-150 capitalize',
                filter === f
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-teal-400 hover:text-teal-600'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-3 py-12">
          <div className="w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
          <p className="text-slate-500">Loading medications…</p>
        </div>
      ) : !medications || medications.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-slate-400">No medications found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {medications.map(med => <MedCard key={med.id} med={med} />)}
        </div>
      )}
    </div>
  );
}
