"use client";

import {usePathname,useRouter} from "next/navigation";
import {useEffect,useId,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {recordsSearchHref,searchSite,type SearchItem} from "@/lib/frontier/site-search";

const SearchIcon=()=><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.9" strokeLinecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>;

type Option={item:SearchItem}|{all:string};
const optionHref=(option:Option)=>"item" in option?option.item.href:recordsSearchHref(option.all);

/** The index is fetched once per visit, the first time the box opens, and shared by every later opening. */
let indexPromise:Promise<SearchItem[]>|null=null;
function loadIndex():Promise<SearchItem[]>{
  indexPromise??=fetch("/api/search").then((response)=>{if(!response.ok)throw new Error(String(response.status));return response.json();})
    .then((body:{items:SearchItem[]})=>body.items).catch((error)=>{indexPromise=null;throw error;});
  return indexPromise;
}

const isTyping=(target:EventTarget|null)=>target instanceof HTMLElement&&(target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * The header's search: a magnifier button that opens a search box over the page. Suggestions appear as you type,
 * from the site's pages, records, Tracker names, Articles writers and featured essays, and the last option always
 * runs the full records search. Arrow keys move through the suggestions and Enter opens one. "/" or Cmd/Ctrl+K opens
 * the box from anywhere; Escape, a click outside or choosing a result closes it and focus returns to the button.
 */
export function GlobalSearch(){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [items,setItems]=useState<SearchItem[]|null>(null);
  const [failed,setFailed]=useState(false);
  const [active,setActive]=useState(0);
  const button=useRef<HTMLButtonElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const router=useRouter();
  const pathname=usePathname();
  const [shownFor,setShownFor]=useState(pathname);
  const listId=useId();
  // Close when the page changes (adjusting state during render, not in an effect).
  if(shownFor!==pathname){setShownFor(pathname);setOpen(false);}

  const hits=useMemo(()=>items&&query.trim()?searchSite(items,query):[],[items,query]);
  const options:Option[]=useMemo(()=>query.trim()?[...hits.map((item)=>({item})),{all:query.trim()}]:[],[hits,query]);

  // Keyboard shortcuts that open the box: "/" (outside text fields) and Cmd/Ctrl+K.
  useEffect(()=>{
    const onKey=(event:KeyboardEvent)=>{
      if((event.key==="k"&&(event.metaKey||event.ctrlKey))||(event.key==="/"&&!isTyping(event.target)&&!event.metaKey&&!event.ctrlKey&&!event.altKey)){
        event.preventDefault();setOpen(true);
      }
    };
    window.addEventListener("keydown",onKey);
    return ()=>window.removeEventListener("keydown",onKey);
  },[]);

  useEffect(()=>{
    if(!open)return;
    const opener=button.current;
    const {overflow}=document.body.style;
    document.body.style.overflow="hidden";
    input.current?.focus();
    let live=true;
    loadIndex().then((loaded)=>{if(live){setItems(loaded);setFailed(false);}},()=>{if(live)setFailed(true);});
    const onKey=(event:KeyboardEvent)=>{if(event.key==="Escape")setOpen(false);};
    window.addEventListener("keydown",onKey);
    return ()=>{live=false;document.body.style.overflow=overflow;window.removeEventListener("keydown",onKey);opener?.focus({preventScroll:true});};
  },[open]);

  const choose=(option:Option)=>{
    const href=optionHref(option);
    setOpen(false);setQuery("");
    if("item" in option&&option.item.external)window.open(href,"_blank","noopener");
    else router.push(href);
  };

  const onInputKey=(event:React.KeyboardEvent<HTMLInputElement>)=>{
    if(event.key==="ArrowDown"&&options.length){event.preventDefault();setActive((i)=>(i+1)%options.length);}
    else if(event.key==="ArrowUp"&&options.length){event.preventDefault();setActive((i)=>(i-1+options.length)%options.length);}
    else if(event.key==="Enter"&&options.length){event.preventDefault();choose(options[Math.min(active,options.length-1)]);}
  };

  const optionId=(index:number)=>`${listId}-${index}`;

  return <>
    <button ref={button} type="button" onClick={()=>setOpen(true)} aria-haspopup="dialog" aria-expanded={open}
      className="pill-group h-9 w-9 cursor-pointer !justify-center !p-0 text-muted hover:text-ink" aria-label="Search the site" title="Search (press /)">
      <span className="grid place-items-center !p-0"><SearchIcon/></span>
    </button>
    {open&&createPortal(<div role="dialog" aria-modal="true" aria-label="Search the site" className="fixed inset-0 z-[70] flex items-start justify-center bg-black/45 px-3 pt-[max(4.5rem,12vh)] backdrop-blur-sm"
      onMouseDown={(event)=>{if(event.target===event.currentTarget)setOpen(false);}}>
      <div className="card w-full max-w-[640px] overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 border-b hairline px-4">
          <span className="text-muted"><SearchIcon/></span>
          <input ref={input} type="search" role="combobox" value={query} autoComplete="off" spellCheck={false}
            onChange={(event)=>{setQuery(event.target.value);setActive(0);}} onKeyDown={onInputKey}
            aria-label="Search pages, records, people, companies and articles" aria-autocomplete="list" aria-controls={listId}
            aria-expanded={options.length>0} aria-activedescendant={options.length?optionId(Math.min(active,options.length-1)):undefined}
            placeholder="Search records, people, companies, pages…" maxLength={80}
            className="min-w-0 flex-1 bg-transparent py-4 text-[16px] text-ink !outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"/>
          <button type="button" onClick={()=>setOpen(false)} className="pill pill-sm cursor-pointer text-muted hover:text-ink">Esc</button>
        </div>
        <ul id={listId} role="listbox" aria-label="Suggestions" className="max-h-[min(60vh,480px)] overflow-y-auto py-2">
          {options.map((option,index)=>{
            const selected=index===Math.min(active,options.length-1);
            return <li key={optionHref(option)+index} id={optionId(index)} role="option" aria-selected={selected}
              onMouseEnter={()=>setActive(index)} onMouseDown={(event)=>{event.preventDefault();choose(option);}}
              className={`mx-2 flex cursor-pointer items-baseline gap-3 rounded-[10px] px-3 py-2.5 ${selected?"bg-raised":""}`}>
              {"item" in option?<>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] text-ink">{option.item.title}{option.item.external&&<span className="ext-icon" aria-label="(opens in a new tab)"/>}</span>
                  <span className="block truncate text-[12.5px] text-muted">{option.item.sub}</span>
                </span>
                <span className="eyebrow shrink-0 text-[10px]">{option.item.kind==="Scenario"?"2045 scenario":option.item.kind}</span>
              </>:<span className="text-[14px] text-muted">Search all records for <span className="text-ink">“{option.all}”</span> →</span>}
            </li>;
          })}
        </ul>
        {!query.trim()&&<p className="px-5 pb-5 text-[13px] text-muted">{failed?"Suggestions could not load. Press Enter to search the records instead.":"Type a name, a company, a model, a record number or a page. Press / anywhere to open this."}</p>}
        {query.trim()&&items&&hits.length===0&&<p className="px-5 pb-4 text-[13px] text-muted">No pages, names or records start with that. Try the full records search above.</p>}
        {query.trim()&&!items&&!failed&&<p className="px-5 pb-4 text-[13px] text-muted">Loading suggestions…</p>}
      </div>
    </div>,document.body)}
  </>;
}
