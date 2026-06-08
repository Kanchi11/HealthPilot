import React, { useCallback, useMemo, useState } from 'react';
import { useCopilotReadable } from '@copilotkit/react-core';
import { deepEquals } from '@medplum/core';
import type { Filter, SearchRequest, SortRule } from '@medplum/core';
import type { Bundle, Resource, ResourceType } from '@medplum/fhirtypes';
import { SearchControl } from '@medplum/react';
import { AlertCircle } from 'lucide-react';
import { DashboardCard } from '../DashboardCard';
import { useDashboardState } from '../../hooks/useDashboardState';

interface FHIRSearchWidgetProps {
  widgetId: string;
  resourceType?: string;
  filters?: Filter[];
  filtersLayman?: string;
  fields?: string[];
  sortRules?: SortRule[];
  count?: number;
  offset?: number;
}

export function FHIRSearchWidget({
  widgetId,
  resourceType = 'Observation',
  filters,
  filtersLayman = '',
  fields = ['_lastUpdated'],
  sortRules,
  count,
  offset,
}: FHIRSearchWidgetProps) {
  const { updateWidget } = useDashboardState();
  const [searchResults, setSearchResults] = useState<Resource[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const normalizedFields = useMemo<string[]>(() => {
    const s = new Set(fields || []);
    s.delete('_lastUpdated');
    return ['_lastUpdated', ...Array.from(s)];
  }, [fields]);

  const initialSearch = useMemo<SearchRequest>(() => ({
    resourceType: resourceType as ResourceType,
    filters, fields: normalizedFields, sortRules, count, offset,
  }), [resourceType, filters, normalizedFields, sortRules, count, offset]);

  const [currentSearch, setCurrentSearch] = useState<SearchRequest>(() => initialSearch);
  const [lastInitialSearch, setLastInitialSearch] = useState<SearchRequest>(initialSearch);

  if (!deepEquals(lastInitialSearch, initialSearch)) {
    setLastInitialSearch(initialSearch);
    setCurrentSearch(initialSearch);
    setSearchError(null);
  }

  useCopilotReadable({
    description: `FHIR ${currentSearch.resourceType} search results${searchError ? ` (Error: ${searchError})` : ''}`,
    value: searchError ? { error: searchError, results: [] } : searchResults,
  });

  const handleLoad = useCallback((e: { response: Bundle }) => {
    const resources = (e.response.entry || []).map(en => en.resource).filter(Boolean) as Resource[];
    setSearchResults(resources);
    setSearchError(null);
  }, []);

  const handleChange = useCallback((e: { definition: SearchRequest }) => {
    const s = new Set(e.definition.fields || []);
    s.delete('_lastUpdated');
    const norm = { ...e.definition, fields: ['_lastUpdated', ...Array.from(s)] };
    setCurrentSearch(norm);
    setSearchError(null);
    updateWidget({
      id: widgetId, type: 'fhir_search',
      resourceType: norm.resourceType, filters: norm.filters,
      fields: norm.fields, sortRules: norm.sortRules, count: norm.count, offset: norm.offset,
    });
  }, [widgetId, updateWidget]);

  return (
    <DashboardCard title={`Search: ${filtersLayman || resourceType}`}>
      <div className="min-h-72">
        {searchError && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg mb-3 text-sm text-red-600">
            <AlertCircle size={15} className="flex-shrink-0" />
            {searchError}
          </div>
        )}
        <SearchControl
          search={currentSearch}
          hideFilters={false}
          hideToolbar={false}
          onLoad={handleLoad}
          onChange={handleChange}
        />
      </div>
    </DashboardCard>
  );
}
