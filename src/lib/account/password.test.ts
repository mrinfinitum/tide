import {describe,expect,it} from "vitest";
import {hashPassword,needsRehash,newPasswordProblem,verifyDecoy,verifyPassword} from "./password";

describe("newPasswordProblem",()=>{
  it("accepts a long enough password",()=>expect(newPasswordProblem("correct horse battery")).toBeNull());
  it("rejects short, overlong and repeated passwords",()=>{
    expect(newPasswordProblem("short")).toMatch(/at least 10/);
    expect(newPasswordProblem("x".repeat(129))).toMatch(/at most 128/);
    expect(newPasswordProblem("aaaaaaaaaaaa")).toMatch(/repeated/);
  });
  it("counts characters, not bytes",()=>expect(newPasswordProblem("ééééééééé")).toMatch(/at least 10/));
  it("rejects the email address or its local part",()=>{
    expect(newPasswordProblem("Reader.Name@example.com","reader.name@example.com")).toMatch(/email/);
    expect(newPasswordProblem("reader.name1","reader.name1@example.com")).toMatch(/email/);
  });
});

describe("hashPassword and verifyPassword",()=>{
  it("verifies the right password and rejects others",async()=>{
    const stored=await hashPassword("correct horse battery",12);
    expect(stored).toMatch(/^scrypt\$12\$8\$1\$[\w-]+\$[\w-]+$/);
    expect(await verifyPassword("correct horse battery",stored)).toBe(true);
    expect(await verifyPassword("correct horse batterY",stored)).toBe(false);
  });
  it("salts every hash",async()=>{
    expect(await hashPassword("same password here",12)).not.toBe(await hashPassword("same password here",12));
  });
  it("treats equivalent Unicode forms as the same password",async()=>{
    const stored=await hashPassword("caf\u00e9 au lait!",12);
    expect(await verifyPassword("cafe\u0301 au lait!",stored)).toBe(true);
  });
  it("never matches a malformed stored value",async()=>{
    for(const stored of ["","plain","scrypt$99$8$1$abc$def","bcrypt$12$8$1$abc$def","scrypt$12$8$1$$"])expect(await verifyPassword("anything at all",stored)).toBe(false);
  });
  it("flags hashes made with weaker settings",async()=>{
    expect(needsRehash(await hashPassword("correct horse battery",12))).toBe(true);
    expect(needsRehash("scrypt$17$8$1$a$b")).toBe(false);
  });
  it("the decoy check never succeeds",async()=>expect(await verifyDecoy("anything")).toBe(false),20_000);
});
