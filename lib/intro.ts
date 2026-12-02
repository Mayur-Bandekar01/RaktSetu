// Shared by the server layout (pre-paint script) and the client IntroLoader; no "use client" so the string inlines.
export const INTRO_KEY = "raktsetu:intro-seen";
/** Runs before paint: skip the intro if already seen this tab session or reduced motion is on. */
export const INTRO_SCRIPT = `try{if(sessionStorage.getItem('${INTRO_KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.intro='skip'}catch(e){document.documentElement.dataset.intro='skip'}`;
