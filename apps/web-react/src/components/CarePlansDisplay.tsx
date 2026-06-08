import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCopilotReadable } from '@copilotkit/react-core';
import { getReferenceString } from '@medplum/core';
import type { CarePlan } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { ClipboardList, ChevronRight } from 'lucide-react';
import { Badge } from './ui/badge';

export function CarePlansDisplay() {
  const medplum = useMedplum();
  const patient = useMedplumProfile();
  const navigate = useNavigate();
  const subject = patient ? getReferenceString(patient) : undefined;
  const [carePlans, setCarePlans] = useState<CarePlan[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!patient) { setIsLoading(true); return; }
    if (!subject) { setCarePlans([]); setIsLoading(false); return; }

    setIsLoading(true);
    medplum.searchResources('CarePlan', { subject, status: 'active', _sort: '-_lastUpdated', _count: '10' })
      .then(results => { if (!cancelled) { setCarePlans(results); setIsLoading(false); } })
      .catch(() => { if (!cancelled) { setCarePlans([]); setIsLoading(false); } });
    return () => { cancelled = true; };
  }, [medplum, patient, subject]);

  useCopilotReadable({ description: "Patient's active care plans", value: carePlans || [] });

  if (isLoading) {
    return (
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-3">
        <div className="w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin flex-shrink-0" />
        <p className="text-sm text-blue-600">Loading care plans…</p>
      </div>
    );
  }

  if (!carePlans || carePlans.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
        <p className="text-sm text-slate-500">No active care plans</p>
      </div>
    );
  }

  return (
    <button
      onClick={() => navigate('/care-plans')}
      className="w-full text-left bg-gradient-to-r from-blue-50 to-teal-50 border border-blue-100 rounded-xl p-4 hover:from-blue-100 hover:to-teal-100 transition-all duration-200 group"
    >
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-blue-700">
          <ClipboardList size={15} />
          <span className="text-sm font-semibold">Active Care Plans:</span>
        </div>
        <div className="flex flex-wrap gap-2 flex-1">
          {carePlans.map(plan => (
            <div key={plan.id} className="flex items-center gap-1.5">
              <span className="text-sm text-slate-700 font-medium">{plan.title || plan.description || 'Care Plan'}</span>
              <Badge color="green">active</Badge>
            </div>
          ))}
        </div>
        <ChevronRight size={15} className="text-blue-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all ml-auto flex-shrink-0" />
      </div>
    </button>
  );
}
