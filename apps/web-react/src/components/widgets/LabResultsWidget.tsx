import React, { useEffect, useState } from 'react';
import { useCopilotReadable } from '@copilotkit/react-core';
import { formatObservationValue, getReferenceString } from '@medplum/core';
import type { Observation, Patient } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { CategoryScale, Chart as ChartJS, Legend, LinearScale, LineElement, PointElement, Title, Tooltip } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { DashboardCard } from '../DashboardCard';
import { Badge } from '../ui/badge';
import { LAB_CODES, LAB_TYPES } from '../../constants/loincConstants';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

interface LabResultsWidgetProps {
  labType?: string;
  startDate?: string;
  endDate?: string;
}

function getStatusColor(value: number | undefined, type: keyof typeof LAB_TYPES): 'green' | 'yellow' | 'red' | 'gray' {
  if (!value) return 'gray';
  const config = LAB_TYPES[type] as any;
  if (!config.normalRange) return 'gray';
  const range = config.normalRange;
  if (type === 'hdl' || type === 'egfr') return value >= range.min ? 'green' : 'yellow';
  if (type === 'triglycerides') return value <= range.max ? 'green' : 'yellow';
  return value >= range.min && value <= range.max ? 'green' : 'yellow';
}

function getStatusText(value: number | undefined, type: keyof typeof LAB_TYPES): string {
  if (!value) return 'N/A';
  const config = LAB_TYPES[type] as any;
  if (!config.normalRange) return 'N/A';
  const range = config.normalRange;
  if (type === 'hdl' || type === 'egfr') return value >= range.min ? 'Normal' : 'Low';
  if (type === 'triglycerides') return value <= range.max ? 'Normal' : 'High';
  if (type === 'fastingInsulin') {
    if (value >= range.min && value <= range.max) return 'Normal';
    return value > range.max ? 'High' : 'Low';
  }
  return value <= range.max ? 'Normal' : 'High';
}

export function LabResultsWidget({ labType = 'glucose', startDate, endDate }: LabResultsWidgetProps) {
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient | undefined;

  const today = new Date();
  const defaultStart = new Date(); defaultStart.setFullYear(defaultStart.getFullYear() - 1);
  const filterEnd = new Date(today); filterEnd.setDate(filterEnd.getDate() + 1);

  const effectiveStart = startDate || defaultStart.toISOString().split('T')[0];
  const effectiveEnd = endDate || filterEnd.toISOString().split('T')[0];
  const displayEnd = endDate || today.toISOString().split('T')[0];

  const isCholesterol = labType === 'cholesterol';
  const labConfig = LAB_TYPES[labType as keyof typeof LAB_TYPES] || LAB_TYPES.glucose;
  const subject = patient ? getReferenceString(patient) : undefined;
  const [observations, setObservations] = useState<Observation[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!patient) { setIsLoading(true); return; }
    if (!subject) { setObservations([]); setIsLoading(false); return; }

    setIsLoading(true);
    const code = isCholesterol ? LAB_TYPES.cholesterol.codes.join(',') : (labConfig as any).code;
    medplum.searchResources('Observation', { subject, code, _sort: 'date', 'date:ge': effectiveStart, 'date:le': effectiveEnd, _count: '1000' })
      .then(r => { if (!cancelled) { setObservations(r); setIsLoading(false); } })
      .catch(() => { if (!cancelled) { setObservations([]); setIsLoading(false); } });
    return () => { cancelled = true; };
  }, [medplum, patient, subject, isCholesterol, labConfig, effectiveStart, effectiveEnd]);

  const dateRange = `${new Date(effectiveStart).toLocaleDateString()} – ${new Date(displayEnd).toLocaleDateString()}`;

  useCopilotReadable({ description: `Patient's ${labConfig.display} lab results (${dateRange})`, value: observations });

  if (isLoading || !observations) return <DashboardCard title={labConfig.display} loading />;

  if (observations.length === 0) {
    return (
      <DashboardCard title={`${labConfig.display}: ${dateRange}`}>
        <p className="text-sm text-slate-400">No data available for this period</p>
      </DashboardCard>
    );
  }

  const latest = observations[observations.length - 1];
  const latestValue = formatObservationValue(latest);
  const labels = observations.map(o => new Date(o.effectiveDateTime || '').toLocaleDateString());
  const latestSingle = latest?.valueQuantity?.value;

  let datasets: any[];
  let showLegend = false;

  if (isCholesterol) {
    const byDate = new Map<string, { total: number | null; ldl: number | null }>();
    observations.forEach(o => {
      const date = o.effectiveDateTime ? new Date(o.effectiveDateTime).toLocaleDateString() : '';
      if (!date) return;
      if (!byDate.has(date)) byDate.set(date, { total: null, ldl: null });
      const entry = byDate.get(date)!;
      const code = o.code?.coding?.[0]?.code;
      if (code === LAB_CODES.totalCholesterol) entry.total = o.valueQuantity?.value ?? null;
      else if (code === LAB_CODES.ldl) entry.ldl = o.valueQuantity?.value ?? null;
    });
    const sorted = Array.from(byDate.keys()).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    datasets = [
      { label: 'Total Cholesterol (mg/dL)', data: sorted.map(d => byDate.get(d)?.total ?? null), borderColor: 'rgb(59,130,246)', backgroundColor: 'rgba(59,130,246,0.08)', tension: 0.3, pointRadius: 3 },
      { label: 'LDL (mg/dL)', data: sorted.map(d => byDate.get(d)?.ldl ?? null), borderColor: 'rgb(168,85,247)', backgroundColor: 'rgba(168,85,247,0.08)', tension: 0.3, pointRadius: 3 },
    ];
    showLegend = true;
  } else {
    datasets = [{
      label: labConfig.display,
      data: observations.map(o => o.valueQuantity?.value ?? null),
      borderColor: 'rgb(20,184,166)', backgroundColor: 'rgba(20,184,166,0.08)', tension: 0.3, pointRadius: 3,
    }];
  }

  const options = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: showLegend, position: 'top' as const }, title: { display: false } },
    scales: { y: { beginAtZero: false, grid: { color: 'rgba(0,0,0,0.04)' } }, x: { grid: { display: false } } },
  };

  const eGFRBadge = (egfr: number | undefined) => {
    if (!egfr) return null;
    if (egfr >= 45) return <Badge color="green">Metformin Safe</Badge>;
    if (egfr >= 30) return <Badge color="yellow">Metformin Caution</Badge>;
    return <Badge color="red">Metformin Contraindicated</Badge>;
  };

  return (
    <DashboardCard title={`${labConfig.display}: ${dateRange}`}>
      {isCholesterol ? (
        <div className="flex gap-6 mb-4 flex-wrap">
          {(['Total Cholesterol', 'LDL'] as const).map((label, idx) => {
            const val = idx === 0
              ? observations.filter(o => o.code?.coding?.[0]?.code === LAB_CODES.totalCholesterol).pop()?.valueQuantity?.value
              : observations.filter(o => o.code?.coding?.[0]?.code === LAB_CODES.ldl).pop()?.valueQuantity?.value;
            const limit = idx === 0 ? LAB_TYPES.cholesterol.normalRanges.total.max : LAB_TYPES.cholesterol.normalRanges.ldl.max;
            const ok = val !== undefined && val <= limit;
            return (
              <div key={label}>
                <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Latest {label}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xl font-bold text-slate-900">{val !== undefined ? `${val} mg/dL` : 'N/A'}</span>
                  {val !== undefined && <Badge color={ok ? 'green' : 'yellow'}>{ok ? 'Normal' : 'High'}</Badge>}
                </div>
              </div>
            );
          })}
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Readings</p>
            <p className="text-lg font-semibold text-slate-700 mt-0.5">{observations.length}</p>
          </div>
        </div>
      ) : (
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Latest</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{latestValue}</p>
            {latestSingle !== undefined && (
              <div className="flex gap-1.5 mt-1.5 flex-wrap">
                <Badge color={getStatusColor(latestSingle, labType as keyof typeof LAB_TYPES)}>
                  {getStatusText(latestSingle, labType as keyof typeof LAB_TYPES)}
                </Badge>
                {labType === 'egfr' && eGFRBadge(latestSingle)}
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Readings</p>
            <p className="text-lg font-semibold text-slate-700 mt-0.5">{observations.length}</p>
          </div>
        </div>
      )}

      <div style={{ height: 160 }}>
        <Line data={{ labels, datasets }} options={options} />
      </div>
    </DashboardCard>
  );
}
