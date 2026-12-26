import Link from "next/link";

/** The switch between reporting (News) and opinion (Columns), shown at the top of both pages. */
export function DeskTabs({active}:{active:"news"|"columns"}){
  const tab=(key:"news"|"columns",href:string,label:string)=><Link href={href} aria-current={active===key?"page":undefined} className={`pill !px-4 ${active===key?"pill-active":"text-muted"}`}>{label}</Link>;
  return <nav aria-label="News or columns" className="mb-2 flex gap-1.5">{tab("news","/news","News")}{tab("columns","/columns","Columns")}</nav>;
}
