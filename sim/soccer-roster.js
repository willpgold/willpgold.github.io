const cdn = 'https://a.espncdn.com/i/teamlogos/soccer/500/';
const club = (entry) => {
  const [name, id] = entry.split('|');
  return { id, name, attack: 80, defense: 80, logo: id.startsWith('https:') ? id : cdn + id + '.png' };
};

function preset(country, name, green, blue, red, entries, settings = {}) {
  return { country, name, green, blue, red, ...settings,
    teams: entries.trim().split('\n').map((entry, index) => ({
      ...club(entry), country, division: settings.divisions?.[Math.floor(index / 15)]?.id || ''
    }))
  };
}

export const leagues = [
  preset('England', 'English Premier League', 4, 7, 3, `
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
  preset('England', 'English Championship', 2, 6, 3, `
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
  preset('England', 'English League 1', 6, 6, 4, `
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
  preset('England', 'English League 2', 4, 4, 3, `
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
  preset('Spain', 'Spanish La Liga', 4, 5, 3, `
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
  preset('Spain', 'Spanish La Liga 2', 3, 3, 3, `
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
  preset('Italy', 'Italian Serie A', 4, 6, 3, `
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
  preset('Italy', 'Italian Serie B', 3, 3, 3, `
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
  preset('Germany', 'German Bundesliga', 4, 6, 3, `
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
  preset('Germany', 'German Bundesliga 2', 3, 3, 3, `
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
  preset('France', 'French Ligue 1', 3, 5, 3, `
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
  preset('France', 'French Ligue 2', 3, 3, 3, `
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
  preset('Brazil', 'Brasileiro Serie A', 6, 6, 3, `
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
  preset('Brazil', 'Brasileiro Serie B', 3, 3, 3, `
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
Vila Nova|9973`),
  preset('Netherlands', 'Dutch Eredivisie', 3, 3, 3, `
Den Haag|2726
AZ Alkmaar|140
Ajax|139
Excelsior|2566
Groningen|145
Twente|152
Utrecht|153
Feyenoord|142
Fortuna Sittard|143
Go Ahead Eagles|3706
Heerenveen|146
Nijmegen|147
Zwolle|2565
PSV|148
Cambuur|3736
Sparta Rotterdam|151
Telstar|3735
Willem II|156`),
  preset('Netherlands', 'Dutch Eerste Divisie', 3, 3, 3, `
Almere City|5291
Den Bosch|271
De Graafschap|144
Dordrecht|4426
Eindhoven|3732
Emmen|3707
Helmond|3775
Heracles|3708
Jong Ajax|10597
Jong AZ|18748
Jong PSV|9983
Jong Utrecht|18278
Maastricht|3730
Breda|141
RKC Waalwijk|155
Roda JC|149
TOP Oss|3728
Vitesse|154
Volendam|2727
VVV-Venlo|3731`),
  preset('Portugal', 'Portuguese Primeira Liga', 3, 3, 3, `
Viseu|21607
Alverca|21613
Arouca|15784
Benfica|1929
Braga|2994
C.D. Nacional|3472
Casa Pia|21581
Estoril|12216
Estrela|21610
Famalicao|12698
Porto|437
Vicente|3699
Maritimo|552
Moreirense|3696
Rio Ave|3822
Santa Clara|12215
Sporting CP|2250
Guimaraes|5309`),
  preset('Belgium', 'Belgian Pro League', 3, 3, 3, `
Anderlecht|441
Antwerp|17544
Cercle Brugge|3610
Club Brugge|570
Gent|3611
Kortrijk|5786
Mechelen|7879
Westerlo|606
Lommel|22269
Leuven|5579
La Louvière|131235
Genk|938
Charleroi|3616
Sint-Truidense|936
Liege|559
Union St-Gilloise|5807
Waasland-Beveren|13450
Zulte-Wagerem|4691`),
  preset('Scotland', 'Scottish Premiership', 3, 3, 2, `
Aberdeen|263
Celtic|256
Dundee|261
Dundee United|264
Falkirk|254
Hearts|262
Hibernian|258
Kilmarnock|260
St Johnstone|267
Motherwell|266
Rangers|257
St Mirren|250`),
  preset('Türkiye', 'Turkish Super Lig', 3, 3, 3, `
Alanyaspor|9078
Amed|132335
Besiktas|1895
Rizespor|7656
Erzurum|19267
Eyupspor|20729
Fenerbahçe|436
Galatasaray|432
Gaziantep|20070
Genclerbirligi|996
Goztepe|789
Basaksehir|7914
Kasimpasa|6870
Kocaelispor|995
Konyaspor|7648
Samsunspor|11429
Trabzonspor|997
Çorum|132334`),
  preset('Austria', 'Austrian Bundesliga', 3, 3, 3, `
Lustenau|21540
Austria Wien|1382
Grazer|21846
LASK Linz|4411
RB Salzburg|2790
Rapid Wien|519
Rheindorf Altach|4405
Sturm Graz|3746
Ried|3759
Hartberg|6907
Swarovksi Tirol|18794
Wolfsberger|13294`),
  preset('Norway', 'Norwegian Eliteserien', 3, 3, 2, `
Aalesund|3278
Bodo/Glimt|2980
Fredrikstad|3039
Ham Kam|21380
Start|6750
KFUM Oslo|22165
Kristiansund|6672
Lillestrøm|987
Molde|2715
Rosenborg|438
Brann|620
Sandefjord|3279
Sarpsborg|5002
Tromso|5270
Viking|510
Vålerenga|2791`),
  preset('Norway', 'Norwegian 1. Division', 2, 2, 2, `
Haugesund|https://www.fkh.no/_/image/dff142f0-041c-49cd-bac2-f5311254efa0:6064425925da495c54dfee7cbbcde8defc3b9897/wide-72-72/Logo%20550%202.svg
Kongsvinger|https://www.kil.no/_/image/3d12bb1b-eade-445a-8213-d5c6e7d05c50:e04e0f190d5399d05a29ffcf07b3e2affd5222c8/wide-72-72/KIL_logo_2019888.svg
Strømsgodset|https://www.godset.no/_/asset/no.seeds.app.football:000001a25c79b5d0/img/logo/sif/logo.png
Ranheim|https://www.ranheimfotball.no/_/image/321f130f-f055-40da-8231-d7b75d141c7b:91fc137488fddcbbeb6be1b02b9f3e059aca5a3f/wide-72-72/RIL_nettside3.svg
Stabæk|https://www.stabak.no/_/image/477e7492-47bd-41ea-a382-e7a2a5199c42:61d5c4da33acfb4855b5f0da3278ba51386829f2/wide-72-72/stb_logo_06_2023.svg
Odds|https://www.odd.no/_/image/6b8b0e8c-dfd7-406b-8cb3-da6bace0b824:8824fa0e19a4c5dce6927662108f6ee9bcbc3949/wide-72-72/Odd%20logo%20til%20odd_no.png
Strømmen|https://www.strommen-if.no/_/asset/no.seeds.app.football:000001a25c7940a0/img/logo/str/logo.png
Egersund|https://www.eikfotball.no/_/image/ab435b06-60a4-4aef-9a32-10163b2e7776:d511df107512c810c4ce03ff065a222accf6e72e/wide-72-72/EIK%20logo%20stor.png
Hødd|https://www.hodd.no/_/image/ebe78781-4a31-4f73-a601-be2d9e85cb38:6b5b832e48a89b60a7c4847f7d3cffdb9753353e/wide-72-72/hodd_logo-kvit.png
Sogndal|https://www.sogndalfotball.no/_/asset/no.seeds.app.football:000001a25c788520/img/logo/sog/logo.png
Bryne|https://www.brynefk.no/_/image/e9942270-ec69-47e3-a1ed-97388e62c718:ba8aa39696ba2eb8a4cd2c6709bf3b72f9668d6a/wide-72-72/_BRY_android-icon-512x512.png
Lyn|https://www.lyn1896.no/_/asset/no.seeds.app.football:000001a25c8546c0/img/logo/lyn/logo.png
Sandnes|https://www.sandnesulf.no/_/image/15160aeb-7434-40b8-94fe-f44a1337c07c:eaca4a659c21df4c2ab4fdd37299531876515833/wide-72-72/logo.png
Moss|https://www.mossfk.no/_/asset/no.seeds.app.football:000001a25c849ae0/img/logo/mos/logo.png
Åsane|https://www.asanefotball.no/_/asset/no.seeds.app.football:000001a25c7c3670/img/logo/aas/logo.png
Raufoss|https://www.raufossfotball.no/_/image/2874029b-6757-472c-869d-486d6b70b538:8471e939565de7c3150da344bb90b4eaf8d13aec/wide-72-72/RAU-logo-2024-square.png`),
  preset('Russia', 'Russian Premier League', 3, 3, 3, `
Grozny|2991
Tolyatti|22271
CSKA Moscow|1963
Dinamo Moscow|596
Dynamo Makhachkala|22300
Kaliningrad|21949
Voronezh|21539
Orenburg|18285
Krasnodar|11336
Sovetov|3850
Lokomotiv Moscow|442
Rodina Moscow|21927
Rostov|3852
Rubin Kazan|3851
Spartak Moscow|1941
Zenit|2533`),
  preset('Greece', 'Greek Super League', 3, 3, 2, `
AEK Athens|887
Aris|11553
Asteras Tripoli|8354
Atromitos|6790
Iraklis|2575
Kalamata|132429
Kifisia|21969
Levadiakos|5276
Crete|1010
Olympiacos|435
PAOK|605
Panathinaikos|443
Panetolikos|11431
Volos|20043`),
  preset('Denmark', 'Danish Superliga', 3, 3, 2, `
Horsens|3585
Aarhus|7853
Brøndby|575
København|909
Midtjylland|572
Nordsjælland|3101
Lyngby|7860
Odense|11550
Randers|3132
Silkeborg|607
Sønderjyske|8118
Viborg|3153`),
  preset('Sweden', 'Swedish Allsvenskan', 3, 3, 2, `
AIK|994
Häcken|7834
Djurgården|2339
Falkenbergs|3630
GAIS|8222
Hammarby|2495
Brommapojkarna|8221
Elfsborg|529
Göteborg|2556
Norrköping|8544
Sirius|8547
Kalmar|3052
Malmö|2720
Mjällby|20301
Vasterås|22163
Örgryte|131552`),
  preset('Sweden', 'Swedish Superettan', 2, 2, 2, `
Varbergs|https://information-20ca4.kxcdn.com/teamImages/VAR/lo70slxs-var.png
Östersunds|https://information-20ca4.kxcdn.com/teamImages/OFK/lo730prv-ofk.png
Lanskrona|https://information-20ca4.kxcdn.com/teamImages/LAN/lefon4jh-Landskrona_BoIS.png
Oddevold|https://information-20ca4.kxcdn.com/teamImages/IKO/lsx0zoe6-oddevoldlogo.png
Östers|https://information-20ca4.kxcdn.com/teamImages/OIF/lo734oh6-oster.png
Sandvikens|https://logo-index.com/wp-content/uploads/2026/06/sandvikens.svg
Nordic United|https://information-20ca4.kxcdn.com/teamImages/NFC/mke1doms-NordicUnitedFC.png
Värnamo|https://information-20ca4.kxcdn.com/teamImages/VARN/lo72dctd-varn.png
Helsingborgs|https://information-20ca4.kxcdn.com/teamImages/HIF/lf89k8un-HIF_emblem.png
Ljungskile|https://information-20ca4.kxcdn.com/teamImages/AIK/mke0hawz-Ljungskile-SK.png
Örebro|https://information-20ca4.kxcdn.com/teamImages/OSK/lo731suk-ore.png
Norrby|https://information-20ca4.kxcdn.com/teamImages/NIF/lo8dml7n-norrby-if.png
Brage|https://information-20ca4.kxcdn.com/teamImages/IKB/lo7304w3-ikb.png
Sundsvall|https://information-20ca4.kxcdn.com/teamImages/SUN/lps4uo4a-gif-logga.png
Degerfors|https://information-20ca4.kxcdn.com/teamImages/DEIF/lo70mdul-deif.png
Halmstads|https://information-20ca4.kxcdn.com/teamImages/HBK/lo70nff2-hbk.png`),
  preset('Argentina', 'Argentinian Liga de Fútbol', 6, 6, 3, `
Aldosivi|9739
Argentinos Juniors|3
Atlético Tucumán|9785
Banfield|235
Barracas Central|10060
Belgrano Córdoba|4
Boca Juniors|5
Central Córdoba|11989
Defensa y Justicia|8950
Deportivo Riestra|17702
Estudiantes de La Plata|8
Estudiantes de Río Cuarto|19685
Gimnasia Mendoza|11972
Gimnasia La Plata|9
Huracán|10
Independiente|11
Independiente Rivadavia|9744
Instituto Córdoba|2975
Lanús|12
Newell's Old Boys|14
Platense|7764
Racing Club|15
River Plate|16
Rosario Central|17
San Lorenzo|18
Sarmiento Junín|10158
Talleres Córdoba|19
Tigre|7767
Unión Santa Fe|20
Vélez Sarsfield|21`),
  preset('Paraguay', 'Paraguayan Primera División', 2, 2, 2, `
2 de Mayo|6097
Cerro Porteño|2671
Club Olimpia|2675
Deportivo Recoleta|22517
Guaraní|7385
Libertad|2670
Nacional Asunción|5584
Rubio Ñú|10080
Sportivo Ameliano|21313
Sportivo Luqueño|5583
Sportivo San Lorenzo|17671
Sportivo Trinidense|7466`),
  preset('Peru', 'Peruvian Liga 1', 2, 2, 3, `
ADT|21314
Alianza Atlético|5267
Alianza Lima|2680
Atlético Grau|20293
Cienciano del Cusco|3372
Comerciantes|18153
Cusco|11995
Deportivo Garcilaso|21819
Cajamarca|131655
Juan Pablo II|22534
Los Chankas|22168
Melgar|7312
Sport Boys|5570
Sport Huancayo|10318
Sporting Cristal|2673
UTC|10122
Universitario|2685
Deportivo Moquegua|131654`),
  preset('Chile', 'Chilean Primera División', 2, 2, 2, `
Audax Italiano|4138
Cobresal|4133
Colo Colo|2688
Coquimbo Unido|8186
Deportes Concepcion|8110
Deportes Limache|19195
Everton|4129
La Serena|4137
O'Higgins|6072
Palestino|4422
Universidad Católica|885
Universidad de Chile|4139
Universidad de Concepción|5362
Unión La Calera|10144
Ñublense|7427
Huachipato|4134`),
  preset('Bolivia', 'Bolivian Liga Profesional', 2, 2, 3, `
ABB|130875
Always Ready|19425
Aurora|6046
Blooming|6047
Bolívar|2681
San José|22174
Guabirá|9497
Independiente Petrolero|20889
Nacional Potosí|10311
Oriente Petrolero|2682
Real Oruro|22523
Real Potosí|6051
Real Tomayapo|20890
San Antonio Bulo Bulo|22137
The Strongest|2687
Universitario de Vinto|21379`),
  preset('Ecuador', 'Ecuador LigaPro', 2, 2, 2, `
Aucas|6017
Barcelona SC|2686
Delfín|1011
Deportivo Cuenca|4812
Emelec|2668
Guayaquil City|11124
Independiente del Valle|17086
Leones|131702
Libertad|21843
Liga de Quito|4816
Macará|18439
Manta|10307
Mushuc Runa|17176
Orense|20695
Técnico Universitario|9292
Universidad Católica|9283`),
  preset('Colombia', 'Colombian Primera A', 3, 3, 3, `
Águilas Doradas|9762
Alianza|9761
América de Cali|8109
Bucaramanga|6137
Atlético Nacional|5264
Boyacá Chicó|5480
Cúcuta|6101
Deportivo Cali|2672
Pasto|5485
Pereira|5486
Fortaleza|4928
Medellín|2690
Santa Fe|5488
Inter Bogotá|7445
Jaguares|10309
Atlético Junior|4815
Millonarios|5484
Once Caldas|2919
Tolima|5489
Llaneros|7915`),
  preset('Uruguay', 'Uruguayan Primera División', 2, 2, 0, `
Albion|21403
Boston River|9999
Central Español|131688
Cerro|5490
Cerro Largo|9902
Danubio|4817
Defensor Sporting|1007
Maldonado|10000
Juventud|8416
Liverpool|5492
Montevideo City|19002
Montevideo Wanderers|5501
Nacional|2684
Peñarol|2683
Progreso|6866
Racing|9903`, { bottomGreen: 2 }),
  preset('Venezuela', 'Venezuelan Primera División', 2, 2, 2, `
Puerto Cabello|18995
Anzoátegui|13783
Carabobo|6037
Caracas|4811
La Guaira|17090
Táchira|4818
Metropolitanos|13481
Monagas|6041
Portuguesa|6762
Rayo Zuliano|21850
Trujillanos|5268
Zamora|6763`),
  preset('Australia', 'Australian A-League', 6, 6, 0, `
Adelaide|5321
Auckland|22344
Brisbane|5326
Central Coast|5325
Macarthur|19340
Melbourne City|11143
Melbourne Victory|5328
Newcastle|5323
Perth|5322
Sydney|5327
Wellington|8352
Western Sydney|13696`, { playoff: { size: 6, draw: 'seeded', formats: ['single', 'legs', 'single'] } }),
  preset('Saudi Arabia', 'Saudi Pro League', 3, 3, 2, `
Abha|21833
Al Ahli|8346
Al Diriyah|131746
Al Ettifaq|8363
Al Faisaly|21446
Al Fateh|13033
Al Fayha|21827
Al Hazem|21964
Al Hilal|929
Al Ittihad|2276
Al Khaleej|21829
Al Kholood|22028
Al Nassr|817
Al Qadsiah|22022
Al Riyadh|21965
Al Shabab|793
Al Taawoun|18459
Neom|130899`),
  preset('South Africa', 'South African Premiership', 2, 2, 2, `
AmaZulu|7079
Chippa|11913
Durban City|22348
Golden Arrows|7077
Kaizer Chiefs|7081
Kruger|22350
Mamelodi|7084
Marumo|13317
Milford|21990
Orlando Pirates|7085
Polokwane City|7099
Sekhukhune|20814
Richards Bay|18825
Siwelele|131361
Stellenbosch|18615
TS Galaxy|19298`),
  preset('Mexico', 'Mexican Liga BBVA', 8, 8, 0, `
América|227
Atlante|226
Atlas|216
Atlético de San Luis|15720
Cruz Azul|218
Juárez|17851
Guadalajara|219
León|228
Monterrey|220
Necaxa|229
Pachuca|234
Puebla|231
Pumas|233
Querétaro|222
Santos|225
Tigres|232
Tijuana|10125
Toluca|223`, { playoff: { size: 8, draw: 'seeded', formats: ['legs', 'legs', 'legs'] } }),
  preset('United States', 'MLS', 0, 0, 0, `
Nashville|18986
Inter Miami|20232
New England|189
Chicago|182
Charlotte|21300
Philadelphia|10739
Columbus|183
Orlando City|12011
Cincinnati|18267
RB New York|190
New York City|17606
Toronto|7318
Atlanta United|18418
D.C. United|193
Montréal|9720
Vancouver|9727
Dallas|185
St. Louis|21812
San Jose|191
Houston Dynamo|6077
LAFC|18966
Portland|9723
Seattle|9726
Real Salt Lake|4771
Minnesota|17362
LA Galaxy|187
San Diego|22529
Austin|20906
Sporting KC|186
Colorado|184`, { divisionColors: { green: 8, blue: 0, red: 0 }, divisions: [{ id: 'east', name: 'Eastern' }, { id: 'west', name: 'Western' }], playoff: { size: 16, draw: 'seeded', formats: ['single', 'single', 'single', 'best3'], separateDivisions: true } })
];

const clubCountries = new Map(Object.entries({
  'Auckland': 'New Zealand', 'Wellington': 'New Zealand',
  'Vancouver': 'Canada', 'Toronto': 'Canada', 'Montréal': 'Canada',
  'Swansea': 'Wales', 'Wrexham': 'Wales', 'Cardiff': 'Wales', 'Newport County': 'Wales',
  'Andorra': 'Andorra'
}));
for (const league of leagues) {
  for (const team of league.teams) team.country = clubCountries.get(team.name) || league.country;
}

const unassigned = [
  ['Germany', 'Fortuna|https://commons.wikimedia.org/wiki/Special:FilePath/Fortuna_D%C3%BCsseldorf.svg'],
  ['Brazil', 'CSA|https://commons.wikimedia.org/wiki/Special:FilePath/CSA_logo.png'],
  ['Austria', 'Mattersburg|https://logo-index.com/wp-content/uploads/2026/06/mattersburg.svg'],
  ['Austria', 'Klagenfurt|https://upload.wikimedia.org/wikipedia/commons/a/a6/Logo_of_the_Austria_Klagenfurt.png']
].map(([country, entry]) => ({ ...club(entry), country }));

export const clubs = [...leagues.flatMap((league) => league.teams), ...unassigned]
  .sort((a, b) => a.name.localeCompare(b.name));
export const countries = [...new Set(clubs.map((team) => team.country))].sort();
