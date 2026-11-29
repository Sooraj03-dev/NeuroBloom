import { readFile, readdir } from 'node:fs/promises';
import pg from 'pg';

const directory = new URL('../supabase/migrations/',import.meta.url);
const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const connection = process.env.SUPABASE_DB_URL;
if (!connection || !configuredUrl) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_DB_URL in .env.local before running migrations.');
  process.exit(1);
}

let url;
try {
  url = new URL(connection);
  const project = new URL(configuredUrl).hostname.split('.')[0];
  const user = decodeURIComponent(url.username);
  const direct = url.hostname==='db.'+project+'.supabase.co';
  const pooled = url.hostname.endsWith('.pooler.supabase.com') && user.endsWith('.'+project);
  if (!['postgres:','postgresql:'].includes(url.protocol) || !url.password || (!direct&&!pooled)) {
    throw new Error('Database URL must be the PostgreSQL connection string for the configured Supabase project.');
  }
  if (pooled&&url.port!=='5432') throw new Error('Use the Session pooler (port 5432) for database migrations.');
} catch (error) {
  console.error(error instanceof TypeError?'The database URL is invalid.':error.message);
  process.exit(1);
}

url.search = '';
const caFile = process.env.SUPABASE_DB_CA_FILE;
const ca = caFile ? await readFile(caFile,'utf8') : undefined;
const db = new pg.Client({connectionString:url.href,ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:12000});
try {
  const files = (await readdir(directory)).filter(file=>/^\d{12,14}_[a-z0-9_]+\.sql$/.test(file)).sort();
  await db.connect();
  await db.query('begin');
  await db.query("select pg_advisory_xact_lock(hashtext('neurobloom-database-migrations'))");
  await db.query(`
    create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations
      (version text not null primary key, statements text[], name text);
  `);
  await db.query('alter table supabase_migrations.schema_migrations add column if not exists statements text[]');
  await db.query('alter table supabase_migrations.schema_migrations add column if not exists name text');
  const history = new Set((await db.query('select version from supabase_migrations.schema_migrations')).rows.map(r=>r.version));
  const applied = [];
  for (const file of files) {
    const [version,...parts] = file.slice(0,-4).split('_');
    if (history.has(version)) continue;
    const migration = await readFile(new URL(file,directory),'utf8');
    await db.query(migration);
    await db.query('insert into supabase_migrations.schema_migrations(version,name,statements) values ($1,$2,$3)',
      [version,parts.join('_'),[migration]]);
    applied.push(file);
  }
  const {rows:[states]}=await db.query(`
    select (select count(*)::int from public.courses) as courses,
      (select count(*)::int from public.roadmap_months) as months,
      (select count(*)::int from public.project_templates) as projects,
      exists(select 1 from pg_policies where schemaname='realtime' and tablename='messages' and policyname='neurobloom_receive_broadcasts') as realtime
  `);
  if (!states.courses||states.months!==8||!states.projects||!states.realtime) throw new Error('Database verification did not pass.');
  await db.query("notify pgrst, 'reload schema'");
  await db.query('commit');
  console.log(applied.length?'Applied '+applied.join(', '):'Migrations already applied.');
  console.log('Verified',states);
} catch (error) {
  await db.query('rollback').catch(()=>{});
  const message=String(error.message??'').replaceAll(url.href,'[database URL]').replaceAll(decodeURIComponent(url.password),'[password]');
  console.error('Database setup failed'+(error.code?' ('+error.code+')':'')+': '+message);
  process.exitCode=1;
} finally {
  await db.end().catch(()=>{});
}
