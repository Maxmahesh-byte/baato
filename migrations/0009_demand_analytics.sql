-- Daily demand counts for the shop desk. No customer names, phones, emails, or raw IPs.
-- Additive: existing order, product, and inquiry tables are unchanged.
-- Rows older than 90 days are deleted by the collector.

create table if not exists demand_daily (
  day date not null,
  kind text not null,
  dim text not null default '',
  extra text not null default '',
  n integer not null default 0,
  metric integer not null default 0,
  revenue_paisa bigint not null default 0,
  primary key (day, kind, dim, extra),
  constraint demand_daily_kind_chk check (
    kind in (
      'search',
      'part_view',
      'vehicle',
      'wa_click',
      'email_click',
      'quote_request',
      'cart_add',
      'traffic'
    )
  ),
  constraint demand_daily_n_chk check (n >= 0),
  constraint demand_daily_metric_chk check (metric >= 0),
  constraint demand_daily_revenue_chk check (revenue_paisa >= 0)
);

create index if not exists demand_daily_day_kind_idx on demand_daily (day, kind);

-- Per-network daily batch counts. The bucket is a hash, not a stored IP.
create table if not exists demand_rate (
  day date not null,
  bucket text not null,
  n integer not null default 0,
  primary key (day, bucket),
  constraint demand_rate_n_chk check (n >= 0)
);

create table if not exists demand_meta (
  id integer primary key,
  pruned_on date,
  constraint demand_meta_id_chk check (id = 1)
);

insert into demand_meta (id, pruned_on) values (1, null)
on conflict (id) do nothing;
