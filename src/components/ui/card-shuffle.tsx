import Link from "next/link";
import {ViewTransition} from "react";

/** The navigation type that filter links carry. Only navigations of this type move cards (see CardMotion), so
 *  ordinary page changes are left alone. */
export const SHUFFLE="card-shuffle";
const onShuffle=(name:string)=>({[SHUFFLE]:name,default:"none"});

/**
 * Gives a card a stable identity across a filter change: cards still shown slide to their new places, new ones fade
 * in and ones filtered out fade away (CSS in globals.css, off when the device asks for less motion). `id` must be
 * unique on the page, so callers prefix it with what the card is.
 */
export function CardMotion({id,children}:{id:string;children:React.ReactNode}){
  return <ViewTransition name={`card-${id.replace(/[^A-Za-z0-9_-]/g,"_")}`} default="none" update={onShuffle("shuffle-move")} share={onShuffle("shuffle-move")} enter={onShuffle("shuffle-in")} exit={onShuffle("shuffle-out")}>{children}</ViewTransition>;
}

/** A filter link: keeps the scroll position and shuffles the cards instead of jumping to the top. */
export function FilterLink(props:React.ComponentProps<typeof Link>){
  return <Link scroll={false} transitionTypes={[SHUFFLE]} {...props}/>;
}
