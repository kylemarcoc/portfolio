/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VERCEL: string;
}

declare module '*.css' {
  const classes: Record<string, string>;
  export default classes;
}
