import type {RecordStatus} from "@/lib/schema";

const LABELS:Record<RecordStatus|"forecast",{label:string;tone:"verified"|"scenario"|"muted"}>={
  verified:{label:"Verified record",tone:"verified"},
  disputed:{label:"Disputed record",tone:"muted"},
  retracted:{label:"Retracted record",tone:"muted"},
  "scenario-2045":{label:"2045 scenario · not observed",tone:"scenario"},
  forecast:{label:"Forecast · prediction",tone:"scenario"},
};

/** Text label plus a coloured marker, so status never relies on colour alone. */
export function StatusBadge({status}:{status:RecordStatus|"forecast"}){
  const {label,tone}=LABELS[status];
  return <span className={`tag !gap-1.5 ${tone==="verified"?"!text-verified":tone==="scenario"?"!text-scenario":""}`}>
    <span aria-hidden className={`inline-block h-1.5 w-1.5 rounded-full ${tone==="verified"?"bg-verified":tone==="scenario"?"bg-scenario":"bg-muted"}`}/>
    {label}
  </span>;
}
