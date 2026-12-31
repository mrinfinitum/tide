import {afterEach,describe,expect,it,vi} from "vitest";
import {temporarilyDown} from "./public-error";

describe("temporarilyDown",()=>{
  afterEach(()=>vi.restoreAllMocks());

  it("gives the reader a plain message and keeps the provider's error out of it",()=>{
    const log=vi.spyOn(console,"error").mockImplementation(()=>{});
    const raw=new Error("Your project has exceeded the data transfer quota. Upgrade your plan to increase limits.");
    const message=temporarilyDown("News",raw);
    expect(message).toBe("News is temporarily down. Please check back soon.");
    expect(message).not.toMatch(/quota|upgrade/i);
    expect(log).toHaveBeenCalledWith("[data] News could not be loaded:",raw.message);
  });
});
