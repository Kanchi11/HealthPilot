import { useCallback, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import type { WidgetConfig, WidgetInput, WidgetUpdate } from '../types/widgets';
import { DashboardContext } from './DashboardContext';
import type { DashboardContextValue } from './DashboardContext';

interface DashboardProviderProps {
  children: ReactNode;
}

/**
 * Provider component that manages dashboard widget state.
 */
export function DashboardProvider({ children }: DashboardProviderProps): JSX.Element {
  const [widgets, setWidgets] = useState<WidgetConfig[]>([]);

  const addWidget = useCallback((widgetConfig: WidgetInput) => {
    const newWidget: WidgetConfig = {
      ...widgetConfig,
      id: `widget-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: Date.now(),
    } as WidgetConfig;

    setWidgets((prev) => [...prev, newWidget]);
  }, []);

  const updateWidget = useCallback((update: WidgetUpdate) => {
    setWidgets((prev) =>
      prev.map((widget) => {
        if (widget.id === update.id) {
          // Merge the update with the existing widget
          return { ...widget, ...update } as WidgetConfig;
        }
        return widget;
      })
    );
  }, []);

  const removeWidget = useCallback((id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const clearWidgets = useCallback(() => {
    setWidgets([]);
  }, []);

  const value: DashboardContextValue = {
    widgets,
    addWidget,
    updateWidget,
    removeWidget,
    clearWidgets,
  };

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}
