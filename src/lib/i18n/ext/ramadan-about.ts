/**
 * "About Ramadan" page and the install-the-app button.
 *
 * The explanations here are general and are marked on the page as awaiting review by a
 * qualified scholar. Quran verses are never written here: the page shows them from the
 * verified dataset by reference. The Amharic and Arabic text needs native-speaker review.
 */
const en = {
  button: "About Ramadan",
  eyebrow: "RIFQ Ramadan Edition",
  title: "About Ramadan",
  intro: "A short, plain guide to the month of fasting: what Ramadan is, how the fast works, Suhoor and Iftar, the Quran, and Laylat al-Qadr.",
  reviewNote: "The explanations on this page are general and are waiting for review by a qualified scholar. Quran verses are shown from RIFQ's verified text. This page is not a fatwa: for your own situation, ask a scholar you trust.",
  contents: "On this page",
  sections: {
    what: {
      title: "What is Ramadan?",
      body: [
        "Ramadan is the ninth month of the Islamic (Hijri) calendar, which follows the moon. Because the lunar year is shorter than the solar year, Ramadan moves about 10 to 12 days earlier each year.",
        "It is the month in which the Quran was first revealed, and fasting in it is one of the five pillars of Islam.",
      ],
      verses: ["2:183", "2:185"],
    },
    fast: {
      title: "How the fast works",
      body: [
        "From dawn (Fajr) until sunset (Maghrib), a fasting person does not eat, drink or have marital relations. The Quran describes the fast lasting from the first light of dawn until night (Al-Baqarah 2:187).",
        "The fast is also a time to guard the tongue, be patient and be generous.",
        "The Quran excuses people who are ill or travelling, who make up the days later (Al-Baqarah 2:184–185). Scholars explain other cases too, such as old age, pregnancy, nursing and long-term illness or disability. Ask a scholar about your own case.",
      ],
      verses: [],
    },
    meals: {
      title: "Suhoor and Iftar",
      body: [
        "Suhoor is the meal eaten before dawn. It ends when the time for Fajr begins.",
        "Iftar is the meal that breaks the fast at sunset, when the time for Maghrib begins. Many people break their fast with dates and water.",
        "RIFQ calculates Fajr and Maghrib on your device for the location you choose. It never guesses times: if no location is set, it asks for one. Follow your local mosque if its timetable differs.",
      ],
      verses: [],
    },
    quran: {
      title: "Ramadan and the Quran",
      body: [
        "Because the Quran was revealed in Ramadan, many Muslims read more of it during the month, and some aim to read it all.",
        "Many also pray the night prayer (Taraweeh) in congregation, where long parts of the Quran are recited.",
        "RIFQ lets you read, listen, follow along with captions or read one verse at a time, so you can take part in the way that suits you.",
      ],
      verses: [],
    },
    qadr: {
      title: "Laylat al-Qadr, the Night of Decree",
      body: [
        "Laylat al-Qadr is the night on which the Quran's revelation began. The Quran calls it better than a thousand months.",
        "Muslims seek it with extra prayer, Quran and supplication in the last ten nights of Ramadan.",
      ],
      verses: ["97:1", "97:2", "97:3", "97:4", "97:5"],
    },
    end: {
      title: "The end of Ramadan",
      body: [
        "Ramadan ends with Eid al-Fitr on the first day of the next month, Shawwal.",
        "Before the Eid prayer, Muslims give Zakat al-Fitr, a small charity of food for people in need.",
      ],
      verses: [],
    },
    dates: {
      title: "When does Ramadan start?",
      body: [
        "Each Hijri month starts with the new crescent moon, so communities may begin Ramadan a day apart depending on moon sighting.",
        "RIFQ uses the Umm al-Qura calendar in your time zone and lets you move the date by up to two days to match your community. Ramadan Mode then turns on by itself.",
      ],
      verses: [],
    },
  },
  verseLabel: "Quran {ref}",
  translationBy: "Translation: {name}",
  translationEn: "Saheeh International",
  translationAm: "Sadiq & Sani Habib",
  openVerse: "Open in the reader",
  links: {
    title: "Continue in RIFQ",
    ramadan: "Ramadan with RIFQ",
    noor: "Your Noor Streak",
    worship: "Prayer times",
    adhkar: "Adhkar and duas",
    hadith: "Sahih Hadith library",
  },
  install: {
    title: "Install RIFQ",
    body: "Add RIFQ to your home screen. It opens like an app and the pages you have visited, and any surahs you saved, work without internet.",
    button: "Install RIFQ",
    installed: "RIFQ is installed on this device.",
    done: "Thank you. RIFQ is now on your device.",
    ios: "On iPhone or iPad: tap the Share button in Safari, then “Add to Home Screen”.",
    other: "Use your browser's menu and choose “Install app” or “Add to Home screen”.",
  },
};
export type RamadanAboutDict = typeof en;
export const ramadanAboutEn: RamadanAboutDict = en;

export const ramadanAboutAm: RamadanAboutDict = {
  button: "ስለ ረመዳን",
  eyebrow: "ሪፍቅ የረመዳን እትም",
  title: "ስለ ረመዳን",
  intro: "ስለ ጾም ወር አጭርና ግልጽ መመሪያ፦ ረመዳን ምንድን ነው፣ ጾሙ እንዴት ነው፣ ሱሑርና ኢፍጣር፣ ቁርኣን እና ለይለተል ቀድር።",
  reviewNote: "በዚህ ገጽ ላይ ያሉት ማብራሪያዎች አጠቃላይ ሲሆኑ ብቁ በሆነ ዓሊም እስኪገመገሙ በመጠባበቅ ላይ ናቸው። የቁርኣን አንቀጾች ከሪፍቅ የተረጋገጠ ጽሑፍ የቀረቡ ናቸው። ይህ ገጽ ፈትዋ አይደለም፤ ስለራስዎ ሁኔታ የሚያምኑትን ዓሊም ይጠይቁ።",
  contents: "በዚህ ገጽ ላይ",
  sections: {
    what: {
      title: "ረመዳን ምንድን ነው?",
      body: [
        "ረመዳን ጨረቃን የሚከተለው የእስልምና (የሂጅራ) የቀን አቆጣጠር ዘጠነኛው ወር ነው። የጨረቃ ዓመት ከፀሐይ ዓመት ስለሚያጥር ረመዳን በየዓመቱ ከ10 እስከ 12 ቀናት ያህል ቀድሞ ይመጣል።",
        "ቁርኣን መውረድ የጀመረበት ወር ሲሆን በውስጡ መጾም ከአምስቱ የእስልምና ማዕዘናት አንዱ ነው።",
      ],
      verses: ["2:183", "2:185"],
    },
    fast: {
      title: "ጾሙ እንዴት ነው",
      body: [
        "ከንጋት (ፈጅር) እስከ ፀሐይ መጥለቅ (መግሪብ) ድረስ ጾመኛ አይበላም፣ አይጠጣም፣ የትዳር ግንኙነትም አያደርግም። ቁርኣን ጾሙን ከንጋት ብርሃን እስከ ሌሊት እንደሚዘልቅ ይገልጻል (አል-በቀራ 2:187)።",
        "ጾም ምላስን የመጠበቅ፣ የትዕግስትና የለጋስነት ጊዜም ነው።",
        "ቁርኣን የታመሙና መንገደኞችን ነፃ ያደርጋል፤ ቀናቱን በኋላ ይከፍላሉ (አል-በቀራ 2:184–185)። ዓሊሞች ሌሎች ሁኔታዎችንም ያብራራሉ፤ ለምሳሌ እርጅና፣ እርግዝና፣ ማጥባት እና የረጅም ጊዜ ሕመም ወይም አካል ጉዳት። ስለራስዎ ሁኔታ ዓሊምን ይጠይቁ።",
      ],
      verses: [],
    },
    meals: {
      title: "ሱሑርና ኢፍጣር",
      body: [
        "ሱሑር ከንጋት በፊት የሚበላ ምግብ ነው። የፈጅር ጊዜ ሲገባ ያበቃል።",
        "ኢፍጣር ፀሐይ ስትጠልቅ፣ የመግሪብ ጊዜ ሲገባ ጾምን የሚፈቱበት ምግብ ነው። ብዙ ሰዎች ጾማቸውን በተምርና በውሃ ይፈታሉ።",
        "ሪፍቅ ፈጅርና መግሪብን በመረጡት ቦታ መሠረት በመሣሪያዎ ላይ ያሰላል። ሰዓትን በግምት አያስቀምጥም፤ ቦታ ካልተመረጠ ይጠይቃል። የአካባቢዎ መስጊድ ሰዓት ከተለየ እሱን ይከተሉ።",
      ],
      verses: [],
    },
    quran: {
      title: "ረመዳንና ቁርኣን",
      body: [
        "ቁርኣን በረመዳን ስለወረደ ብዙ ሙስሊሞች በዚህ ወር የበለጠ ያነቡታል፤ አንዳንዶችም ሙሉውን ለማንበብ ያቅዳሉ።",
        "ብዙዎችም የቁርኣን ረጃጅም ክፍሎች የሚነበቡበትን የሌሊት ሶላት (ተራዊሕ) በጀማዓ ይሰግዳሉ።",
        "ሪፍቅ ማንበብ፣ ማዳመጥ፣ በጽሑፍ መግለጫ መከተል ወይም አንድ አንቀጽ በአንድ ጊዜ ማንበብ ያስችልዎታል፤ በሚመችዎ መንገድ ይሳተፉ።",
      ],
      verses: [],
    },
    qadr: {
      title: "ለይለተል ቀድር፣ የውሳኔ ሌሊት",
      body: [
        "ለይለተል ቀድር የቁርኣን መውረድ የጀመረበት ሌሊት ነው። ቁርኣን ከሺህ ወር የተሻለ ይለዋል።",
        "ሙስሊሞች በረመዳን የመጨረሻዎቹ አሥር ሌሊቶች በተጨማሪ ሶላት፣ ቁርኣንና ዱዓ ይፈልጉታል።",
      ],
      verses: ["97:1", "97:2", "97:3", "97:4", "97:5"],
    },
    end: {
      title: "የረመዳን መጨረሻ",
      body: [
        "ረመዳን በቀጣዩ ወር በሸዋል የመጀመሪያ ቀን በዒድ አል-ፈጥር ያበቃል።",
        "ከዒድ ሶላት በፊት ሙስሊሞች ዘካተል ፊጥርን ይሰጣሉ፤ ይህም ለተቸገሩ የሚሰጥ ትንሽ የምግብ ምጽዋት ነው።",
      ],
      verses: [],
    },
    dates: {
      title: "ረመዳን መቼ ይጀምራል?",
      body: [
        "እያንዳንዱ የሂጅራ ወር በአዲስ ጨረቃ ይጀምራል፤ ስለዚህ ማኅበረሰቦች እንደ ጨረቃ እይታቸው ረመዳንን በአንድ ቀን ልዩነት ሊጀምሩ ይችላሉ።",
        "ሪፍቅ በሰዓት ክልልዎ የኡሙል ቁራ የቀን አቆጣጠርን ይጠቀማል፤ ከማኅበረሰብዎ ጋር ለማስማማት ቀኑን እስከ ሁለት ቀን ማንቀሳቀስ ይችላሉ። ከዚያም የረመዳን ሁነታ በራሱ ይበራል።",
      ],
      verses: [],
    },
  },
  verseLabel: "ቁርኣን {ref}",
  translationBy: "ትርጉም፦ {name}",
  translationEn: "Saheeh International",
  translationAm: "ሳዲቅ እና ሳኒ ሐቢብ",
  openVerse: "በአንባቢው ይክፈቱ",
  links: {
    title: "በሪፍቅ ይቀጥሉ",
    ramadan: "ረመዳን ከሪፍቅ ጋር",
    noor: "የኑር ተከታታይዎ",
    worship: "የሶላት ሰዓቶች",
    adhkar: "አዝካርና ዱዓዎች",
    hadith: "የሶሒሕ ሐዲስ ቤተ መጻሕፍት",
  },
  install: {
    title: "ሪፍቅን ይጫኑ",
    body: "ሪፍቅን በመነሻ ማያዎ ላይ ያክሉ። እንደ መተግበሪያ ይከፈታል፤ የጎበኟቸው ገጾችና ያስቀመጧቸው ሱራዎች ያለ ኢንተርኔት ይሠራሉ።",
    button: "ሪፍቅን ጫን",
    installed: "ሪፍቅ በዚህ መሣሪያ ላይ ተጭኗል።",
    done: "እናመሰግናለን። ሪፍቅ አሁን በመሣሪያዎ ላይ ነው።",
    ios: "በአይፎን ወይም አይፓድ፦ በሳፋሪ የማጋሪያ ቁልፉን ይንኩ፣ ከዚያ “Add to Home Screen” ይምረጡ።",
    other: "የአሳሽዎን ምናሌ ይክፈቱና “Install app” ወይም “Add to Home screen” ይምረጡ።",
  },
};

export const ramadanAboutAr: RamadanAboutDict = {
  button: "عن رمضان",
  eyebrow: "رِفْق، إصدار رمضان",
  title: "عن رمضان",
  intro: "دليل قصير وواضح لشهر الصيام: ما رمضان، وكيف يكون الصيام، والسحور والإفطار، والقرآن، وليلة القدر.",
  reviewNote: "الشروح في هذه الصفحة عامة، وهي بانتظار مراجعة عالم مؤهل. الآيات معروضة من نص رِفْق الموثّق. هذه الصفحة ليست فتوى، فاسأل عالمًا تثق به عن حالتك.",
  contents: "في هذه الصفحة",
  sections: {
    what: {
      title: "ما رمضان؟",
      body: [
        "رمضان هو الشهر التاسع في التقويم الهجري القمري. ولأن السنة القمرية أقصر من السنة الشمسية، يأتي رمضان كل عام قبل موعده في العام السابق بنحو 10 إلى 12 يومًا.",
        "هو الشهر الذي بدأ فيه نزول القرآن، وصيامه ركن من أركان الإسلام الخمسة.",
      ],
      verses: ["2:183", "2:185"],
    },
    fast: {
      title: "كيف يكون الصيام",
      body: [
        "من الفجر إلى غروب الشمس (المغرب) يمتنع الصائم عن الأكل والشرب والجماع. ويذكر القرآن أن الصيام من تبيّن الفجر إلى الليل (البقرة 2:187).",
        "والصيام كذلك وقت لحفظ اللسان والصبر والجود.",
        "يرخّص القرآن للمريض والمسافر، ويقضيان الأيام بعد ذلك (البقرة 2:184–185). ويشرح العلماء حالات أخرى، مثل الكِبَر والحمل والرضاع والمرض المزمن أو الإعاقة. اسأل عالمًا عن حالتك.",
      ],
      verses: [],
    },
    meals: {
      title: "السحور والإفطار",
      body: [
        "السحور طعام يؤكل قبل الفجر، وينتهي وقته بدخول وقت الفجر.",
        "الإفطار طعام يُفطر عليه عند غروب الشمس بدخول وقت المغرب. ويفطر كثير من الناس على التمر والماء.",
        "يحسب رِفْق وقتي الفجر والمغرب على جهازك للموقع الذي تختاره. ولا يخمّن المواقيت أبدًا: إن لم يُحدَّد موقع طلبه منك. اتبع تقويم مسجدك إن اختلف.",
      ],
      verses: [],
    },
    quran: {
      title: "رمضان والقرآن",
      body: [
        "لأن القرآن نزل في رمضان، يُكثر كثير من المسلمين من قراءته في هذا الشهر، ويسعى بعضهم إلى ختمه.",
        "ويصلي كثيرون صلاة التراويح جماعة، ويُتلى فيها كثير من القرآن.",
        "يتيح لك رِفْق القراءة والاستماع والمتابعة بالنص المكتوب أو قراءة آية واحدة في كل مرة، لتشارك بالطريقة التي تناسبك.",
      ],
      verses: [],
    },
    qadr: {
      title: "ليلة القدر",
      body: [
        "ليلة القدر هي الليلة التي بدأ فيها نزول القرآن، ويصفها القرآن بأنها خير من ألف شهر.",
        "يتحرّاها المسلمون بمزيد من الصلاة والقرآن والدعاء في العشر الأواخر من رمضان.",
      ],
      verses: ["97:1", "97:2", "97:3", "97:4", "97:5"],
    },
    end: {
      title: "نهاية رمضان",
      body: [
        "ينتهي رمضان بعيد الفطر في أول يوم من شهر شوال.",
        "وقبل صلاة العيد يُخرج المسلمون زكاة الفطر، وهي صدقة يسيرة من الطعام للمحتاجين.",
      ],
      verses: [],
    },
    dates: {
      title: "متى يبدأ رمضان؟",
      body: [
        "يبدأ كل شهر هجري برؤية الهلال، لذلك قد تبدأ المجتمعات رمضان بفارق يوم بحسب الرؤية.",
        "يستخدم رِفْق تقويم أم القرى في منطقتك الزمنية، ويتيح لك تعديل التاريخ حتى يومين ليوافق مجتمعك، ثم يعمل وضع رمضان تلقائيًا.",
      ],
      verses: [],
    },
  },
  verseLabel: "القرآن {ref}",
  translationBy: "الترجمة: {name}",
  translationEn: "Saheeh International",
  translationAm: "صادق وساني حبيب",
  openVerse: "افتح في القارئ",
  links: {
    title: "تابع في رِفْق",
    ramadan: "رمضان مع رِفْق",
    noor: "سلسلة النور",
    worship: "مواقيت الصلاة",
    adhkar: "الأذكار والأدعية",
    hadith: "مكتبة الحديث الصحيح",
  },
  install: {
    title: "ثبّت رِفْق",
    body: "أضف رِفْق إلى شاشتك الرئيسية. يُفتح كتطبيق، وتعمل الصفحات التي زرتها والسور التي حفظتها دون إنترنت.",
    button: "ثبّت رِفْق",
    installed: "رِفْق مثبّت على هذا الجهاز.",
    done: "شكرًا لك. رِفْق الآن على جهازك.",
    ios: "على آيفون أو آيباد: اضغط زر المشاركة في سفاري، ثم «إضافة إلى الشاشة الرئيسية».",
    other: "افتح قائمة المتصفح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».",
  },
};
