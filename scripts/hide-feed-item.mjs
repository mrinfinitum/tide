// Hides one item in the 2045 feed without deleting it: node scripts/hide-feed-item.mjs <id> "<reason>"
// The id is the number in the item's data-feed-id attribute on the page.
import nextEnv from "@next/env";
import {neon} from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
const [id,...reason]=process.argv.slice(2);
if(!id||!/^\d+$/.test(id)||reason.length===0){console.error('Usage: npm run feed:hide -- <id> "<reason>"');process.exit(1);}
const connectionString=process.env.DATABASE_URL_UNPOOLED??process.env.DATABASE_URL;
if(!connectionString)throw new Error("DATABASE_URL is required");
const rows=await neon(connectionString).query("update public.future_feed_items set status='hidden', hidden_reason=$2 where id=$1 returning id,source,title",[id,reason.join(" ").slice(0,200)]);
console.log(rows.length?`Hidden ${rows[0].source} item ${rows[0].id}: ${rows[0].title}`:`No item ${id}`);
