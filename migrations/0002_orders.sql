create table if not exists orders (
  id text primary key,
  phone text not null,
  town text not null,
  vehicle text not null,
  status text not null,
  total integer not null,
  created_at timestamptz not null default now()
);

create table if not exists order_lines (
  id text primary key,
  order_id text not null references orders (id),
  sku text not null,
  name text not null,
  qty integer not null,
  price integer not null,
  vendor text not null default ''
);
