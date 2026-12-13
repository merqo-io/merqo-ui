// CSS-only period switch so PricingLadder stays a server-safe module: both
// periods render and the checked radio inside the `ladder` group picks one.
export const MONTHLY_ONLY = "group-has-[input[value=yearly]:checked]/ladder:hidden";
export const YEARLY_ONLY = "hidden group-has-[input[value=yearly]:checked]/ladder:block";
