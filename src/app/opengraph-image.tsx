import {ImageResponse} from "next/og";

export const alt="Frontier Drift: a public index of technology risk drift, 2026 to 2045";
export const size={width:1200,height:630};
export const contentType="image/png";

export default function OpengraphImage(){
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",background:"#0a0a0a",color:"#ededed",padding:"72px 80px"}}>
      <div style={{display:"flex",alignItems:"center",gap:22}}>
        <svg width="64" height="64" viewBox="0 0 48 48"><rect width="48" height="48" rx="7" fill="#ededed"/><path d="M10 36.5H38" stroke="#0a0a0a" strokeWidth="2.4" strokeLinecap="round"/><path d="M10 36.5C22 36.5 23 12 38 12" fill="none" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round"/></svg>
        <span style={{fontSize:40,letterSpacing:-1.2}}>Frontier Drift</span>
      </div>
      <div style={{display:"flex",flexWrap:"wrap",fontSize:58,lineHeight:1.12,letterSpacing:-1.8,maxWidth:1000}}>
        <span style={{color:"#7d8288"}}>A public index of how&nbsp;</span><span>technology risk drifts</span><span style={{color:"#7d8288"}}>, from the 2026 baseline to&nbsp;</span><span>2045</span>
      </div>
      <div style={{display:"flex",gap:28,fontSize:22,color:"#9a9ea4",letterSpacing:1.5}}>
        <span>SOURCED RECORDS</span><span>·</span><span>FROZEN RELEASES</span><span>·</span><span>LABELLED FORECASTS</span>
      </div>
    </div>,
    {...size},
  );
}
