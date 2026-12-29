// The Articles page's one list: the writers' columns from their feeds and the hand-picked essays, newest first.
import type {StoredColumn} from "@/lib/data/repositories/columns";
import {COLUMN_WRITERS,type ColumnStance} from "./writers";
import type {FeaturedEssay} from "./featured-essays";

export interface ArticleEntry{
  /** Stable and unique in the list: the column's id, or "essay:" and the essay's URL. */
  id:string;
  url:string;
  title:string;
  /** The writer's own opening words (a column), or Frontier Drift's summary of the argument (an essay). */
  text:string;
  textBy:"writer"|"frontier-drift";
  /** ISO time for sorting. An essay dated only by month sorts as the first of that month. */
  sortAt:string;
  /** Column: the feed's publication time. Essay: the date as the page gives it (YYYY-MM-DD or YYYY-MM). */
  published:string;
  kind:"column"|"essay";
  /** The writer's key, when the author is one of the writers the site follows. */
  writer?:string;
  author:string;
  publication:string;
  entity?:string;
  retrievedAt:string;
  contentHash?:string;
}

const writerByName=new Map(COLUMN_WRITERS.map((w)=>[w.name,w]));
const sameUrl=(url:string)=>url.replace(/[?#].*$/,"").replace(/\/+$/,"").toLowerCase();

function essayEntry(essay:FeaturedEssay):ArticleEntry{
  const writer=writerByName.get(essay.author);
  return {id:`essay:${essay.url}`,url:essay.url,title:essay.title,text:essay.summary,textBy:"frontier-drift",
    sortAt:`${essay.published.length===7?`${essay.published}-01`:essay.published}T00:00:00.000Z`,published:essay.published,kind:"essay",
    ...(writer?{writer:writer.key}:{}),author:essay.author,publication:essay.publication,...(essay.entity?{entity:essay.entity}:{}),
    retrievedAt:essay.retrieved_at,contentHash:essay.content_hash};
}

function columnEntry(column:StoredColumn):ArticleEntry|null{
  const writer=COLUMN_WRITERS.find((w)=>w.key===column.writer);
  if(!writer)return null;
  return {id:column.id,url:column.url,title:column.title,text:column.excerpt,textBy:"writer",sortAt:column.publishedAt,published:column.publishedAt,kind:"column",
    writer:writer.key,author:writer.name,publication:writer.publication,retrievedAt:column.retrievedAt};
}

/**
 * Columns and essays as one list, newest first. Under a stance or writer filter, an essay counts only when its
 * author is one of the writers that filter keeps. When an essay is also in a writer's feed, it appears once, as the
 * essay, since the essay carries the checked summary. Only essays retrieved by `asOfIso` are shown.
 */
export function articleList(columns:readonly StoredColumn[],essays:readonly FeaturedEssay[],filter:{stance?:ColumnStance;writer?:string;asOfIso:string}):ArticleEntry[]{
  const keeps=(writerKey:string|undefined)=>{
    if(filter.writer)return writerKey===filter.writer;
    if(filter.stance)return COLUMN_WRITERS.some((w)=>w.key===writerKey&&w.stance===filter.stance);
    return true;
  };
  const shownEssays=essays.filter((essay)=>essay.retrieved_at<=filter.asOfIso).map(essayEntry).filter((entry)=>keeps(entry.writer));
  const essayUrls=new Set(shownEssays.map((entry)=>sameUrl(entry.url)));
  const shownColumns=columns.flatMap((column)=>columnEntry(column)??[]).filter((entry)=>keeps(entry.writer)&&!essayUrls.has(sameUrl(entry.url)));
  return [...shownEssays,...shownColumns].sort((a,b)=>b.sortAt.localeCompare(a.sortAt)||a.id.localeCompare(b.id));
}
