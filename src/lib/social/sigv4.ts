import {createHash,createHmac} from "node:crypto";

// AWS Signature Version 4 query-string signing ("presigned URLs"), which Cloudflare R2's S3 API accepts.
// Written here instead of pulling in the AWS SDK: it is one small, well-specified algorithm, and the test checks it
// against AWS's published example. Pure: no environment access, so it can be tested and reused by scripts.

export interface PresignInput{
  method:"GET"|"PUT"|"HEAD";
  /** Full object URL, path-style: https://<account>.r2.cloudflarestorage.com/<bucket>/<key> */
  url:string;
  accessKeyId:string;
  secretAccessKey:string;
  region:string;
  service?:string;
  expiresSeconds:number;
  now:Date;
  /** Extra headers the client must send with exactly these values (they are signed). host is always signed. */
  headers?:Record<string,string>;
}

const sha256Hex=(value:string)=>createHash("sha256").update(value,"utf8").digest("hex");
const hmac=(key:Buffer|string,value:string)=>createHmac("sha256",key).update(value,"utf8").digest();

/** RFC 3986 encoding, as SigV4 requires (encodeURIComponent leaves !'()* alone). */
export function uriEncode(value:string,encodeSlash=true):string{
  const encoded=encodeURIComponent(value).replace(/[!'()*]/g,(c)=>`%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return encodeSlash?encoded:encoded.replace(/%2F/g,"/");
}

export function amzDate(now:Date):{date:string;dateTime:string}{
  const dateTime=now.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  return {date:dateTime.slice(0,8),dateTime};
}

export function presignUrl(input:PresignInput):string{
  const service=input.service??"s3";
  const url=new URL(input.url);
  const {date,dateTime}=amzDate(input.now);
  const scope=`${date}/${input.region}/${service}/aws4_request`;
  const headers:Record<string,string>={host:url.host};
  for(const [name,value] of Object.entries(input.headers??{}))headers[name.toLowerCase()]=value.trim();
  const headerNames=Object.keys(headers).sort();
  const signedHeaders=headerNames.join(";");

  const query:[string,string][]=[
    ["X-Amz-Algorithm","AWS4-HMAC-SHA256"],
    ["X-Amz-Credential",`${input.accessKeyId}/${scope}`],
    ["X-Amz-Date",dateTime],
    ["X-Amz-Expires",String(input.expiresSeconds)],
    ["X-Amz-SignedHeaders",signedHeaders],
  ];
  const canonicalQuery=query.map(([k,v])=>[uriEncode(k),uriEncode(v)] as const).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>`${k}=${v}`).join("&");
  const canonicalPath=url.pathname.split("/").map((part)=>uriEncode(decodeURIComponent(part))).join("/");
  const canonicalHeaders=headerNames.map((name)=>`${name}:${headers[name]}\n`).join("");
  const canonicalRequest=[input.method,canonicalPath,canonicalQuery,canonicalHeaders,signedHeaders,"UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign=["AWS4-HMAC-SHA256",dateTime,scope,sha256Hex(canonicalRequest)].join("\n");
  const signingKey=hmac(hmac(hmac(hmac(`AWS4${input.secretAccessKey}`,date),input.region),service),"aws4_request");
  const signature=createHmac("sha256",signingKey).update(stringToSign,"utf8").digest("hex");
  return `${url.origin}${canonicalPath}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}
