// How the news page lays stories out. Pure: it never invents an image, it only sorts stories by whether
// the publisher supplied one. Rows arrive newest first.

export interface Arranged<T> {lead:T|null;featured:T[];rest:T[]}

/** The lead is the newest story with an image among the freshest `leadWindow`, or else simply the newest.
 *  Up to `featuredCount` further stories with images follow as picture cards; the rest are a plain list.
 *  Every story appears exactly once, and each group stays newest first. */
export function arrangeStories<T>(rows:readonly T[],hasImage:(row:T)=>boolean,{leadWindow=12,featuredCount=9}:{leadWindow?:number;featuredCount?:number}={}):Arranged<T>{
  if(rows.length===0)return {lead:null,featured:[],rest:[]};
  const leadIndex=Math.max(0,rows.slice(0,leadWindow).findIndex(hasImage));
  const lead=rows[leadIndex];
  const others=rows.filter((_,index)=>index!==leadIndex);
  const featured=others.filter(hasImage).slice(0,featuredCount);
  const chosen=new Set(featured);
  return {lead,featured,rest:others.filter((row)=>!chosen.has(row))};
}
