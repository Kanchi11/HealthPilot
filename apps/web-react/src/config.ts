export const MEDPLUM_BASE_URL =
  import.meta.env.VITE_MEDPLUM_BASE_URL || 'https://api.medplum.com/';

export const MEDPLUM_PROJECT_ID = import.meta.env.VITE_MEDPLUM_PROJECT_ID as string | undefined;

export const MEDPLUM_RECAPTCHA_SITE_KEY = import.meta.env.VITE_MEDPLUM_RECAPTCHA_SITE_KEY as string | undefined;

export const COPILOT_RUNTIME_URL =
  import.meta.env.VITE_COPILOT_RUNTIME_URL || 'http://localhost:3001/api/copilotkit';
