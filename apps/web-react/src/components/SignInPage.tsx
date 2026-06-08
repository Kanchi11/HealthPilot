import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMedplum } from '@medplum/react';
import { SignInForm } from '@medplum/react';
import ReCAPTCHA from 'react-google-recaptcha';
import { Heart, ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { MEDPLUM_BASE_URL, MEDPLUM_PROJECT_ID, MEDPLUM_RECAPTCHA_SITE_KEY } from '../config';

function RegisterForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const medplum = useMedplum();
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const recaptchaToken = recaptchaRef.current?.getValue() ?? '';
    if (!recaptchaToken) {
      setError('Please complete the reCAPTCHA');
      return;
    }

    setLoading(true);

    try {
      const baseUrl = (MEDPLUM_BASE_URL || 'https://api.medplum.com/').replace(/\/$/, '');

      const body: Record<string, string> = {
        firstName,
        lastName,
        email,
        password,
        recaptchaSiteKey: MEDPLUM_RECAPTCHA_SITE_KEY || '',
        recaptchaToken,
      };
      if (MEDPLUM_PROJECT_ID) body.projectId = MEDPLUM_PROJECT_ID;

      const res = await fetch(`${baseUrl}/auth/newuser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.issue?.[0]?.details?.text ||
          data?.error_description ||
          data?.error ||
          `Registration failed (${res.status})`
        );
      }

      // Create Patient resource + ProjectMembership
      const loginId = data.login;
      const patientRes = await fetch(`${baseUrl}/auth/newpatient`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: loginId, projectId: MEDPLUM_PROJECT_ID }),
      });

      const patientData = await patientRes.json().catch(() => ({}));
      if (!patientRes.ok) {
        throw new Error(
          patientData?.issue?.[0]?.details?.text ||
          patientData?.error_description ||
          `Patient creation failed (${patientRes.status}): ${JSON.stringify(patientData)}`
        );
      }

      if (patientData.code) {
        await medplum.processCode(patientData.code);
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
      recaptchaRef.current?.reset();
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent bg-white';
  const labelClass = 'block text-sm font-medium text-slate-700 mb-1';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>First name *</label>
          <input className={inputClass} value={firstName} onChange={e => setFirstName(e.target.value)} required />
        </div>
        <div>
          <label className={labelClass}>Last name *</label>
          <input className={inputClass} value={lastName} onChange={e => setLastName(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className={labelClass}>Email *</label>
        <input type="email" className={inputClass} value={email} onChange={e => setEmail(e.target.value)} required />
      </div>
      <div>
        <label className={labelClass}>Password *</label>
        <input type="password" className={inputClass} value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
      </div>

      <ReCAPTCHA
        ref={recaptchaRef}
        sitekey={MEDPLUM_RECAPTCHA_SITE_KEY || '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'}
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
      >
        {loading && <Loader2 size={15} className="animate-spin" />}
        Register Account
      </button>

      <div className="flex justify-center">
        <Button variant="ghost" size="sm" onClick={onCancel} leftIcon={<ArrowLeft size={14} />} className="text-slate-500">
          Back to sign in
        </Button>
      </div>
    </form>
  );
}

export function SignInPage() {
  const medplum = useMedplum();
  const navigate = useNavigate();
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    if (!medplum.isLoading() && medplum.getProfile()) {
      navigate('/');
    }
  }, [medplum, navigate]);

  if (medplum.isLoading() || medplum.getProfile()) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-teal-400 to-blue-500" />

          <div className="p-8">
            <div className="flex flex-col items-center mb-8">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-teal-400 to-teal-600 shadow-lg mb-4">
                <Heart size={28} className="text-white" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Medplum AI Concierge</h1>
              <p className="text-sm text-slate-500 mt-1">
                {showRegister ? 'Create your patient account' : 'Sign in to your account'}
              </p>
            </div>

            {showRegister ? (
              <RegisterForm onSuccess={() => navigate('/')} onCancel={() => setShowRegister(false)} />
            ) : (
              <>
                <SignInForm onSuccess={() => navigate('/')} projectId={MEDPLUM_PROJECT_ID} />
                <div className="mt-6 text-center">
                  <p className="text-sm text-slate-500">
                    Don't have an account?{' '}
                    <button
                      onClick={() => setShowRegister(true)}
                      className="text-teal-600 hover:text-teal-700 font-medium transition-colors"
                    >
                      Register here
                    </button>
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          Powered by Medplum FHIR · Secured by CopilotKit
        </p>
      </div>
    </div>
  );
}
