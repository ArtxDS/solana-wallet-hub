export const ONBOARDING_STORAGE_KEY = "solana-wallet-hub:onboarding";

// Runs before the first paint. The question is part of the static HTML but stays
// hidden by CSS until this marks a first visit, so nobody sees the page flash.
export const onboardingInitScript = `(function(){try{if(localStorage.getItem("${ONBOARDING_STORAGE_KEY}")===null)document.documentElement.dataset.onboarding="welcome";}catch(e){}})();`;
