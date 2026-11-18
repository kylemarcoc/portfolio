/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VERCEL: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY?: string;
}

declare module '*.css' {
  const classes: Record<string, string>;
  export default classes;
}
