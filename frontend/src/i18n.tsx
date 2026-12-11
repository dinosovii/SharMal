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
  "Find a rental near campus or work": "ကျောင်းနဲ့အနီး အလုပ်နဲ့အနီးမှာ အိမ်ခန်းရှာဖွေပါ",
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
  "Agent register": "အကျိုးဆောင် အဖြစ် ဝင်ရန်",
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
  "Pricing": "ဈေးနှုန်းများ",
  "Free": "အခမဲ့",
  "Free to use": "အခမဲ့ အသုံးပြုနိုင်",
  "Shar Mal is free to use": "Shar Mal ကို အခမဲ့ အသုံးပြုနိုင်ပါတယ်",
  "Searching, comparing and contacting agents costs you nothing.": "အိမ်ရှာခြင်း၊ နှိုင်းယှဉ်ခြင်း၊ အကျိုးဆောင်ကို ဆက်သွယ်ခြင်းအတွက် ဘာမှ ပေးစရာမလိုပါ။",
  "Are you a landlord or agent? See advertising prices": "အိမ်ရှင် သို့မဟုတ် အကျိုးဆောင်လား။ ကြော်ငြာခ ကြည့်ရန်",
  "For landlords": "အိမ်ရှင်များအတွက်",
  "Prices for landlords": "အိမ်ရှင်များအတွက် ဈေးနှုန်း",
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
  "Sign in": "အကောင့်ဝင်ရန်",
  "Sign up": "အကောင့်ဖွင့်မည်",
  "Language": "ဘာသာစကား",
  "Home": "ပင်မ",
  "Explore": "ရှာဖွေရန်",
  "Townships": "မြို့နယ်များ",
  "Full name": "အမည်အပြည့်အစုံ",
  "Password": "စကားဝှက်",
  "Confirm password": "စကားဝှက် အတည်ပြုရန်",
  "or": "သို့မဟုတ်",
  "See agent plans and pricing": "အကျိုးဆောင် ဈေးနှုန်းများ ကြည့်ရန်",
  "Please wait…": "ခဏစောင့်ပါ…",
  "Welcome back": "ပြန်လည်ကြိုဆိုပါတယ်",
  "Create your Shar Mal account.": "Shar Mal အကောင့်ဖွင့်ပါ",
  "Sign in to your Shar Mal account.": "Shar Mal အကောင့်သို့ ဝင်ပါ",
  "Sign in with email": "အီးမေးလ်ဖြင့် ဝင်ရန်",
  "Enter your password": "စကားဝှက် ရိုက်ထည့်ပါ",
  "Remember me": "မှတ်ထားပါ",
  "Forgot password?": "စကားဝှက် မေ့နေပါသလား",
  "New to Shar Mal? Sign up": "အကောင့်မရှိသေးဘူးလား။ အကောင့်ဖွင့်ပါ",
  "About Shar Mal": "Shar Mal အကြောင်း",
  "Find a rental near campus or work.": "ကျောင်းနဲ့အနီး အလုပ်နဲ့အနီးမှာ အိမ်ခန်းရှာဖွေပါ",
  "Who it’s for": "ဘယ်သူတွေအတွက်လဲ။",
  "Students and workers looking for a rental in Yangon.": "ရန်ကုန်မြို့ထဲရှိ အိမ်ခန်းငှားဖို့ ရှာနေကြတဲ့ ကျောင်းသား၊ ကျောင်းသူတွေ နဲ့ ဝန်ထမ်းတွေအတွက် ဖြစ်ပါတယ်",
  "Pilot townships": "လက်ရှိ ဝန်ဆောင်မှုပေးနေသည့် မြို့နယ်များ",
  "Kamayut and Hlaing.": "ကမာရွတ် နှင့် လှိုင်မြို့နယ်",
  "Listing information": "အိမ်ခန်း အချက်အလက်များ",
  "Look for availability and the last-checked date on each listing.": "အိမ်ခန်းငှါးရန်ရှိ၊ မရှိနဲ့ နောက်ဆုံးစစ်ဆေးထားတဲ့ ရက်စွဲတွေကို ဝင်ရောက်ကြည့်ရှုနိုင်ပါတယ်",
  "Let’s get started": "စတင်လိုက်ရအောင်",
  "Register as a rental agent.": "အကျိုးဆောင်အဖြစ် အကောင့်ဖွင့်ပါ",
  "Enter your name": "သင့်အမည်ကို ရိုက်ထည့်ပါ",
  "Email": "အီးမေးလ်",
  "Phone number": "ဖုန်းနံပါတ်",
  "We check every agent before showing them to renters. Your name and phone number will be public once approved.": "အိမ်ငှားမယ့်သူတွေဆီ မပြခင် အကျိုးဆောင်တိုင်းကို ကျွန်တော်တို့ဘက်က အရင်စစ်ဆေးပါတယ်။ အတည်ပြုပြီးတာနဲ့ သင့်နာမည်နဲ့ ဖုန်းနံပါတ်ကို အများမြင်အောင် ဖော်ပြပါမယ်",
  "Create a password": "စကားဝှက် ကိုရိုက်ထည့်ပါ",
  "Re-enter your password": "အပေါ်က စကားဝှက်အတိုင်း ထပ်မံရိုက်ထည့်ပါ",
  "Create account": "အကောင့်ဖွင့်မည်",
  "Continue with Google": "Google အကောင့်ဖြင့် ဝင်မည်",
  "Already have an account?": "အကောင့်ရှိပြီးသားလား",
  "Continue as guest": "အကောင့်မဖွင့်ဘဲ ဝင်မည်",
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
