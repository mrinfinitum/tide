import {PictureOrNothing} from "@/components/social/picture-or-nothing";
import {metaToken} from "@/lib/social/config";
import {META_LIST_LIMIT,metaOverview,type MetaPost,type MetaResult} from "@/lib/social/meta";
import {metaPictureSrc} from "@/lib/social/meta-picture";
import {formatCentral} from "@/lib/social/rules";
import {SignIn,reviewer} from "../sign-in";

export const dynamic="force-dynamic";
export const maxDuration=30;
export const metadata={title:"Live on Meta"};

/** The words sit behind the picture, so they also show when the picture can't be loaded. Decorative: the caption beside it says what the post is. */
function Thumb({post}:{post:MetaPost}){
  const src=metaPictureSrc(post.picture);
  return <div aria-hidden="true" className={`relative grid w-[72px] shrink-0 place-items-center self-start overflow-hidden rounded-md bg-[var(--raised)] ${post.kind==="Reel"?"aspect-[9/16]":"aspect-[4/5]"}`}>
    <span className="meta px-1 text-center leading-tight">No picture</span>
    {src&&<PictureOrNothing src={src} className="absolute inset-0 h-full w-full object-contain"/>}
  </div>;
}

function Posts({title,result,empty}:{title:string;result:MetaResult<MetaPost[]>;empty:string}){
  return <section className="card p-5" aria-label={title}>
    <h2 className="flex items-baseline justify-between gap-3 text-[16px] font-medium">{title}{result.ok&&<span className="meta">{result.data.length===META_LIST_LIMIT?`Latest ${META_LIST_LIMIT}`:result.data.length}</span>}</h2>
    {!result.ok?<p className="mt-3 text-sm text-rust" role="alert">{result.problem}</p>
      :result.data.length===0?<p className="mt-3 text-sm text-muted">{empty}</p>
      :<ul className="mt-3 divide-y divide-[var(--line)]">{result.data.map((p)=><li key={p.id} className="flex gap-3 py-3"><Thumb post={p}/><div className="min-w-0">
        <p className="meta">{[p.at?formatCentral(p.at):"No time given",p.kind,p.aiLabel?"AI label":null].filter(Boolean).join(" · ")}</p>
        <p className="mt-1 line-clamp-3 whitespace-pre-line text-[14px] leading-snug">{p.text??"No caption"}</p>
        {p.url&&<a href={p.url} target="_blank" rel="noreferrer noopener" className="text-link mt-1 inline-block text-sm">Open the post<span className="sr-only">, {(p.text??"no caption").slice(0,60)}</span></a>}
      </div></li>)}</ul>}
  </section>;
}

export default async function MetaPage(){
  if(!(await reviewer()))return <SignIn/>;
  const token=metaToken();
  if(!token)return <p className="card p-6 text-sm">Meta is not connected: META_PUBLISH_TOKEN is not set.</p>;
  const o=await metaOverview(token);
  const ig=o.page.ok?o.page.data.instagram:null;
  return <>
    <h1 className="text-[26px] font-light">Live on Meta</h1>
    <p className="mt-1 text-sm text-muted">What Facebook and Instagram report right now, checked {formatCentral(o.checkedAt)}. This page only reads.</p>
    <section className="card mt-5 p-5 text-sm" aria-label="Connection">
      {o.page.ok?<p>Connected to the {o.page.data.name} Page{ig?` and @${ig.username} (${ig.posts??"?"} posts, ${ig.followers??"?"} followers)`:", with no Instagram account linked"}.</p>:<p className="text-rust" role="alert">{o.page.problem}</p>}
      {!o.permissions.ok?<p className="mt-1 text-rust" role="alert">{o.permissions.problem}</p>
        :o.permissions.data.missing.length>0&&<p className="mt-1 text-rust">Permissions missing from the key: {o.permissions.data.missing.join(", ")}.</p>}
      {o.instagramQuota.ok&&<p className="meta mt-1">{o.instagramQuota.data.used}{o.instagramQuota.data.total!==null?` of ${o.instagramQuota.data.total}`:""} Instagram posts made through the connection in the last 24 hours.</p>}
    </section>
    <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
      <Posts title="Instagram, live" result={o.instagramPosts} empty="No posts."/>
      <div className="grid gap-3">
        <Posts title="Facebook, scheduled" result={o.facebookScheduled} empty="Meta reports no scheduled Facebook posts."/>
        <Posts title="Facebook, live" result={o.facebookPosts} empty="No posts."/>
      </div>
    </div>
    <p className="meta mt-4">Instagram&apos;s connection has no list of scheduled posts, so posts booked there in Business Suite don&apos;t show here. Meta can also leave out an AI label that does show on Instagram, so a post without one here may still have it.</p>
  </>;
}
