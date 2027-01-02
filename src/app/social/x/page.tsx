import {ConnectX,CheckX,DisconnectX} from "@/components/social/x-panel";
import {PictureOrNothing} from "@/components/social/picture-or-nothing";
import {emailKey} from "@/lib/account/config";
import {xCallbackUrl,xClient} from "@/lib/social/config";
import {formatCentral} from "@/lib/social/rules";
import {X_USERNAME} from "@/lib/social/x-api";
import {X_SCOPES,missingScopes} from "@/lib/social/x-auth";
import {X_READ_COST,xPostUrl} from "@/lib/social/x-live";
import {storedXPosts,xConnection,type XPost} from "@/lib/social/x-store";
import {SignIn,reviewer} from "../sign-in";

export const dynamic="force-dynamic";
// The checks run as actions of this page, and a full one reads several pages from X.
export const maxDuration=60;
export const metadata={title:"Live on X"};

const RESULTS:Record<string,[boolean,string]>={
  connected:[true,"X is connected."],
  declined:[false,"The sign-in was canceled on X. Nothing changed."],
  expired:[false,"That sign-in ran out or was started in another browser. Connect again."],
  refused:[false,"X did not accept the sign-in. Check that X_CLIENT_ID and X_CLIENT_SECRET are right, and that the X account has credit."],
  "wrong-account":[false,`You were signed in to a different X account, so it was not connected. Switch to @${X_USERNAME} on x.com, then connect again.`],
  permissions:[false,"X left out a permission the app needs. Set the X app to Read and write, then connect again."],
  "not-saved":[false,"The sign-in worked, but it could not be saved. Connect again."],
};
const KINDS:Record<string,string>={photo:"Picture",video:"Video",animated_gif:"GIF"};

function Post({post}:{post:XPost}){
  const first=post.media[0];
  const kind=post.media.length>1?`${post.media.length} pictures`:first?KINDS[first.type]??first.type:"Text only";
  return <li className={`flex gap-3 py-3 ${post.missingAt?"opacity-70":""}`}>
    <div aria-hidden="true" className="relative grid aspect-[4/5] w-[72px] shrink-0 place-items-center self-start overflow-hidden rounded-md bg-[var(--raised)]">
      <span className="meta px-1 text-center leading-tight">No picture</span>
      {first?.picture&&<PictureOrNothing src={`/api/social/x/picture/${first.key}`} className="absolute inset-0 h-full w-full object-contain"/>}
    </div>
    <div className="min-w-0">
      <p className="meta">{formatCentral(post.postedAt)} · {kind}</p>
      <p className="mt-1 line-clamp-3 whitespace-pre-line text-[14px] leading-snug">{post.text||"No words"}</p>
      {post.missingAt?<p className="mt-1 text-sm text-rust">No longer on X, as of {formatCentral(post.missingAt)}.</p>
        :<a href={xPostUrl(post.id)} target="_blank" rel="noreferrer noopener" className="text-link mt-1 inline-block text-sm">Open the post<span className="sr-only">, {(post.text||"no words").slice(0,60)}</span></a>}
    </div>
  </li>;
}

export default async function XPage({searchParams}:PageProps<"/social/x">){
  if(!(await reviewer()))return <SignIn/>;
  const param=(await searchParams).result,result=typeof param==="string"?RESULTS[param]:undefined;
  const missing=[...(!xClient()?[process.env.X_CLIENT_ID?null:"X_CLIENT_ID",process.env.X_CLIENT_SECRET?null:"X_CLIENT_SECRET"]:[]),emailKey()?null:"EMAIL_HASH_KEY"].filter((v):v is string=>Boolean(v));
  // undefined: the tables are not there, or could not be read.
  const [connection,posts]=await Promise.all([xConnection().catch(()=>undefined),storedXPosts().catch(()=>[])]);
  const lacking=connection?.scopes?missingScopes(connection.scopes):[];
  const live=posts.filter((p)=>!p.missingAt);
  return <>
    <h1 className="text-[26px] font-light">Live on X</h1>
    <p className="mt-1 text-sm text-muted">What X reports for @{X_USERNAME}, kept here because X charges each time a post is read.</p>
    {result&&<p role={result[0]?"status":"alert"} className={`card mt-4 p-4 text-sm md:px-6 ${result[0]?"":"text-rust"}`}>{result[1]}</p>}
    <section className="card mt-5 p-5 text-sm md:p-7" aria-labelledby="x-connection">
      <h2 id="x-connection" className="text-[16px] font-medium">{connection?`Connected to @${connection.username}`:"Not connected"}</h2>
      {connection===undefined?<p className="mt-2 text-rust" role="alert">The database tables for X are not there yet, or could not be read.</p>
      :connection?<>
        <p className="mt-1 text-muted">Since {formatCentral(connection.connectedAt)}. {connection.checkedAt?`Posts last checked ${formatCentral(connection.checkedAt)}.`:"Posts not checked yet."}</p>
        {lacking.length>0&&<p className="mt-2 text-rust">Permissions missing: {lacking.join(", ")}. Connect again.</p>}
        <div className="mt-4 flex flex-wrap items-start gap-3"><CheckX label="Check for new posts"/><ConnectX again/><DisconnectX/></div>
      </>:missing.length?<p className="mt-2">These settings are missing on Vercel: <span className="mono">{missing.join(", ")}</span>.</p>
      :<><p className="mt-2">Sign in to X as @{X_USERNAME} first, then connect. X will ask you to allow reading and writing posts and uploading media.</p><div className="mt-3"><ConnectX/></div></>}
      {!connection&&<dl className="mt-5 grid gap-x-6 gap-y-2 border-t border-[var(--line)] pt-4 sm:grid-cols-[10rem_1fr]">
        <dt className="meta">Callback address</dt><dd className="mono break-all text-[13px]">{xCallbackUrl()}</dd>
        <dt className="meta">Permissions</dt><dd className="mono text-[13px]">{X_SCOPES.join(" ")}</dd>
      </dl>}
    </section>
    {(connection||posts.length>0)&&<section className="card mt-3 p-5" aria-labelledby="x-posts">
      <h2 id="x-posts" className="flex items-baseline justify-between gap-3 text-[16px] font-medium">Posts<span className="meta">{live.length} live</span></h2>
      {posts.length===0?<p className="mt-3 text-sm text-muted">No posts stored yet. Press &ldquo;Check for new posts&rdquo;.</p>
        :<ul className="mt-3 divide-y divide-[var(--line)]">{posts.map((p)=><Post key={p.id} post={p}/>)}</ul>}
      {connection&&posts.length>0&&<div className="mt-4 border-t border-[var(--line)] pt-4">
        <p className="mb-3 text-sm text-muted">New posts are added on the hour, 8 AM to 9 PM Central. A post deleted on X shows here until every post is checked again, which costs about ${Math.max(0.01,live.length*X_READ_COST).toFixed(2)}.</p>
        <CheckX full label="Check every post again"/></div>}
    </section>}
    <p className="meta mt-4">X doesn&apos;t say here whether a post carries the AI label, so look on X itself for that. Posts scheduled by hand on X don&apos;t show.</p>
  </>;
}
