import {SITE_NAME} from "@/lib/frontier/site";

// The newsletter's wording, kept apart from sending so it can be tested. Plain module: the footer box and the
// server both read it, so the words people see are exactly the words stored with their sign-up.

export const NEWSLETTER_HEADING="The Frontier Brief";
export const NEWSLETTER_CONSENT="Free, by email once a week: new verified records, the AI stories that mattered and what changed in the forecasts. Every item links to its source. Unsubscribe any time.";
/** Stored with each sign-up as the record of what was agreed to. */
export const CONSENT_TEXT=`${NEWSLETTER_HEADING}. ${NEWSLETTER_CONSENT}`;

export const CONFIRM_HOURS_TEXT="48 hours";

export function confirmationEmail(link:string):{subject:string;text:string}{
  return {
    subject:`Confirm your ${NEWSLETTER_HEADING} sign-up`,
    text:[
      `Someone, hopefully you, asked to get ${NEWSLETTER_HEADING}, the free weekly email from ${SITE_NAME}, at this address.`,
      "To confirm, open this link and press the button on the page:","",link,"",
      `The link works once and expires in ${CONFIRM_HOURS_TEXT}.`,
      "If you didn't ask for this, ignore this email. You won't be added and we won't write again.","",
      `${SITE_NAME} is a non-commercial public reference. Every issue has a one-click unsubscribe link.`,
    ].join("\n"),
  };
}

/** The reply to every sign-up, whatever happened, so the box can't be used to learn who is subscribed. */
export const SIGNUP_REPLY="Check your inbox for a link to confirm. If it doesn't arrive in a few minutes, look in spam.";
