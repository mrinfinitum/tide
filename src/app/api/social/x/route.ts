import {failure,refuseUnlessAgent,reply} from "@/lib/social/api";
import {storedXPosts,xConnection} from "@/lib/social/x-store";

export const dynamic="force-dynamic";

/** The stored posts of the X account and how the connection stands. Reads only the database, so it costs nothing at X. */
export async function GET(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  try{
    const [c,posts]=await Promise.all([xConnection(),storedXPosts(1000)]);
    // Named fields only: the sealed tokens never leave the server.
    return reply({connected:Boolean(c),account:c?.username??null,checkedAt:c?.checkedAt??null,posts});
  }catch{
    return failure(503,"The X tables are not there yet.");
  }
}
