// The starter food library. It is copied into your household once, when you create it;
// after that you edit it in the app (rename, reorder, hide, add your own).
// Order matters: "What to try next" walks this list from top to bottom.
//
// minMonths: earliest age the app will suggest it. Practice bites (veg/fruit) from 4 months,
// most other foods from 6 months. Peanut and egg are handled by their own rule
// (after she's used to veg and fruit, before 8 months).

export const CATEGORIES = {
  veg:     { label: 'Vegetables', emoji: '🥦' },
  fruit:   { label: 'Fruit',      emoji: '🍎' },
  allergen:{ label: 'Allergens',  emoji: '🥜' },
  grain:   { label: 'Grains',     emoji: '🌾' },
  legume:  { label: 'Legumes',    emoji: '🫘' },
  fish:    { label: 'Fish',       emoji: '🐟' },
  meat:    { label: 'Meat',       emoji: '🍗' },
  dairy:   { label: 'Dairy',      emoji: '🥣' },
  other:   { label: 'Other',      emoji: '🍽️' }
};

const F = (name, name_nl, emoji, category, minMonths, tip, extra = {}) => ({ name, name_nl, emoji, category, min_months: minMonths, tip, ...extra });

export const STARTER_LIBRARY = [
  // Slightly bitter vegetables first.
  F('Broccoli', 'broccoli', '🥦', 'veg', 4, 'Steam until very soft, purée smooth. Slightly bitter: great first taste.'),
  F('Cauliflower', 'bloemkool', '🤍', 'veg', 4, 'Cook soft and purée. Mild bitter note.'),
  F('Courgette', 'courgette', '🥒', 'veg', 4, 'Cook soft, purée with the skin.'),
  F('Green beans', 'sperziebonen', '🫛', 'veg', 4, 'Cook well and purée very smooth (they can be stringy).'),
  F('Brussels sprouts', 'spruitjes', '🥬', 'veg', 4, 'Properly bitter. Cook soft and purée.'),
  F('Carrot', 'wortel', '🥕', 'veg', 4, 'Sweet. Cook soft and purée.'),
  // Fruit joins in once she has had a few vegetables.
  F('Apple', 'appel', '🍎', 'fruit', 4, 'Stewed or finely grated, without skin.'),
  F('Peas', 'doperwten', '🟢', 'veg', 4, 'Cook and purée, then sieve out the skins.'),
  F('Pear', 'peer', '🍐', 'fruit', 4, 'Ripe and mashed, or stewed.'),
  F('Pumpkin', 'pompoen', '🎃', 'veg', 4, 'Roast or steam, purée.'),
  F('Banana', 'banaan', '🍌', 'fruit', 4, 'Ripe, mashed with a fork.'),
  F('Parsnip', 'pastinaak', '🥔', 'veg', 4, 'Cook soft, purée.'),
  F('Mango', 'mango', '🥭', 'fruit', 4, 'Ripe, mashed or puréed.'),
  F('Sweet potato', 'zoete aardappel', '🍠', 'veg', 4, 'Cook soft, mash.'),
  F('Peach', 'perzik', '🍑', 'fruit', 4, 'Ripe, peeled and mashed.'),
  F('Cucumber', 'komkommer', '🥒', 'veg', 4, 'Peeled and grated or puréed.'),
  F('Avocado', 'avocado', '🥑', 'fruit', 4, 'Ripe, mashed.'),
  F('Plum', 'pruim', '🟣', 'fruit', 4, 'Stewed and peeled.'),
  F('Blueberries', 'blauwe bessen', '🫐', 'fruit', 4, 'Mashed or puréed: never whole.'),
  F('Strawberry', 'aardbei', '🍓', 'fruit', 4, 'Mashed.'),
  F('Melon', 'meloen', '🍈', 'fruit', 4, 'Ripe, mashed.'),

  // Allergens to keep giving weekly once introduced.
  F('Peanut butter', 'pindakaas (100%)', '🥜', 'allergen', 4, '100% peanut butter with no bits. Stir a little into water or her veg/fruit so it is thin, never a lump on the spoon.', { weekly: true }),
  F('Egg (fully cooked)', 'ei (hardgekookt)', '🥚', 'allergen', 4, 'Fully cooked: yolk and white both firm, never runny. Mash fine with a bit of water or veg.', { weekly: true }),

  // Other foods, from around 6 months.
  F('Oat porridge', 'havermoutpap', '🥣', 'grain', 6, 'Made with water or her usual milk.'),
  F('Wholemeal bread', 'volkorenbrood', '🍞', 'grain', 6, 'Small soft pieces, or soaked. Unsalted spreads only.'),
  F('Pasta', 'pasta', '🍝', 'grain', 6, 'Small shapes, well cooked, no salt in the water.'),
  F('Rice', 'rijst', '🍚', 'grain', 6, 'Well cooked and mashed. No salt.'),
  F('Lentils', 'linzen', '🟠', 'legume', 6, 'Red lentils cook to a soft purée.'),
  F('Chickpeas', 'kikkererwten', '🧆', 'legume', 6, 'Cooked and mashed smooth (unsalted).'),
  F('Kidney beans', 'kidneybonen', '🫘', 'legume', 6, 'Cooked/tinned without salt, mashed.'),
  F('Salmon (cooked)', 'zalm (gaar)', '🐟', 'fish', 6, 'Fresh fish, cooked through, every bone removed. No raw or pre-packed (smoked) fish.'),
  F('Cod (cooked)', 'kabeljauw (gaar)', '🐠', 'fish', 6, 'Cooked through, flaked, check for bones.'),
  F('Chicken (cooked)', 'kip (gaar)', '🍗', 'meat', 6, 'Cooked all the way through, finely minced or puréed.'),
  F('Beef mince (cooked)', 'rundergehakt (gaar)', '🥩', 'meat', 6, 'Cooked through, no pink. Crumble fine.'),
  F('Plain yoghurt', 'volle yoghurt', '🥛', 'dairy', 6, 'Full-fat, unsweetened.')
].map((f, i) => ({ ...f, sort_order: (i + 1) * 10 }));

const NL_BY_NAME = Object.fromEntries(STARTER_LIBRARY.map(f => [f.name.toLowerCase(), f.name_nl]));
/** Dutch name: the one you entered, else the starter list's for a food with the same English name. */
export const nlName = f => f?.name_nl || NL_BY_NAME[f?.name?.toLowerCase()] || '';
