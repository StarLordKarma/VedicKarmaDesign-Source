/** Versioned business restriction, not a finding about applicable law or verified location.
 * Sources and intentional conservative additions: docs/shop/MARKET-POLICY.md.
 */
export const SHOP_COUNTRY_CODES = Object.freeze(
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " "
  )
);
export const EUROPE_MARKET_POLICY_ID = "europe-excluded-2026-12-11-v1" as const;
export type ShopMarketPolicy = Readonly<{ id: typeof EUROPE_MARKET_POLICY_ID }>;
export const EUROPE_MARKET_EXCLUSIONS = Object.freeze(
  [
    // All UN M49 Europe country/area alpha-2 codes (including UK/EEA/CH).
    ..."AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA".split(
      " "
    ),
    // Conservative Europe/Asia boundary or associated cases, including EU Cyprus.
    ..."AM AZ CY GE KZ TR".split(" "),
    // European-associated overseas areas; conservative business scope, not an EU-law assertion.
    ..."AI AW BL BM BQ BV CW FK GF GL GP GS IO KY MF MQ MS NC PF PM PN RE SH SX TC TF VG WF YT".split(
      " "
    ),
  ].sort()
);
export function validShopMarketPolicy(
  value: unknown
): value is ShopMarketPolicy {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === 1 &&
    (value as ShopMarketPolicy).id === EUROPE_MARKET_POLICY_ID
  );
}
export function shopMarketCountryAllowed(
  policy: unknown,
  country: unknown
): boolean {
  return (
    validShopMarketPolicy(policy) &&
    typeof country === "string" &&
    SHOP_COUNTRY_CODES.includes(country) &&
    !EUROPE_MARKET_EXCLUSIONS.includes(country)
  );
}
export function shopMarketSnapshot(
  policy: unknown,
  country: unknown,
  declaration: unknown,
  acceptedAt: string
) {
  if (
    !shopMarketCountryAllowed(policy, country) ||
    typeof declaration !== "string" ||
    !declaration.trim()
  )
    throw Error("SHOP_MARKET_NOT_AVAILABLE");
  return {
    id: EUROPE_MARKET_POLICY_ID,
    buyerCountry: country as string,
    excludedCountryCodes: [...EUROPE_MARKET_EXCLUSIONS],
    assessment: "buyer-self-declaration-only",
    currentLocationOutsideExcludedMarketsDeclared: true,
    declaration,
    acceptedAt,
  };
}
