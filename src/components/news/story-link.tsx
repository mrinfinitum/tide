import Link from "next/link";

export const storyPath=(id:string)=>`/news/${id}`;

/**
 * A link to one stored story. Inside the site it opens the story's synopsis in a pop-up over the current page
 * (src/app/@modal intercepts /news/[id]); opened directly or in a new tab it is the full story page. The page
 * keeps its scroll position, and the pop-up carries the link to the publisher.
 */
export function StoryLink({id,className,children}:{id:string;className?:string;children:React.ReactNode}){
  return <Link href={storyPath(id)} scroll={false} className={className}>{children}</Link>;
}
