create table if not exists parts (
  slug text primary key,
  sku text not null unique,
  name text not null,
  category text not null,
  vehicles text not null,
  price integer not null,
  stock integer not null,
  quality text not null,
  image text not null,
  lead text not null,
  body text not null,
  specs text not null,
  eta text not null
);
