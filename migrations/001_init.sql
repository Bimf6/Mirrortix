create table if not exists ticket_entries (
  id serial primary key,
  show_date text not null,
  entry_type text not null check (entry_type in ('holder', 'looking')),
  owner_name text not null,
  contact_info text not null,
  quantity integer not null check (quantity > 0 and quantity <= 20),
  price_tier text not null default '',
  section text not null default '',
  row_info text not null default '',
  notes text not null default '',
  status text not null default 'open' check (status in ('open', 'matched')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ticket_entries_show_date on ticket_entries (show_date);
create index if not exists idx_ticket_entries_type_status on ticket_entries (entry_type, status);

create table if not exists app_secrets (
  key text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create table if not exists auth_rate_limits (
  ip_key text primary key,
  attempts integer not null default 0,
  window_start timestamptz not null default now(),
  blocked_until timestamptz
);
