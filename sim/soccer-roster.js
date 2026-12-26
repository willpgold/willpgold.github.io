const cdn = 'https://a.espncdn.com/i/teamlogos/soccer/500/';
const club = (entry) => {
  const [name, id] = entry.split('|');
  return { id, name, attack: 80, defense: 80, logo: id.startsWith('https:') ? id : cdn + id + '.png' };
};

function preset(name, green, blue, red, entries) {
  return { name, green, blue, red, teams: entries.trim().split('\n').map(club) };
}

export const leagues = [
  preset('English Premier League', 4, 7, 3, `
Bournemouth|349
Arsenal|359
Aston Villa|362
Brentford|337
Brighton & Hove|331
Chelsea|363
Coventry City|388
Crystal Palace|384
Everton|368
Fulham|370
Hull City|306
Ipswich Town|373
Leeds|357
Liverpool|364
Manchester City|382
Manchester United|360
Newcastle|361
Nottingham Forest|393
Sunderland|366
Tottenham|367`),
  preset('English Championship', 2, 6, 3, `
Middlesbrough|369
Wolverhampton|380
West Brom|383
Stoke|336
Birmingham City|392
Southampton|376
Swansea|318
West Ham|371
Norwich|381
Sheffield Utd|398
QPR|334
Wrexham|352
Bolton|358
Portsmouth|385
Blackburn|365
Cardiff|347
Charlton Athletic|372
Millwall|391
Lincoln City|314
Watford|395
Derby County|374
Bristol City|333
Preston North End|394
Burnley|379`),
  preset('English League 1', 6, 6, 4, `
Wimbledon|3802
Barnsley|397
Blackpool|346
Bradford City|387
Bromley|3129
Burton Albion|2567
Cambridge|351
Doncaster|279
Huddersfield|335
Leicester|375
Leyton Orient|309
Luton Town|301
Mansfield Town|304
Milton Keynes|390
Notts County|340
Oxford|311
Peterborough|342
Plymouth Argyle|307
Reading|338
Sheffield Wednesday|399
Stevenage|285
Stockport|400
Wigan|350
Wycombe|344`),
  preset('English League 2', 4, 4, 3, `
Accrington|2731
Barnet|280
Bristol Rovers|308
Cheltenham|320
Chesterfield|343
Colchester|339
Crawley|2594
Crewe Alexandra|396
Exeter City|324
Fleetwood Town|3891
Gillingham|389
Grimsby|386
Newport County|635
Northampton|353
Oldham|332
Port Vale|348
Rochdale|303
Rotherham|402
Salford City|4703
Shrewsbury|302
Swindon Town|341
Tranmere|345
Walsall|401
York City|315`),
  preset('Spanish La Liga', 4, 5, 3, `
Alavés|96
Athletic Bilbao|93
Atlético Madrid|1068
Barcelona|83
Celta Vigo|85
Deportivo|90
Elche|3751
Espanyol|88
Getafe|2922
Levante|1538
Málaga|99
Osasuna|97
Racing Santander|87
Rayo Vallecano|101
Real Betis|244
Real Madrid|86
Real Sociedad|89
Sevilla|243
Valencia|94
Villarreal|102`),
  preset('Spanish La Liga 2', 3, 3, 3, `
Albacete|2737
Almería|6832
Burgos|12597
Sabadell|11487
Castellón|4438
Ceuta|5404
Cádiz|3842
Córdoba|8447
Eibar|3752
Eldense|7320
Andorra|20179
Girona|9812
Granada|3747
Las Palmas|98
Leganés|17534
Mallorca|84
Celta Fortuna|131858
Real Oviedo|92
Real Sociedad II|20983
Real Valladolid|95
Sporting Gijón|3788
Tenerife|245`),
  preset('Italian Serie A', 4, 6, 3, `
AC Milan|103
Roma|104
Atalanta|105
Bologna|107
Cagliari|2925
Como|2572
Fiorentina|109
Frosinone|4057
Genoa|3263
Inter Milan|110
Juventus|111
Lazio|112
Lecce|113
Monza|4007
Napoli|114
Parma|115
Sassuolo|3997
Torino|239
Udinese|118
Venezia|17530`),
  preset('Italian Serie B', 3, 3, 3, `
Arezzo|3345
Ascoli|3346
Benevento|4059
Carrarese|3988
Catanzaro|3257
Cesena|3337
Cremonese|4050
Empoli|2574
Hellas Verona|119
Juve Stabia|3975
Mantova|3991
Modena|2573
Padova|3952
Palermo|2923
Pisa|3956
Sampdoria|2734
Südtirol|11139
Avellino|4055
Vicenza|120
Virtus Entella|11137`),
  preset('German Bundesliga', 4, 6, 3, `
Augsburg|3841
Bayern Munich|132
Dortmund|124
Mönchengladbach|268
Frankfurt|125
Freiburg|126
Hamburg|127
Hoffenheim|7911
Köln|122
Leverkusen|131
Mainz|2950
RB Leipzig|11420
Stuttgart|134
Union Berlin|598
Werder Bremen|137
Schalke|133
Paderborn|3307
Elversberg|10388`),
  preset('German Bundesliga 2', 3, 3, 3, `
Heidenheim|6418
Magdeburg|10382
Nürnberg|269
Arminia|2506
Dynamo Dresden|7017
Energie Cottbus|123
Hannover|2428
Hertha Berlin|129
Holstein Kiel|7884
Kaiserslautern|130
Karlsruher|4471
Darmstadt|3812
Greuther Fürth|3070
St. Pauli|270
Braunschweig|3067
Bochum|121
Osnabruck|7013
Wolfsburg|138`),
  preset('French Ligue 1', 3, 5, 3, `
Angers|7868
Auxerre|172
Brest|6997
Le Havre|3236
Lens|175
Lille|166
Lorient|273
Lyon|167
Marseille|176
Monaco|174
Nice|2502
Paris FC|6851
PSG|160
Rennes|169
Strasbourg|180
Toulouse|179
Troyes|170
Le Mans|2697`),
  preset('French Ligue 2', 3, 3, 3, `
Annecy|18066
Boulogne|7869
Clermont|3171
Dunkerque|7732
Grenoble|6994
Guingamp|171
Laval|3266
Metz|177
Montpellier|274
Nancy|3267
Nantes|165
Pau|10678
Red Star|11884
Reims|3243
Rodez|7719
Saint-Étienne|178
Sochaux|272
Valenciennes|https://assets.footylogos.com/logos/valenciennes-fc/valenciennes-fc-logo-footylogos.svg`),
  preset('Brasileiro Serie A', 6, 6, 3, `
Atlético Paraná|3458
Atlético Mineiro|7632
Bahia|9967
Botafogo|6086
Chapecoense|9318
Corinthians|874
Coritiba|3456
Cruzeiro|2022
Flamengo|819
Fluminense|3445
Grêmio|6273
Internacional|1936
Mirassol|9169
Palmeiras|2029
RB Bragantino|6079
Remo|4936
Santos|2674
São Paulo|2026
Vasco|3454
Vitória|3457`),
  preset('Brasileiro Serie B', 3, 3, 3, `
América Mineiro|6154
Athletic|20851
Atlético Goianiense|10357
Avaí|9966
Botafogo-SP|10281
CRB|9970
Ceará|9969
Criciúma|9971
Cuiabá|17313
Fortaleza|6272
Goiás|3395
Juventude|6270
Londrina|17333
Novorizontino|18127
Náutico|7633
Operário|18187
Ponte Preta|3459
Sport|7635
São Bernardo|11268
Vila Nova|9973`)
];

export const clubs = [...leagues.flatMap((league) => league.teams),
  club('Fortuna|https://commons.wikimedia.org/wiki/Special:FilePath/Fortuna_D%C3%BCsseldorf.svg'),
  club('CSA|https://commons.wikimedia.org/wiki/Special:FilePath/CSA_logo.png')
].sort((a, b) => a.name.localeCompare(b.name));
