-- MarketRise Solutions: run ONCE in the Supabase SQL Editor of your own project.
-- No anonymous/browser access is granted. Vercel Functions use SUPABASE_SECRET_KEY.

create table if not exists public.enquiries (
  id uuid primary key,
  fingerprint text not null check(length(fingerprint)=64),
  ip_hash text not null check(length(ip_hash)=64),
  created_at timestamptz not null default now(),
  name text not null check(char_length(name) between 1 and 100),
  email text not null check(char_length(email) between 3 and 254),
  service text not null check(service in (
    'Social Media Management', 'Website Design & Development',
    'Performance Marketing', 'Branding & Creative Solutions', 'Not sure yet'
  )),
  message text not null default '' check(char_length(message) <= 3000),
  privacy_consent_at timestamptz not null default now(),
  state text not null default 'pending' check(state in ('pending','sending','sent','needs_review')),
  attempts integer not null default 0,
  next_attempt timestamptz not null default now(),
  provider_message_id text,
  last_error text
);
create index if not exists enquiry_time_idx on public.enquiries(created_at desc);
create index if not exists enquiry_email_time_idx on public.enquiries(email,created_at desc);
create index if not exists enquiry_ip_time_idx on public.enquiries(ip_hash,created_at desc);
create index if not exists enquiry_outbox_idx on public.enquiries(state,next_attempt);

alter table public.enquiries enable row level security;
revoke all on table public.enquiries from anon, authenticated, public;
grant select,insert,update,delete on table public.enquiries to service_role;

create or replace function public.accept_enquiry(
  p_id uuid,p_fingerprint text,p_ip_hash text,
  p_name text,p_email text,p_service text,p_message text
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp
as $$
declare prior public.enquiries%rowtype;
begin
  -- Defensive checks in addition to the Node handler and table constraints.
  if char_length(p_name) not between 1 and 100 or char_length(p_email)>254
     or char_length(p_message)>3000 or length(p_fingerprint)<>64 or length(p_ip_hash)<>64
     or p_service not in ('Social Media Management','Website Design & Development',
       'Performance Marketing','Branding & Creative Solutions','Not sure yet') then
    raise exception 'Invalid enquiry data';
  end if;

  -- Serialise rate checks across parallel serverless invocations.
  perform pg_advisory_xact_lock(hashtextextended('ip:'||p_ip_hash,0));
  perform pg_advisory_xact_lock(hashtextextended('email:'||lower(p_email),0));
  select * into prior from public.enquiries where id=p_id;
  if found then
    if prior.fingerprint=p_fingerprint then
      return jsonb_build_object('state','duplicate','reference',p_id);
    end if;
    return jsonb_build_object('state','conflict');
  end if;
  if (select count(*) from public.enquiries
       where ip_hash=p_ip_hash and created_at>now()-interval '15 minutes')>=10
     or (select count(*) from public.enquiries
       where email=lower(p_email) and created_at>now()-interval '15 minutes')>=4 then
    return jsonb_build_object('state','limited');
  end if;
  insert into public.enquiries(id,fingerprint,ip_hash,name,email,service,message)
  values(p_id,p_fingerprint,p_ip_hash,p_name,lower(p_email),p_service,p_message)
  on conflict(id) do nothing;
  if not found then
    select * into prior from public.enquiries where id=p_id;
    if prior.fingerprint=p_fingerprint then return jsonb_build_object('state','duplicate','reference',p_id);end if;
    return jsonb_build_object('state','conflict');
  end if;
  return jsonb_build_object('state','created','reference',p_id);
end;
$$;

create or replace function public.claim_notifications(p_limit integer default 5)
returns table(id uuid,name text,email text,service text,message text)
language sql security definer set search_path=public,pg_temp
as $$
  with picked as (
    select e.id from public.enquiries e
    where e.state in ('pending','sending') and e.next_attempt<=now() and e.attempts<6
    order by e.created_at asc
    limit least(greatest(p_limit,1),10)
    for update skip locked
  )
  update public.enquiries e
  set state='sending',attempts=e.attempts+1,next_attempt=now()+interval '5 minutes'
  from picked p where e.id=p.id
  returning e.id,e.name,e.email,e.service,e.message;
$$;

create or replace function public.mark_notification_sent(p_id uuid,p_provider_id text)
returns void
language sql security definer set search_path=public,pg_temp
as $$
  update public.enquiries set state='sent',provider_message_id=p_provider_id,
    last_error=null where id=p_id and state='sending';
$$;

create or replace function public.mark_notification_failed(p_id uuid,p_error text)
returns void
language sql security definer set search_path=public,pg_temp
as $$
  update public.enquiries e
  set state=case when e.attempts>=6 then 'needs_review' else 'pending' end,
    next_attempt=now()+interval '1 minute' * power(2.0,least(greatest(e.attempts-1,0),6)),
    last_error=left(p_error,150)
  where e.id=p_id and e.state='sending';
$$;

create or replace function public.prune_enquiries(p_retention_days integer default 90)
returns integer
language plpgsql security definer set search_path=public,pg_temp
as $$
declare affected integer;
begin
  if p_retention_days<1 or p_retention_days>1095 then raise exception 'Invalid retention'; end if;
  delete from public.enquiries where created_at<now()-make_interval(days=>p_retention_days);
  get diagnostics affected=ROW_COUNT;
  return affected;
end;
$$;

create or replace function public.health_summary()
returns jsonb
language sql security definer set search_path=public,pg_temp
as $$
  select jsonb_build_object('delayed',count(*)) from public.enquiries
  where (state='needs_review' or state in ('pending','sending'))
    and created_at<now()-interval '15 minutes';
$$;

-- Restrict RPC execution to server-side secret key calls.
revoke all on function public.accept_enquiry(uuid,text,text,text,text,text,text) from public,anon,authenticated;
revoke all on function public.claim_notifications(integer) from public,anon,authenticated;
revoke all on function public.mark_notification_sent(uuid,text) from public,anon,authenticated;
revoke all on function public.mark_notification_failed(uuid,text) from public,anon,authenticated;
revoke all on function public.prune_enquiries(integer) from public,anon,authenticated;
revoke all on function public.health_summary() from public,anon,authenticated;
grant execute on function public.accept_enquiry(uuid,text,text,text,text,text,text) to service_role;
grant execute on function public.claim_notifications(integer) to service_role;
grant execute on function public.mark_notification_sent(uuid,text) to service_role;
grant execute on function public.mark_notification_failed(uuid,text) to service_role;
grant execute on function public.prune_enquiries(integer) to service_role;
grant execute on function public.health_summary() to service_role;
