"use client";
import {useState} from "react";

/** A piece of a post's copy, edited in place inside its preview: click the words and type. The field belongs to the
 *  card's Accept form through the form attribute, so Accept sends it; the words on screen are what gets accepted.
 *  With count, a live character count sits under it: the platform's best-practice length, red when over. */
export function EditableText({form,name,defaultValue,maxLength,label,className="",single=false,count,countNote=""}:{
  form:string;name:string;defaultValue:string;maxLength:number;label:string;className?:string;single?:boolean;count?:number;countNote?:string;
}){
  const [length,setLength]=useState([...defaultValue].length);
  const onInput=(event:React.FormEvent<HTMLInputElement|HTMLTextAreaElement>)=>setLength([...event.currentTarget.value].length);
  const look=`block w-full resize-none rounded-md bg-transparent outline-none transition-colors [field-sizing:content] hover:bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] focus:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] focus:shadow-[inset_0_0_0_1px_var(--line)] ${className}`;
  // Rows for browsers without field-sizing: roughly the lines the words take at a preview's width.
  const rows=Math.max(2,defaultValue.split("\n").reduce((sum,line)=>sum+Math.max(1,Math.ceil(line.length/44)),0));
  return <>
    {single?<input form={form} name={name} defaultValue={defaultValue} maxLength={maxLength} required aria-label={label} onInput={onInput} className={look}/>
      :<textarea form={form} name={name} defaultValue={defaultValue} maxLength={maxLength} aria-label={label} rows={rows} onInput={onInput} className={look}/>}
    {count!==undefined&&<p className={`meta px-3 pb-2.5 pt-1 ${length>count?"!text-rust":""}`}>{length}/{count} characters{countNote}</p>}
  </>;
}
