"use client";

import {useEffect} from "react";

// A search form on the home, records and not-found pages submits to /records?q=…#list. The browser should jump to
// #list on its own, but after a form submission the page can finish loading at the top, so the results (several
// screens down) looked like nothing happened. Once the page is ready this jumps to the element the address names,
// instantly: the site-wide smooth scrolling would animate across the whole page on arrival.
export function ScrollToHash({id}:{id:string}){
  useEffect(()=>{
    if(window.location.hash===`#${id}`)document.getElementById(id)?.scrollIntoView({block:"start",behavior:"instant"});
  },[id]);
  return null;
}
