import React from 'react';
import { Card, CardHeader, CardBody } from './ui/card';
import { cn } from './ui/cn';

interface DashboardCardProps {
  title: string;
  loading?: boolean;
  error?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function DashboardCard({ title, loading, error, actions, children, className }: DashboardCardProps) {
  return (
    <Card className={cn('h-full', className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800 leading-snug">{title}</h3>
          {actions}
        </div>
      </CardHeader>
      <CardBody>
        {loading && (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
          </div>
        )}
        {error && <p className="text-sm text-red-500">{error}</p>}
        {!loading && !error && children}
      </CardBody>
    </Card>
  );
}
