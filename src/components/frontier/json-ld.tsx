// Renders JSON-LD safely: "<" is escaped so no value can close the script element.
export function JsonLd({data}:{data:object}){
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,"\\u003c")}}/>;
}
