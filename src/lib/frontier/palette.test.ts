import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {IDENTITY_HUES,hueClass} from "./palette";

describe("identity palette",()=>{
  it("assigns hues in fixed order and wraps",()=>{
    expect([0,1,2,3,4,5].map(hueClass)).toEqual(["hue-1","hue-2","hue-3","hue-4","hue-5","hue-6"]);
    expect(hueClass(6)).toBe("hue-1");
    expect(hueClass(-1)).toBe("hue-6");
  });
  it("defines every hue, and a text-safe step, in both themes",()=>{
    const css=readFileSync(new URL("../../app/globals.css",import.meta.url),"utf8");
    IDENTITY_HUES.forEach((_,i)=>{
      expect(css.match(new RegExp(`--hue-${i+1}: #`,"g"))?.length).toBe(2);
      expect(css.match(new RegExp(`--hue-${i+1}-ink: #`,"g"))?.length).toBe(2);
      expect(css).toContain(`.hue-${i+1} {`);
    });
  });
});
