// Fills {tokens} in lesson text with the learner's own details (set in Settings).
const NUM_NL = ['nul','één','twee','drie','vier','vijf','zes','zeven','acht','negen','tien','elf','twaalf','dertien','veertien','vijftien','zestien','zeventien','achttien','negentien','twintig'];
const NUM_EN = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
export const MONTHS_NL = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
export const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export const DEFAULT_PROFILE = {
  me: 'Alex', baby: 'Noor', babyBirth: '', babyGirl: true,
  dog: 'Bobbie', dogFemale: true, breed: 'kruising', breedEn: 'mixed breed', area: ''
};

function age(birth) {
  // birth = "YYYY-MM"; default: three months old
  const now = new Date();
  let months = 3;
  if (/^\d{4}-\d{2}$/.test(birth || '')) {
    const [y, m] = birth.split('-').map(Number);
    months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  }
  if (months < 1) return ['een paar weken', 'a few weeks'];
  if (months < 12) return months === 1 ? ['één maand', 'one month'] : [`${NUM_NL[months]} maanden`, `${NUM_EN[months]} months`];
  if (months < 18) return ['één jaar', 'one year'];
  if (months < 24) return ['anderhalf jaar', 'one and a half years'];
  const y = Math.floor(months / 12);
  return [`${NUM_NL[y] || y} jaar`, `${NUM_EN[y] || y} years`];
}

export function buildVars(p0) {
  const p = { ...DEFAULT_PROFILE, ...p0 };
  const [ageNl, ageEn] = age(p.babyBirth);
  const bm = /^\d{4}-\d{2}$/.test(p.babyBirth || '') ? +p.babyBirth.split('-')[1] - 1 : (new Date().getMonth() + 9) % 12;
  const g = p.babyGirl, d = p.dogFemale;
  return {
    me: p.me || 'Alex', baby: p.baby || 'Noor', dog: p.dog || 'Bobbie',
    breed: p.breed || 'kruising', breedEn: p.breedEn || p.breed || 'mixed breed',
    area: p.area || 'de buurt', areaEn: p.area || 'the area',
    age: ageNl, ageEn, month: MONTHS_NL[bm], monthEn: MONTHS_EN[bm],
    // baby pronouns (Dutch / English)
    ze: g ? 'ze' : 'hij', haar: g ? 'haar' : 'zijn', hem: g ? 'haar' : 'hem',
    she: g ? 'she' : 'he', her: g ? 'her' : 'his', herO: g ? 'her' : 'him',
    kind: g ? 'dochter' : 'zoon', kindEn: g ? 'daughter' : 'son',
    // dog pronouns
    dze: d ? 'ze' : 'hij', dhaar: d ? 'haar' : 'zijn', dhem: d ? 'haar' : 'hem',
    dshe: d ? 'she' : 'he', dher: d ? 'her' : 'his', dherO: d ? 'her' : 'him'
  };
}

// "{Ze}" -> capitalised value of "ze"; "{Dze}" -> capitalised "dze"
export function fill(s, v) {
  if (typeof s !== 'string') return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => {
    if (k in v) return v[k];
    const low = k[0].toLowerCase() + k.slice(1);
    if (low in v) { const x = String(v[low]); return x[0].toUpperCase() + x.slice(1); }
    return m;
  });
}

export const numberWords = Object.fromEntries(NUM_NL.map((w, i) => [String(i), w]));
