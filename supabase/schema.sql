create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  business_name text,
  business_description text,
  business_services text[] not null default '{}',
  assistant_instructions text,
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 160),
  email text not null check (char_length(email) <= 320 and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  company text,
  service text,
  budget text,
  requirements text,
  purchase_intent text check (purchase_intent is null or purchase_intent in ('High', 'Medium', 'Low')),
  summary text,
  priority text not null default 'Medium' check (priority in ('High', 'Medium', 'Low')),
  status text not null default 'New' check (status in ('New', 'Contacted', 'Qualified', 'Converted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create index if not exists leads_user_created_idx on public.leads (user_id, created_at desc);
create index if not exists leads_user_status_idx on public.leads (user_id, status);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete set null,
  customer_name text not null default 'Website visitor' check (char_length(trim(customer_name)) between 1 and 160),
  customer_email text,
  summary text,
  channel text not null default 'Web chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx on public.conversations (user_id, updated_at desc);
create index if not exists conversations_lead_idx on public.conversations (lead_id);

create or replace function public.check_conversation_lead_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.lead_id is not null and not exists (
    select 1 from public.leads l where l.id = new.lead_id and l.user_id = new.user_id
  ) then
    raise exception 'Conversation lead must belong to the same user.';
  end if;
  return new;
end;
$$;

drop trigger if exists conversations_check_lead_owner on public.conversations;
create trigger conversations_check_lead_owner
before insert or update of lead_id, user_id on public.conversations
for each row execute function public.check_conversation_lead_owner();

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx on public.messages (conversation_id, created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at
before update on public.leads
for each row execute function public.set_updated_at();

create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation_on_message();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Users can view their profile" on public.profiles;
create policy "Users can view their profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "Users can create their profile" on public.profiles;
create policy "Users can create their profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "Users can view their leads" on public.leads;
create policy "Users can view their leads" on public.leads for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can create their leads" on public.leads;
create policy "Users can create their leads" on public.leads for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users can update their leads" on public.leads;
create policy "Users can update their leads" on public.leads for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Users can delete their leads" on public.leads;
create policy "Users can delete their leads" on public.leads for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users can view their conversations" on public.conversations;
create policy "Users can view their conversations" on public.conversations for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can create their conversations" on public.conversations;
create policy "Users can create their conversations" on public.conversations for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users can update their conversations" on public.conversations;
create policy "Users can update their conversations" on public.conversations for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Users can delete their conversations" on public.conversations;
create policy "Users can delete their conversations" on public.conversations for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users can view messages in their conversations" on public.messages;
create policy "Users can view messages in their conversations" on public.messages for select to authenticated
using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));
drop policy if exists "Users can add messages to their conversations" on public.messages;
create policy "Users can add messages to their conversations" on public.messages for insert to authenticated
with check (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));
drop policy if exists "Users can delete messages in their conversations" on public.messages;
create policy "Users can delete messages in their conversations" on public.messages for delete to authenticated
using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.leads to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, delete on public.messages to authenticated;
