import {expect,it} from "vitest";
import {allowedMetaPicture,metaPictureSrc} from "./meta-picture";

it("accepts only https addresses on Meta's picture servers",()=>{
  for(const ok of ["https://scontent.cdninstagram.com/v/a.jpg?oh=1&oe=2","https://scontent-dfw5-1.xx.fbcdn.net/v/a.jpg"])expect(allowedMetaPicture(ok)?.href).toBe(ok);
  for(const bad of [null,undefined,"","nonsense","http://scontent.cdninstagram.com/a.jpg","https://evilcdninstagram.com/a.jpg","https://cdninstagram.com.evil.test/a.jpg","https://fbcdn.net@evil.test/a.jpg","https://user@x.fbcdn.net/a.jpg","https://x.fbcdn.net:8443/a.jpg","https://169.254.169.254/","file:///etc/passwd",`https://x.fbcdn.net/${"a".repeat(4000)}`])expect(allowedMetaPicture(bad),String(bad)).toBeNull();
});
it("sends the page to our own copy, with the whole address kept",()=>{
  const url="https://scontent.cdninstagram.com/v/a.jpg?oh=1&oe=2",src=metaPictureSrc(url)!;
  expect(src.startsWith("/api/social/meta/picture?src=")).toBe(true);
  expect(new URL(src,"https://x.test").searchParams.get("src")).toBe(url);
  expect(metaPictureSrc("https://example.com/a.jpg")).toBeNull();
  expect(metaPictureSrc(null)).toBeNull();
});
