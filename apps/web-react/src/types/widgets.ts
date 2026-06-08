import type { Filter, SortRule } from '@medplum/core';

/**
 * Types of widgets that can be displayed in the dashboard
 */
export type WidgetType = 'vitals' | 'fhir_search' | 'lab_results';

// Re-export Filter and SortRule for convenience
export type { Filter, SortRule } from '@medplum/core';

/**
 * Base widget configuration
 */
interface BaseWidget {
  id: string;
  type: WidgetType;
  createdAt: number;
}

/**
 * Vitals chart widget
 */
export interface VitalsWidgetConfig extends BaseWidget {
  type: 'vitals';
  vitalType?: string;
  startDate?: string;
  endDate?: string;
}

/**
 * FHIR search widget - supports full SearchRequest capabilities
 */
export interface FHIRSearchWidgetConfig extends BaseWidget {
  type: 'fhir_search';
  resourceType: string;
  filters?: Filter[]; // Structured filters with {code, operator, value}
  filtersLayman?: string; // Filters in layman terms
  fields?: string[]; // Columns to display
  sortRules?: SortRule[]; // Sorting with {code, descending}
  count?: number; // Results per page
  offset?: number; // Pagination offset
}

/**
 * Lab results widget
 */
export interface LabResultsWidgetConfig extends BaseWidget {
  type: 'lab_results';
  labType?: string; // Type of lab to display: 'glucose', 'hba1c', 'cholesterol' (LDL+Total combo), 'hdl', 'triglycerides', 'egfr', 'fastingInsulin'
  startDate?: string;
  endDate?: string;
}

/**
 * Union type of all widget configurations
 */
export type WidgetConfig = VitalsWidgetConfig | FHIRSearchWidgetConfig | LabResultsWidgetConfig;

/**
 * Widget creation input types (without id and createdAt)
 */
export type VitalsWidgetInput = Omit<VitalsWidgetConfig, 'id' | 'createdAt'>;
export type FHIRSearchWidgetInput = Omit<FHIRSearchWidgetConfig, 'id' | 'createdAt'>;
export type LabResultsWidgetInput = Omit<LabResultsWidgetConfig, 'id' | 'createdAt'>;

/**
 * Union type of all widget creation inputs
 */
export type WidgetInput = VitalsWidgetInput | FHIRSearchWidgetInput | LabResultsWidgetInput;

/**
 * Dashboard state containing widgets
 */
export interface DashboardState {
  widgets: WidgetConfig[];
}

/**
 * Widget update types - each widget type has its own update type
 */
export type VitalsWidgetUpdate = { id: string; type: 'vitals' } & Partial<Omit<VitalsWidgetConfig, 'id' | 'createdAt'>>;
export type FHIRSearchWidgetUpdate = { id: string; type: 'fhir_search' } & Partial<
  Omit<FHIRSearchWidgetConfig, 'id' | 'createdAt'>
>;
export type LabResultsWidgetUpdate = { id: string; type: 'lab_results' } & Partial<
  Omit<LabResultsWidgetConfig, 'id' | 'createdAt'>
>;

/**
 * Union type of all widget update types
 */
export type WidgetUpdate = VitalsWidgetUpdate | FHIRSearchWidgetUpdate | LabResultsWidgetUpdate;

/**
 * Functions to modify dashboard state
 */
export interface DashboardActions {
  addWidget: (widget: WidgetInput) => void;
  updateWidget: (update: WidgetUpdate) => void;
  removeWidget: (id: string) => void;
  clearWidgets: () => void;
}
