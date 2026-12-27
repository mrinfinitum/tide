import {describe,expect,it,vi} from "vitest";

vi.mock("server-only",()=>({}));

import {CONFIRM_HOURS} from "./config";
import {CONFIRM_HOURS_TEXT,CONSENT_TEXT,NEWSLETTER_CONSENT,NEWSLETTER_HEADING,confirmationEmail} from "./messages";

describe("newsletter wording", () => {
  it("stores exactly the words shown beside the box", () => {
    expect(CONSENT_TEXT).toBe(`${NEWSLETTER_HEADING}. ${NEWSLETTER_CONSENT}`);
    expect(CONSENT_TEXT).toContain("Unsubscribe any time");
    expect(CONSENT_TEXT.length).toBeLessThanOrEqual(400);
  });
  it("states the same link lifetime the server enforces", () => {
    expect(CONFIRM_HOURS_TEXT).toBe(`${CONFIRM_HOURS} hours`);
  });
  it("puts the link in the confirmation email and says what happens if ignored", () => {
    const {subject,text}=confirmationEmail("https://example.org/newsletter/confirm#t=abc");
    expect(subject).toContain("Confirm");
    expect(text).toContain("https://example.org/newsletter/confirm#t=abc");
    expect(text).toContain(`expires in ${CONFIRM_HOURS_TEXT}`);
    expect(text).toMatch(/ignore this email/i);
  });
});
