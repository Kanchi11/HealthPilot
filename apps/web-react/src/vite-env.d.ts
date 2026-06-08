/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MEDPLUM_BASE_URL: string;
  readonly VITE_MEDPLUM_PROJECT_ID: string;
  readonly VITE_MEDPLUM_RECAPTCHA_SITE_KEY: string;
  readonly VITE_COPILOT_RUNTIME_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
