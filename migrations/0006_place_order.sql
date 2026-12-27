-- Checkout reserves stock, allocates the order code, and writes the COD bill
-- inside one function call. The Worker can then place an order in a single
-- round trip instead of opening a session and waiting on each statement.

create or replace function place_shop_order(
  p_id text,
  p_status text,
  p_fulfillment text,
  p_payment_method text,
  p_payment_status text,
  p_name text,
  p_phone text,
  p_address text,
  p_zone text,
  p_pan text,
  p_subtotal integer,
  p_shipping integer,
  p_taxable integer,
  p_vat integer,
  p_total integer,
  p_lines jsonb,
  p_slugs text[],
  p_qtys integer[],
  p_catalog_stock integer[],
  p_names text[],
  p_cod boolean,
  p_payment_id text,
  p_invoice_id text,
  p_seller_name text,
  p_seller_address text,
  p_seller_pan text,
  p_fiscal_year text
) returns table (
  code text,
  created_at timestamptz,
  invoice_number text
)
language plpgsql
set search_path = public
as $$
declare
  v_index integer;
  v_stock integer;
  v_available boolean;
  v_sequence integer;
  v_code text;
  v_created timestamptz;
  v_invoice text;
begin
  if p_slugs is null or p_qtys is null or array_length(p_slugs, 1) is null then
    raise exception 'Your dispatch list is empty.';
  end if;
  if array_length(p_slugs, 1) <> array_length(p_qtys, 1)
     or array_length(p_slugs, 1) <> array_length(p_catalog_stock, 1)
     or array_length(p_slugs, 1) <> array_length(p_names, 1) then
    raise exception 'A line in the dispatch list is invalid.';
  end if;

  for v_index in 1 .. array_length(p_slugs, 1) loop
    if p_qtys[v_index] is null or p_qtys[v_index] <= 0 then
      raise exception 'Quantity for % is invalid.', p_names[v_index];
    end if;

    insert into inventory (slug, stock, available)
    values (p_slugs[v_index], greatest(p_catalog_stock[v_index], 0), true)
    on conflict (slug) do nothing;

    select inventory.stock, inventory.available
      into v_stock, v_available
    from inventory
    where inventory.slug = p_slugs[v_index]
    for update;

    if not found or v_available is not true or v_stock <= 0 then
      raise exception '% is out of stock.', p_names[v_index];
    end if;
    if p_qtys[v_index] > v_stock then
      raise exception 'Only % of % are in stock.', v_stock, p_names[v_index];
    end if;

    update inventory
    set stock = inventory.stock - p_qtys[v_index],
        updated_at = now()
    where inventory.slug = p_slugs[v_index]
      and inventory.available = true
      and inventory.stock >= p_qtys[v_index];

    if not found then
      raise exception '% is out of stock.', p_names[v_index];
    end if;
  end loop;

  update order_counter
  set last_number = last_number + 1
  where id = 1
  returning last_number into v_sequence;

  if v_sequence is null then
    raise exception 'Order counter is missing';
  end if;

  v_code := 'BT-' || v_sequence::text;

  insert into orders (
    id, code, status, fulfillment, payment_method, payment_status,
    customer_name, phone, address, zone, buyer_pan,
    subtotal_paisa, shipping_paisa, taxable_paisa, vat_paisa, total_paisa, lines
  ) values (
    p_id, v_code, p_status, p_fulfillment, p_payment_method, p_payment_status,
    p_name, p_phone, p_address, p_zone, p_pan,
    p_subtotal, p_shipping, p_taxable, p_vat, p_total, p_lines
  )
  returning orders.created_at into v_created;

  if p_cod then
    insert into payments (id, order_id, provider, provider_ref, amount_paisa, status)
    values (p_payment_id, p_id, 'cod', v_code, p_total, 'initiated');

    v_invoice := 'PF-' || v_code;
    insert into invoices (
      id, order_id, invoice_number, fiscal_year, kind,
      seller_name, seller_address, seller_pan,
      buyer_name, buyer_phone, buyer_address, buyer_pan,
      taxable_paisa, vat_paisa, shipping_paisa, total_paisa,
      payment_method, payment_status
    ) values (
      p_invoice_id, p_id, v_invoice, p_fiscal_year, 'proforma',
      p_seller_name, p_seller_address, p_seller_pan,
      p_name, p_phone, p_address, p_pan,
      p_taxable, p_vat, p_shipping, p_total,
      p_payment_method, p_payment_status
    );
  end if;

  code := v_code;
  created_at := v_created;
  invoice_number := v_invoice;
  return next;
end;
$$;
