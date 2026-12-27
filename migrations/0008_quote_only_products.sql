-- Quote-only listings keep a stable slug and SKU before a supplier price exists.
-- A later price update writes cost and selling price on the same row.
-- Existing priced products are unchanged. Null price means "price on request".

alter table products alter column price_paisa drop not null;

alter table products drop constraint if exists products_price_chk;
alter table products add constraint products_price_chk check (
  price_paisa is null or (price_paisa > 0 and price_paisa <= 100000000)
);
