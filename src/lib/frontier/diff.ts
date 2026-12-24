// Field-level differences between two versions of a record, for revision metadata.
export interface FieldChange{path:string;before:unknown;after:unknown}

function flatten(value:unknown,prefix="",out:Record<string,unknown>={}):Record<string,unknown>{
  if(value!==null&&typeof value==="object"&&!Array.isArray(value)){
    for(const [key,child] of Object.entries(value))flatten(child,prefix?`${prefix}.${key}`:key,out);
  }else out[prefix]=value;
  return out;
}

/** Changed leaf fields. Arrays are compared whole. revisions.* is excluded: it always changes. */
export function diffRecords(before:object,after:object):FieldChange[]{
  const a=flatten(before),b=flatten(after);
  const paths=[...new Set([...Object.keys(a),...Object.keys(b)])].filter((path)=>!path.startsWith("revisions.")).sort();
  return paths.filter((path)=>JSON.stringify(a[path])!==JSON.stringify(b[path])).map((path)=>({path,before:a[path],after:b[path]}));
}
