-- Refresh the seeded garage descriptions if an admin has not rewritten them.
-- A changed blurb is left alone.

update garages
set
  blurb = 'Workshop for bikes and small cars in Koteshwor. Labour prices are listed on this page. Parts are billed separately.',
  services = '[{"id":"service","name":"Periodic service","price":1500,"detail":"Oil and filter change, chain oil, and a written list of the work."},{"id":"brake","name":"Brake job","price":800,"detail":"Fit pads or shoes. Parts are billed separately."},{"id":"chain","name":"Chain and sprocket","price":600,"detail":"Fit a matched chain and sprocket set. The old sprocket is not reused."},{"id":"battery","name":"Battery and charging test","price":400,"detail":"Fit the battery and check the charging before you leave."},{"id":"inspect","name":"Pre-buy inspection","price":1200,"detail":"A short written report on a used bike or small car."}]'::jsonb,
  updated_at = now()
where slug = 'koteshwor'
  and blurb = 'Branded bay for bikes and small cars. Labour is listed. Parts come from the Nepal Auto World cage, not a drawer of unmarked boxes.';

update garages
set
  blurb = 'Same labour prices as the Kathmandu garage. Book a time, or ask for a call.',
  services = '[{"id":"service","name":"Periodic service","price":1500,"detail":"Oil and filter change, chain oil, and a written list of the work."},{"id":"brake","name":"Brake job","price":800,"detail":"Fit pads or shoes. Parts are billed separately."},{"id":"chain","name":"Chain and sprocket","price":600,"detail":"Fit a matched chain and sprocket set. The old sprocket is not reused."},{"id":"battery","name":"Battery and charging test","price":400,"detail":"Fit the battery and check the charging before you leave."},{"id":"inspect","name":"Pre-buy inspection","price":1200,"detail":"A short written report on a used bike or small car."}]'::jsonb,
  updated_at = now()
where slug = 'pokhara'
  and blurb = 'Same service menu and the same labour card as Kathmandu. The bay, not a random workshop, owns the job.';

update garages
set
  blurb = 'Workshop for highway bikes and small cars. Book a time, or leave your number for a call.',
  services = '[{"id":"service","name":"Periodic service","price":1500,"detail":"Oil and filter change, chain oil, and a written list of the work."},{"id":"brake","name":"Brake job","price":800,"detail":"Fit pads or shoes. Parts are billed separately."},{"id":"chain","name":"Chain and sprocket","price":600,"detail":"Fit a matched chain and sprocket set. The old sprocket is not reused."},{"id":"battery","name":"Battery and charging test","price":400,"detail":"Fit the battery and check the charging before you leave."},{"id":"inspect","name":"Pre-buy inspection","price":1200,"detail":"A short written report on a used bike or small car."}]'::jsonb,
  updated_at = now()
where slug = 'butwal'
  and blurb = 'Corridor garage for highway bikes and small-car traffic. Book a slot, or ask the bay to call.';
