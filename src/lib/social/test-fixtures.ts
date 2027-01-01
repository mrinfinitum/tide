import type {ContentInput} from "./content";

// Shared test drafts. Not imported by app code.
export const SHA="a".repeat(64);
export const still:ContentInput={
  series:"2045",placement:"feed",platforms:["x","instagram"],plannedAt:"2027-01-05T12:00:00-06:00",
  captions:{instagram:"A quiet street in 2045, as we imagine it.",x:"A quiet street in 2045, as we imagine it."},
  media:[{sha256:SHA,mime:"image/jpeg",width:1080,height:1350,alt:"A tree-lined street with a delivery robot at the curb."}],
  aiLabel:true,
};
