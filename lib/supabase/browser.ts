import { createBrowserClient } from '@supabase/ssr';
import { supabaseKey, supabaseUrl } from '@/lib/config';

export function browserClient() {
  return createBrowserClient(supabaseUrl!, supabaseKey!);
}
