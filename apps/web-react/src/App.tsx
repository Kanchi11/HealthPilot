import React, { useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import { MedplumClient } from '@medplum/core';
import { MedplumProvider } from '@medplum/react';
import { CopilotKit } from '@copilotkit/react-core';
import { CopilotChatConfigurationProvider } from '@copilotkit/react-core/v2';
import { Toaster } from 'react-hot-toast';
import { DashboardProvider } from './context/DashboardProvider';
import { COPILOT_RUNTIME_URL, MEDPLUM_BASE_URL } from './config';
import { createThreadId } from './utils/createThreadId';
import { AuthenticatedLayout } from './components/AuthenticatedLayout';
import { Dashboard } from './components/Dashboard';
import { CarePlansPage } from './components/CarePlansPage';
import { MedicationsPage } from './components/MedicationsPage';
import { SignInPage } from './components/SignInPage';
import { SignOutPage } from './components/SignOutPage';

const medplum = new MedplumClient({
  baseUrl: MEDPLUM_BASE_URL,
  onUnauthenticated: () => (window.location.href = '/signin'),
  fetch: (url: string, options?: RequestInit) => fetch(url, options),
});

export default function App() {
  const threadId = useMemo(() => createThreadId(), []);

  return (
    <MantineProvider>
      <MedplumProvider medplum={medplum}>
        <DashboardProvider>
          <CopilotKit runtimeUrl={COPILOT_RUNTIME_URL} agent="medplumAgent">
            <CopilotChatConfigurationProvider threadId={threadId}>
              <BrowserRouter>
                <Routes>
                  <Route path="/signin" element={<SignInPage />} />
                  <Route path="/signout" element={<SignOutPage />} />
                  <Route
                    path="/"
                    element={
                      <AuthenticatedLayout>
                        <Dashboard />
                      </AuthenticatedLayout>
                    }
                  />
                  <Route
                    path="/care-plans"
                    element={
                      <AuthenticatedLayout>
                        <CarePlansPage />
                      </AuthenticatedLayout>
                    }
                  />
                  <Route
                    path="/medications"
                    element={
                      <AuthenticatedLayout>
                        <MedicationsPage />
                      </AuthenticatedLayout>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    background: '#1e293b',
                    color: '#e2e8f0',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    fontSize: '0.875rem',
                  },
                  success: { iconTheme: { primary: '#14b8a6', secondary: '#fff' } },
                  error: { iconTheme: { primary: '#f87171', secondary: '#fff' } },
                }}
              />
            </CopilotChatConfigurationProvider>
          </CopilotKit>
        </DashboardProvider>
      </MedplumProvider>
    </MantineProvider>
  );
}
