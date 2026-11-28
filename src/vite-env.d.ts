/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_BACKEND_URL?: string;
  readonly VITE_API_ENABLED?: string;
  readonly VITE_AUTH_TOPOLOGY?: 'spa_cookie' | 'api_bearer';
  readonly VITE_SPA_CLIENT_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
