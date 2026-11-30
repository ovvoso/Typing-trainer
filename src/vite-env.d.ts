/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  /** Adresse du projet Supabase (ex. https://xxxx.supabase.co). */
  readonly VITE_SUPABASE_URL?: string;
  /** Clé publique (« publishable ») du projet Supabase. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
