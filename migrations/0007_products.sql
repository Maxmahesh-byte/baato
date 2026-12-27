-- Real products added from the desk. Sample catalog rows stay in code and are
-- not copied here. cost_paisa is the supplier cost and is never sent to the shop.

create table if not exists products (
  slug text primary key,
  sku text not null unique,
  name text not null,
  category text not null,
  vehicles text[] not null default '{}',
  description text not null default '',
  cost_paisa integer,
  price_paisa integer not null,
  image text not null default '/media/chain.jpg',
  updated_at timestamptz not null default now(),
  constraint products_price_chk check (price_paisa > 0 and price_paisa <= 100000000),
  constraint products_cost_chk check (cost_paisa is null or (cost_paisa > 0 and cost_paisa <= 100000000))
);
