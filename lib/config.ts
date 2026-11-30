export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(supabaseUrl && supabaseKey);
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? (productionHost?'https://'+productionHost:'http://localhost:3000')).replace(/\/$/, '');

export function safeNext(value?: string | null) {
  if (value && (/^\/invite\/[a-f0-9]{64}$/.test(value) || /^\/courses\/[a-z0-9-]+$/.test(value) ||
    /^\/(dashboard|roadmap|courses|planner|revision|projects|study-together|analytics|achievements|notes|settings|profile|reset-password)$/.test(value))) return value;
  return '/dashboard';
}
