/**
 * Adhkar and duas.
 *
 * Quranic entries hold only verse references: their Arabic text and translations are read
 * from the verified Quran dataset at render time, never typed here.
 *
 * Hadith entries are limited to short, widely transmitted adhkar from Sahih al-Bukhari,
 * Sahih Muslim, Abu Dawud and at-Tirmidhi, with the collection and hadith number given.
 * Their English meanings are RIFQ's own renderings and are marked for scholarly review.
 * They have no Amharic rendering yet, rather than an unreviewed one.
 */
export type AdhkarCategory = "morning" | "evening" | "afterPrayer" | "daily" | "quranic";

export type Dhikr =
  | { id: string; kind: "quran"; refs: [number, number, number?][]; count: number; source?: string; note?: string }
  | { id: string; kind: "hadith"; ar: string; tr: string; en: string; count: number; source: string; note?: string };

const QULS: [number, number, number?][] = [
  [112, 1, 4],
  [113, 1, 5],
  [114, 1, 6],
];

const SUBHAN_WA_BIHAMDIH: Dhikr = {
  id: "subhanallah-wa-bihamdih",
  kind: "hadith",
  ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
  tr: "Subḥān Allāhi wa bi-ḥamdih",
  en: "Glory be to Allah, and praise be to Him.",
  count: 100,
  source: "Sahih Muslim 2692",
};
const BISMILLAH_LA_YADURR: Dhikr = {
  id: "bismillah-la-yadurr",
  kind: "hadith",
  ar: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
  tr: "Bismillāhi lladhī lā yaḍurru maʿa smihi shayʾun fi l-arḍi wa lā fi s-samāʾi wa huwa s-samīʿu l-ʿalīm",
  en: "In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
  count: 3,
  source: "Sunan Abi Dawud 5088; Jami' at-Tirmidhi 3388",
};
const SAYYID_ISTIGHFAR: Dhikr = {
  id: "sayyid-al-istighfar",
  kind: "hadith",
  ar: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
  tr: "Allāhumma anta rabbī lā ilāha illā anta, khalaqtanī wa ana ʿabduk, wa ana ʿalā ʿahdika wa waʿdika mā staṭaʿt, aʿūdhu bika min sharri mā ṣanaʿt, abūʾu laka bi-niʿmatika ʿalayya, wa abūʾu laka bi-dhanbī, faghfir lī, fa-innahu lā yaghfiru dh-dhunūba illā ant",
  en: "O Allah, You are my Lord; there is no god but You. You created me and I am Your servant. I keep Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.",
  count: 1,
  source: "Sahih al-Bukhari 6306",
};

export const ADHKAR: Record<AdhkarCategory, Dhikr[]> = {
  morning: [
    { id: "kursi-morning", kind: "quran", refs: [[2, 255]], count: 1 },
    { id: "quls-morning", kind: "quran", refs: QULS, count: 3, source: "Sunan Abi Dawud 5082; Jami' at-Tirmidhi 3575" },
    { ...SAYYID_ISTIGHFAR, id: "istighfar-morning" },
    { ...BISMILLAH_LA_YADURR, id: "bismillah-morning" },
    { ...SUBHAN_WA_BIHAMDIH, id: "tasbih-morning" },
  ],
  evening: [
    { id: "kursi-evening", kind: "quran", refs: [[2, 255]], count: 1 },
    { id: "baqarah-end-evening", kind: "quran", refs: [[2, 285, 286]], count: 1, source: "Sahih al-Bukhari 5009; Sahih Muslim 807" },
    { id: "quls-evening", kind: "quran", refs: QULS, count: 3, source: "Sunan Abi Dawud 5082; Jami' at-Tirmidhi 3575" },
    { ...SAYYID_ISTIGHFAR, id: "istighfar-evening" },
    { ...BISMILLAH_LA_YADURR, id: "bismillah-evening" },
    { ...SUBHAN_WA_BIHAMDIH, id: "tasbih-evening" },
  ],
  afterPrayer: [
    {
      id: "astaghfirullah-salam",
      kind: "hadith",
      ar: "أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ. اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
      tr: "Astaghfirullāh (3×). Allāhumma anta s-salāmu wa minka s-salām, tabārakta yā dha l-jalāli wa l-ikrām",
      en: "I seek Allah's forgiveness (three times). O Allah, You are Peace and from You comes peace. Blessed are You, Owner of majesty and honour.",
      count: 1,
      source: "Sahih Muslim 591",
    },
    { id: "subhanallah-33", kind: "hadith", ar: "سُبْحَانَ اللَّهِ", tr: "Subḥān Allāh", en: "Glory be to Allah.", count: 33, source: "Sahih Muslim 597" },
    { id: "alhamdulillah-33", kind: "hadith", ar: "الْحَمْدُ لِلَّهِ", tr: "Al-ḥamdu lillāh", en: "Praise be to Allah.", count: 33, source: "Sahih Muslim 597" },
    { id: "allahuakbar-33", kind: "hadith", ar: "اللَّهُ أَكْبَرُ", tr: "Allāhu akbar", en: "Allah is the Greatest.", count: 33, source: "Sahih Muslim 597" },
    {
      id: "tahlil-100th",
      kind: "hadith",
      ar: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
      tr: "Lā ilāha illā llāhu waḥdahu lā sharīka lah, lahu l-mulku wa lahu l-ḥamd, wa huwa ʿalā kulli shayʾin qadīr",
      en: "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things.",
      count: 1,
      source: "Sahih Muslim 597",
    },
    { id: "kursi-after-prayer", kind: "quran", refs: [[2, 255]], count: 1 },
  ],
  daily: [
    {
      id: "before-eating",
      kind: "hadith",
      ar: "بِسْمِ اللَّهِ",
      tr: "Bismillāh",
      en: "In the name of Allah. (Said before eating.)",
      count: 1,
      source: "Sahih al-Bukhari 5376",
    },
    {
      id: "before-sleep",
      kind: "hadith",
      ar: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
      tr: "Bismika llāhumma amūtu wa aḥyā",
      en: "In Your name, O Allah, I die and I live. (Said before sleeping.)",
      count: 1,
      source: "Sahih al-Bukhari 6324",
    },
    {
      id: "on-waking",
      kind: "hadith",
      ar: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
      tr: "Al-ḥamdu lillāhi lladhī aḥyānā baʿda mā amātanā wa ilayhi n-nushūr",
      en: "Praise be to Allah who gave us life after causing us to die, and to Him is the return. (Said on waking.)",
      count: 1,
      source: "Sahih al-Bukhari 6324",
    },
    {
      id: "entering-restroom",
      kind: "hadith",
      ar: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ",
      tr: "Allāhumma innī aʿūdhu bika mina l-khubuthi wa l-khabāʾith",
      en: "O Allah, I seek refuge in You from evil and from evil beings. (Said before entering the restroom.)",
      count: 1,
      source: "Sahih al-Bukhari 142; Sahih Muslim 375",
    },
    {
      id: "leaving-home",
      kind: "hadith",
      ar: "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
      tr: "Bismillāh, tawakkaltu ʿala llāh, lā ḥawla wa lā quwwata illā billāh",
      en: "In the name of Allah, I place my trust in Allah; there is no power and no strength except through Allah. (Said when leaving home.)",
      count: 1,
      source: "Sunan Abi Dawud 5095; Jami' at-Tirmidhi 3426",
    },
  ],
  quranic: [
    { id: "q-2-201", kind: "quran", refs: [[2, 201]], count: 1 },
    { id: "q-3-8", kind: "quran", refs: [[3, 8]], count: 1 },
    { id: "q-7-23", kind: "quran", refs: [[7, 23]], count: 1 },
    { id: "q-14-40", kind: "quran", refs: [[14, 40, 41]], count: 1 },
    { id: "q-17-24", kind: "quran", refs: [[17, 24]], count: 1 },
    { id: "q-20-25", kind: "quran", refs: [[20, 25, 28]], count: 1 },
    { id: "q-20-114", kind: "quran", refs: [[20, 114]], count: 1 },
    { id: "q-21-87", kind: "quran", refs: [[21, 87]], count: 1 },
    { id: "q-23-118", kind: "quran", refs: [[23, 118]], count: 1 },
    { id: "q-25-74", kind: "quran", refs: [[25, 74]], count: 1 },
  ],
};

export const ADHKAR_CATEGORIES = Object.keys(ADHKAR) as AdhkarCategory[];

/** Every verse reference used, so the server can load just those verses. */
export function adhkarVerseRefs(): [number, number][] {
  const out: [number, number][] = [];
  for (const list of Object.values(ADHKAR))
    for (const d of list)
      if (d.kind === "quran")
        for (const [s, a, b] of d.refs) for (let n = a; n <= (b ?? a); n++) out.push([s, n]);
  return out;
}

/** The Quranic dua of the day, rotating through the verified Quranic duas. */
export function dailyDua(day: number): Extract<Dhikr, { kind: "quran" }> {
  const list = ADHKAR.quranic as Extract<Dhikr, { kind: "quran" }>[];
  return list[((day % list.length) + list.length) % list.length];
}

export const TASBIH_PHRASES = [
  { ar: "سُبْحَانَ اللَّهِ", tr: "Subḥān Allāh", en: "Glory be to Allah" },
  { ar: "الْحَمْدُ لِلَّهِ", tr: "Al-ḥamdu lillāh", en: "Praise be to Allah" },
  { ar: "اللَّهُ أَكْبَرُ", tr: "Allāhu akbar", en: "Allah is the Greatest" },
  { ar: "لَا إِلَهَ إِلَّا اللَّهُ", tr: "Lā ilāha illā llāh", en: "There is no god but Allah" },
  { ar: "أَسْتَغْفِرُ اللَّهَ", tr: "Astaghfirullāh", en: "I seek Allah's forgiveness" },
  { ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", tr: "Subḥān Allāhi wa bi-ḥamdih", en: "Glory be to Allah, and praise be to Him" },
];
