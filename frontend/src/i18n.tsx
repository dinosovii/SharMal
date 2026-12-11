import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "my";

// localStorage can throw in private browsing.
export const store = {
  get(key: string) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
};

// English text is the key. Anything without a Burmese entry stays in English.
const my: Record<string, string> = {
  "Welcome to": "ကြိုဆိုပါတယ်",
  "Get started": "စတင်မည်",
  "Select language": "ဘာသာစကား ရွေးပါ",
  "Choose the language you want to use in Shar Mal.": "Shar Mal တွင် အသုံးပြုလိုသော ဘာသာစကားကို ရွေးပါ။",
  "Continue": "ဆက်လုပ်မည်",
  "Find a rental near campus or work": "ကျောင်း သို့မဟုတ် အလုပ်အနီးတွင် အိမ်ငှားရှာပါ",
  "Browse homes by township, monthly budget, and commute.": "မြို့နယ်၊ လစဉ်ဘတ်ဂျက်အလိုက် ရှာဖွေပါ။",
  "Explore housing": "အိမ်များ ကြည့်မည်",
  "Search township or listing": "မြို့နယ် သို့မဟုတ် အိမ် ရှာရန်",
  "Explore by township": "မြို့နယ်အလိုက် ကြည့်ရန်",
  "Featured rental": "အထူးအိမ်ငှား",
  "Yangon rentals": "ရန်ကုန် အိမ်ငှားများ",
  "Filters": "စစ်ထုတ်ရန်",
  "Search filters": "ရှာဖွေမှု စစ်ထုတ်ရန်",
  "Township": "မြို့နယ်",
  "Monthly budget (MMK)": "လစဉ်ဘတ်ဂျက် (ကျပ်)",
  "Property type": "အိမ်အမျိုးအစား",
  "Show rentals": "အိမ်များ ပြပါ",
  "Reset filters": "ပြန်စမည်",
  "Search results": "ရှာဖွေမှု ရလဒ်",
  "No rentals found": "အိမ်ငှား မတွေ့ပါ",
  "Change filters": "စစ်ထုတ်မှု ပြောင်းရန်",
  "Available": "ငှားရန်ရှိ",
  "You may also like": "သင်ကြိုက်နိုင်သော အခြားအိမ်များ",
  "About us": "ကျွန်ုပ်တို့အကြောင်း",
  "Agent register": "အကျိုးဆောင် စာရင်းသွင်း",
  "Customer register": "ဖောက်သည် စာရင်းသွင်း",
  "Login": "ဝင်ရန်",
  "Quick start": "အမြန်စတင်ရန်",
  "Find a home": "အိမ်ရှာမည်",
  "Find a roommate": "အခန်းဖော်ရှာမည်",
  "Popular houses": "လူကြိုက်များသော အိမ်များ",
  "Ready to take the next step?": "နောက်တစ်ဆင့် သွားရန် အသင့်ဖြစ်ပြီလား",
  "How Shar Mal Works": "Shar Mal အသုံးပြုပုံ",
  "Trusted agents": "ယုံကြည်ရသော အကျိုးဆောင်များ",
  "Compare rooms": "အခန်းများ နှိုင်းယှဉ်မည်",
  "Compare with other places": "အခြားနေရာများနှင့် နှိုင်းယှဉ်မည်",
  "Find your next home in Yangon": "ရန်ကုန်တွင် သင့်အိမ်သစ်ကို ရှာပါ",
  "Become an agent": "အကျိုးဆောင် ဖြစ်လိုပါသလား",
  "Share the rent": "အခန်းခ မျှပေးမည်",
  "Help center": "အကူအညီ",
  "New place. Less uncertainty.": "နေရာသစ်။ စိုးရိမ်စရာ နည်းနည်း။",
  "Back to home": "ပင်မသို့ ပြန်သွားမည်",
  "Not checked yet": "မစစ်ဆေးရသေး",
  "View": "ကြည့်မည်",
  "Accepted": "လက်ခံပြီး",
  "Pending Confirmation": "အတည်ပြုရန် စောင့်ဆိုင်း",
  "Rented": "ငှားပြီး",
  "Limited Listings": "စာရင်း အနည်းငယ်",
  "Coming Soon": "မကြာမီ",
  "Room": "အခန်း",
  "Apartment": "တိုက်ခန်း",
  "House": "လုံးချင်းအိမ်",
  "per month": "တစ်လ",
  "Property details": "အိမ် အသေးစိတ်",
  "View contact details": "ဆက်သွယ်ရန် ကြည့်မည်",
  "Profile": "ကိုယ်ရေး",
  "Guest profile": "ဧည့်သည်",
  "Sign in": "အကောင့်ဝင်မည်",
  "Sign up": "အကောင့်ဖွင့်မည်",
  "Language": "ဘာသာစကား",
  "Home": "ပင်မ",
  "Explore": "ရှာဖွေရန်",
  "Townships": "မြို့နယ်များ",
};

const LangContext = createContext({ lang: "en" as Lang, setLang: (_: Lang) => {}, t: (s: string) => s });
export const useLang = () => useContext(LangContext);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(store.get("sharmal.lang") === "my" ? "my" : "en");

  useEffect(() => {
    store.set("sharmal.lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (s: string) => (lang === "my" ? my[s] ?? s : s);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}
