/*
 * GOLD SIMS 2026 FBS baseline.
 * Attack and defense defaults are seeded from 2026 points scored/allowed per game
 * and remain editable. The six existing game-demo ratings are preserved. New
 * ratings are centered on 75 and scaled at 1.25 points per scoring point.
 */
(() => {
  const rows = `
ACC|Boston College|BC|20.2|28.7
ACC|California|CAL|22.8|31.8
ACC|Clemson|CLEM|20.9|19.4
ACC|Duke|DUKE|28.2|17.0
ACC|Florida State|FSU|26.0|26.6
ACC|Georgia Tech|GT|22.0|34.1
ACC|Louisville|LOU|37.2|23.4
ACC|Miami|MIA|42.8|19.1
ACC|NC State|NCSU|27.1|27.2
ACC|North Carolina|UNC|26.4|22.3
ACC|Pittsburgh|PITT|27.0|23.1
ACC|SMU|SMU|31.4|26.2
ACC|Stanford|STAN|25.2|35.0
ACC|Syracuse|SYR|27.5|28.2
ACC|Virginia|UVA|28.9|21.0
ACC|Virginia Tech|VT|30.2|26.7
ACC|Wake Forest|WAKE|43.3|15.5
American|Army|ARMY|30.1|23.2
American|Charlotte|CLT|19.4|36.0
American|East Carolina|ECU|21.2|22.8
American|Florida Atlantic|FAU|38.3|31.9
American|Memphis|MEM|37.9|27.2
American|Navy|NAVY|29.9|30.4
American|North Texas|UNT|38.8|29.1
American|Rice|RICE|21.3|32.3
American|South Florida|USF|26.8|20.6
American|Temple|TEM|24.7|29.4
American|Tulane|TUL|21.8|28.2
American|Tulsa|TULSA|33.3|22.3
American|UAB|UAB|21.4|22.2
American|UTSA|UTSA|31.6|26.9
Big 12|Arizona|ARIZ|35.3|22.3
Big 12|Arizona State|ASU|27.5|27.6
Big 12|Baylor|BAY|27.6|19.2
Big 12|BYU|BYU|31.7|18.7
Big 12|Cincinnati|CIN|29.6|31.3
Big 12|Colorado|COLO|24.6|29.2
Big 12|Houston|HOU|34.6|24.3
Big 12|Iowa State|ISU|29.9|28.4
Big 12|Kansas|KU|31.5|26.4
Big 12|Kansas State|KSU|28.3|27.8
Big 12|Oklahoma State|OKST|41.8|30.9
Big 12|TCU|TCU|23.2|19.8
Big 12|Texas Tech|TTU|38.2|23.4
Big 12|UCF|UCF|30.0|27.0
Big 12|Utah|UTAH|39.1|19.2
Big 12|West Virginia|WVU|34.0|36.2
Big Ten|Illinois|ILL|25.3|24.5
Big Ten|Indiana|IND|32.0|13.8
Big Ten|Iowa|IOWA|28.6|11.8
Big Ten|Maryland|MD|26.7|30.4
Big Ten|Michigan|MICH|16.8|19.8
Big Ten|Michigan State|MSU|18.3|24.9
Big Ten|Minnesota|MINN|21.8|23.8
Big Ten|Nebraska|NEB|28.4|17.3
Big Ten|Northwestern|NW|28.8|19.9
Big Ten|Ohio State|OSU|35.2|17.9
Big Ten|Oregon|ORE|34.2|20.5
Big Ten|Penn State|PSU|29.4|19.9
Big Ten|Purdue|PUR|24.7|33.5
Big Ten|Rutgers|RUT|23.2|31.0
Big Ten|UCLA|UCLA|29.2|17.0
Big Ten|USC|USC|32.1|23.0
Big Ten|Washington|WASH|26.5|21.8
Big Ten|Wisconsin|WIS|25.9|15.5
Conference USA|Delaware|DEL|29.4|28.0
Conference USA|Florida International|FIU|20.2|21.5
Conference USA|Jacksonville State|JAXST|28.2|20.1
Conference USA|Kennesaw State|KENN|26.8|25.4
Conference USA|Liberty|LIB|35.4|15.7
Conference USA|Middle Tennessee|MTSU|28.8|30.8
Conference USA|Missouri State|MOST|24.2|30.7
Conference USA|New Mexico State|NMSU|22.7|29.2
Conference USA|Sam Houston|SHSU|17.4|27.8
Conference USA|Western Kentucky|WKU|24.2|33.7
Independent|Notre Dame|ND|39.2|13.2
Independent|UConn|UCONN|32.3|24.4
MAC|Akron|AKR|19.1|31.8
MAC|Ball State|BALL|20.9|32.8
MAC|Bowling Green|BGSU|17.2|27.0
MAC|Buffalo|BUFF|25.0|22.6
MAC|Central Michigan|CMU|20.3|22.6
MAC|Eastern Michigan|EMU|20.2|26.0
MAC|Kent State|KENT|14.3|28.8
MAC|Massachusetts|UMASS|24.3|22.5
MAC|Miami (OH)|M-OH|27.4|23.7
MAC|Ohio|OHIO|29.0|24.2
MAC|Sacramento State|SAC|15.8|28.1
MAC|Toledo|TOL|33.0|20.9
MAC|Western Michigan|WMU|28.0|20.2
Mountain West|Air Force|AF|29.4|20.1
Mountain West|Hawaiʻi|HAW|18.3|21.7
Mountain West|Nevada|NEV|20.4|21.8
Mountain West|New Mexico|UNM|32.8|12.9
Mountain West|North Dakota State|NDSU|28.6|14.7
Mountain West|Northern Illinois|NIU|17.7|34.5
Mountain West|San José State|SJSU|20.4|23.5
Mountain West|UNLV|UNLV|26.2|23.7
Mountain West|UTEP|UTEP|14.1|34.9
Mountain West|Wyoming|WYO|20.9|20.9
Pac-12|Boise State|BOISE|38.8|26.5
Pac-12|Colorado State|CSU|33.2|47.8
Pac-12|Fresno State|FRES|27.9|25.2
Pac-12|Oregon State|ORST|37.7|26.8
Pac-12|San Diego State|SDSU|25.3|30.2
Pac-12|Texas State|TXST|38.1|30.2
Pac-12|Utah State|USU|18.8|23.1
Pac-12|Washington State|WSU|23.2|25.8
SEC|Alabama|BAMA|35.7|18.2
SEC|Arkansas|ARK|18.9|26.9
SEC|Auburn|AUB|29.1|23.8
SEC|Florida|FLA|31.1|24.9
SEC|Georgia|UGA|42.9|12.8
SEC|Kentucky|UK|26.8|25.2
SEC|LSU|LSU|32.8|18.2
SEC|Mississippi State|MSST|24.7|29.0
SEC|Missouri|MIZ|29.3|23.1
SEC|Oklahoma|OU|23.8|19.0
SEC|Ole Miss|MISS|35.1|24.3
SEC|South Carolina|SC|28.4|25.0
SEC|Tennessee|TENN|30.6|14.0
SEC|Texas|TEX|30.2|15.6
SEC|Texas A&M|TAMU|21.2|19.5
SEC|Vanderbilt|VU|21.0|28.8
Sun Belt|App State|APP|23.9|22.7|East
Sun Belt|Arkansas State|ARST|24.3|26.7|West
Sun Belt|Coastal Carolina|COAST|23.7|28.9|East
Sun Belt|Georgia Southern|GASO|29.9|17.0|East
Sun Belt|Georgia State|GAST|32.7|28.2|East
Sun Belt|James Madison|JMU|41.2|20.8|East
Sun Belt|Louisiana|ULL|32.4|23.2|West
Sun Belt|Louisiana Tech|LT|34.7|21.6|West
Sun Belt|Marshall|MARSH|22.7|29.2|East
Sun Belt|Old Dominion|ODU|16.6|26.2|East
Sun Belt|South Alabama|USA|31.6|29.3|West
Sun Belt|Southern Miss|USM|27.6|34.6|West
Sun Belt|Troy|TROY|19.1|27.4|West
Sun Belt|ULM|ULM|19.6|33.2|West
`.trim();

  const powerConferences = new Set(['ACC', 'Big Ten', 'Big 12', 'SEC']);
  const parsed = rows.split('\n').map((line) => {
    const [conference, name, abbr, pointsForText, pointsAgainstText, division = ''] = line.split('|');
    const pointsFor = Number(pointsForText);
    const pointsAgainst = Number(pointsAgainstText);
    const isIndependent = conference === 'Independent';
    const slug = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return { id: slug, conference, name, abbr, division: division || null, isIndependent, powerConference: isIndependent ? null : powerConferences.has(conference), pointsFor, pointsAgainst };
  });

  const meanPointsFor = parsed.reduce((sum, team) => sum + team.pointsFor, 0) / parsed.length;
  const meanPointsAgainst = parsed.reduce((sum, team) => sum + team.pointsAgainst, 0) / parsed.length;
  const ratingScale = 1.25;
  const clampRating = (value) => Math.max(0, Math.min(100, Math.round(value)));
  const espnLogoIds = {
    'Boston College': 103, California: 25, Clemson: 228, Duke: 150, 'Florida State': 52,
    'Georgia Tech': 59, Louisville: 97, Miami: 2390, 'NC State': 152, 'North Carolina': 153,
    Pittsburgh: 221, SMU: 2567, Stanford: 24, Syracuse: 183, Virginia: 258,
    'Virginia Tech': 259, 'Wake Forest': 154,
    Army: 349, Charlotte: 2429, 'East Carolina': 151, 'Florida Atlantic': 2226,
    Memphis: 235, Navy: 2426, 'North Texas': 249, Rice: 242, 'South Florida': 58,
    Temple: 218, Tulane: 2655, Tulsa: 202, UAB: 5, UTSA: 2636,
    Arizona: 12, 'Arizona State': 9, Baylor: 239, BYU: 252, Cincinnati: 2132,
    Colorado: 38, Houston: 248, 'Iowa State': 66, Kansas: 2305, 'Kansas State': 2306,
    'Oklahoma State': 197, TCU: 2628, 'Texas Tech': 2641, UCF: 2116, Utah: 254,
    'West Virginia': 277,
    Illinois: 356, Indiana: 84, Iowa: 2294, Maryland: 120, Michigan: 130,
    'Michigan State': 127, Minnesota: 135, Nebraska: 158, Northwestern: 77,
    'Ohio State': 194, Oregon: 2483, 'Penn State': 213, Purdue: 2509, Rutgers: 164,
    UCLA: 26, USC: 30, Washington: 264, Wisconsin: 275,
    Delaware: 48, 'Florida International': 2229, 'Jacksonville State': 55,
    'Kennesaw State': 338, Liberty: 2335, 'Middle Tennessee': 2393, 'Missouri State': 2623,
    'New Mexico State': 166, 'Sam Houston': 2534, 'Western Kentucky': 98,
    'Notre Dame': 87, UConn: 41,
    Akron: 2006, 'Ball State': 2050, 'Bowling Green': 189, Buffalo: 2084,
    'Central Michigan': 2117, 'Eastern Michigan': 2199, 'Kent State': 2309,
    Massachusetts: 113, 'Miami (OH)': 193, Ohio: 195, 'Sacramento State': 16,
    Toledo: 2649, 'Western Michigan': 2711,
    'Air Force': 2005, 'Hawaiʻi': 62, Nevada: 2440, 'New Mexico': 167,
    'North Dakota State': 2449, 'Northern Illinois': 2459, 'San José State': 23,
    UNLV: 2439, UTEP: 2638, Wyoming: 2751,
    'Boise State': 68, 'Colorado State': 36, 'Fresno State': 278, 'Oregon State': 204,
    'San Diego State': 21, 'Texas State': 326, 'Utah State': 328, 'Washington State': 265,
    Alabama: 333, Arkansas: 8, Auburn: 2, Florida: 57, Georgia: 61, Kentucky: 96,
    LSU: 99, 'Mississippi State': 344, Missouri: 142, Oklahoma: 201, 'Ole Miss': 145,
    'South Carolina': 2579, Tennessee: 2633, Texas: 251, 'Texas A&M': 245, Vanderbilt: 238,
    'App State': 2026, 'Arkansas State': 2032, 'Coastal Carolina': 324,
    'Georgia Southern': 290, 'Georgia State': 2247, 'James Madison': 256,
    Louisiana: 309, 'Louisiana Tech': 2348, Marshall: 276, 'Old Dominion': 295,
    'South Alabama': 6, 'Southern Miss': 2572, Troy: 2653, ULM: 2433
  };
  const preservedDemoRatings = {
    Texas: [89, 82], Oklahoma: [83, 87], BYU: [86, 88],
    Indiana: [89, 82], Tennessee: [85, 92], Iowa: [82, 90]
  };

  // User-set defaults; all teams not listed here keep the 2026-derived values.
  const ratingOverrides = {
    Clemson:[79,80],Duke:[76,81],'Florida State':[82,80],'NC State':[77,75],'Virginia Tech':[80,75],'Wake Forest':[89,84],
    'East Carolina':[72,68],'Florida Atlantic':[73,60],'North Texas':[77,65],UTSA:[76,66],
    'Arizona State':[80,74],Houston:[81,76],Baylor:[79,82],'Iowa State':[82,77],Kansas:[75,75],'Kansas State':[79,75],'Oklahoma State':[89,71],TCU:[75,79],'West Virginia':[83,70],
    Illinois:[77,79],Indiana:[86,83],Iowa:[79,94],Michigan:[85,89],'Michigan State':[73,77],Nebraska:[80,84],Oregon:[86,79],'Penn State':[79,86],USC:[82,80],Washington:[84,75],Wisconsin:[74,79],
    Liberty:[75,71],'Middle Tennessee':[69,67],'Western Kentucky':[65,63],UConn:[76,73],
    'Eastern Michigan':[70,66],'Central Michigan':[67,65],'Miami (OH)':[64,67],Ohio:[65,63],Toledo:[68,66],
    'New Mexico':[74,79],'North Dakota State':[70,76],UTEP:[64,65],Wyoming:[68,73],
    'Boise State':[80,69],'Colorado State':[70,62],'Oregon State':[80,76],'Texas State':[74,62],'Utah State':[65,69],'Washington State':[68,67],
    Alabama:[92,87],Arkansas:[78,77],Auburn:[83,81],Florida:[85,80],Georgia:[93,90],Kentucky:[80,80],LSU:[84,81],'Mississippi State':[79,81],Missouri:[83,81],Oklahoma:[81,85],'Ole Miss':[87,83],'South Carolina':[80,80],Texas:[90,82],'Texas A&M':[79,82],Vanderbilt:[76,75],
    'App State':[76,73],'Coastal Carolina':[70,63],'Georgia Southern':[68,66],'Georgia State':[71,65],'Louisiana Tech':[72,70],Marshall:[68,67]
  };

  window.GOLD_SIMS_TEAMS = Object.freeze(parsed.map((team) => {
    const baseAttack = ratingOverrides[team.name]?.[0] ?? preservedDemoRatings[team.name]?.[0] ?? clampRating(75 + (team.pointsFor - meanPointsFor) * ratingScale);
    const baseDefense = ratingOverrides[team.name]?.[1] ?? preservedDemoRatings[team.name]?.[1] ?? clampRating(75 + (meanPointsAgainst - team.pointsAgainst) * ratingScale);
    const groupOf6Adjustment = !team.powerConference && !team.isIndependent ? 7 : 0;
    return Object.freeze({
    ...team,
    attack: clampRating(ratingOverrides[team.name]?.[0] ?? (baseAttack - groupOf6Adjustment)),
    defense: clampRating(ratingOverrides[team.name]?.[1] ?? (baseDefense - groupOf6Adjustment)),
    logoUrl: espnLogoIds[team.name]
      ? `https://a.espncdn.com/i/teamlogos/ncaa/500/${espnLogoIds[team.name]}.png`
      : null,
    independentSchedule: null,
    stadium: null,
    city: null
  });
  }));
})();
