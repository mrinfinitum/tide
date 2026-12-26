// The preferences an account can keep and the cookies that hold them. Kept tiny so browser code can import it
// without pulling in validation or entity data.

import {TRACKER_ORDER_COOKIE} from "@/lib/frontier/tracker-order";
import {TRACKERS_COOKIE} from "@/lib/frontier/trackers-cookie";
import {BOARD_COOKIE} from "@/lib/frontier/widgets";

export const THEME_COOKIE="tide-theme";

/** Analytics consent is deliberately not here: it stays per browser and is never synced. */
export const PREFERENCE_FIELDS=["board","trackers","tracker","theme"] as const;
export type PreferenceField=(typeof PREFERENCE_FIELDS)[number];

export const PREFERENCE_COOKIES:Readonly<Record<PreferenceField,string>>={
  board:BOARD_COOKIE,trackers:TRACKERS_COOKIE,tracker:TRACKER_ORDER_COOKIE,theme:THEME_COOKIE,
};

export const PREFERENCE_LABELS:Readonly<Record<PreferenceField,string>>={
  board:"Home board layout",trackers:"Your trackers",tracker:"Tracker page card order",theme:"Light or dark theme",
};

/** True until a signed-in account has both a confirmed email address and a password (shared by page and panel). */
export const needsSetup=(account:{emailLinked:boolean;hasPassword:boolean})=>!account.emailLinked||!account.hasPassword;
