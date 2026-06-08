import React, { Suspense, useState } from 'react';
import { useCopilotChat, useCopilotReadable } from '@copilotkit/react-core';
import { MessageRole, TextMessage } from '@copilotkit/runtime-client-gql';
import type { Patient } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { formatHumanName } from '@medplum/core';
import { Brain, Database, Trash2, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/button';
import { CarePlansDisplay } from './CarePlansDisplay';
import { ClearPatientDataButton } from './ClearPatientDataButton';
import { VitalsWidget } from './widgets/VitalsWidget';
import { LabResultsWidget } from './widgets/LabResultsWidget';
import { FHIRSearchWidget } from './widgets/FHIRSearchWidget';
import { useDashboardState } from '../hooks/useDashboardState';
import { useCopilotWidgets } from '../hooks/useCopilotWidgets';
import { loadSampleData } from '../utils/loadSampleData';
import type { WidgetConfig } from '../types/widgets';

// ── Widget renderer ────────────────────────────────────────────────────────────

function WidgetRenderer({ widget, onRemove }: { widget: WidgetConfig; onRemove: (id: string) => void }) {
  const spanClass =
    widget.type === 'fhir_search' ? 'col-span-full' : 'col-span-1';

  const content = () => {
    switch (widget.type) {
      case 'vitals':
        return <VitalsWidget vitalType={widget.vitalType} startDate={widget.startDate} endDate={widget.endDate} />;
      case 'lab_results':
        return <LabResultsWidget labType={widget.labType} startDate={widget.startDate} endDate={widget.endDate} />;
      case 'fhir_search':
        return (
          <FHIRSearchWidget
            widgetId={widget.id}
            resourceType={widget.resourceType}
            filters={widget.filters}
            filtersLayman={widget.filtersLayman}
            fields={widget.fields}
            sortRules={widget.sortRules}
            count={widget.count}
            offset={widget.offset}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className={`${spanClass} relative group`}>
      <button
        onClick={() => onRemove(widget.id)}
        className="absolute top-3 right-3 z-10 p-1 rounded-lg bg-white/80 hover:bg-red-50 text-slate-400 hover:text-red-500 border border-slate-200 opacity-0 group-hover:opacity-100 transition-all duration-150 shadow-sm"
        title="Remove widget"
      >
        <X size={14} />
      </button>
      <Suspense
        fallback={
          <div className="bg-white rounded-xl border border-slate-200 h-64 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
          </div>
        }
      >
        {content()}
      </Suspense>
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyDashboard({ onSend }: { onSend: (msg: string) => Promise<void> }) {
  const suggestions = [
    'My blood pressure, 6 months',
    'All lab widgets, 1 year',
    'Show my glucose levels',
    'Display my cholesterol',
  ];

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center shadow-lg">
        <Sparkles size={28} className="text-white" />
      </div>
      <div className="text-center">
        <h3 className="text-lg font-semibold text-slate-700 mb-1">Ask the AI to show your health data</h3>
        <p className="text-sm text-slate-400">Or try one of these examples:</p>
      </div>
      <div className="flex flex-wrap gap-2 justify-center max-w-lg">
        {suggestions.map(s => (
          <button
            key={s}
            onClick={() => onSend(s)}
            className="px-4 py-2 rounded-full bg-white border border-slate-200 text-sm text-slate-600 hover:border-teal-400 hover:text-teal-600 hover:bg-teal-50 transition-all duration-150 shadow-sm"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export function Dashboard() {
  const profile = useMedplumProfile() as Patient;
  const medplum = useMedplum();
  const profileName = profile?.name?.[0] ? formatHumanName(profile.name[0]) : 'there';

  const [isLoadingSampleData, setIsLoadingSampleData] = useState(false);
  const [isInterpreting, setIsInterpreting] = useState(false);

  useCopilotWidgets();

  const { widgets, removeWidget, clearWidgets } = useDashboardState();
  const { appendMessage } = useCopilotChat();

  useCopilotReadable({
    description: 'Current dashboard widgets state (user can also modify via UI)',
    value: widgets,
  });
  useCopilotReadable({ description: 'Current page context', value: { page: 'dashboard' } });

  const handleSend = async (msg: string) => {
    try {
      await appendMessage(new TextMessage({ role: MessageRole.User, content: msg }));
    } catch {
      toast.error('Failed to send message. Please try again.');
    }
  };

  const handleLoadSampleData = async () => {
    if (!profile?.id) { toast.error('Patient profile not found'); return; }
    setIsLoadingSampleData(true);
    try {
      await loadSampleData(medplum, profile.id);
      toast.success('Sample data loaded! Ask the AI to show your health data.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load sample data');
    } finally {
      setIsLoadingSampleData(false);
    }
  };

  const handleInterpret = async () => {
    if (widgets.length === 0) { toast('Add some widgets first.', { icon: '📊' }); return; }
    setIsInterpreting(true);
    toast('Analyzing your health data…', { icon: '🧠' });
    try {
      await handleSend('Analyze all the health data currently displayed on my dashboard and provide a very short summary based on my current care plans.');
    } finally {
      setIsInterpreting(false);
    }
  };

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      {/* Page header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, <span className="text-teal-600">{profileName}</span>
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ask the AI assistant to visualize your health data
          </p>
        </div>
        {widgets.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearWidgets} leftIcon={<Trash2 size={14} />} className="text-slate-400 hover:text-red-500">
            Clear all
          </Button>
        )}
      </div>

      {/* Care plans banner */}
      <div className="mb-5">
        <CarePlansDisplay />
      </div>

      {/* Widget grid */}
      {widgets.length === 0 ? (
        <EmptyDashboard onSend={handleSend} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {widgets.map(w => (
            <WidgetRenderer key={w.id} widget={w} onRemove={removeWidget} />
          ))}
        </div>
      )}

      {/* Action bar */}
      <div className="flex items-center gap-3 mt-6 pt-5 border-t border-slate-200">
        <Button
          variant="primary"
          onClick={handleInterpret}
          loading={isInterpreting}
          disabled={widgets.length === 0}
          leftIcon={<Brain size={15} />}
        >
          Interpret Data
        </Button>
        <Button
          variant="secondary"
          onClick={handleLoadSampleData}
          loading={isLoadingSampleData}
          leftIcon={<Database size={15} />}
        >
          Load Sample Data
        </Button>
        <div className="ml-auto">
          <ClearPatientDataButton onDataCleared={clearWidgets} />
        </div>
      </div>
    </div>
  );
}
