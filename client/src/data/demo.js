// Demo catalogue — used when Supabase / API are not configured.
// Prices are PKR integers. `stock: 0` means sold out; `unlimited: true` exempts
// a product from the stock rule entirely.
export const CATEGORIES = [
  { slug: 'balsam', name: 'Balsam', image: '/images/balsam.jpg', blurb: 'Shade-loving, jewel-toned blooms for monsoon borders.' },
  { slug: 'vinca', name: 'Vinca', image: '/images/vinca.jpg', blurb: 'Heat-proof periwinkle that flowers through a Pakistani summer.' },
  { slug: 'portulaca', name: 'Portulaca', image: '/images/portulaca.jpg', blurb: 'Moss rose for sunny pots, edges and dry corners.' },
  { slug: 'zinnia', name: 'Zinnia', image: '/images/zinnia.jpg', blurb: 'Cut-and-come-again colour for beds and bouquets.' },
  { slug: 'cosmos', name: 'Cosmos', image: '/images/cosmos.jpg', blurb: 'Feathery foliage, daisy flowers, almost no fuss.' },
  { slug: 'sunflower', name: 'Sunflower', image: '/images/sunflower.jpg', blurb: 'From dwarf pots to two-metre garden sentinels.' },
  { slug: 'petunia', name: 'Petunia', image: '/images/petunia.jpg', blurb: 'Trailing baskets and winter-spring bedding.' },
  { slug: 'marigold', name: 'Marigold', image: '/images/marigold.jpg', blurb: 'Gainda — the workhorse of desi gardens, all year.' },
  { slug: 'seasonal-flower-seeds', name: 'Seasonal Flower Seeds', image: '/images/seasonal.jpg', blurb: 'Sow-now selections matched to the season ahead.' },
  { slug: 'small-flowering-plants', name: 'Small Flowering Plants', image: '/images/plants.jpg', blurb: 'Ready potted plants, hardened for local conditions.' },
  { slug: 'gardening-accessories', name: 'Gardening Accessories', image: '/images/accessories.jpg', blurb: 'Tools, trays and essentials chosen by growers.' }
]

const packets = (a = 'Standard packet · ~50 seeds', b = 'Value packet · ~150 seeds', c = 'Grower packet · ~500 seeds') => [
  { label: a, multiplier: 1 }, { label: b, multiplier: 2.4 }, { label: c, multiplier: 6 }
]
const plantSizes = () => [
  { label: '4-inch pot', multiplier: 1 }, { label: '6-inch pot', multiplier: 1.8 }
]

let n = 0
const p = (o) => ({
  id: `p${++n}`, compareAt: null, stock: 20, unlimited: false, packetSizes: packets(),
  season: 'Spring', germination: '7–14 days', flowering: '8–10 weeks from sowing',
  sunlight: 'Full sun (6+ hrs)', watering: 'Keep evenly moist; do not waterlog',
  badge: '', rating: 4.6, reviews: 24, bestSeller: false, visible: true, ...o
})

export const PRODUCTS = [
  p({ slug: 'balsam-camellia-mix', name: 'Balsam Camellia Mix', latin: 'Impatiens balsamina', category: 'balsam', price: 349, compareAt: 449, stock: 42, image: '/images/balsam.jpg', season: 'Monsoon', germination: '10–14 days', flowering: '8–9 weeks', sunlight: 'Partial shade', watering: 'Moist, well-drained soil', badge: 'Monsoon pick', rating: 4.7, reviews: 61, bestSeller: true, description: 'Double, camellia-like flowers in rose, scarlet and white. Balsam thrives where summer sun is too harsh for other annuals — along shaded walls and under trees.' }),
  p({ slug: 'balsam-tom-thumb', name: 'Balsam Tom Thumb Dwarf', latin: 'Impatiens balsamina', category: 'balsam', price: 299, stock: 5, image: '/images/balsam.jpg', season: 'Monsoon', sunlight: 'Partial shade', description: 'Compact 25 cm plants for pots and front-of-border planting, smothered in double blooms.' }),
  p({ slug: 'vinca-pacifica-mix', name: 'Vinca Pacifica Mix', latin: 'Catharanthus roseus', category: 'vinca', price: 399, compareAt: 499, stock: 68, image: '/images/vinca.jpg', season: 'Summer', germination: '14–21 days', flowering: '10–12 weeks', badge: 'Heat-proof', rating: 4.8, reviews: 92, bestSeller: true, description: 'Sada-bahar that genuinely earns the name. Pacifica flowers from late spring until the first cold nights, in white, pink and deep rose with contrasting eyes.' }),
  p({ slug: 'vinca-tattoo-black-cherry', name: 'Vinca Tattoo Black Cherry', latin: 'Catharanthus roseus', category: 'vinca', price: 549, stock: 18, image: '/images/vinca.jpg', season: 'Summer', badge: 'New', rating: 4.9, reviews: 17, description: 'Near-black petals with a pale eye — a dramatic, modern vinca for statement pots.' }),
  p({ slug: 'portulaca-happy-hour-mix', name: 'Portulaca Happy Hour Mix', latin: 'Portulaca grandiflora', category: 'portulaca', price: 279, stock: 85, image: '/images/portulaca.jpg', season: 'Summer', germination: '10–14 days', flowering: '7–8 weeks', watering: 'Drought-tolerant once established', rating: 4.6, reviews: 74, bestSeller: true, description: 'Moss rose in sherbet shades that opens with the sun. Perfect for hot terraces, hanging baskets and gravel edges.' }),
  p({ slug: 'portulaca-sundial-peppermint', name: 'Portulaca Sundial Peppermint', latin: 'Portulaca grandiflora', category: 'portulaca', price: 329, stock: 2, image: '/images/portulaca.jpg', season: 'Summer', watering: 'Drought-tolerant once established', description: 'White blooms striped with raspberry pink. Low stock — this strain sells out every season.' }),
  p({ slug: 'zinnia-state-fair-mix', name: 'Zinnia State Fair Mix', latin: 'Zinnia elegans', category: 'zinnia', price: 349, compareAt: 429, stock: 54, image: '/images/zinnia.jpg', season: 'Spring', germination: '5–7 days', flowering: '7–9 weeks', badge: 'Cut flowers', rating: 4.8, reviews: 88, bestSeller: true, description: 'Giant dahlia-flowered zinnias up to 12 cm across. The more you cut, the more they bloom — a summer of bouquets from one packet.' }),
  p({ slug: 'zinnia-profussion-double', name: 'Zinnia Profusion Double Mix', latin: 'Zinnia hybrida', category: 'zinnia', price: 449, stock: 31, image: '/images/zinnia.jpg', season: 'Summer', germination: '5–7 days', description: 'Disease-resistant, mounded plants covered in double blooms. Our most reliable zinnia for humid monsoon weeks.' }),
  p({ slug: 'cosmos-sensation-mix', name: 'Cosmos Sensation Mix', latin: 'Cosmos bipinnatus', category: 'cosmos', price: 299, stock: 47, image: '/images/cosmos.jpg', season: 'Autumn', germination: '7–10 days', flowering: '8–10 weeks', watering: 'Light; cosmos prefers lean soil', rating: 4.7, reviews: 53, bestSeller: true, description: 'Tall, airy stems with pink, white and crimson daisies. Sow direct where they are to flower and stand back.' }),
  p({ slug: 'cosmos-bright-lights', name: 'Cosmos Bright Lights', latin: 'Cosmos sulphureus', category: 'cosmos', price: 319, stock: 0, image: '/images/cosmos.jpg', season: 'Summer', description: 'Golden-orange sulphur cosmos that laughs at heat. Currently sold out — join the waitlist via contact.' }),
  p({ slug: 'sunflower-mammoth-russian', name: 'Sunflower Mammoth Russian', latin: 'Helianthus annuus', category: 'sunflower', price: 379, stock: 39, image: '/images/sunflower.jpg', season: 'Spring', germination: '7–10 days', flowering: '10–12 weeks', watering: 'Deep watering weekly', badge: '2 m tall', rating: 4.8, reviews: 66, bestSeller: true, description: 'The classic giant: heads 30 cm across on stems over two metres. A living fence children measure themselves against.' }),
  p({ slug: 'sunflower-teddy-bear', name: 'Sunflower Teddy Bear Dwarf', latin: 'Helianthus annuus', category: 'sunflower', price: 399, stock: 26, image: '/images/sunflower.jpg', season: 'Spring', description: 'Fluffy double golden blooms on 40 cm plants — made for pots and small balconies.' }),
  p({ slug: 'petunia-wave-purple', name: 'Petunia Wave Purple', latin: 'Petunia × hybrida', category: 'petunia', price: 499, compareAt: 649, stock: 44, image: '/images/petunia.jpg', season: 'Winter', germination: '10–14 days', flowering: '10–12 weeks', badge: 'Trailing', rating: 4.7, reviews: 71, bestSeller: true, description: 'Spreading Wave petunias trail a metre from a single plant. Sow in autumn for a winter-spring cascade of purple.' }),
  p({ slug: 'petunia-dreams-mix', name: 'Petunia Dreams Mix', latin: 'Petunia × hybrida', category: 'petunia', price: 429, stock: 58, image: '/images/petunia.jpg', season: 'Winter', description: 'Upright bedding petunias in a full colour mix — the backbone of winter beds across Punjab and Sindh.' }),
  p({ slug: 'marigold-inca-orange', name: 'Marigold Inca Orange', latin: 'Tagetes erecta', category: 'marigold', price: 329, stock: 96, image: '/images/marigold.jpg', season: 'All year', germination: '5–7 days', flowering: '7–8 weeks', badge: 'Gainda', rating: 4.8, reviews: 120, bestSeller: true, description: 'Big, fully double orange gainda on sturdy plants. Sow in any month except peak frost; flowers for garlands, borders and pooja thalis.' }),
  p({ slug: 'marigold-french-bonanza', name: 'French Marigold Bonanza Mix', latin: 'Tagetes patula', category: 'marigold', price: 289, stock: 73, image: '/images/marigold.jpg', season: 'All year', germination: '5–7 days', description: 'Compact, crested blooms in gold, flame and mahogany. A natural companion plant for vegetables.' }),
  p({ slug: 'winter-annuals-collection', name: 'Winter Annuals Collection', latin: 'Mixed species', category: 'seasonal-flower-seeds', price: 1299, compareAt: 1699, stock: 22, image: '/images/seasonal.jpg', season: 'Winter', badge: 'Collection · 6 packets', rating: 4.9, reviews: 38, bestSeller: true, description: 'Six autumn-sown packets — petunia, pansy, snapdragon, calendula, sweet pea and stock — with a sowing calendar for Pakistani winters.' }),
  p({ slug: 'summer-heat-collection', name: 'Summer Heat Collection', latin: 'Mixed species', category: 'seasonal-flower-seeds', price: 1199, stock: 19, image: '/images/seasonal.jpg', season: 'Summer', badge: 'Collection · 6 packets', description: 'Vinca, portulaca, zinnia, cosmos, marigold and sunflower — varieties proven at 42°C and above.' }),
  p({ slug: 'monsoon-garden-collection', name: 'Monsoon Garden Collection', latin: 'Mixed species', category: 'seasonal-flower-seeds', price: 1099, stock: 14, image: '/images/seasonal.jpg', season: 'Monsoon', badge: 'Collection · 5 packets', description: 'Balsam, celosia, gomphrena, torenia and zinnia for lush colour through the rains.' }),
  p({ slug: 'potted-vinca-plant', name: 'Potted Vinca Plant', latin: 'Catharanthus roseus', category: 'small-flowering-plants', price: 649, stock: 16, image: '/images/plants.jpg', season: 'Summer', packetSizes: plantSizes(), germination: 'Ready plant', flowering: 'In bud / flower', badge: 'Ready plant', rating: 4.6, reviews: 29, description: 'Hardened, flowering vinca in a nursery pot. Unbox, water, and place in full sun — colour from day one.' }),
  p({ slug: 'potted-marigold-plant', name: 'Potted Marigold Plant', latin: 'Tagetes erecta', category: 'small-flowering-plants', price: 549, stock: 28, image: '/images/plants.jpg', season: 'All year', packetSizes: plantSizes(), germination: 'Ready plant', flowering: 'In flower', bestSeller: true, description: 'Bushy gainda already in bloom, grown in Lahore and hardened outdoors — not soft greenhouse stock.' }),
  p({ slug: 'potted-petunia-basket', name: 'Petunia Hanging Basket', latin: 'Petunia × hybrida', category: 'small-flowering-plants', price: 1499, compareAt: 1899, stock: 8, image: '/images/balcony.jpg', season: 'Winter', packetSizes: [{ label: '8-inch basket', multiplier: 1 }, { label: '10-inch basket', multiplier: 1.5 }], germination: 'Ready plant', flowering: 'In flower', badge: 'Balcony ready', description: 'A planted, trailing petunia basket ready to hang. Feed weekly and deadhead for months of flowers.' }),
  p({ slug: 'seed-starting-tray-kit', name: 'Seed Starting Tray Kit', latin: 'Accessories', category: 'gardening-accessories', price: 899, stock: 35, unlimited: false, image: '/images/seedlings.jpg', season: 'All year', packetSizes: [{ label: '1 tray · 72 cells', multiplier: 1 }, { label: 'Pack of 3 trays', multiplier: 2.6 }], germination: '—', flowering: '—', sunlight: '—', watering: '—', description: '72-cell tray with humidity dome and base. The cleanest way to raise petunia, vinca and other slow seedlings.' }),
  p({ slug: 'brass-watering-can', name: 'Brass-Finish Watering Can · 5 L', latin: 'Accessories', category: 'gardening-accessories', price: 2499, stock: 999, unlimited: true, image: '/images/accessories.jpg', season: 'All year', packetSizes: [{ label: '5 litre', multiplier: 1 }], germination: '—', flowering: '—', sunlight: '—', watering: '—', badge: 'Unlimited stock demo', description: 'A balanced 5-litre can with a fine rose for seedlings. Marked unlimited in Admin, so it never sells out.' })
]

export const TESTIMONIALS = [
  { id: 't1', name: 'Ayesha Khan', city: 'Lahore', quote: 'The Wave petunias trailed over my whole balcony railing by January. Germination was near perfect — best seed I have bought online in Pakistan.', rating: 5 },
  { id: 't2', name: 'Bilal Ahmed', city: 'Karachi', quote: 'Vinca Pacifica flowered through June and July heat when everything else gave up. Delivery to Karachi took three days, cash on delivery.', rating: 5 },
  { id: 't3', name: 'Fatima Noor', city: 'Islamabad', quote: 'The winter collection came with a sowing calendar that actually matches our weather. My snapdragons are the envy of the street.', rating: 5 },
  { id: 't4', name: 'Usman Tariq', city: 'Faisalabad', quote: 'Ordered gainda for a wedding garland order. Stock counts were honest, plants arrived bushy and in full flower.', rating: 4 }
]

export const GUIDES = [
  { slug: 'sowing-calendar-pakistan', title: 'The Pakistani Sowing Calendar', image: '/images/sowing.jpg', minutes: 6, excerpt: 'When to sow what, from Karachi heat to Islamabad frost — month by month.', body: ['Pakistan spans several climates, so a single sowing date never fits everyone. As a rule: sow winter annuals (petunia, pansy, snapdragon) in September–October in the plains, summer annuals (vinca, portulaca, zinnia) from February, and monsoon annuals (balsam, celosia) just before the rains.', 'In Karachi and coastal Sindh, shift winter sowing two to three weeks later; in Islamabad and northern areas, bring it forward and protect seedlings from frost. Always sow into a fine, moist seedbed and keep it evenly damp until germination.', 'Every GULBAHAR packet lists its season, germination window and flowering time so you can plan backwards from when you want colour.'] },
  { slug: 'starting-seeds-in-trays', title: 'Starting Seeds in Trays, Step by Step', image: '/images/seedlings.jpg', minutes: 5, excerpt: 'Fine seed, light, moisture — the three things seedlings actually need.', body: ['Fill cells with a light, sieved mix (cocopeat and compost work well), water it, then sow. Tiny seed like petunia needs light to germinate: press it onto the surface, do not bury it.', 'Cover with a humidity dome until sprouts appear, then remove it and give maximum light — a bright windowsill or morning sun — so seedlings stay stocky, not leggy.', 'Harden off over a week before transplanting: a few more hours outdoors each day. Transplant in the evening and water in well.'] },
  { slug: 'watering-in-summer-heat', title: 'Watering Through a 42°C Summer', image: '/images/watering.jpg', minutes: 4, excerpt: 'Deep, early, and mulched — how established plants survive peak heat.', body: ['Water early in the morning so foliage dries before midday and roots drink before the heat. Deep, less frequent watering beats daily sprinkling: it trains roots downward.', 'Mulch pots and beds with straw, bark or dry leaves to slow evaporation. Terracotta pots dry fastest; group pots together to raise humidity.', 'Wilting at noon that recovers by evening is normal heat response. Wilting that persists into the morning means water now.'] },
  { slug: 'balcony-garden-small-space', title: 'A Flowering Balcony in Six Pots', image: '/images/balcony.jpg', minutes: 5, excerpt: 'Trailing petunia, upright gainda, and one pot of herbs — a complete small garden.', body: ['Start with light: most flowering annuals want six hours of sun. South and west balconies suit vinca, portulaca and marigold; east balconies suit balsam and petunia.', 'Use the largest pots you can fit — soil volume is your water buffer. A trailing plant, an upright plant and a filler in each pot gives a composed look with few plants.', 'Feed fortnightly with a balanced fertiliser and deadhead spent flowers; that single habit doubles the flowering season.'] }
]

export const SEED_REVIEWS = [
  { id: 'r1', productSlug: 'vinca-pacifica-mix', name: 'Ayesha K.', rating: 5, text: 'Germinated in two weeks, flowering non-stop since May.', status: 'approved', date: '2026-11-18' },
  { id: 'r2', productSlug: 'zinnia-state-fair-mix', name: 'Hassan R.', rating: 5, text: 'Huge blooms, cut flowers for the house every week.', status: 'approved', date: '2026-11-02' },
  { id: 'r3', productSlug: 'marigold-inca-orange', name: 'Shazia M.', rating: 4, text: 'Strong plants, slightly later flowering than stated but worth it.', status: 'pending', date: '2026-12-01' }
]

export const SEED_COUPONS = [
  { id: 'c1', code: 'WELCOME10', percent: 10, active: true, note: '10% off first order' },
  { id: 'c2', code: 'GULBAHAR15', percent: 15, active: false, note: 'Seasonal campaign (inactive)' }
]

export const DEFAULT_CMS = {
  announcement: 'Free delivery on orders over Rs 5,000 · Cash on delivery across Pakistan',
  heroEyebrow: 'Seeds & small flowering plants · Pakistan',
  heroTitle: 'A garden that\nblooms on cue.',
  heroText: 'Germination-tested flower seed and hardened potted plants, matched to Pakistani seasons — from Karachi heat to Islamabad winters.',
  heroImage: '/images/hero.jpg',
  storyTitle: 'Grown here, for here.',
  storyText: 'GULBAHAR began with a simple frustration: imported seed packets written for European springs. We trial every variety in local conditions, publish honest germination and flowering times, and pack seed fresh each season.'
}

export const DEFAULT_SETTINGS = {
  storeName: 'GULBAHAR', email: 'hello@gulbahar.pk', phone: '', city: 'Lahore, Pakistan',
  deliveryFee: 350, freeDeliveryOver: 5000, bankDetails: 'Bank transfer details are shared on the confirmation screen in demo mode. Configure real details in Admin → Settings.'
}

export const SEED_TEAM = [
  { id: 'tm1', email: 'admin@gulbahar.pk', role: 'admin', status: 'active' }
]
