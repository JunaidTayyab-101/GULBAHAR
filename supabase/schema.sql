-- =====================================================================
-- GULBAHAR — premium botanical e-commerce (Pakistan, PKR)
-- Supabase / Postgres schema. Run this FIRST in the SQL Editor,
-- then run seed.sql. Safe to re-run (IF NOT EXISTS / DROP POLICY).
--
-- Security model:
--   * Only the anon key is used anywhere (frontend + Express server).
--     The server forwards each user's JWT, so RLS decides access.
--   * There is NO direct INSERT policy on orders / order_items.
--     The only way to create an order is the atomic place_order()
--     RPC below, which locks product rows, enforces stock exactly,
--     deducts, and computes totals server-side in one transaction.
--   * Coupons and guest order tracking are also RPC-only, so those
--     tables are never publicly readable.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null unique,
  full_name  text,
  role       text not null default 'customer'
             check (role in ('admin', 'editor', 'viewer', 'customer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  image_url   text,
  sort_order  int  not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid references public.categories (id) on delete set null,
  name             text not null,
  slug             text not null unique,
  latin_name       text,
  price_pkr        int  not null check (price_pkr >= 0),
  compare_at_pkr   int  check (compare_at_pkr is null or compare_at_pkr >= 0),
  stock            int  not null default 0 check (stock >= 0),
  -- When true: no stock limit, no deduction, never sold out.
  unlimited_orders boolean not null default false,
  -- e.g. [{"label":"Small packet","seeds":50},{"label":"Large packet","seeds":200}]
  packet_sizes     jsonb not null default '[]'::jsonb,
  season           text,
  germination      text,
  flowering        text,
  sunlight         text,
  watering         text,
  description      text,
  badge            text,
  rating           numeric(2,1) check (rating is null or (rating >= 0 and rating <= 5)),
  image_url        text,
  is_best_seller   boolean not null default false,
  is_visible       boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url        text not null,
  alt        text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id                      uuid primary key default gen_random_uuid(),
  order_number            text not null unique,
  user_id                 uuid references auth.users (id) on delete set null,
  customer_name           text not null,
  customer_email          text,
  customer_phone          text not null,
  address                 text not null,
  city                    text not null,
  notes                   text,
  status                  text not null default 'pending'
                          check (status in ('pending', 'confirmed', 'on_the_way', 'delivered', 'cancelled')),
  payment_method          text not null default 'cod'
                          check (payment_method in ('cod', 'bank')),
  subtotal_pkr            int not null check (subtotal_pkr >= 0),
  delivery_pkr            int not null default 0 check (delivery_pkr >= 0),
  discount_pkr            int not null default 0 check (discount_pkr >= 0),
  total_pkr               int not null check (total_pkr >= 0),
  coupon_code             text,
  admin_message           text,
  estimated_delivery_days text,
  dispatched_at           timestamptz,
  delivered_at            timestamptz,
  cancelled_at            timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table if not exists public.order_items (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public.orders (id) on delete cascade,
  product_id     uuid references public.products (id) on delete set null,
  product_name   text not null,
  packet_size    text,
  unit_price_pkr int not null check (unit_price_pkr >= 0),
  quantity       int not null check (quantity > 0),
  line_total_pkr int not null check (line_total_pkr >= 0),
  created_at     timestamptz not null default now()
);

create table if not exists public.coupons (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique,
  discount_percent  int not null check (discount_percent between 1 and 100),
  min_subtotal_pkr  int not null default 0 check (min_subtotal_pkr >= 0),
  is_active         boolean not null default true,
  starts_at         timestamptz,
  expires_at        timestamptz,
  usage_limit       int check (usage_limit is null or usage_limit > 0),
  used_count        int not null default 0 check (used_count >= 0),
  first_order_only  boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table if not exists public.reviews (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  user_id       uuid references auth.users (id) on delete set null,
  customer_name text not null,
  rating        int not null check (rating between 1 and 5),
  title         text,
  body          text,
  is_approved   boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.testimonials (
  id            uuid primary key default gen_random_uuid(),
  customer_name text not null,
  city          text,
  quote         text not null,
  rating        int check (rating is null or rating between 1 and 5),
  is_visible    boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.guides (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  excerpt      text,
  body         text,
  image_url    text,
  category     text,
  read_minutes int,
  is_visible   boolean not null default true,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.team_invites (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  role       text not null check (role in ('admin', 'editor', 'viewer')),
  invited_by uuid references public.profiles (id) on delete set null,
  status     text not null default 'pending'
             check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category   on public.products (category_id);
create index if not exists idx_products_visible    on public.products (is_visible, sort_order);
create index if not exists idx_product_images_prod on public.product_images (product_id, sort_order);
create index if not exists idx_orders_user         on public.orders (user_id, created_at desc);
create index if not exists idx_orders_status       on public.orders (status, created_at desc);
create index if not exists idx_order_items_order   on public.order_items (order_id);
create index if not exists idx_reviews_product     on public.reviews (product_id, is_approved);
create index if not exists idx_profiles_role       on public.profiles (role);

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_editor_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'editor'), false);
$$;

create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'editor', 'viewer'), false);
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','categories','products','orders','coupons','reviews',
    'testimonials','guides','settings','team_invites'
  ] loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I', t, t);
    execute format(
      'create trigger trg_%s_updated_at before update on public.%I
       for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- A customer may edit their own profile row, but never their role/email.
-- Only an admin (Team page) may change roles.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null only for direct database access (SQL Editor /
  -- migrations), which is how the FIRST admin is promoted; API callers
  -- always carry a uid, so customers still cannot promote themselves.
  if (new.role is distinct from old.role or new.email is distinct from old.email)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'FORBIDDEN:only an admin can change role or email';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_role on public.profiles;
create trigger trg_profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_images enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.coupons        enable row level security;
alter table public.reviews        enable row level security;
alter table public.testimonials   enable row level security;
alter table public.guides         enable row level security;
alter table public.settings       enable row level security;
alter table public.team_invites   enable row level security;

-- Base table privileges; RLS policies below decide row access.
grant select, insert, update, delete on all tables in schema public to anon, authenticated;

-- profiles: own row; staff can read all (Admin/Team); admin full access.
drop policy if exists profiles_select_own   on public.profiles;
drop policy if exists profiles_select_staff on public.profiles;
drop policy if exists profiles_update_own   on public.profiles;
drop policy if exists profiles_admin_all    on public.profiles;
create policy profiles_select_own   on public.profiles for select using (id = auth.uid());
create policy profiles_select_staff on public.profiles for select using (public.is_team_member());
create policy profiles_update_own   on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_all    on public.profiles for all
  using (public.is_admin()) with check (public.is_admin());

-- categories / products / testimonials / guides:
-- public reads visible rows; staff reads all; editor+admin write; admin deletes.
do $$
declare t text;
begin
  foreach t in array array['categories','products','testimonials','guides'] loop
    execute format('drop policy if exists %s_public_read  on public.%I', t, t);
    execute format('drop policy if exists %s_staff_read   on public.%I', t, t);
    execute format('drop policy if exists %s_editor_write on public.%I', t, t);
    execute format('drop policy if exists %s_editor_update on public.%I', t, t);
    execute format('drop policy if exists %s_admin_all    on public.%I', t, t);
    execute format(
      'create policy %s_public_read on public.%I for select using (is_visible)', t, t);
    execute format(
      'create policy %s_staff_read on public.%I for select using (public.is_team_member())', t, t);
    execute format(
      'create policy %s_editor_write on public.%I for insert with check (public.is_editor_or_admin())', t, t);
    execute format(
      'create policy %s_editor_update on public.%I for update
       using (public.is_editor_or_admin()) with check (public.is_editor_or_admin())', t, t);
    execute format(
      'create policy %s_admin_all on public.%I for all
       using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;
-- product_images: public when the product is visible; editor writes.
drop policy if exists product_images_public_read  on public.product_images;
drop policy if exists product_images_staff_read   on public.product_images;
drop policy if exists product_images_editor_write on public.product_images;
drop policy if exists product_images_admin_all    on public.product_images;
create policy product_images_public_read on public.product_images for select
  using (exists (select 1 from public.products p
                 where p.id = product_id and p.is_visible));
create policy product_images_staff_read on public.product_images for select
  using (public.is_team_member());
create policy product_images_editor_write on public.product_images for all
  using (public.is_editor_or_admin()) with check (public.is_editor_or_admin());
create policy product_images_admin_all on public.product_images for all
  using (public.is_admin()) with check (public.is_admin());

-- orders: customers read their own; staff read all; ONLY admin updates.
-- No INSERT/DELETE policy on purpose — place_order() is the only way in.
drop policy if exists orders_select_own   on public.orders;
drop policy if exists orders_select_staff on public.orders;
drop policy if exists orders_admin_update on public.orders;
create policy orders_select_own   on public.orders for select using (user_id = auth.uid());
create policy orders_select_staff on public.orders for select using (public.is_team_member());
create policy orders_admin_update on public.orders for update
  using (public.is_admin()) with check (public.is_admin());

-- order_items: readable with their order; no direct writes at all.
drop policy if exists order_items_select_own   on public.order_items;
drop policy if exists order_items_select_staff on public.order_items;
create policy order_items_select_own on public.order_items for select
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = auth.uid()));
create policy order_items_select_staff on public.order_items for select
  using (public.is_team_member());

-- coupons: staff read, admin writes. Public validation via RPC only.
drop policy if exists coupons_staff_read on public.coupons;
drop policy if exists coupons_admin_all  on public.coupons;
create policy coupons_staff_read on public.coupons for select using (public.is_team_member());
create policy coupons_admin_all  on public.coupons for all
  using (public.is_admin()) with check (public.is_admin());

-- reviews: public reads approved; anyone may submit (unapproved);
-- editor/admin moderate; admin deletes.
drop policy if exists reviews_public_read  on public.reviews;
drop policy if exists reviews_own_read     on public.reviews;
drop policy if exists reviews_staff_read   on public.reviews;
drop policy if exists reviews_insert       on public.reviews;
drop policy if exists reviews_editor_update on public.reviews;
drop policy if exists reviews_admin_all    on public.reviews;
create policy reviews_public_read on public.reviews for select using (is_approved);
create policy reviews_own_read    on public.reviews for select using (user_id = auth.uid());
create policy reviews_staff_read  on public.reviews for select using (public.is_team_member());
create policy reviews_insert      on public.reviews for insert
  with check (is_approved = false and (user_id is null or user_id = auth.uid()));
create policy reviews_editor_update on public.reviews for update
  using (public.is_editor_or_admin()) with check (public.is_editor_or_admin());
create policy reviews_admin_all on public.reviews for all
  using (public.is_admin()) with check (public.is_admin());

-- settings: public read (storefront copy/fees), admin writes.
drop policy if exists settings_public_read on public.settings;
drop policy if exists settings_admin_all   on public.settings;
create policy settings_public_read on public.settings for select using (true);
create policy settings_admin_all   on public.settings for all
  using (public.is_admin()) with check (public.is_admin());

-- team_invites: staff read; invitee can see their own; admin manages.
drop policy if exists team_invites_staff_read on public.team_invites;
drop policy if exists team_invites_own_read   on public.team_invites;
drop policy if exists team_invites_admin_all  on public.team_invites;
create policy team_invites_staff_read on public.team_invites for select
  using (public.is_team_member());
create policy team_invites_own_read on public.team_invites for select
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy team_invites_admin_all on public.team_invites for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Coupon validation (public, RPC-only)
-- ---------------------------------------------------------------------

create or replace function public.validate_coupon(
  p_code text,
  p_subtotal_pkr int
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_coupon public.coupons;
begin
  select * into v_coupon
  from public.coupons
  where upper(code) = upper(trim(coalesce(p_code, '')));

  if not found or not v_coupon.is_active then
    return jsonb_build_object('valid', false, 'reason', 'Coupon code is not valid');
  end if;
  if v_coupon.starts_at is not null and now() < v_coupon.starts_at then
    return jsonb_build_object('valid', false, 'reason', 'This coupon is not active yet');
  end if;
  if v_coupon.expires_at is not null and now() > v_coupon.expires_at then
    return jsonb_build_object('valid', false, 'reason', 'This coupon has expired');
  end if;
  if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
    return jsonb_build_object('valid', false, 'reason', 'This coupon has reached its usage limit');
  end if;
  if coalesce(p_subtotal_pkr, 0) < v_coupon.min_subtotal_pkr then
    return jsonb_build_object(
      'valid', false,
      'reason', format('Minimum order Rs %s for %s', v_coupon.min_subtotal_pkr, v_coupon.code),
      'min_subtotal_pkr', v_coupon.min_subtotal_pkr);
  end if;

  return jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'discount_percent', v_coupon.discount_percent,
    'discount_pkr', floor(coalesce(p_subtotal_pkr, 0) * v_coupon.discount_percent / 100.0)::int,
    'min_subtotal_pkr', v_coupon.min_subtotal_pkr);
end;
$$;

-- ---------------------------------------------------------------------
-- place_order — atomic stock enforcement + totals + order insert.
--
-- Stock rule (exact): stock 5, order 3 OK -> 2 left; order 3 refused;
-- order 2 OK -> 0 left; stock 0 refused. unlimited_orders products
-- are exempt (no check, no deduction). Any failure raises and the
-- whole transaction rolls back — no partial deduction, no order row.
-- Prices/totals always come from the database, never the client.
-- Delivery Rs 350, free when (subtotal - discount) >= Rs 5,000.
-- ---------------------------------------------------------------------

create or replace function public.place_order(
  p_items jsonb,
  p_customer jsonb,
  p_payment_method text default 'cod',
  p_coupon_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_line       record;
  v_product    public.products;
  v_coupon     public.coupons;
  v_order      public.orders;
  v_subtotal   int := 0;
  v_discount   int := 0;
  v_delivery   int;
  v_order_number text;
  v_items      jsonb := '[]'::jsonb;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_ORDER:at least one item is required';
  end if;
  if coalesce(trim(p_customer ->> 'name'), '') = ''
     or coalesce(trim(p_customer ->> 'phone'), '') = ''
     or coalesce(trim(p_customer ->> 'address'), '') = ''
     or coalesce(trim(p_customer ->> 'city'), '') = '' then
    raise exception 'INVALID_CUSTOMER:name, phone, address and city are required';
  end if;
  if coalesce(p_payment_method, 'cod') not in ('cod', 'bank') then
    raise exception 'INVALID_PAYMENT_METHOD:cod or bank';
  end if;

  -- Refuse malformed lines outright instead of silently dropping them.
  if exists (
    select 1 from jsonb_array_elements(p_items) as elem
    where coalesce(elem ->> 'product_id', '') !~ '^[0-9a-fA-F-]{36}$'
       or coalesce(elem ->> 'quantity', '')   !~ '^[0-9]+$'
       or (elem ->> 'quantity')::int <= 0
  ) then
    raise exception 'INVALID_ITEMS:each item needs a product_id and a positive quantity';
  end if;

  -- Aggregate duplicate lines (same product + packet size) and process
  -- in product_id order so concurrent orders lock rows in the same
  -- order and cannot deadlock. Each line is checked against the
  -- CURRENT stock and deducted immediately, inside this transaction,
  -- so split lines (3 + 3 against stock 5) are refused on line two.
  for v_line in
    select (elem ->> 'product_id')::uuid        as product_id,
           sum((elem ->> 'quantity')::int)      as quantity,
           nullif(elem ->> 'packet_size', '')   as packet_size
    from jsonb_array_elements(p_items) as elem
    where (elem ->> 'product_id') ~ '^[0-9a-fA-F-]{36}$'
      and (elem ->> 'quantity')   ~ '^[0-9]+$'
      and (elem ->> 'quantity')::int > 0
    group by 1, 3
    order by 1
  loop
    select * into v_product
    from public.products
    where id = v_line.product_id
    for update;

    if not found or not v_product.is_visible then
      raise exception 'PRODUCT_NOT_FOUND:%', v_line.product_id;
    end if;

    if not v_product.unlimited_orders and v_product.stock < v_line.quantity then
      raise exception 'INSUFFICIENT_STOCK:%:%', v_product.stock, v_product.name;
    end if;

    if not v_product.unlimited_orders then
      update public.products
      set stock = stock - v_line.quantity
      where id = v_product.id;
    end if;

    v_subtotal := v_subtotal + v_product.price_pkr * v_line.quantity;
    v_items := v_items || jsonb_build_object(
      'product_id',     v_product.id,
      'product_name',   v_product.name,
      'packet_size',    v_line.packet_size,
      'unit_price_pkr', v_product.price_pkr,
      'quantity',       v_line.quantity,
      'line_total_pkr', v_product.price_pkr * v_line.quantity);
  end loop;

  -- Every submitted line must have been valid (bad ids/quantities
  -- were filtered out above; refuse rather than silently drop them).
  if jsonb_array_length(v_items) = 0 then
    raise exception 'INVALID_ITEMS:no valid product lines';
  end if;

  -- Coupon: locked, fully validated, usage counted in this transaction.
  if coalesce(trim(p_coupon_code), '') <> '' then
    select * into v_coupon
    from public.coupons
    where upper(code) = upper(trim(p_coupon_code))
    for update;

    if not found or not v_coupon.is_active then
      raise exception 'INVALID_COUPON:Coupon code is not valid';
    end if;
    if v_coupon.starts_at is not null and now() < v_coupon.starts_at then
      raise exception 'INVALID_COUPON:This coupon is not active yet';
    end if;
    if v_coupon.expires_at is not null and now() > v_coupon.expires_at then
      raise exception 'INVALID_COUPON:This coupon has expired';
    end if;
    if v_coupon.usage_limit is not null
       and v_coupon.used_count >= v_coupon.usage_limit then
      raise exception 'INVALID_COUPON:This coupon has reached its usage limit';
    end if;
    if v_subtotal < v_coupon.min_subtotal_pkr then
      raise exception 'INVALID_COUPON:Minimum order Rs % for %',
        v_coupon.min_subtotal_pkr, v_coupon.code;
    end if;
    if v_coupon.first_order_only and exists (
      select 1 from public.orders o
      where o.status <> 'cancelled'
        and ((auth.uid() is not null and o.user_id = auth.uid())
             or o.customer_phone = trim(p_customer ->> 'phone'))
    ) then
      raise exception 'INVALID_COUPON:This coupon is for first orders only';
    end if;

    v_discount := floor(v_subtotal * v_coupon.discount_percent / 100.0)::int;
    update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
  end if;

  v_delivery := case when v_subtotal - v_discount >= 5000 then 0 else 350 end;

  loop
    v_order_number := 'GB-' || to_char(now(), 'YYMMDD') || '-'
      || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (
      select 1 from public.orders where order_number = v_order_number);
  end loop;

  insert into public.orders (
    order_number, user_id, customer_name, customer_email, customer_phone,
    address, city, notes, status, payment_method,
    subtotal_pkr, delivery_pkr, discount_pkr, total_pkr, coupon_code)
  values (
    v_order_number,
    auth.uid(),
    trim(p_customer ->> 'name'),
    nullif(trim(coalesce(p_customer ->> 'email', '')), ''),
    trim(p_customer ->> 'phone'),
    trim(p_customer ->> 'address'),
    trim(p_customer ->> 'city'),
    nullif(trim(coalesce(p_customer ->> 'notes', '')), ''),
    'pending',
    coalesce(p_payment_method, 'cod'),
    v_subtotal, v_delivery, v_discount,
    v_subtotal - v_discount + v_delivery,
    case when v_coupon.id is null then null else v_coupon.code end)
  returning * into v_order;

  insert into public.order_items (
    order_id, product_id, product_name, packet_size,
    unit_price_pkr, quantity, line_total_pkr)
  select v_order.id,
         (item ->> 'product_id')::uuid,
         item ->> 'product_name',
         item ->> 'packet_size',
         (item ->> 'unit_price_pkr')::int,
         (item ->> 'quantity')::int,
         (item ->> 'line_total_pkr')::int
  from jsonb_array_elements(v_items) as item;

  select coalesce(jsonb_agg(to_jsonb(oi) order by oi.created_at), '[]'::jsonb)
    into v_items
  from public.order_items oi
  where oi.order_id = v_order.id;

  return to_jsonb(v_order) || jsonb_build_object('items', v_items);
end;
$$;

-- ---------------------------------------------------------------------
-- cancel_order — restores stock exactly once (idempotent).
-- Admin, or the customer who placed the order.
-- ---------------------------------------------------------------------

create or replace function public.cancel_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_items jsonb;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return null;
  end if;
  if not public.is_admin()
     and (v_order.user_id is null or v_order.user_id <> auth.uid()) then
    return null; -- do not leak other customers' orders
  end if;

  if v_order.status = 'delivered' then
    raise exception 'CANNOT_CANCEL_DELIVERED';
  end if;

  if v_order.status <> 'cancelled' then
    update public.products p
    set stock = p.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = v_order.id
      and oi.product_id = p.id
      and not p.unlimited_orders;

    -- Give the coupon use back too, so a cancelled order does not
    -- burn a limited coupon.
    if v_order.coupon_code is not null then
      update public.coupons
      set used_count = greatest(used_count - 1, 0)
      where upper(code) = upper(v_order.coupon_code);
    end if;

    update public.orders
    set status = 'cancelled', cancelled_at = now()
    where id = v_order.id
    returning * into v_order;
  end if;

  select coalesce(jsonb_agg(to_jsonb(oi) order by oi.created_at), '[]'::jsonb)
    into v_items
  from public.order_items oi
  where oi.order_id = v_order.id;

  return to_jsonb(v_order) || jsonb_build_object('items', v_items);
end;
$$;

-- ---------------------------------------------------------------------
-- track_order — guest tracking by order_number + phone (RPC-only,
-- returns a curated view, never the full customer record).
-- ---------------------------------------------------------------------

create or replace function public.track_order(
  p_order_number text,
  p_phone text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_items jsonb;
begin
  select * into v_order
  from public.orders
  where upper(order_number) = upper(trim(coalesce(p_order_number, '')))
    and regexp_replace(customer_phone, '\D', '', 'g')
        = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'product_name', oi.product_name,
           'packet_size', oi.packet_size,
           'unit_price_pkr', oi.unit_price_pkr,
           'quantity', oi.quantity,
           'line_total_pkr', oi.line_total_pkr)
         order by oi.created_at), '[]'::jsonb)
    into v_items
  from public.order_items oi
  where oi.order_id = v_order.id;

  return jsonb_build_object(
    'order_number', v_order.order_number,
    'status', v_order.status,
    'payment_method', v_order.payment_method,
    'customer_name', v_order.customer_name,
    'city', v_order.city,
    'subtotal_pkr', v_order.subtotal_pkr,
    'delivery_pkr', v_order.delivery_pkr,
    'discount_pkr', v_order.discount_pkr,
    'total_pkr', v_order.total_pkr,
    'coupon_code', v_order.coupon_code,
    'admin_message', v_order.admin_message,
    'estimated_delivery_days', v_order.estimated_delivery_days,
    'dispatched_at', v_order.dispatched_at,
    'delivered_at', v_order.delivered_at,
    'created_at', v_order.created_at,
    'items', v_items);
end;
$$;

-- Function privileges: public RPCs for anon+authenticated;
-- cancel_order requires a signed-in admin/customer.
revoke all on function public.place_order(jsonb, jsonb, text, text) from public;
revoke all on function public.validate_coupon(text, int)            from public;
revoke all on function public.track_order(text, text)               from public;
revoke all on function public.cancel_order(uuid)                    from public;
grant execute on function public.place_order(jsonb, jsonb, text, text) to anon, authenticated;
grant execute on function public.validate_coupon(text, int)            to anon, authenticated;
grant execute on function public.track_order(text, text)               to anon, authenticated;
grant execute on function public.cancel_order(uuid)                    to authenticated;

-- ---------------------------------------------------------------------
-- On signup: create the profile. If a pending team invite matches the
-- email, that role is applied and the invite marked accepted —
-- this is how "invite a Gmail as Admin/Editor/Viewer" takes effect.
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.team_invites;
begin
  select * into v_invite
  from public.team_invites
  where lower(email) = lower(new.email) and status = 'pending';

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(v_invite.role, 'customer'))
  on conflict (id) do nothing;

  if v_invite.id is not null then
    update public.team_invites set status = 'accepted' where id = v_invite.id;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Default settings (Admin can edit these; values are display copy —
-- the delivery fee / free threshold charged at checkout are enforced
-- in place_order above: Rs 350, free >= Rs 5,000).
-- ---------------------------------------------------------------------

insert into public.settings (key, value) values
  ('store_name',                '"GULBAHAR"'::jsonb),
  ('tagline',                   '"Premium flower seeds & plants, grown for Pakistani gardens"'::jsonb),
  ('announcement',              '"Free delivery on orders over Rs 5,000 · Cash on Delivery nationwide"'::jsonb),
  ('currency',                  '"PKR"'::jsonb),
  ('delivery_fee_pkr',          '350'::jsonb),
  ('free_delivery_threshold_pkr', '5000'::jsonb),
  ('cod_enabled',               'true'::jsonb),
  ('bank_transfer_enabled',     'true'::jsonb),
  ('contact_email',             '""'::jsonb),
  ('contact_phone',             '""'::jsonb),
  ('whatsapp',                  '""'::jsonb),
  ('address',                   '""'::jsonb),
  ('bank_details',              '{"bank_name":"","account_title":"","account_number":"","iban":""}'::jsonb),
  ('hero',                      '{"heading":"A garden that blooms in every season","subheading":"Hand-selected flower seeds and small flowering plants for Pakistani homes.","image_url":"/images/hero.jpg"}'::jsonb),
  ('social',                    '{"instagram":"","facebook":"","youtube":"","tiktok":""}'::jsonb)
on conflict (key) do nothing;
