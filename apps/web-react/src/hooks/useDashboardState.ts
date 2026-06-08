import { useContext } from 'react';
import { DashboardContext } from '../context/DashboardContext';
import type { DashboardContextValue } from '../context/DashboardContext';

/**
 * Hook to access dashboard state and actions.
 * Must be used within a DashboardProvider.
 */
export function useDashboardState(): DashboardContextValue {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboardState must be used within a DashboardProvider');
  }
  return context;
}
