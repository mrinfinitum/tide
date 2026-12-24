import type {ReleaseManifest} from "@/lib/schema";

export function ReleaseFiles({release}:{release:ReleaseManifest}){
  return <div className="card overflow-x-auto">
    <table className="w-full min-w-[640px] text-left text-sm">
      <caption className="sr-only">Files in release {release.quarter} with sizes and SHA-256 digests</caption>
      <thead><tr className="border-b hairline"><th scope="col" className="eyebrow px-5 py-3 font-medium">File</th><th scope="col" className="eyebrow px-3 py-3 text-right font-medium">Bytes</th><th scope="col" className="eyebrow px-5 py-3 font-medium">SHA-256</th></tr></thead>
      <tbody>{release.files.map((file)=><tr key={file.path} className="border-b hairline last:border-0">
        <td className="mono px-5 py-2.5 text-[12px]"><a href={`/${file.path}`} className="text-link">{file.path.replace("data/","")}</a></td>
        <td className="mono px-3 py-2.5 text-right text-[12px] text-muted">{file.bytes.toLocaleString("en-US")}</td>
        <td className="mono px-5 py-2.5 text-[12px] text-muted"><span title={file.sha256}>{file.sha256.slice(0,24)}…</span></td>
      </tr>)}</tbody>
    </table>
  </div>;
}
