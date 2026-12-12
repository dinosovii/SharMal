import { listingPath } from "./paths";
// Answers questions from the help center and the listings. No outside AI service is used.
import type { Listing } from "./api";
import type { Lang } from "./i18n";
import { faqs } from "./screens/Help";

export interface Reply { text: string; links?: { to: string; label: string }[] }

const money = (n: number) => `${n.toLocaleString("en-US")} MMK`;
const burmese: Record<string, string> = { "ကမာရွတ်": "kamayut", "လှိုင်": "hlaing" };
// "အခန်းဖော်" means roommate, so it doesn't count as a room.
const types = { ROOM: /\brooms?\b|အခန်း(?!ဖော်)/, APARTMENT: /apartment|condo|\bflat\b|တိုက်ခန်း|ကွန်ဒို/, HOUSE: /\bhouses?\b|လုံးချင်း/ };

const text = {
  en: {
    hello: "Hello! Ask me about rooms, prices, bus stops, roommates or agents.",
    safe: "Visit the place and meet the owner or agent before you pay anything. If a listing looks wrong, open it and press Report this listing.",
    none: "I couldn’t find a place like that. Try a higher budget or another township.",
    unknown: "I’m not able to answer that yet. I can help with places to rent, prices, bus stops, roommates, agents and your account.",
    help: "Help center",
    more: "More answers",
    all: "See all places",
  },
  my: {
    hello: "မင်္ဂလာပါ။ အခန်း၊ ဈေးနှုန်း၊ ဘတ်စ်ကားမှတ်တိုင်၊ အခန်းဖော်၊ အကျိုးဆောင်များအကြောင်း မေးနိုင်ပါတယ်။",
    safe: "ငွေမပေးခင် နေရာကို ကိုယ်တိုင်သွားကြည့်ပြီး ပိုင်ရှင် သို့မဟုတ် အကျိုးဆောင်နဲ့ တွေ့ပါ။ စာရင်းတစ်ခု မှားနေတယ်ထင်ရင် အဲဒီစာရင်းကိုဖွင့်ပြီး Report this listing ကို နှိပ်ပါ။",
    none: "အဲဒီလိုနေရာ မတွေ့ပါဘူး။ ဘတ်ဂျက်တိုးကြည့်ပါ သို့မဟုတ် အခြားမြို့နယ် ရွေးကြည့်ပါ။",
    unknown: "ဒီမေးခွန်းကို မဖြေနိုင်သေးပါဘူး။ ငှားရန်နေရာ၊ ဈေးနှုန်း၊ ဘတ်စ်ကားမှတ်တိုင်၊ အခန်းဖော်၊ အကျိုးဆောင်နဲ့ အကောင့်အကြောင်း ကူညီနိုင်ပါတယ်။",
    help: "အကူအညီ",
    more: "အခြားအဖြေများ",
    all: "နေရာအားလုံး ကြည့်ရန်",
  },
};

// Burmese questions are matched by the words they contain. The first match wins.
const burmeseHelp: [RegExp, string][] = [
  [/အခန်းဖော်.*(တင်|ပို့စ်|ကြော်ငြာ)/, "အကောင့်ဝင်ပြီး Post my request ကို နှိပ်ပါ။ သင့်ပို့စ်ကို အချိန်မရွေး ပြင်နိုင်၊ ဖျက်နိုင်ပါတယ်။"],
  [/ဖုန်း.*(မြင်|ကြည့်နိုင်)/, "အကောင့်ဝင်ထားသူများသာ သင့်ဖုန်းနံပါတ်ကို မြင်ရပါတယ်။ အမည်နဲ့ ပို့စ်ရဲ့ ကျန်အချက်အလက်များကို လူတိုင်းမြင်ရပါတယ်။"],
  [/အခန်းဖော်/, "Find a roommate ကိုဖွင့်ပြီး ကျား/မ၊ အလုပ်အကိုင်၊ မြို့နယ်၊ ဘတ်ဂျက်အလိုက် စစ်ထုတ်ရှာနိုင်ပါတယ်။"],
  [/စကားဝှက်|လျှို့ဝှက်နံပါတ်|ပက်စ်ဝေါ့/, "စကားဝှက် ပြန်သတ်မှတ်ခြင်းကို မရနိုင်သေးပါဘူး။"],
  [/အကျိုးဆောင်.*(လုပ်|စာရင်းသွင်း|လျှောက်)|ပွဲစား.*(လုပ်|စာရင်းသွင်း)/, "Agent register ကိုရွေးပြီး သင့်အချက်အလက်နဲ့ ဖုန်းနံပါတ် ဖြည့်ပါ။ Admin စစ်ဆေးအတည်ပြုပြီးမှ ယုံကြည်ရသော အကျိုးဆောင်အဖြစ် ပေါ်ပါမယ်။"],
  [/ဆက်သွယ်|အကျိုးဆောင်|ပွဲစား|ပိုင်ရှင်/, "စာရင်းတစ်ခုကိုဖွင့်ပြီး ဆက်သွယ်ရန် အချက်အလက်ကို နှိပ်ပါ။ ဖုန်းနံပါတ်ရှိရင် ဖုန်းခေါ်နိုင်၊ မက်ဆေ့ပို့နိုင်ပါတယ်။"],
  [/နှိုင်းယှဉ်/, "Compare rooms ကိုဖွင့်ပြီး နေရာ ၂ ခု သို့မဟုတ် ၃ ခု ရွေးပါ။ ကောင်းကွက်၊ ဆိုးကွက်များနဲ့ ဘေးချင်းယှဉ်ပြပါမယ်။"],
  [/available.*website data|Accepted|လက်ခံပြီး/i, "ဒီစာရင်းကို ဝဘ်ဆိုဒ်ဒေတာအရ ရနိုင်သေးတယ်လို့ ဖော်ပြထားတာပါ။ လက်ရှိရရှိနိုင်မှုကို အာမမခံသလို အိမ်ကို ကိုယ်တိုင်စစ်ဆေးထားတာလည်း မဟုတ်ပါ။ ငွေမပေးခင် အကျိုးဆောင်နဲ့ အတည်ပြုပြီး ကိုယ်တိုင်သွားကြည့်ပါ။"],
  [/အကောင့်/, "အကောင့်မရှိလည်း ကြည့်ရှုနိုင်ပါတယ်။ အခန်းဖော်ပို့စ် တင်ဖို့ သို့မဟုတ် ဆက်သွယ်ဖို့ဆိုရင်တော့ အကောင့်လိုပါတယ်။"],
];

// Burmese digits, and amounts such as "၂ သိန်းခွဲ" or "သိန်း ၂", become plain numbers.
function plain(q: string) {
  return q
    .replace(/[၀-၉]/g, (d) => String(d.charCodeAt(0) - 0x1040))
    .replace(/(သိန်း|သောင်း)\s*(\d+(?:\.\d+)?)/g, "$2 $1")
    .replace(/(\d+(?:\.\d+)?)\s*(သိန်း|သောင်း)(ခွဲ)?/g, (_, n, unit, half) => String((Number(n) + (half ? 0.5 : 0)) * (unit === "သိန်း" ? 100000 : 10000)));
}
const skip = new Set("a an and are can do does for how i in is it me my of on or the to what when where who will with you your have find see".split(" "));

// "200,000", "200k", "2 lakh" and "2 သိန်း" all mean a budget in kyat.
function budget(q: string) {
  const m = q.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k\b|lakhs?)?/);
  if (!m) return null;
  const n = Number(m[1]) * (!m[2] ? 1 : m[2] === "k" ? 1000 : 100000);
  return n >= 10000 ? n : null;
}

const words = (s: string) => s.toLowerCase().match(/[a-z]+/g)?.filter((w) => !skip.has(w)).map((w) => w.replace(/s$/, "")) ?? [];

function help(q: string) {
  const asked = new Set(words(q));
  let best: (typeof faqs)[number] | undefined;
  let top = 0;
  for (const f of faqs) {
    const inQuestion = new Set(words(f[1]));
    const inAnswer = new Set(words(f[2]));
    let score = 0;
    for (const w of asked) score += inQuestion.has(w) ? 3 : inAnswer.has(w) ? 1 : 0;
    if (score > top) [best, top] = [f, score];
  }
  return top >= 3 ? best : undefined;
}

export function answer(input: string, listings: Listing[], siteLang: Lang): Reply {
  // Reply in the language of the question. A bare number follows the site's language.
  const lang: Lang = /[က-ဿ]/.test(input) ? "my" : /[a-z]/i.test(input) ? "en" : siteLang;
  const say = text[lang];
  let q = plain(input.toLowerCase());
  for (const [my, en] of Object.entries(burmese)) q = q.replaceAll(my, en);

  if (/^\s*(hi|hello|hey|mingalaba)\b|^\s*(မင်္ဂလာ|ဟိုင်း|ဟယ်လို)/.test(q)) return { text: say.hello };
  if (/scam|fraud|safe|pay (a )?deposit|advance|လိမ်|စရန်|စပေါ်|ဘေးကင်း|စိတ်ချ/.test(q))
    return { text: say.safe, links: [{ to: "/help", label: say.help }] };

  const township = [...new Set(listings.map((l) => l.township.name))].find((n) => q.includes(n.toLowerCase()));
  const type = (Object.keys(types) as (keyof typeof types)[]).find((k) => types[k].test(q));
  const max = budget(q);
  const cheap = /cheap|lowest|affordable|budget|သက်သာ|အနည်းဆုံး/.test(q);
  const searching = township || max || cheap || /rent|price|cost|available|bus stop|show|looking|need|want|ငှား|ဈေး|စျေး|ဘတ်စ်|မှတ်တိုင်|ရှာ|လိုချင်/.test(q) && (type || /listing|place|home|အိမ်|နေရာ/.test(q));

  const faq = lang === "my" ? burmeseHelp.find(([match]) => match.test(input))?.[1] : help(q)?.[2];
  // A question about roommates or agents is a help question even if it mentions a room.
  if (faq && (!searching || (!max && !cheap && /အခန်းဖော်|အကျိုးဆောင်|ပွဲစား/.test(q)))) return { text: faq, links: [{ to: "/help", label: say.more }] };

  if (searching || type) {
    const found = listings
      .filter((l) => l.status !== "RENTED" && (!township || l.township.name === township) && (!type || l.propertyType === type) && (!max || l.monthlyRent <= max))
      .sort((a, b) => a.monthlyRent - b.monthlyRent)
      .slice(0, 3);
    if (!found.length) return { text: say.none, links: [{ to: "/explore", label: say.all }] };
    const what = [township && `in ${township}`, max && `up to ${money(max)} a month`].filter(Boolean).join(", ");
    const where = [township && `${township} မြို့နယ်`, max && `တစ်လ ${money(max)} အထိ`].filter(Boolean).join("၊ ");
    return {
      text: lang === "my"
        ? `${where ? `${where} ` : ""}တွေ့ရှိတဲ့နေရာများ (ဈေးအနည်းဆုံးက စပြထားပါတယ်) -`
        : `Here ${found.length === 1 ? "is a place" : "are some places"}${what ? ` ${what}` : ""}, lowest rent first:`,
      links: found.map((l) => ({
        to: listingPath(l.id),
        label: `${l.title} · ${money(l.monthlyRent)}${l.nearestBusStop ? ` · ${l.nearestBusStop} ${lang === "my" ? "မှတ်တိုင်" : "bus stop"}` : ""}`,
      })),
    };
  }

  return { text: say.unknown, links: [{ to: "/help", label: say.help }, { to: "/explore", label: say.all }] };
}
