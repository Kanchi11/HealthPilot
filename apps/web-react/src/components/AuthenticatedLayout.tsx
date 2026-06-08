import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMedplum } from '@medplum/react';
import { CopilotChat } from '@copilotkit/react-ui';
import { Bot } from 'lucide-react';
import { Header } from './Header';

interface AuthenticatedLayoutProps {
  children: React.ReactNode;
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const medplum = useMedplum();
  const navigate = useNavigate();

  useEffect(() => {
    if (!medplum.isLoading() && !medplum.getProfile()) {
      navigate('/signin');
    }
  }, [medplum, navigate]);

  if (medplum.isLoading()) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      <Header />

      <div className="flex flex-1 overflow-hidden">
        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>

        {/* AI Chat sidebar */}
        <aside className="w-96 flex-shrink-0 flex flex-col bg-slate-900 border-l border-slate-700/50">
          {/* Sidebar header */}
          <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-slate-700/50 flex-shrink-0">
            <div className="p-1.5 rounded-lg bg-teal-500/20">
              <Bot size={16} className="text-teal-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">AI Assistant</p>
              <p className="text-xs text-slate-400">Ask about your health data</p>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span className="text-xs text-teal-400">Online</span>
            </div>
          </div>

          {/* Chat */}
          <div className="flex-1 overflow-hidden">
            <CopilotChat
              className="copilotkit-chat h-full"
              suggestions="auto"
              labels={{
                initial: 'Hi! I can help you visualize your health data, explain care plans, and answer medication questions. What would you like to know?',
              }}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
