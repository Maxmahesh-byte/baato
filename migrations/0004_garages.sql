-- Garages, bay bookings, and franchise applications.
-- Orders stay on the checkout schema from 0002/0003. This file does not
-- recreate that table. Phone numbers on the seeded bays are placeholders
-- (placeholder = true) so the desk can replace them before customers rely
-- on the number. Re-running this file does not overwrite a bay an admin edited.

create table if not exists garages (
  slug text primary key,
  name text not null,
  town text not null,
  address text not null,
  phone text not null,
  whatsapp text not null,
  hours text not null,
  blurb text not null default '',
  services jsonb not null,
  active boolean not null default true,
  placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint garages_slug_chk check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists garage_bookings (
  id text primary key,
  garage_slug text not null references garages (slug),
  kind text not null,
  service_name text not null,
  labour_npr integer not null,
  when_label text not null,
  customer_name text not null,
  phone text not null,
  note text not null default '',
  status text not null default 'new',
  created_at timestamptz not null default now(),
  constraint garage_bookings_kind_chk check (kind in ('slot', 'pickup', 'callback')),
  constraint garage_bookings_status_chk check (
    status in ('new', 'confirmed', 'done', 'cancelled')
  ),
  constraint garage_bookings_labour_chk check (labour_npr >= 0)
);

create unique index if not exists garage_bookings_slot_uniq
  on garage_bookings (garage_slug, when_label)
  where kind = 'slot' and status <> 'cancelled';

create index if not exists garage_bookings_created_idx
  on garage_bookings (created_at desc);

create table if not exists garage_applications (
  id text primary key,
  shop_name text not null,
  city text not null,
  contact_name text not null,
  phone text not null,
  note text not null default '',
  steps jsonb not null,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  constraint garage_applications_status_chk check (
    status in ('new', 'reviewing', 'accepted', 'declined')
  )
);

create index if not exists garage_applications_created_idx
  on garage_applications (created_at desc);

alter table inquiries add column if not exists status text not null default 'new';
alter table inquiries drop constraint if exists inquiries_status_chk;
alter table inquiries add constraint inquiries_status_chk check (
  status in ('new', 'read', 'closed')
);

create table if not exists submission_hits (
  bucket text not null,
  created_at timestamptz not null default now()
);

create index if not exists submission_hits_idx on submission_hits (bucket, created_at);

insert into garages (
  slug, name, town, address, phone, whatsapp, hours, blurb, services, active, placeholder
)
values
  (
    'koteshwor',
    'Nepal Auto World Garage Koteshwor',
    'Kathmandu',
    'Koteshwor',
    '9779802001100',
    '9779802001100',
    '08:00-19:00',
    'Workshop for bikes and small cars in Koteshwor. Labour prices are listed on this page. Parts are billed separately.',
    '[{"id":"service","name":"Periodic service","price":1500,"detail":"Oil and filter change, chain oil, and a written list of the work."},{"id":"brake","name":"Brake job","price":800,"detail":"Fit pads or shoes. Parts are billed separately."},{"id":"chain","name":"Chain and sprocket","price":600,"detail":"Fit a matched chain and sprocket set. The old sprocket is not reused."},{"id":"battery","name":"Battery and charging test","price":400,"detail":"Fit the battery and check the charging before you leave."},{"id":"inspect","name":"Pre-buy inspection","price":1200,"detail":"A short written report on a used bike or small car."}]'::jsonb,
    true,
    true
  ),
  (
    'pokhara',
    'Nepal Auto World Garage Pokhara',
    'Pokhara',
    'Chipledhunga',
    '9779802002200',
    '9779802002200',
    '08:00-18:30',
    'Same labour prices as the Kathmandu garage. Book a time, or ask for a call.',
    '[{"id":"service","name":"Periodic service","price":1500,"detail":"Oil and filter change, chain oil, and a written list of the work."},{"id":"brake","name":"Brake job","price":800,"detail":"Fit pads or shoes. Parts are billed separately."},{"id":"chain","name":"Chain and sprocket","price":600,"detail":"Fit a matched chain and sprocket set. The old sprocket is not reused."},{"id":"battery","name":"Battery and charging test","price":400,"detail":"Fit the battery and check the charging before you leave."},{"id":"inspect","name":"Pre-buy inspection","price":1200,"detail":"A short written report on a used bike or small car."}]'::jsonb,
    true,
    true
  ),
  (
    'butwal',
    'Nepal Auto World Garage Butwal',
    'Butwal',
    'Traffic Chowk',
    '9779802003300',
    '9779802003300',
    '08:00-18:30',
    'Workshop for highway bikes and small cars. Book a time, or leave your number for a call.',
    '[{"id":"service","name":"Periodic service","price":1500,"detail":"Oil and filter change, chain oil, and a written list of the work."},{"id":"brake","name":"Brake job","price":800,"detail":"Fit pads or shoes. Parts are billed separately."},{"id":"chain","name":"Chain and sprocket","price":600,"detail":"Fit a matched chain and sprocket set. The old sprocket is not reused."},{"id":"battery","name":"Battery and charging test","price":400,"detail":"Fit the battery and check the charging before you leave."},{"id":"inspect","name":"Pre-buy inspection","price":1200,"detail":"A short written report on a used bike or small car."}]'::jsonb,
    true,
    true
  )
on conflict (slug) do nothing;
