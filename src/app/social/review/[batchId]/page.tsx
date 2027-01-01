import {notFound} from "next/navigation";
import {PostReview} from "@/components/social/post-review";
import {UUID} from "@/lib/social/api";
import {socialHref} from "@/lib/social/config";
import {formatCentral} from "@/lib/social/rules";
import {getBatch,loadPosts,versionsById} from "@/lib/social/store";
import {SignIn,reviewer} from "../../sign-in";

export const dynamic="force-dynamic";
export const metadata={title:"Review"};

/** The page the review email links to: every post in the batch, each with its own Accept and Reject. */
export default async function ReviewBatchPage({params}:PageProps<"/social/review/[batchId]">){
  if(!(await reviewer()))return <SignIn/>;
  const {batchId}=await params;
  if(!UUID.test(batchId))notFound();
  const batch=await getBatch(batchId);
  if(!batch)notFound();
  const versions=await versionsById(batch.versionIds);
  const bundles=new Map((await loadPosts([...new Set(versions.map((v)=>v.postId))])).map((b)=>[b.id,b]));
  const items=batch.versionIds.flatMap((id)=>{const v=versions.find((x)=>x.id===id);const b=v&&bundles.get(v.postId);return v&&b?[{v,b}]:[];});
  return <>
    <h1 className="text-[26px] font-light">{items.length===1?"1 post to review":`${items.length} posts to review`}</h1>
    <p className="mt-1 text-sm text-muted">Sent {formatCentral(batch.createdAt)}. Accept approves exactly the version shown, nothing else.</p>
    <div className="mt-6 space-y-4">
      {await Promise.all(items.map(async ({v,b})=><PostReview key={v.id} bundle={b} version={v} historyHref={await socialHref(`/posts/${b.id}`)}/>))}
    </div>
  </>;
}
