import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useMedplumProfile } from '@medplum/react';
import { Heart, LayoutDashboard, ClipboardList, Pill, LogOut, ChevronDown, User } from 'lucide-react';
import { cn } from './ui/cn';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/care-plans', label: 'Care Plans', icon: ClipboardList },
  { path: '/medications', label: 'Medications', icon: Pill },
];

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const profile = useMedplumProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const displayName =
    (profile as any)?.name?.[0]?.text ||
    `${(profile as any)?.name?.[0]?.given?.[0] || ''} ${(profile as any)?.name?.[0]?.family || ''}`.trim() ||
    'Patient';

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="h-16 bg-gradient-to-r from-slate-900 via-slate-800 to-teal-900 flex items-center px-6 shadow-lg flex-shrink-0">
      {/* Logo */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2.5 mr-8 group"
      >
        <div className="p-1.5 rounded-lg bg-teal-500/20 group-hover:bg-teal-500/30 transition-colors">
          <Heart size={20} className="text-teal-400" />
        </div>
        <span className="text-white font-semibold text-base tracking-tight hidden sm:block">
          HealthPilot
        </span>
      </button>

      {/* Nav */}
      <nav className="flex items-center gap-1 flex-1">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
          const active = location.pathname === path;
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150',
                active
                  ? 'bg-white/15 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              )}
            >
              <Icon size={15} />
              <span className="hidden md:block">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* User menu */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen(v => !v)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-all duration-150"
        >
          <div className="w-7 h-7 rounded-full bg-teal-500/30 flex items-center justify-center">
            <User size={14} className="text-teal-300" />
          </div>
          <span className="text-sm font-medium hidden sm:block max-w-[120px] truncate">{displayName}</span>
          <ChevronDown size={14} className={cn('transition-transform duration-150', menuOpen && 'rotate-180')} />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-50">
            <div className="px-3 py-2 border-b border-slate-100">
              <p className="text-xs text-slate-500">Signed in as</p>
              <p className="text-sm font-medium text-slate-800 truncate">{displayName}</p>
            </div>
            <button
              onClick={() => { setMenuOpen(false); navigate('/signout'); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
