import React, { useEffect, useState } from 'react';
import { useCopilotReadable } from '@copilotkit/react-core';
import { formatObservationValue, getReferenceString } from '@medplum/core';
import type { Observation, Patient } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import {
  CategoryScale, Chart as ChartJS, Legend, LinearScale,
  LineElement, PointElement, Title, Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { DashboardCard } from '../DashboardCard';
import { VITAL_TYPES } from '../../constants/loincConstants';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

interface VitalsWidgetProps {
  vitalType?: string;
  startDate?: string;
  endDate?: string;
}

export function VitalsWidget({ vitalType = 'blood_pressure', startDate, endDate }: VitalsWidgetProps) {
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient | undefined;

  const today = new Date();
  const defaultStart = new Date(); defaultStart.setFullYear(defaultStart.getFullYear() - 1);
  const filterEnd = new Date(today); filterEnd.setDate(filterEnd.getDate() + 1);

  const effectiveStart = startDate || defaultStart.toISOString().split('T')[0];
  const effectiveEnd = endDate || filterEnd.toISOString().split('T')[0];

  const vitalConfig = VITAL_TYPES[vitalType as keyof typeof VITAL_TYPES] || VITAL_TYPES.blood_pressure;
  const subject = patient ? getReferenceString(patient) : undefined;
  const [observations, setObservations] = useState<Observation[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!patient) { setIsLoading(true); return; }
    if (!subject) { setObservations([]); setIsLoading(false); return; }

    setIsLoading(true);
    medplum.searchResources('Observation', {
      subject, code: vitalConfig.codes.join(','), _sort: 'date',
      'date:ge': effectiveStart, 'date:le': effectiveEnd, _count: '1000',
    })
      .then(r => { if (!cancelled) { setObservations(r); setIsLoading(false); } })
      .catch(() => { if (!cancelled) { setObservations([]); setIsLoading(false); } });
    return () => { cancelled = true; };
  }, [medplum, patient, subject, vitalConfig.codes, effectiveStart, effectiveEnd]);

  const dateRange = `${new Date(effectiveStart).toLocaleDateString()} – ${new Date(effectiveEnd).toLocaleDateString()}`;

  useCopilotReadable({
    description: `Patient's ${vitalConfig.display} observations (${dateRange})`,
    value: observations,
  });

  if (isLoading || !observations) {
    return <DashboardCard title={vitalConfig.display} loading />;
  }
  if (observations.length === 0) {
    return (
      <DashboardCard title={`${vitalConfig.display}: ${dateRange}`}>
        <p className="text-sm text-slate-400">No data available for this period</p>
      </DashboardCard>
    );
  }

  const latest = observations[observations.length - 1];
  const latestValue = formatObservationValue(latest);
  const labels = observations.map(o => new Date(o.effectiveDateTime || '').toLocaleDateString());
  const isBloodPressure = vitalType === 'blood_pressure' && observations.some(o => o.component?.length);

  let datasets: any[];
  let showLegend = false;

  if (isBloodPressure) {
    datasets = [
      {
        label: 'Systolic',
        data: observations.map(o => o.component?.find(c => c.code?.coding?.[0]?.code === '8480-6')?.valueQuantity?.value ?? null),
        borderColor: 'rgb(239,68,68)', backgroundColor: 'rgba(239,68,68,0.08)', tension: 0.3, pointRadius: 3,
      },
      {
        label: 'Diastolic',
        data: observations.map(o => o.component?.find(c => c.code?.coding?.[0]?.code === '8462-4')?.valueQuantity?.value ?? null),
        borderColor: 'rgb(59,130,246)', backgroundColor: 'rgba(59,130,246,0.08)', tension: 0.3, pointRadius: 3,
      },
    ];
    showLegend = true;
  } else {
    datasets = [{
      label: vitalConfig.display,
      data: observations.map(o => o.valueQuantity?.value ?? null),
      borderColor: 'rgb(20,184,166)', backgroundColor: 'rgba(20,184,166,0.08)', tension: 0.3, pointRadius: 3,
    }];
  }

  const options = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: showLegend, position: 'top' as const },
      title: { display: false },
    },
    scales: {
      y: { beginAtZero: false, grid: { color: 'rgba(0,0,0,0.04)' } },
      x: { grid: { display: false } },
    },
  };

  return (
    <DashboardCard title={`${vitalConfig.display}: ${dateRange}`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Latest</p>
          <p className="text-2xl font-bold text-slate-900 mt-0.5">{latestValue}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">Readings</p>
          <p className="text-lg font-semibold text-slate-700 mt-0.5">{observations.length}</p>
        </div>
      </div>
      <div style={{ height: 160 }}>
        <Line data={{ labels, datasets }} options={options} />
      </div>
    </DashboardCard>
  );
}
