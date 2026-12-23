// Display-only helper: the studio design uses sentence case, but several state labels are
// stored in capitals. Text that already contains lowercase letters is returned unchanged.
const ACRONYMS=new Set(["AI","US","EU","BTC","ETF","ETFS","GDP","CPI","PCE","FRED","FX"]);

export function sentenceCase(value:string):string{
  if(/[a-z]/.test(value))return value;
  const words=value.toLowerCase().split(/(\s+)/);
  let capitalized=false;
  return words.map((word)=>{
    if(ACRONYMS.has(word.toUpperCase())){capitalized=true;return word.toUpperCase();}
    if(!capitalized&&/[a-z]/.test(word)){capitalized=true;return word.charAt(0).toUpperCase()+word.slice(1);}
    return word;
  }).join("");
}
