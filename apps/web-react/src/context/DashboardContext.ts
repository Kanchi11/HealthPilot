import { createContext } from 'react';
import type { DashboardActions, DashboardState } from '../types/widgets';

export interface DashboardContextValue extends DashboardState, DashboardActions {}

export const DashboardContext = createContext<DashboardContextValue | null>(null);
