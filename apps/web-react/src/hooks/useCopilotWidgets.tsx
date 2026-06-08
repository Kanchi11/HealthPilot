import { useCopilotAction } from '@copilotkit/react-core';
import type { Filter, SortRule } from '@medplum/core';
import { Operator } from '@medplum/core';
import React, { useRef, useEffect } from 'react';
import { useDashboardState } from './useDashboardState';
import type { FHIRSearchWidgetUpdate } from '../types/widgets';
import { VITAL_TYPES, LAB_TYPES } from '../constants/loincConstants';

// ── Render helpers ────────────────────────────────────────────────────────────

function StatusBadge({ color, children }: { color: string; children: React.ReactNode }) {
  const colors: Record<string, string> = {
    teal: 'bg-teal-100 text-teal-700',
    cyan: 'bg-cyan-100 text-cyan-700',
    violet: 'bg-violet-100 text-violet-700',
    red: 'bg-red-100 text-red-700',
    gray: 'bg-slate-100 text-slate-500',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${colors[color] ?? colors.gray}`}>
      {children}
    </span>
  );
}

function InProgress({ label }: { label: string }) {
  return <p className="text-sm text-slate-400 animate-pulse">{label}</p>;
}

// ── Parameter definitions (unchanged from original) ──────────────────────────

const WIDGET_ID_PARAM = {
  name: 'widgetId',
  type: 'string',
  description: 'The ID of the widget to update',
  required: true,
} as const;

const VITALS_PARAMS = [
  { name: 'vitalType', type: 'string', description: `Type of vital sign: ${Object.keys(VITAL_TYPES).join(', ')}`, required: false } as const,
  { name: 'startDate', type: 'string', description: 'Start date ISO 8601', required: false } as const,
  { name: 'endDate', type: 'string', description: 'End date ISO 8601', required: false } as const,
];
const UPDATE_VITALS_PARAMS = [WIDGET_ID_PARAM, ...VITALS_PARAMS];

const LAB_RESULTS_PARAMS = [
  { name: 'labType', type: 'string', description: `Lab type: ${Object.keys(LAB_TYPES).map(k => `"${k}"`).join(', ')}. Default: "glucose".`, required: false } as const,
  { name: 'startDate', type: 'string', description: 'Start date ISO 8601', required: false } as const,
  { name: 'endDate', type: 'string', description: 'End date ISO 8601', required: false } as const,
];
const UPDATE_LAB_RESULTS_PARAMS = [WIDGET_ID_PARAM, ...LAB_RESULTS_PARAMS];

const FHIR_SEARCH_PARAMS = [
  { name: 'resourceType', type: 'string', description: 'FHIR resource type', required: true } as const,
  { name: 'filters', type: 'object[]', description: 'Array of {code, operator, value} filters', required: false } as const,
  { name: 'filtersLayman', type: 'string', description: 'Filters in plain language', required: false } as const,
  { name: 'fields', type: 'string[]', description: 'Columns to display', required: false } as const,
  { name: 'sortRules', type: 'object[]', description: 'Sort rules [{code, descending}]', required: false } as const,
  { name: 'count', type: 'number', description: 'Results per page (max 100)', required: false } as const,
];
const UPDATE_FHIR_SEARCH_PARAMS = [WIDGET_ID_PARAM, ...FHIR_SEARCH_PARAMS];

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useCopilotWidgets(): void {
  const { addWidget, updateWidget, removeWidget, widgets } = useDashboardState();
  const widgetsRef = useRef(widgets);
  useEffect(() => { widgetsRef.current = widgets; }, [widgets]);
  const getWidgets = () => widgetsRef.current;

  // Vitals chart
  useCopilotAction({
    name: 'show_vitals_chart',
    description: 'Display patient vital signs with trend charts. Adds a widget to the dashboard.',
    parameters: VITALS_PARAMS,
    handler: async ({ vitalType, startDate, endDate }) => {
      addWidget({ type: 'vitals', vitalType: vitalType || 'blood_pressure', startDate, endDate });
      return `Added ${vitalType || 'blood_pressure'} vitals chart`;
    },
    render: ({ status, args }) => {
      const label = (args.vitalType || 'blood_pressure').replace('_', ' ');
      if (status !== 'complete') return <InProgress label={status === 'inProgress' ? 'Preparing chart…' : `Adding ${label} chart…`} />;
      return <StatusBadge color="teal">✓ {label} chart added</StatusBadge>;
    },
  });

  // Lab results
  useCopilotAction({
    name: 'show_lab_results',
    description: 'Display lab results with trend charts. Use "cholesterol" for LDL+Total combo.',
    parameters: LAB_RESULTS_PARAMS,
    handler: async ({ labType, startDate, endDate }) => {
      addWidget({ type: 'lab_results', labType: labType || 'glucose', startDate, endDate });
      const display = labType ? LAB_TYPES[labType as keyof typeof LAB_TYPES]?.display || labType : 'Glucose';
      return `Added ${display} lab results widget`;
    },
    render: ({ status }) => {
      if (status !== 'complete') return <InProgress label="Adding lab results…" />;
      return <StatusBadge color="cyan">✓ Lab results added</StatusBadge>;
    },
  });

  // FHIR search table
  useCopilotAction({
    name: 'render_fhir_data_table',
    description: 'Search FHIR resources and show a searchable table. Use valid FHIR search parameter codes.',
    parameters: FHIR_SEARCH_PARAMS,
    handler: async ({ resourceType, filters, filtersLayman, fields, sortRules, count }) => {
      const validFilters: Filter[] | undefined = filters?.map(
        (f: { code: string; operator: string; value: string }) => ({
          code: f.code,
          operator: (f.operator || Operator.EQUALS) as Filter['operator'],
          value: f.value,
        })
      );
      const validSortRules: SortRule[] | undefined = sortRules?.map((s: { code: string; descending?: boolean }) => ({ code: s.code, descending: s.descending }));

      let defaultFields: string[] = ['_lastUpdated'];
      switch (resourceType) {
        case 'Observation': defaultFields = ['code', 'value[x]', 'date', 'status', '_lastUpdated']; break;
        case 'Condition': defaultFields = ['code', 'clinicalStatus', 'onsetDateTime', '_lastUpdated']; break;
        case 'DiagnosticReport': defaultFields = ['issued', 'code', 'status', 'conclusion', '_lastUpdated']; break;
        case 'Procedure': defaultFields = ['code', 'status', 'performedDateTime', '_lastUpdated']; break;
      }
      const uniqueFields = Array.from(new Set([...defaultFields, ...(fields || [])]));

      addWidget({ type: 'fhir_search', resourceType, filters: validFilters, filtersLayman, fields: uniqueFields, sortRules: validSortRules, count });
      return `Added ${resourceType} search widget`;
    },
    render: ({ status, args }) => {
      if (status !== 'complete') return <InProgress label={`Adding ${args.resourceType} search…`} />;
      return <StatusBadge color="violet">✓ {args.resourceType} search added</StatusBadge>;
    },
  });

  // Remove widget
  useCopilotAction({
    name: 'remove_widget',
    description: 'Remove a widget from the dashboard by its ID.',
    parameters: [{ name: 'widgetId', type: 'string', description: 'Widget ID to remove', required: true }],
    handler: async ({ widgetId }) => {
      if (!getWidgets().find(w => w.id === widgetId)) throw new Error(`Widget ${widgetId} not found`);
      removeWidget(widgetId);
      return 'Widget removed';
    },
    render: ({ status }) => {
      if (status !== 'complete') return <InProgress label="Removing widget…" />;
      return <StatusBadge color="red">✓ Widget removed</StatusBadge>;
    },
  });

  // Update vitals
  useCopilotAction({
    name: 'update_vitals_chart',
    description: 'Update parameters of an existing vitals chart widget.',
    parameters: UPDATE_VITALS_PARAMS,
    handler: async ({ widgetId, vitalType, startDate, endDate }) => {
      const widget = getWidgets().find(w => w.id === widgetId);
      if (!widget) throw new Error(`Widget ${widgetId} not found`);
      if (widget.type !== 'vitals') throw new Error(`Widget ${widgetId} is not a vitals widget`);
      const update: Record<string, unknown> = { id: widgetId };
      if (vitalType !== undefined) update.vitalType = vitalType;
      if (startDate !== undefined) update.startDate = startDate;
      if (endDate !== undefined) update.endDate = endDate;
      updateWidget(update as any);
      return 'Vitals chart updated';
    },
    render: ({ status }) => {
      if (status !== 'complete') return <InProgress label="Updating vitals chart…" />;
      return <StatusBadge color="teal">✓ Vitals chart updated</StatusBadge>;
    },
  });

  // Update lab results
  useCopilotAction({
    name: 'update_lab_results',
    description: 'Update an existing lab results widget.',
    parameters: UPDATE_LAB_RESULTS_PARAMS,
    handler: async ({ widgetId, labType, startDate, endDate }) => {
      const widget = getWidgets().find(w => w.id === widgetId);
      if (!widget) throw new Error(`Widget ${widgetId} not found`);
      if (widget.type !== 'lab_results') throw new Error('Not a lab results widget');
      const update: Record<string, unknown> = { id: widgetId };
      if (labType !== undefined) update.labType = labType;
      if (startDate !== undefined) update.startDate = startDate;
      if (endDate !== undefined) update.endDate = endDate;
      updateWidget(update as any);
      return 'Lab results updated';
    },
    render: ({ status }) => {
      if (status !== 'complete') return <InProgress label="Updating lab results…" />;
      return <StatusBadge color="cyan">✓ Lab results updated</StatusBadge>;
    },
  });

  // Update FHIR search
  useCopilotAction({
    name: 'update_fhir_search',
    description: 'Update an existing FHIR search widget.',
    parameters: UPDATE_FHIR_SEARCH_PARAMS,
    handler: async ({ widgetId, resourceType, filters, filtersLayman, fields, sortRules, count }) => {
      const widget = getWidgets().find(w => w.id === widgetId);
      if (!widget) throw new Error(`Widget ${widgetId} not found`);
      if (widget.type !== 'fhir_search') throw new Error('Not a FHIR search widget');
      const update: FHIRSearchWidgetUpdate = { id: widgetId, type: 'fhir_search' };
      if (resourceType !== undefined) update.resourceType = resourceType;
      if (filters !== undefined) update.filters = filters.map((f: any) => ({ code: f.code, operator: (f.operator || Operator.EQUALS) as Filter['operator'], value: f.value }));
      if (filtersLayman !== undefined) update.filtersLayman = filtersLayman;
      if (fields !== undefined) update.fields = fields;
      if (sortRules !== undefined) update.sortRules = sortRules.map((s: any) => ({ code: s.code, descending: s.descending }));
      if (count !== undefined) update.count = Math.min(Math.max(1, count), 100);
      updateWidget(update);
      return 'FHIR search updated';
    },
    render: ({ status }) => {
      if (status !== 'complete') return <InProgress label="Updating search…" />;
      return <StatusBadge color="violet">✓ Search updated</StatusBadge>;
    },
  });
}
