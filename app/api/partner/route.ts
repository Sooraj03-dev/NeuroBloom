import { NextResponse } from 'next/server';
import { identity, serverClient } from '@/lib/supabase/server';

export async function GET() {
  if (!await identity()) return NextResponse.json({error:'Sign in to continue.'},{status:401});
  const db=await serverClient();
  const [group, partners]=await Promise.all([db.rpc('my_study_group'),db.rpc('study_partner_summaries')]);
  if (group.error||partners.error) return NextResponse.json({error:'Study group is unavailable.'},{status:503});
  return NextResponse.json({group_id:group.data,partners:partners.data},{headers:{'Cache-Control':'private, no-store'}});
}
