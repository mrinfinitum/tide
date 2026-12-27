import {ImageResponse} from "next/og";
import {MARK,MARK_COLOURS} from "@/components/brand/mark";

export const size={width:180,height:180};
export const contentType="image/png";

export default function AppleIcon(){
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",background:"#0a0a0a",alignItems:"center",justifyContent:"center"}}>
      <svg width="132" height="132" viewBox={MARK.viewBox}><rect width="48" height="48" rx={MARK.radius} fill={MARK_COLOURS.onDark.box}/><path d={MARK.baseline} fill="none" stroke={MARK_COLOURS.onDark.stroke} strokeWidth={MARK.stroke} strokeLinecap="round"/><path d={MARK.curve} fill="none" stroke={MARK_COLOURS.onDark.stroke} strokeWidth={MARK.stroke} strokeLinecap="round"/></svg>
    </div>,
    {...size},
  );
}
