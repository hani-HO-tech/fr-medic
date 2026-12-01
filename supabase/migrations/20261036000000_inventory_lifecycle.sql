create type public.stock_reservation_status as enum ('ACTIVE', 'RELEASED', 'CONSUMED');
create type public.inventory_movement_type as enum ('RESERVED', 'RESERVATION_RELEASED', 'DELIVERED', 'ADJUSTMENT', 'RETURN_RECEIVED');

create table public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  order_item_id uuid not null unique references public.order_items(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  variant_id uuid,
  quantity integer not null check (quantity between 1 and 99),
  status public.stock_reservation_status not null default 'ACTIVE',
  review_after timestamptz not null,
  created_at timestamptz not null default now(),
  released_at timestamptz,
  consumed_at timestamptz,
  constraint stock_reservations_variant_product_fk
    foreign key (variant_id, product_id)
    references public.product_variants(id, product_id)
    on delete restrict,
  constraint stock_reservations_terminal_timestamp check (
    (status = 'ACTIVE' and released_at is null and consumed_at is null)
    or (status = 'RELEASED' and released_at is not null and consumed_at is null)
    or (status = 'CONSUMED' and consumed_at is not null and released_at is null)
  )
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  inventory_level_id uuid not null references public.inventory_levels(id) on delete restrict,
  order_id uuid references public.orders(id) on delete restrict,
  reservation_id uuid references public.stock_reservations(id) on delete restrict,
  movement_type public.inventory_movement_type not null,
  on_hand_delta integer not null default 0,
  reserved_delta integer not null default 0,
  actor_id uuid,
  note text,
  created_at timestamptz not null default now(),
  constraint inventory_movements_nonempty check (on_hand_delta <> 0 or reserved_delta <> 0)
);

create index stock_reservations_review_idx
  on public.stock_reservations(review_after)
  where status = 'ACTIVE';
create index stock_reservations_order_idx on public.stock_reservations(order_id);
create index inventory_movements_order_idx on public.inventory_movements(order_id, created_at);
create index inventory_movements_level_idx on public.inventory_movements(inventory_level_id, created_at);

alter table public.stock_reservations enable row level security;
alter table public.inventory_movements enable row level security;

create function public.confirm_guest_order(
  p_order_id uuid,
  p_actor_id uuid,
  p_confirmed_shipping_fee numeric,
  p_review_after timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  current_order public.orders%rowtype;
  order_line record;
  inventory_row public.inventory_levels%rowtype;
  reservation_id uuid;
begin
  if p_actor_id is null or p_confirmed_shipping_fee is null or p_confirmed_shipping_fee <= 0 or p_review_after <= now() then
    raise exception using errcode = '22023', message = 'Invalid confirmation details';
  end if;

  select * into current_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception using errcode = '22023', message = 'Order is unavailable';
  end if;

  if current_order.status = 'CONFIRMED'
    and current_order.shipping_fee_confirmed = p_confirmed_shipping_fee
  then
    return jsonb_build_object('orderReference', current_order.order_reference, 'status', current_order.status, 'replayed', true);
  end if;

  if current_order.status <> 'PENDING_CONFIRMATION' then
    raise exception using errcode = '22023', message = 'Order cannot be confirmed from its current status';
  end if;

  for order_line in
    select item.*
    from public.order_items as item
    where item.order_id = p_order_id
    order by item.product_id, item.variant_id nulls first, item.id
  loop
    select * into inventory_row
    from public.inventory_levels as inventory
    where inventory.product_id = order_line.product_id
      and inventory.variant_id is not distinct from order_line.variant_id
    for update;

    if not found or inventory_row.on_hand_stock - inventory_row.reserved_stock < order_line.quantity then
      raise exception using errcode = '22023', message = 'Insufficient available stock to confirm order';
    end if;

    insert into public.stock_reservations (
      order_id, order_item_id, product_id, variant_id, quantity, review_after
    ) values (
      p_order_id, order_line.id, order_line.product_id, order_line.variant_id, order_line.quantity, p_review_after
    ) returning id into reservation_id;

    update public.inventory_levels
    set reserved_stock = reserved_stock + order_line.quantity
    where id = inventory_row.id;

    insert into public.inventory_movements (
      inventory_level_id, order_id, reservation_id, movement_type,
      on_hand_delta, reserved_delta, actor_id, note
    ) values (
      inventory_row.id, p_order_id, reservation_id, 'RESERVED', 0, order_line.quantity,
      p_actor_id, 'Order confirmed; stock reserved'
    );
  end loop;

  update public.orders
  set status = 'CONFIRMED',
      shipping_fee_status = 'CONFIRMED',
      shipping_fee_confirmed = p_confirmed_shipping_fee,
      total_amount = item_subtotal + p_confirmed_shipping_fee,
      confirmed_at = now()
  where id = p_order_id;

  insert into public.order_status_history (order_id, status, actor_id, note)
  values (p_order_id, 'CONFIRMED', p_actor_id, 'Order confirmed and stock reserved');

  return jsonb_build_object(
    'orderReference', current_order.order_reference,
    'status', 'CONFIRMED',
    'shippingFeeConfirmed', p_confirmed_shipping_fee,
    'totalAmount', current_order.item_subtotal + p_confirmed_shipping_fee,
    'replayed', false
  );
end;
$fn$;

create function public.release_order_reservations(
  p_order_id uuid,
  p_actor_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  current_order public.orders%rowtype;
  reservation record;
  released_count integer := 0;
begin
  if p_actor_id is null or length(btrim(coalesce(p_reason, ''))) not between 3 and 1000 then
    raise exception using errcode = '22023', message = 'A manager and resolution note are required';
  end if;

  select * into current_order from public.orders where id = p_order_id for update;
  if not found or current_order.status not in ('CANCELLED', 'DELIVERY_FAILED') then
    raise exception using errcode = '22023', message = 'Reservation release requires a resolved cancellation or delivery failure';
  end if;

  for reservation in
    select stock_reservation.*, inventory.id as inventory_id
    from public.stock_reservations as stock_reservation
    join public.inventory_levels as inventory
      on inventory.product_id = stock_reservation.product_id
      and inventory.variant_id is not distinct from stock_reservation.variant_id
    where stock_reservation.order_id = p_order_id
      and stock_reservation.status = 'ACTIVE'
    order by stock_reservation.product_id, stock_reservation.variant_id nulls first
    for update of inventory, stock_reservation
  loop
    update public.inventory_levels
    set reserved_stock = reserved_stock - reservation.quantity
    where id = reservation.inventory_id
      and reserved_stock >= reservation.quantity;

    if not found then
      raise exception using errcode = '23514', message = 'Inventory reservation ledger is inconsistent';
    end if;

    update public.stock_reservations
    set status = 'RELEASED', released_at = now()
    where id = reservation.id;

    insert into public.inventory_movements (
      inventory_level_id, order_id, reservation_id, movement_type,
      on_hand_delta, reserved_delta, actor_id, note
    ) values (
      reservation.inventory_id, p_order_id, reservation.id, 'RESERVATION_RELEASED',
      0, -reservation.quantity, p_actor_id, btrim(p_reason)
    );
    released_count := released_count + 1;
  end loop;

  return jsonb_build_object('orderReference', current_order.order_reference, 'releasedReservations', released_count);
end;
$fn$;

create function public.mark_order_delivered(p_order_id uuid, p_actor_id uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  current_order public.orders%rowtype;
  reservation record;
  delivered_count integer := 0;
begin
  if p_actor_id is null then
    raise exception using errcode = '22023', message = 'An administrator actor is required';
  end if;

  select * into current_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception using errcode = '22023', message = 'Order is unavailable';
  end if;
  if current_order.status = 'DELIVERED' then
    return jsonb_build_object('orderReference', current_order.order_reference, 'status', 'DELIVERED', 'replayed', true);
  end if;
  if current_order.status <> 'IN_DELIVERY' then
    raise exception using errcode = '22023', message = 'Order is not in delivery';
  end if;

  for reservation in
    select stock_reservation.*, inventory.id as inventory_id, inventory.on_hand_stock, inventory.reserved_stock
    from public.stock_reservations as stock_reservation
    join public.inventory_levels as inventory
      on inventory.product_id = stock_reservation.product_id
      and inventory.variant_id is not distinct from stock_reservation.variant_id
    where stock_reservation.order_id = p_order_id
      and stock_reservation.status = 'ACTIVE'
    order by stock_reservation.product_id, stock_reservation.variant_id nulls first
    for update of inventory, stock_reservation
  loop
    if reservation.on_hand_stock < reservation.quantity or reservation.reserved_stock < reservation.quantity then
      raise exception using errcode = '23514', message = 'Inventory reservation ledger is inconsistent';
    end if;

    update public.inventory_levels
    set on_hand_stock = on_hand_stock - reservation.quantity,
        reserved_stock = reserved_stock - reservation.quantity
    where id = reservation.inventory_id;

    update public.stock_reservations
    set status = 'CONSUMED', consumed_at = now()
    where id = reservation.id;

    insert into public.inventory_movements (
      inventory_level_id, order_id, reservation_id, movement_type,
      on_hand_delta, reserved_delta, actor_id, note
    ) values (
      reservation.inventory_id, p_order_id, reservation.id, 'DELIVERED',
      -reservation.quantity, -reservation.quantity, p_actor_id, nullif(btrim(p_note), '')
    );
    delivered_count := delivered_count + 1;
  end loop;

  if delivered_count = 0 then
    raise exception using errcode = '23514', message = 'No active stock reservations exist for this order';
  end if;

  update public.orders set status = 'DELIVERED' where id = p_order_id;
  insert into public.order_status_history (order_id, status, actor_id, note)
  values (p_order_id, 'DELIVERED', p_actor_id, nullif(btrim(p_note), ''));

  return jsonb_build_object('orderReference', current_order.order_reference, 'status', 'DELIVERED', 'consumedReservations', delivered_count, 'replayed', false);
end;
$fn$;

revoke all on function public.confirm_guest_order(uuid, uuid, numeric, timestamptz) from public, anon, authenticated;
revoke all on function public.release_order_reservations(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.mark_order_delivered(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.confirm_guest_order(uuid, uuid, numeric, timestamptz) to service_role;
grant execute on function public.release_order_reservations(uuid, uuid, text) to service_role;
grant execute on function public.mark_order_delivered(uuid, uuid, text) to service_role;

revoke all on table public.stock_reservations, public.inventory_movements from anon, authenticated;