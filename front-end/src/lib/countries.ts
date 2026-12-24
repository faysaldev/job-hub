const CODES = ("AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ " +
  "DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG " +
  "LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR " +
  "QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW").split(" ");
const names = new Intl.DisplayNames(["en"], { type: "region" });
// Servers and browsers name these differently, and a page must read the same in both.
const FIXED: Record<string, string> = { HK: "Hong Kong", MO: "Macao", PS: "Palestine" };
export const countryName = (code: string) => FIXED[code] || names.of(code) || code;
export const COUNTRIES = CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name));

const byName = new Map(COUNTRIES.map(({ code, name }) => [name.toLowerCase(), code]));
for (const [name, code] of [["usa", "US"], ["united states of america", "US"], ["uk", "GB"], ["england", "GB"], ["scotland", "GB"], ["uae", "AE"],
  ["turkey", "TR"], ["south korea", "KR"]]) byName.set(name, code);

/** Reads the country from text such as "Dhaka, Bangladesh". Anything unclear returns undefined, never a guess. */
export const countryFromLocation = (location?: string) => byName.get((location || "").split(",").pop()!.trim().toLowerCase());
