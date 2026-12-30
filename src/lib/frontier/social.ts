// Frontier Drift's own social profiles, in one place for the site footer and /links. Plain links: no follower
// counts and no embeds, so no page loads anything from these sites.

export interface SocialProfile{label:string;href:string}

export const SOCIAL_PROFILES:readonly SocialProfile[]=[
  {label:"Instagram",href:"https://www.instagram.com/frontier.drift/"},
  {label:"X",href:"https://x.com/frontier_drift"},
  // The Page has no username yet, so its address is the numeric profile id.
  {label:"Facebook",href:"https://www.facebook.com/profile.php?id=61597932069154"},
];
