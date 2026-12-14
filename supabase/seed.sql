-- =====================================================================
-- GULBAHAR demo seed data. Run AFTER schema.sql in the SQL Editor.
-- Idempotent: fixed slugs + ON CONFLICT DO NOTHING, safe to re-run.
-- 11 categories, 24 demo products (Rs 299-1,899), WELCOME10 coupon,
-- 3 testimonials, 3 guides. Replace with real catalogue from Admin.
-- Product images are paths under the client public folder
-- (e.g. /images/balsam.jpg) — add the files or update image_url.
-- =====================================================================

insert into public.categories (name, slug, description, image_url, sort_order) values
  ('Balsam', 'balsam', 'Shade-loving summer blooms in jewel tones.', '/images/balsam.jpg', 1),
  ('Vinca', 'vinca', 'Heat-proof periwinkle that flowers through the hottest months.', '/images/vinca.jpg', 2),
  ('Portulaca', 'portulaca', 'Sun-loving moss rose for pots, borders and hanging baskets.', '/images/portulaca.jpg', 3),
  ('Zinnia', 'zinnia', 'Bold, long-lasting cut flowers for summer beds.', '/images/zinnia.jpg', 4),
  ('Cosmos', 'cosmos', 'Feathery foliage with daisy blooms bees adore.', '/images/cosmos.jpg', 5),
  ('Sunflower', 'sunflower', 'Towering giants and cheerful dwarfs for every garden.', '/images/sunflower.jpg', 6),
  ('Petunia', 'petunia', 'Velvet trumpets for winter and spring colour.', '/images/petunia.jpg', 7),
  ('Marigold', 'marigold', 'Golden, hardy and generous — a Pakistani garden classic.', '/images/marigold.jpg', 8),
  ('Seasonal Flower Seeds', 'seasonal-flower-seeds', 'Curated mixes matched to each sowing season.', '/images/seasonal.jpg', 9),
  ('Small Flowering Plants', 'small-flowering-plants', 'Ready plants for balconies, patios and small gardens.', '/images/plants.jpg', 10),
  ('Gardening Accessories', 'gardening-accessories', 'Pots, soil and tools chosen to last.', '/images/accessories.jpg', 11)
on conflict (slug) do nothing;

with seed (
  category_slug, name, slug, latin_name, price_pkr, compare_at_pkr,
  stock, unlimited_orders, packet_sizes, season, germination, flowering,
  sunlight, watering, description, badge, rating, is_best_seller,
  image_url, sort_order
) as (values
  ('balsam', 'Balsam Rose Mix', 'balsam-rose-mix', 'Impatiens balsamina', 399, 549, 40, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '7-14 days', '8-10 weeks', 'Partial shade', 'Keep evenly moist', 'Camellia-like double blooms in rose, pink and white for semi-shaded beds.', 'Bestseller', 4.8, true, '/images/balsam.jpg', 1),
  ('balsam', 'Balsam Double Camellia', 'balsam-double-camellia', 'Impatiens balsamina', 449, null, 25, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '7-14 days', '8-10 weeks', 'Partial shade', 'Keep evenly moist', 'Extra-full double flowers on sturdy, bushy plants.', null, 4.6, false, '/images/balsam.jpg', 2),
  ('vinca', 'Vinca Periwinkle Mix', 'vinca-periwinkle-mix', 'Catharanthus roseus', 349, 449, 60, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '14-21 days', '10-12 weeks', 'Full sun', 'Light; drought tolerant once set', 'Glossy leaves and non-stop flowers that shrug off Lahore heat.', 'Bestseller', 4.9, true, '/images/vinca.jpg', 3),
  ('vinca', 'Vinca Titan Red', 'vinca-titan-red', 'Catharanthus roseus', 399, null, 35, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '14-21 days', '10-12 weeks', 'Full sun', 'Light; drought tolerant once set', 'Deep red blooms with a white eye, bred for pots and borders.', null, 4.7, false, '/images/vinca.jpg', 4),
  ('portulaca', 'Portulaca Moss Rose', 'portulaca-moss-rose', 'Portulaca grandiflora', 299, 399, 80, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '7-14 days', '8-10 weeks', 'Full sun', 'Sparse; avoid wet feet', 'Silky rose-like flowers that open with the morning sun.', null, 4.7, true, '/images/portulaca.jpg', 5),
  ('portulaca', 'Portulaca Happy Trails Mix', 'portulaca-happy-trails-mix', 'Portulaca grandiflora', 349, null, 45, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '7-14 days', '8-10 weeks', 'Full sun', 'Sparse; avoid wet feet', 'Trailing habit made for hanging baskets and sunny edges.', 'New', 4.5, false, '/images/portulaca.jpg', 6),
  ('zinnia', 'Zinnia Giant Dahlia Mix', 'zinnia-giant-dahlia-mix', 'Zinnia elegans', 449, 599, 50, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '5-10 days', '6-8 weeks', 'Full sun', 'Deep, at the base', 'Huge dahlia-type heads in sunset colours, superb for cutting.', 'Bestseller', 4.8, true, '/images/zinnia.jpg', 7),
  ('zinnia', 'Zinnia Profusion Orange', 'zinnia-profusion-orange', 'Zinnia hybrida', 499, null, 30, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '5-10 days', '6-8 weeks', 'Full sun', 'Deep, at the base', 'Compact, disease-resistant mounds covered in orange blooms.', null, 4.6, false, '/images/zinnia.jpg', 8),
  ('cosmos', 'Cosmos Sensation Mix', 'cosmos-sensation-mix', 'Cosmos bipinnatus', 399, 499, 55, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '7-14 days', '7-9 weeks', 'Full sun', 'Moderate', 'Tall, airy stems with pink, white and crimson daisies.', null, 4.7, false, '/images/cosmos.jpg', 9),
  ('cosmos', 'Cosmos Bright Lights', 'cosmos-bright-lights', 'Cosmos sulphureus', 429, null, 28, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '7-14 days', '7-9 weeks', 'Full sun', 'Moderate', 'Fiery yellow-orange blooms that thrive in poor soil.', null, 4.5, false, '/images/cosmos.jpg', 10),
  ('sunflower', 'Sunflower Giant Russian', 'sunflower-giant-russian', 'Helianthus annuus', 499, 649, 38, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '10-14 days', '10-12 weeks', 'Full sun', 'Regular while growing', 'Classic giant heads on tall stems — a childhood favourite.', 'Bestseller', 4.9, true, '/images/sunflower.jpg', 11),
  ('sunflower', 'Sunflower Teddy Bear Dwarf', 'sunflower-teddy-bear-dwarf', 'Helianthus annuus', 549, null, 22, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '10-14 days', '10-12 weeks', 'Full sun', 'Regular while growing', 'Fluffy double golden blooms on compact pot-friendly plants.', 'New', 4.6, false, '/images/sunflower.jpg', 12),
  ('petunia', 'Petunia Grandiflora Mix', 'petunia-grandiflora-mix', 'Petunia x hybrida', 599, 749, 42, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Winter', '10-14 days', '10-12 weeks', 'Full sun', 'Regular; feed fortnightly', 'Large velvet trumpets for winter beds and window boxes.', 'Bestseller', 4.8, true, '/images/petunia.jpg', 13),
  ('petunia', 'Petunia Wave Purple', 'petunia-wave-purple', 'Petunia x hybrida', 649, null, 26, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Winter', '10-14 days', '10-12 weeks', 'Full sun', 'Regular; feed fortnightly', 'Spreading purple waves that spill beautifully over pots.', null, 4.7, false, '/images/petunia.jpg', 14),
  ('marigold', 'Marigold Bonanza Mix', 'marigold-bonanza-mix', 'Tagetes patula', 349, 449, 70, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Winter / Summer', '5-14 days', '8 weeks', 'Full sun', 'Moderate', 'Golden, orange and mahogany crests on compact plants.', 'Bestseller', 4.8, true, '/images/marigold.jpg', 15),
  ('marigold', 'Marigold African Crackerjack', 'marigold-african-crackerjack', 'Tagetes erecta', 399, null, 33, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Winter / Summer', '5-14 days', '8 weeks', 'Full sun', 'Moderate', 'Tall African types with fully double pompon heads.', null, 4.6, false, '/images/marigold.jpg', 16),
  ('seasonal-flower-seeds', 'Winter Seasonal Flower Mix', 'winter-seasonal-flower-mix', 'Mixed species', 799, 999, 48, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Winter', '7-21 days by variety', '8-12 weeks', 'Full sun to partial shade', 'Keep moist till sprouting', 'A hand-blended winter mix: petunia, marigold, pansy and more.', 'Value pack', 4.7, true, '/images/seasonal.jpg', 17),
  ('seasonal-flower-seeds', 'Summer Seasonal Flower Mix', 'summer-seasonal-flower-mix', 'Mixed species', 799, 999, 44, false, '[{"label": "Small packet", "seeds": 50}, {"label": "Large packet", "seeds": 200}]', 'Summer', '7-21 days by variety', '8-12 weeks', 'Full sun to partial shade', 'Keep moist till sprouting', 'Heat-loving summer blend of zinnia, cosmos, vinca and balsam.', 'Value pack', 4.7, false, '/images/seasonal.jpg', 18),
  ('small-flowering-plants', 'Motia Jasmine Plant', 'motia-jasmine-plant', 'Jasminum sambac', 899, 1199, 18, false, '[{"label": "Nursery pot", "seeds": null}]', 'All year', 'Ready plant', 'In bud / seasonal', 'Full sun to partial shade', 'Regular; do not let dry out', 'Fragrant white motia in a nursery pot, ready for your balcony.', 'Fragrant', 4.9, true, '/images/plants.jpg', 19),
  ('small-flowering-plants', 'Desi Gulab Rose Plant', 'desi-gulab-rose-plant', 'Rosa x damascena', 1199, 1499, 15, false, '[{"label": "Nursery pot", "seeds": null}]', 'All year', 'Ready plant', 'In bud / seasonal', 'Full sun to partial shade', 'Regular; do not let dry out', 'The classic fragrant desi rose, established and budding.', null, 4.8, true, '/images/bouquet.jpg', 20),
  ('small-flowering-plants', 'Bougainvillea Plant', 'bougainvillea-plant', 'Bougainvillea glabra', 999, null, 12, false, '[{"label": "Nursery pot", "seeds": null}]', 'All year', 'Ready plant', 'In bud / seasonal', 'Full sun to partial shade', 'Regular; do not let dry out', 'Brilliant bracts for walls, fences and sunny terraces.', null, 4.6, false, '/images/plants.jpg', 21),
  ('gardening-accessories', 'Handmade Terracotta Pot Set', 'handmade-terracotta-pot-set', null, 1299, 1699, 0, true, '[{"label": "Standard", "seeds": null}]', 'All year', '—', '—', '—', '—', 'Set of three hand-thrown terracotta pots with drainage.', 'Made to order', 4.8, false, '/images/accessories.jpg', 22),
  ('gardening-accessories', 'Premium Potting Mix 5kg', 'premium-potting-mix-5kg', null, 749, 899, 65, false, '[{"label": "Standard", "seeds": null}]', 'All year', '—', '—', '—', '—', 'Cocopeat, compost and perlite blend for seeds and pots.', null, 4.7, true, '/images/accessories.jpg', 23),
  ('gardening-accessories', 'Garden Hand Tool Set', 'garden-hand-tool-set', null, 1899, 2499, 20, false, '[{"label": "Standard", "seeds": null}]', 'All year', '—', '—', '—', '—', 'Trowel, transplanter and cultivator with ash-wood handles.', null, 4.6, false, '/images/accessories.jpg', 24)
)
insert into public.products (
  category_id, name, slug, latin_name, price_pkr, compare_at_pkr,
  stock, unlimited_orders, packet_sizes, season, germination, flowering,
  sunlight, watering, description, badge, rating, is_best_seller,
  image_url, sort_order)
select c.id, s.name, s.slug, s.latin_name, s.price_pkr, s.compare_at_pkr,
       s.stock, s.unlimited_orders, s.packet_sizes::jsonb, s.season,
       s.germination, s.flowering, s.sunlight, s.watering, s.description,
       s.badge, s.rating, s.is_best_seller, s.image_url, s.sort_order
from seed s
join public.categories c on c.slug = s.category_slug
on conflict (slug) do nothing;


insert into public.coupons (code, discount_percent, min_subtotal_pkr, is_active, first_order_only)
values ('WELCOME10', 10, 2000, true, false)
on conflict (code) do nothing;

insert into public.testimonials (customer_name, city, quote, rating, sort_order)
select v.customer_name, v.city, v.quote, v.rating, v.sort_order
from (values
  ('Ayesha K.', 'Lahore', 'My petunias flowered all winter. Germination was excellent and the packets arrived fresh.', 5, 1),
  ('Bilal R.', 'Karachi', 'Ordered zinnias and cosmos for the rooftop. Honest seed counts and very helpful guidance.', 5, 2),
  ('Fatima S.', 'Islamabad', 'The motia plant reached healthy and bloomed within weeks. Packaging was beautiful too.', 5, 3)
) as v(customer_name, city, quote, rating, sort_order)
where not exists (
  select 1 from public.testimonials t
  where t.customer_name = v.customer_name and t.quote = v.quote);

insert into public.guides (slug, title, excerpt, body, image_url, category, read_minutes, sort_order) values
  ('sowing-calendar-pakistan',
   'The Pakistani Sowing Calendar',
   'What to sow in winter, summer and the monsoon — month by month.',
   'Winter flowers (petunia, marigold, pansy) are sown from September to November in most of Pakistan. Summer flowers (zinnia, cosmos, vinca, portulaca, balsam) go in from February to April, with a second sowing before the monsoon. In Karachi and the south, shift everything two to three weeks earlier; in the northern hills, sow after the last frost. Start seeds in trays, keep them moist and shaded until they sprout, then move seedlings into morning sun.',
   '/images/sowing.jpg', 'Seasonal', 6, 1),
  ('germination-basics',
   'Germination Basics: From Packet to Sprout',
   'Soil, moisture and light rules that lift germination above 80%.',
   'Use a fine, free-draining seed mix and sow at a depth of about twice the seed size. Tiny seeds like petunia need light, so press them onto the surface instead of burying them. Keep the surface evenly moist with a spray bottle — never flooded — and cover the tray to hold humidity. Most GULBAHAR seeds sprout in 7 to 21 days; once seedlings appear, remove the cover and give bright light so they grow stocky, not leggy.',
   '/images/seedlings.jpg', 'Beginners', 5, 2),
  ('balcony-garden-guide',
   'A Flowering Balcony in Small Pots',
   'Vinca, portulaca and motia: big colour in a few square feet.',
   'Choose pots at least 8 inches deep with drainage holes and a light potting mix. For a sunny balcony, vinca and portulaca flower through peak summer with little water. For fragrance, a motia jasmine near the door perfumes the whole space by evening. Water early in the morning, feed every two weeks in season, and pinch spent blooms to keep new buds coming.',
   '/images/balcony.jpg', 'Small spaces', 5, 3)
on conflict (slug) do nothing;
