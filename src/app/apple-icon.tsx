import {ImageResponse} from "next/og";

export const size={width:180,height:180};
export const contentType="image/png";

export default function AppleIcon(){
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",background:"#0a0a0a",alignItems:"center",justifyContent:"center"}}>
      <svg width="132" height="132" viewBox="0 0 48 48"><rect width="48" height="48" rx="7" fill="#ededed"/><path d="M10 36.5H38" stroke="#0a0a0a" strokeWidth="2.4" strokeLinecap="round"/><path d="M10 36.5C22 36.5 23 12 38 12" fill="none" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round"/></svg>
    </div>,
    {...size},
  );
}
