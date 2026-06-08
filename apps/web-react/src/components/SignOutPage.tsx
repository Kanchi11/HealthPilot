import React, { useEffect } from 'react';
import { useMedplum } from '@medplum/react';

export function SignOutPage() {
  const medplum = useMedplum();

  useEffect(() => {
    medplum.signOut()
      .then(() => { window.location.href = '/'; })
      .catch(console.error);
  }, [medplum]);

  return (
    <div className="flex items-center justify-center h-screen bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Signing out…</p>
      </div>
    </div>
  );
}
