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

create table if not exists app_config (
  key text primary key,
  value text not null
);

insert into app_config (key, value) values
  ('gate_salt', 'f60ab1f1a71205689bd24572f7a7ef70'),
  ('gate_hash', '7bf1acd1abde2bcbbb297f827c5f7ede09a1f2b1465e01e9ad18778af3be557b11b8c4273eb062202472f8be03c022f165aca6a00efb91c126a6e37d84edad32')
on conflict (key) do nothing;

create table if not exists app_secrets (
  key text primary key,
  value text not null,
  created_at timestamptz not null default now()
);
