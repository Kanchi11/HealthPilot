import React from 'react';
import { cn } from './cn';

type BadgeColor = 'teal' | 'green' | 'blue' | 'red' | 'yellow' | 'gray' | 'violet' | 'cyan' | 'orange';

interface BadgeProps {
  color?: BadgeColor;
  children: React.ReactNode;
  className?: string;
}

const colorMap: Record<BadgeColor, string> = {
  teal: 'bg-teal-100 text-teal-700 ring-teal-600/20',
  green: 'bg-green-100 text-green-700 ring-green-600/20',
  blue: 'bg-blue-100 text-blue-700 ring-blue-600/20',
  red: 'bg-red-100 text-red-700 ring-red-600/20',
  yellow: 'bg-yellow-100 text-yellow-700 ring-yellow-600/20',
  gray: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  violet: 'bg-violet-100 text-violet-700 ring-violet-600/20',
  cyan: 'bg-cyan-100 text-cyan-700 ring-cyan-600/20',
  orange: 'bg-orange-100 text-orange-700 ring-orange-600/20',
};

export function Badge({ color = 'gray', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        colorMap[color],
        className
      )}
    >
      {children}
    </span>
  );
}
