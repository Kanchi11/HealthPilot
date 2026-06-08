import React, { useEffect, useState } from 'react';
import { useCopilotReadable } from '@copilotkit/react-core';
import { formatDate, getReferenceString } from '@medplum/core';
import type { CarePlan } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { Calendar, CheckCircle, Circle, ClipboardList, StickyNote } from 'lucide-react';
import { Badge } from './ui/badge';
import { Card, CardBody, CardHeader } from './ui/card';
import { cn } from './ui/cn';

const STATUS_COLORS: Record<string, 'green' | 'blue' | 'yellow' | 'red' | 'gray'> = {
  active: 'green', completed: 'blue', suspended: 'yellow', cancelled: 'red', draft: 'gray',
};
const ACTIVITY_COLORS: Record<string, 'green' | 'blue' | 'gray' | 'yellow' | 'red'> = {
  completed: 'green', 'in-progress': 'blue', 'not-started': 'gray', 'on-hold': 'yellow', cancelled: 'red',
};

function CarePlanDetail({ carePlan }: { carePlan: CarePlan }) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardBody>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{carePlan.title || 'Care Plan'}</h2>
              {carePlan.description && <p className="text-sm text-slate-500 mt-1">{carePlan.description}</p>}
            </div>
            <Badge color={STATUS_COLORS[carePlan.status || ''] || 'gray'}>{carePlan.status}</Badge>
          </div>
        </CardBody>
      </Card>

      {/* Timeline */}
      {carePlan.period && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-slate-700">
              <Calendar size={16} className="text-blue-500" />
              <span className="font-semibold">Timeline</span>
            </div>
          </CardHeader>
          <CardBody>
            <div className="flex gap-8">
              {carePlan.period.start && (
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wide font-semibold mb-1">Start Date</p>
                  <p className="text-sm font-medium text-slate-700">{formatDate(carePlan.period.start)}</p>
                </div>
              )}
              {carePlan.period.end && (
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wide font-semibold mb-1">End Date</p>
                  <p className="text-sm font-medium text-slate-700">{formatDate(carePlan.period.end)}</p>
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Activities */}
      {carePlan.activity && carePlan.activity.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-slate-700">
              <ClipboardList size={16} className="text-teal-500" />
              <span className="font-semibold">Activities & Tasks</span>
            </div>
          </CardHeader>
          <CardBody>
            <div className="space-y-4">
              {carePlan.activity.map((activity, i) => {
                const isDone = activity.detail?.status === 'completed';
                return (
                  <div key={i} className="flex gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {isDone
                        ? <CheckCircle size={18} className="text-green-500" />
                        : <Circle size={18} className="text-slate-300" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-slate-800">
                          {activity.detail?.code?.text || 'Activity'}
                        </span>
                        {activity.detail?.status && (
                          <Badge color={ACTIVITY_COLORS[activity.detail.status] || 'gray'}>
                            {activity.detail.status}
                          </Badge>
                        )}
                      </div>
                      {activity.detail?.description && (
                        <p className="text-sm text-slate-500 mt-0.5">{activity.detail.description}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Notes */}
      {carePlan.note && carePlan.note.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-slate-700">
              <StickyNote size={16} className="text-violet-500" />
              <span className="font-semibold">Progress Notes</span>
            </div>
          </CardHeader>
          <CardBody>
            <div className="space-y-3">
              {carePlan.note.map((note, i) => (
                <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-sm text-slate-700">{note.text}</p>
                  {note.time && <p className="text-xs text-slate-400 mt-1">{formatDate(note.time)}</p>}
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

export function CarePlansPage({ filter = 'active' }: { filter?: string }) {
  const medplum = useMedplum();
  const patient = useMedplumProfile();
  const subject = patient ? getReferenceString(patient) : undefined;
  const [carePlans, setCarePlans] = useState<CarePlan[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useCopilotReadable({ description: 'Current page context', value: { page: 'care-plans' } });
  useCopilotReadable({ description: `Patient's care plans (filter: ${filter})`, value: carePlans || [] });

  useEffect(() => {
    let cancelled = false;
    if (!patient) { setIsLoading(true); return; }
    if (!subject) { setCarePlans([]); setIsLoading(false); return; }

    setIsLoading(true);
    const params: Record<string, string> = { subject, _sort: '-_lastUpdated', _count: '1000' };
    if (filter === 'active') params.status = 'active';
    medplum.searchResources('CarePlan', params)
      .then(results => {
        if (!cancelled) {
          setCarePlans(results);
          if (results.length > 0) setSelectedId(results[0].id || null);
          setIsLoading(false);
        }
      })
      .catch(() => { if (!cancelled) { setCarePlans([]); setIsLoading(false); } });
    return () => { cancelled = true; };
  }, [medplum, patient, subject, filter]);

  const selected = carePlans?.find(p => p.id === selectedId);

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Care Plans</h1>
        <p className="text-sm text-slate-500 mt-0.5">Your care plans, goals, and activities</p>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-3 py-12">
          <div className="w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
          <p className="text-slate-500">Loading care plans…</p>
        </div>
      ) : !carePlans || carePlans.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-slate-400">No care plans found</p>
        </div>
      ) : (
        <div className="flex gap-5">
          {/* Sidebar tabs */}
          <div className="w-52 flex-shrink-0 space-y-1">
            {carePlans.map(plan => (
              <button
                key={plan.id}
                onClick={() => setSelectedId(plan.id || null)}
                className={cn(
                  'w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
                  selectedId === plan.id
                    ? 'bg-teal-600 text-white font-medium shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                )}
              >
                <div className="flex items-center gap-2">
                  <ClipboardList size={14} className="flex-shrink-0" />
                  <span className="truncate">{plan.title || 'Care Plan'}</span>
                </div>
              </button>
            ))}
          </div>
          {/* Detail */}
          <div className="flex-1 min-w-0">
            {selected ? <CarePlanDetail carePlan={selected} /> : null}
          </div>
        </div>
      )}
    </div>
  );
}
