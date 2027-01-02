-- A third decision for the social review app: drop, the owner's "Reject completely". The post is not to be posted in
-- any version, and no new version is expected. A reason is optional for drop. It stays required for reject, which
-- sends a version back with changes. Additive: existing rows keep meaning what they meant.
-- (The migration runner splits on semicolons, so comments here avoid them.)
alter table public.social_decisions drop constraint if exists social_decisions_decision_check;
alter table public.social_decisions add constraint social_decisions_decision_check check (decision in ('accept', 'reject', 'drop'));
alter table public.social_decisions drop constraint if exists social_decisions_check;
alter table public.social_decisions add constraint social_decisions_check check (decision <> 'reject' or change_request is not null)
