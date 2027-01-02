// Sends a full-size video to the review app, so the owner can schedule it for X from there.
//
//   node scripts/social-upload-video.ts reel.mp4
//
// Needs SOCIAL_API_TOKEN (and SOCIAL_API_BASE, default https://social.frontierdrift.org). The video's preview must be
// uploaded already, with POST /api/social/media. The file goes up in parts of 3 MB, and the app keeps it only if the parts
// together have the file's own SHA-256. Running it again after a failure is safe.
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";

const [path]=process.argv.slice(2),token=process.env.SOCIAL_API_TOKEN;
if(!path||!token){console.error("Usage: SOCIAL_API_TOKEN=… node scripts/social-upload-video.ts reel.mp4");process.exit(2);}
const base=(process.env.SOCIAL_API_BASE??"https://social.frontierdrift.org").replace(/\/$/,"");
const PART=3*1024*1024,file=readFileSync(path),sha256=createHash("sha256").update(file).digest("hex"),parts=Math.ceil(file.length/PART);
const url=`${base}/api/social/media/${sha256}/parts`,headers={authorization:`Bearer ${token}`};

async function send(address:string,init:RequestInit):Promise<void>{
  for(let tries=1;;tries++){
    const response=await fetch(address,init).catch(()=>null);
    if(response?.ok)return;
    const problem=response?`${response.status} ${await response.text()}`:"no answer";
    if(tries===3||(response&&response.status<500)){console.error(`Failed: ${problem}`);process.exit(1);}
  }
}
for(let i=0;i<parts;i++){
  await send(`${url}/${i}?of=${parts}`,{method:"PUT",headers:{...headers,"content-type":"application/octet-stream"},body:new Uint8Array(file.subarray(i*PART,(i+1)*PART))});
  console.log(`Part ${i+1} of ${parts}`);
}
await send(url,{method:"POST",headers});
console.log(`Stored and checked: ${sha256}`);
