import {ImageResponse} from "next/og";
import {MARK,MARK_COLOURS} from "@/components/brand/mark";

export const alt="Frontier Drift: a public index of technology risk drift, 2026 to 2045";
export const size={width:1200,height:630};
export const contentType="image/png";

export default function OpengraphImage(){
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",background:"#0a0a0a",color:"#ededed",padding:"72px 80px"}}>
      <div style={{display:"flex",alignItems:"center",gap:22}}>
        <svg width="64" height="64" viewBox={MARK.viewBox}><rect width="48" height="48" rx={MARK.radius} fill={MARK_COLOURS.onDark.box}/><path d={MARK.baseline} fill="none" stroke={MARK_COLOURS.onDark.stroke} strokeWidth={MARK.stroke} strokeLinecap="round"/><path d={MARK.curve} fill="none" stroke={MARK_COLOURS.onDark.stroke} strokeWidth={MARK.stroke} strokeLinecap="round"/></svg>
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
