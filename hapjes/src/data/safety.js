// Safety info shown on the pinned Safety screen.
// Source: Voedingscentrum (voedingscentrum.nl/eerstehapjes). Re-check that page now and then:
// advice gets updated, and this file is the only place to change it.

export const NOT_BEFORE_ONE = [
  { e: '🧂', t: 'Salt', d: 'No salt in her food, and none in the cooking water.' },
  { e: '🧀', t: 'Cheese spread (smeerkaas)' },
  { e: '🧀', t: 'Cheese' },
  { e: '🥛', t: "Cow's milk as a drink", d: 'A little in cooking is different from a cup of milk.' },
  { e: '🍯', t: 'Honey', d: 'Also not in baked goods or "a tiny bit on the spoon".' },
  { e: '🌭', t: 'Liver sausage (leverworst)' },
  { e: '🐟', t: 'Raw or pre-packed fish', d: 'e.g. smoked salmon, sushi, herring from a packet.' },
  { e: '🥩', t: 'Raw meat', d: 'Everything cooked right through.' }
];

export const STARTING = [
  'Start with 3–4 small spoonfuls.',
  '1–2 times a day.',
  'About half an hour after a milk feed, so she isn\'t too hungry or too full.',
  'One new food at a time, so any reaction can be traced to it.',
  'Rejection is normal: keep offering. Babies often need many tries to get used to a new taste.'
];

export const ALLERGEN_RULES = [
  'Introduce peanut and egg once she is used to vegetables and fruit, and before 8 months.',
  'Peanut: 100% peanut butter with no bits, thinned so there are no lumps.',
  'Egg: always fully cooked.',
  'Once introduced, keep giving both every week until at least her first birthday.'
];

// Red flags, worded as the parents asked. Shown on the Safety tab and from the log sheet.
export const DISCLAIMER = 'General information, not medical advice. If in doubt, call your GP or 112.';

export const CALL_112 = {
  title: 'Call 112 straight away if, shortly after eating, she has:',
  items: [
    { e: '🫁', t: 'Trouble breathing, wheezing, or noisy/squeaky breathing' },
    { e: '😮', t: 'Swelling of the tongue, lips, face or throat, or a hoarse cry' },
    { e: '😰', t: "Sudden coughing or choking-like distress that doesn't settle" },
    { e: '💤', t: 'Turning pale or blue, going floppy, or being unusually drowsy/hard to wake' }
  ]
};

export const CALL_GP = {
  title: 'Call the GP (or huisartsenpost out of hours) the same day if:',
  items: [
    { e: '🔴', t: 'Hives/rash that spreads beyond the mouth area' },
    { e: '🤮', t: 'Repeated vomiting after a new food' },
    { e: '🥜', t: "Any reaction to peanut or egg, even a mild one (pause that food until you've spoken to the doctor)" }
  ]
};

export const MILD_NOTE = 'Mild redness around the mouth that fades quickly can be skin irritation: log it, take a photo, mention it at the next check-up.';
