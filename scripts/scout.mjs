// The industry scout's proposals, read and dismissed from the command line. Nothing here changes the site.
//   node scripts/scout.mjs list                      today's proposals (or the latest day's) with their evidence
//   node scripts/scout.mjs dismiss name "Serena Williams" "<reason>"
//   node scripts/scout.mjs dismiss feed "Fello AI" "<reason>"
//   node scripts/scout.mjs undismiss name "Serena Williams"
//   node scripts/scout.mjs approved                  forecast suggestions approved on /account/suggestions, waiting to be added
import nextEnv from "@next/env";
import {neon} from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
const connectionString=process.env.DATABASE_URL_UNPOOLED??process.env.DATABASE_URL;
if(!connectionString)throw new Error("DATABASE_URL is required");
const sql=neon(connectionString);
const [command,kind,label,...reason]=process.argv.slice(2);
// Same keys as src/lib/frontier/scout.ts (nameKey, feedKey).
const keyFor=(k,text)=>k==="name"?text.toLowerCase():text.toLowerCase().replace(/^the\s+/,"").replace(/[^a-z0-9]+/g,"");
const usage=()=>{console.error('Usage: node scripts/scout.mjs list | approved | dismiss <name|feed> "<label>" "<reason>" | undismiss <name|feed> "<label>"');process.exit(1);};

if(command==="list"){
  const rows=await sql.query(`select run_date,kind,label,details from public.scout_proposals
    where run_date=(select max(run_date) from public.scout_proposals)
      and not exists (select 1 from public.scout_dismissals d where d.kind=scout_proposals.kind and d.key=scout_proposals.key)
    order by kind desc,id`);
  if(!rows.length){console.log("No proposals stored yet.");process.exit(0);}
  console.log(`Scout proposals for ${new Date(rows[0].run_date).toISOString().slice(0,10)}`);
  for(const row of rows){
    const d=row.details;
    if(row.kind==="name")console.log(`\nNAME ${row.label}: ${d.stories} stories, ${d.publishers} publishers, ${d.days} days · group guess ${d.group} (${d.groupWhy})${d.alongside?` · usually named with ${d.alongside.slug}, may be an alias`:""}`);
    else if(row.kind==="signal"){console.log(`\nSIGNAL [${d.topicLabel}/${d.kind}] ${d.title} · ${d.publisher} · ${d.publishedAt.slice(0,10)}\n   ${d.url}`);continue;}
    else console.log(`\nFEED ${row.label}: ${d.stories} headlines on ${d.days} days · ${Math.round(d.trackedShare*100)}% name a tracked entity`);
    for(const e of d.evidence)console.log(`   ${e.publishedAt.slice(0,10)} ${e.publisher}: ${e.title}\n      ${e.url}`);
  }
}else if(command==="approved"){
  const rows=await sql.query("select label,url,topic,approved_at from public.scout_approvals where kind='signal' order by approved_at");
  if(!rows.length)console.log("No approved forecast suggestions.");
  for(const row of rows)console.log(`${new Date(row.approved_at).toISOString().slice(0,10)} [${row.topic}] ${row.label}\n   ${row.url}`);
}else if(command==="dismiss"){
  if(!["name","feed"].includes(kind)||!label||!reason.length)usage();
  await sql.query(`insert into public.scout_dismissals (kind,key,label,reason) values ($1,$2,$3,$4)
    on conflict (kind,key) do update set reason=excluded.reason,dismissed_at=now()`,[kind,keyFor(kind,label),label,reason.join(" ").slice(0,200)]);
  console.log(`Dismissed ${kind} "${label}". The scout will leave it out from its next run.`);
}else if(command==="undismiss"){
  if(!["name","feed"].includes(kind)||!label)usage();
  const rows=await sql.query("delete from public.scout_dismissals where kind=$1 and key=$2 returning label",[kind,keyFor(kind,label)]);
  console.log(rows.length?`"${label}" can be proposed again.`:`"${label}" was not dismissed.`);
}else usage();
