const cdn = 'https://a.espncdn.com/i/teamlogos/soccer/500/';
const club = (entry) => {
  const [name, id, rating, logo] = entry.split('|');
  return { id, name, rating: Number(rating), logo: logo || (id.startsWith('https:') ? id : cdn + id + '.png') };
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
Bournemouth|349|73
Arsenal|359|91
Aston Villa|362|86
Brentford|337|79
Brighton & Hove|331|85
Chelsea|363|89
Coventry City|388|76
Crystal Palace|384|77
Everton|368|78
Fulham|370|76
Hull City|306|74
Ipswich Town|373|74
Leeds|357|78
Liverpool|364|92
Manchester City|382|91
Manchester United|360|83
Newcastle|361|82
Nottingham Forest|393|74
Sunderland|366|76
Tottenham|367|85`),
  preset('England', 'English Championship', 2, 6, 3, `
Middlesbrough|369|73
Wolverhampton|380|78
West Brom|383|77
Stoke|336|74
Birmingham City|392|73
Southampton|376|77
Swansea|318|74
West Ham|371|78
Norwich|381|71
Sheffield Utd|398|74
QPR|334|72
Wrexham|352|69
Bolton|358|70
Portsmouth|385|68
Blackburn|365|73
Cardiff|347|70
Charlton Athletic|372|68
Millwall|391|67
Lincoln City|314|63
Watford|395|70
Derby County|374|68
Bristol City|333|67
Preston North End|394|65
Burnley|379|76`),
  preset('England', 'English League 1', 6, 6, 4, `
Wimbledon|3802|62
Barnsley|397|59
Blackpool|346|63
Bradford City|387|57
Bromley|3129|58
Burton Albion|2567|58
Cambridge|351|56
Doncaster|279|52
Huddersfield|335|70
Leicester|375|73
Leyton Orient|309|59
Luton Town|301|66
Mansfield Town|304|55
Milton Keynes|390|58
Notts County|340|61
Oxford|311|60
Peterborough|342|59
Plymouth Argyle|307|61
Reading|338|71
Sheffield Wednesday|399|65
Stevenage|285|63
Stockport|400|61
Wigan|350|69
Wycombe|344|59`),
  preset('England', 'English League 2', 4, 4, 3, `
Accrington|2731|51
Barnet|280|56
Bristol Rovers|308|50
Cheltenham|320|53
Chesterfield|343|53
Colchester|339|50
Crawley|2594|52
Crewe Alexandra|396|59
Exeter City|324|50
Fleetwood Town|3891|52
Gillingham|389|50
Grimsby|386|52
Newport County|635|50
Northampton|353|50
Oldham|332|51
Port Vale|348|55
Rochdale|303|53
Rotherham|402|54
Salford City|4703|52
Shrewsbury|302|53
Swindon Town|341|52
Tranmere|345|56
Walsall|401|55
York City|315|52`),
  preset('Spain', 'Spanish La Liga', 4, 5, 3, `
Alavés|96|74
Athletic Bilbao|93|79
Atlético Madrid|1068|89
Barcelona|83|92
Celta Vigo|85|77
Deportivo|90|73
Elche|3751|70
Espanyol|88|80
Getafe|2922|75
Levante|1538|76
Málaga|99|80
Osasuna|97|73
Racing Santander|87|71
Rayo Vallecano|101|69
Real Betis|244|79
Real Madrid|86|90
Real Sociedad|89|83
Sevilla|243|86
Valencia|94|84
Villarreal|102|81`),
  preset('Spain', 'Spanish La Liga 2', 3, 3, 3, `
Albacete|2737|68
Almería|6832|71
Burgos|12597|66
Sabadell|11487|65
Castellón|4438|66
Ceuta|5404|66
Cádiz|3842|68
Córdoba|8447|65
Eibar|3752|70
Eldense|7320|67
Andorra|20179|67
Girona|9812|69
Granada|3747|72
Las Palmas|98|68
Leganés|17534|65
Mallorca|84|75
Celta Fortuna|131858|69
Real Oviedo|92|70
Real Sociedad II|20983|67
Real Valladolid|95|70
Sporting Gijón|3788|69
Tenerife|245|74`),
  preset('Italy', 'Italian Serie A', 4, 6, 3, `
AC Milan|103|87
Roma|104|89
Atalanta|105|86
Bologna|107|85
Cagliari|2925|75
Como|2572|81
Fiorentina|109|85
Frosinone|4057|77
Genoa|3263|80
Inter Milan|110|88
Juventus|111|87
Lazio|112|85
Lecce|113|78
Monza|4007|78
Napoli|114|89
Parma|115|81
Sassuolo|3997|79
Torino|239|82
Udinese|118|82
Venezia|17530|76`),
  preset('Italy', 'Italian Serie B', 3, 3, 3, `
Arezzo|3345|70
Ascoli|3346|75
Benevento|4059|68
Carrarese|3988|66
Catanzaro|3257|70
Cesena|3337|66
Cremonese|4050|71
Empoli|2574|71
Hellas Verona|119|74
Juve Stabia|3975|67
Mantova|3991|68
Modena|2573|73
Padova|3952|69
Palermo|2923|72
Pisa|3956|72
Sampdoria|2734|79
Südtirol|11139|75
Avellino|4055|69
Vicenza|120|70
Virtus Entella|11137|69`),
  preset('Germany', 'German Bundesliga', 4, 6, 3, `
Augsburg|3841|76
Bayern Munich|132|91
Dortmund|124|88
Mönchengladbach|268|84
Frankfurt|125|86
Freiburg|126|83
Hamburg|127|79
Hoffenheim|7911|80
Köln|122|81
Leverkusen|131|88
Mainz|2950|86
RB Leipzig|11420|87
Stuttgart|134|85
Union Berlin|598|78
Werder Bremen|137|79
Schalke|133|78
Paderborn|3307|79
Elversberg|10388|77`),
  preset('Germany', 'German Bundesliga 2', 3, 3, 3, `
Heidenheim|6418|80
Magdeburg|10382|71
Nürnberg|269|76
Arminia|2506|77
Dynamo Dresden|7017|76
Energie Cottbus|123|70
Hannover|2428|78
Hertha Berlin|129|78
Holstein Kiel|7884|75
Kaiserslautern|130|74
Karlsruher|4471|79
Darmstadt|3812|75
Greuther Fürth|3070|69
St. Pauli|270|72
Braunschweig|3067|73
Bochum|121|71
Osnabruck|7013|71
Wolfsburg|138|81`),
  preset('France', 'French Ligue 1', 3, 5, 3, `
Angers|7868|72
Auxerre|172|78
Brest|6997|73
Le Havre|3236|70
Lens|175|77
Lille|166|76
Lorient|273|70
Lyon|167|86
Marseille|176|85
Monaco|174|83
Nice|2502|79
Paris FC|6851|67
PSG|160|92
Rennes|169|71
Strasbourg|180|74
Toulouse|179|75
Troyes|170|68
Le Mans|2697|68`),
  preset('France', 'French Ligue 2', 3, 3, 3, `
Annecy|18066|67
Boulogne|7869|66
Clermont|3171|66
Dunkerque|7732|65
Grenoble|6994|69
Guingamp|171|62
Laval|3266|63
Metz|177|67
Montpellier|274|70
Nancy|3267|64
Nantes|165|70
Pau|10678|68
Red Star|11884|67
Reims|3243|71
Rodez|7719|63
Saint-Étienne|178|74
Sochaux|272|69
Valenciennes|https://assets.footylogos.com/logos/valenciennes-fc/valenciennes-fc-logo-footylogos.svg|61`),
  preset('Brazil', 'Brasileiro Serie A', 6, 6, 3, `
Atlético Paraná|3458|76
Atlético Mineiro|7632|79
Bahia|9967|76
Botafogo|6086|81
Chapecoense|9318|68
Corinthians|874|84
Coritiba|3456|78
Cruzeiro|2022|68
Flamengo|819|84
Fluminense|3445|79
Grêmio|6273|78
Internacional|1936|80
Mirassol|9169|69
Palmeiras|2029|82
RB Bragantino|6079|79
Remo|4936|68
Santos|2674|81
São Paulo|2026|82
Vasco|3454|80
Vitória|3457|79`),
  preset('Brazil', 'Brasileiro Serie B', 3, 3, 3, `
América Mineiro|6154|72
Athletic|20851|60
Atlético Goianiense|10357|66
Avaí|9966|62
Botafogo-SP|10281|63
CRB|9970|71
Ceará|9969|66
Criciúma|9971|59
Cuiabá|17313|61
Fortaleza|6272|74
Goiás|3395|70
Juventude|6270|64
Londrina|17333|63
Novorizontino|18127|62
Náutico|7633|63
Operário|18187|61
Ponte Preta|3459|64
Sport|7635|70
São Bernardo|11268|63
Vila Nova|9973|68`),
  preset('Netherlands', 'Dutch Eredivisie', 3, 3, 3, `
Den Haag|2726|72
AZ Alkmaar|140|82
Ajax|139|89
Excelsior|2566|76
Groningen|145|80
Twente|152|79
Utrecht|153|78
Feyenoord|142|83
Fortuna Sittard|143|72
Go Ahead Eagles|3706|70
Heerenveen|146|74
Nijmegen|147|71
Zwolle|2565|78
PSV|148|80
Cambuur|3736|74
Sparta Rotterdam|151|75
Telstar|3735|71
Willem II|156|78`),
  preset('Netherlands', 'Dutch Eerste Divisie', 3, 3, 3, `
Almere City|5291|73
Den Bosch|271|71
De Graafschap|144|71
Dordrecht|4426|67
Eindhoven|3732|75
Emmen|3707|74
Helmond|3775|65
Heracles|3708|66
Jong Ajax|10597|68
Jong AZ|18748|67
Jong PSV|9983|66
Jong Utrecht|18278|65
Maastricht|3730|70
Breda|141|69
RKC Waalwijk|155|74
Roda JC|149|65
TOP Oss|3728|66
Vitesse|154|68
Volendam|2727|72
VVV-Venlo|3731|67`),
  preset('Portugal', 'Portuguese Primeira Liga', 3, 3, 3, `
Viseu|21607|71
Alverca|21613|72
Arouca|15784|78
Benfica|1929|86
Braga|2994|78
C.D. Nacional|3472|69
Casa Pia|21581|70
Estoril|12216|72
Estrela|21610|74
Famalicao|12698|69
Porto|437|87
Vicente|3699|69
Maritimo|552|68
Moreirense|3696|70
Rio Ave|3822|72
Santa Clara|12215|69
Sporting CP|2250|84
Guimaraes|5309|77`),
  preset('Belgium', 'Belgian Pro League', 3, 3, 3, `
Anderlecht|441|79
Antwerp|17544|72
Cercle Brugge|3610|71
Club Brugge|570|85
Gent|3611|70
Kortrijk|5786|78
Mechelen|7879|74
Westerlo|606|69
Lommel|22269|70
Leuven|5579|68
La Louvière|131235|71
Genk|938|75
Charleroi|3616|73
Sint-Truidense|936|74
Liege|559|78
Union St-Gilloise|5807|76
Waasland-Beveren|13450|71
Zulte-Wagerem|4691|70`),
  preset('Scotland', 'Scottish Premiership', 3, 3, 2, `
Aberdeen|263|78
Celtic|256|83
Dundee|261|68
Dundee United|264|72
Falkirk|254|69
Hearts|262|72
Hibernian|258|73
Kilmarnock|260|69
St Johnstone|267|71
Motherwell|266|72
Rangers|257|79
St Mirren|250|73`),
  preset('Türkiye', 'Turkish Super Lig', 3, 3, 3, `
Alanyaspor|9078|72
Amed|132335|65
Besiktas|1895|80
Rizespor|7656|66
Erzurum|19267|64
Eyupspor|20729|68
Fenerbahçe|436|82
Galatasaray|432|83
Gaziantep|20070|68
Genclerbirligi|996|69
Goztepe|789|66
Basaksehir|7914|79
Kasimpasa|6870|68
Kocaelispor|995|69
Konyaspor|7648|68
Samsunspor|11429|70
Trabzonspor|997|75
Çorum|132334|68`),
  preset('Austria', 'Austrian Bundesliga', 3, 3, 3, `
Lustenau|21540|73
Austria Wien|1382|74
Grazer|21846|72
LASK Linz|4411|71
RB Salzburg|2790|75
Rapid Wien|519|68
Rheindorf Altach|4405|68
Sturm Graz|3746|69
Ried|3759|69
Hartberg|6907|68
Swarovksi Tirol|18794|70
Wolfsberger|13294|71`),
  preset('Norway', 'Norwegian Eliteserien', 3, 3, 2, `
Aalesund|3278|74
Bodo/Glimt|2980|72
Fredrikstad|3039|71
Ham Kam|21380|73
Start|6750|72
KFUM Oslo|22165|69
Kristiansund|6672|76
Lillestrøm|987|78
Molde|2715|82
Rosenborg|438|76
Brann|620|72
Sandefjord|3279|70
Sarpsborg|5002|70
Tromso|5270|80
Viking|510|76
Vålerenga|2791|76`),
  preset('Norway', 'Norwegian 1. Division', 2, 2, 2, `
Haugesund|https://www.fkh.no/_/image/dff142f0-041c-49cd-bac2-f5311254efa0:6064425925da495c54dfee7cbbcde8defc3b9897/wide-72-72/Logo%20550%202.svg|78|https://assets.footylogos.com/logos/fk-haugesund/fk-haugesund-logo-footylogos.svg
Kongsvinger|https://www.kil.no/_/image/3d12bb1b-eade-445a-8213-d5c6e7d05c50:e04e0f190d5399d05a29ffcf07b3e2affd5222c8/wide-72-72/KIL_logo_2019888.svg|72
Strømsgodset|https://www.godset.no/_/asset/no.seeds.app.football:000001a25c79b5d0/img/logo/sif/logo.png|76
Ranheim|https://www.ranheimfotball.no/_/image/321f130f-f055-40da-8231-d7b75d141c7b:91fc137488fddcbbeb6be1b02b9f3e059aca5a3f/wide-72-72/RIL_nettside3.svg|69
Stabæk|https://www.stabak.no/_/image/477e7492-47bd-41ea-a382-e7a2a5199c42:61d5c4da33acfb4855b5f0da3278ba51386829f2/wide-72-72/stb_logo_06_2023.svg|77
Odds|https://www.odd.no/_/image/6b8b0e8c-dfd7-406b-8cb3-da6bace0b824:8824fa0e19a4c5dce6927662108f6ee9bcbc3949/wide-72-72/Odd%20logo%20til%20odd_no.png|68
Strømmen|https://www.strommen-if.no/_/asset/no.seeds.app.football:000001a25c7940a0/img/logo/str/logo.png|75
Egersund|https://www.eikfotball.no/_/image/ab435b06-60a4-4aef-9a32-10163b2e7776:d511df107512c810c4ce03ff065a222accf6e72e/wide-72-72/EIK%20logo%20stor.png|80
Hødd|https://www.hodd.no/_/image/ebe78781-4a31-4f73-a601-be2d9e85cb38:6b5b832e48a89b60a7c4847f7d3cffdb9753353e/wide-72-72/hodd_logo-kvit.png|68
Sogndal|https://www.sogndalfotball.no/_/asset/no.seeds.app.football:000001a25c788520/img/logo/sog/logo.png|68
Bryne|https://www.brynefk.no/_/image/e9942270-ec69-47e3-a1ed-97388e62c718:ba8aa39696ba2eb8a4cd2c6709bf3b72f9668d6a/wide-72-72/_BRY_android-icon-512x512.png|72
Lyn|https://www.lyn1896.no/_/asset/no.seeds.app.football:000001a25c8546c0/img/logo/lyn/logo.png|75
Sandnes|https://www.sandnesulf.no/_/image/15160aeb-7434-40b8-94fe-f44a1337c07c:eaca4a659c21df4c2ab4fdd37299531876515833/wide-72-72/logo.png|75
Moss|https://www.mossfk.no/_/asset/no.seeds.app.football:000001a25c849ae0/img/logo/mos/logo.png|68
Åsane|https://www.asanefotball.no/_/asset/no.seeds.app.football:000001a25c7c3670/img/logo/aas/logo.png|69
Raufoss|https://www.raufossfotball.no/_/image/2874029b-6757-472c-869d-486d6b70b538:8471e939565de7c3150da344bb90b4eaf8d13aec/wide-72-72/RAU-logo-2024-square.png|67`),
  preset('Russia', 'Russian Premier League', 3, 3, 3, `
Grozny|2991|66
Tolyatti|22271|69
CSKA Moscow|1963|76
Dinamo Moscow|596|76
Dynamo Makhachkala|22300|65
Kaliningrad|21949|67
Voronezh|21539|68
Orenburg|18285|70
Krasnodar|11336|69
Sovetov|3850|70
Lokomotiv Moscow|442|73
Rodina Moscow|21927|70
Rostov|3852|69
Rubin Kazan|3851|68
Spartak Moscow|1941|78
Zenit|2533|79`),
  preset('Greece', 'Greek Super League', 3, 3, 2, `
AEK Athens|887|73
Aris|11553|68
Asteras Tripoli|8354|65
Atromitos|6790|69
Iraklis|2575|68
Kalamata|132429|64
Kifisia|21969|66
Levadiakos|5276|69
Crete|1010|70
Olympiacos|435|79
PAOK|605|75
Panathinaikos|443|75
Panetolikos|11431|68
Volos|20043|65`),
  preset('Denmark', 'Danish Superliga', 3, 3, 2, `
Horsens|3585|68
Aarhus|7853|69
Brøndby|575|77
København|909|81
Midtjylland|572|74
Nordsjælland|3101|70
Lyngby|7860|71
Odense|11550|76
Randers|3132|70
Silkeborg|607|78
Sønderjyske|8118|79
Viborg|3153|75`),
  preset('Sweden', 'Swedish Allsvenskan', 3, 3, 2, `
AIK|994|70
Häcken|7834|79
Djurgården|2339|78
Falkenbergs|3630|75
GAIS|8222|75
Hammarby|2495|75
Brommapojkarna|8221|69
Elfsborg|529|72
Göteborg|2556|71
Norrköping|8544|80
Sirius|8547|70
Kalmar|3052|72
Malmö|2720|75
Mjällby|20301|74
Vasterås|22163|73
Örgryte|131552|75`),
  preset('Sweden', 'Swedish Superettan', 2, 2, 2, `
Varbergs|https://information-20ca4.kxcdn.com/teamImages/VAR/lo70slxs-var.png|71
Östersunds|https://information-20ca4.kxcdn.com/teamImages/OFK/lo730prv-ofk.png|69
Lanskrona|https://information-20ca4.kxcdn.com/teamImages/LAN/lefon4jh-Landskrona_BoIS.png|74
Oddevold|https://information-20ca4.kxcdn.com/teamImages/IKO/lsx0zoe6-oddevoldlogo.png|76
Östers|https://information-20ca4.kxcdn.com/teamImages/OIF/lo734oh6-oster.png|76
Sandvikens|https://logo-index.com/wp-content/uploads/2026/06/sandvikens.svg|75
Nordic United|https://information-20ca4.kxcdn.com/teamImages/NFC/mke1doms-NordicUnitedFC.png|67
Värnamo|https://information-20ca4.kxcdn.com/teamImages/VARN/lo72dctd-varn.png|71
Helsingborgs|https://information-20ca4.kxcdn.com/teamImages/HIF/lf89k8un-HIF_emblem.png|70
Ljungskile|https://information-20ca4.kxcdn.com/teamImages/AIK/mke0hawz-Ljungskile-SK.png|71
Örebro|https://information-20ca4.kxcdn.com/teamImages/OSK/lo731suk-ore.png|72
Norrby|https://information-20ca4.kxcdn.com/teamImages/NIF/lo8dml7n-norrby-if.png|70
Brage|https://information-20ca4.kxcdn.com/teamImages/IKB/lo7304w3-ikb.png|68
Sundsvall|https://information-20ca4.kxcdn.com/teamImages/SUN/lps4uo4a-gif-logga.png|72
Degerfors|https://information-20ca4.kxcdn.com/teamImages/DEIF/lo70mdul-deif.png|70
Halmstads|https://information-20ca4.kxcdn.com/teamImages/HBK/lo70nff2-hbk.png|69`),
  preset('Argentina', 'Argentinian Liga de Fútbol', 6, 6, 3, `
Aldosivi|9739|65
Argentinos Juniors|3|70
Atlético Tucumán|9785|78
Banfield|235|73
Barracas Central|10060|71
Belgrano Córdoba|4|70
Boca Juniors|5|77
Central Córdoba|11989|70
Defensa y Justicia|8950|69
Deportivo Riestra|17702|67
Estudiantes de La Plata|8|72
Estudiantes de Río Cuarto|19685|69
Gimnasia Mendoza|11972|68
Gimnasia La Plata|9|66
Huracán|10|69
Independiente|11|72
Independiente Rivadavia|9744|68
Instituto Córdoba|2975|67
Lanús|12|65
Newell's Old Boys|14|65
Platense|7764|66
Racing Club|15|76
River Plate|16|79
Rosario Central|17|69
San Lorenzo|18|73
Sarmiento Junín|10158|68
Talleres Córdoba|19|70
Tigre|7767|70
Unión Santa Fe|20|69
Vélez Sarsfield|21|68`),
  preset('Paraguay', 'Paraguayan Primera División', 2, 2, 2, `
2 de Mayo|6097|60
Cerro Porteño|2671|65
Club Olimpia|2675|59
Deportivo Recoleta|22517|57
Guaraní|7385|65
Libertad|2670|59
Nacional Asunción|5584|66
Rubio Ñú|10080|58
Sportivo Ameliano|21313|59
Sportivo Luqueño|5583|62
Sportivo San Lorenzo|17671|64
Sportivo Trinidense|7466|65`),
  preset('Peru', 'Peruvian Liga 1', 2, 2, 3, `
ADT|21314|72
Alianza Atlético|5267|69
Alianza Lima|2680|75
Atlético Grau|20293|69
Cienciano del Cusco|3372|71
Comerciantes|18153|61
Cusco|11995|64
Deportivo Garcilaso|21819|63
Cajamarca|131655|61
Juan Pablo II|22534|63
Los Chankas|22168|64
Melgar|7312|62
Sport Boys|5570|62
Sport Huancayo|10318|66
Sporting Cristal|2673|73
UTC|10122|69
Universitario|2685|68
Deportivo Moquegua|131654|63`),
  preset('Chile', 'Chilean Primera División', 2, 2, 2, `
Audax Italiano|4138|67
Cobresal|4133|61
Colo Colo|2688|72
Coquimbo Unido|8186|60
Deportes Concepcion|8110|66
Deportes Limache|19195|65
Everton|4129|70
La Serena|4137|66
O'Higgins|6072|64
Palestino|4422|62
Universidad Católica|885|67
Universidad de Chile|4139|68
Universidad de Concepción|5362|66
Unión La Calera|10144|63
Ñublense|7427|62
Huachipato|4134|68`),
  preset('Bolivia', 'Bolivian Liga Profesional', 2, 2, 3, `
ABB|130875|56
Always Ready|19425|63
Aurora|6046|59
Blooming|6047|60
Bolívar|2681|59
San José|22174|61
Guabirá|9497|57
Independiente Petrolero|20889|64
Nacional Potosí|10311|69
Oriente Petrolero|2682|63
Real Oruro|22523|57
Real Potosí|6051|58
Real Tomayapo|20890|56
San Antonio Bulo Bulo|22137|55
The Strongest|2687|56
Universitario de Vinto|21379|60`),
  preset('Ecuador', 'Ecuador LigaPro', 2, 2, 2, `
Aucas|6017|58
Barcelona SC|2686|57
Delfín|1011|57
Deportivo Cuenca|4812|60
Emelec|2668|69
Guayaquil City|11124|62
Independiente del Valle|17086|65
Leones|131702|59
Libertad|21843|58
Liga de Quito|4816|66
Macará|18439|68
Manta|10307|57
Mushuc Runa|17176|55
Orense|20695|57
Técnico Universitario|9292|61
Universidad Católica|9283|64`),
  preset('Colombia', 'Colombian Primera A', 3, 3, 3, `
Águilas Doradas|9762|56
Alianza|9761|60
América de Cali|8109|60
Bucaramanga|6137|59
Atlético Nacional|5264|68
Boyacá Chicó|5480|59
Cúcuta|6101|61
Deportivo Cali|2672|65
Pasto|5485|62
Pereira|5486|58
Fortaleza|4928|59
Medellín|2690|67
Santa Fe|5488|63
Inter Bogotá|7445|60
Jaguares|10309|58
Atlético Junior|4815|64
Millonarios|5484|64
Once Caldas|2919|62
Tolima|5489|61
Llaneros|7915|57`),
  preset('Uruguay', 'Uruguayan Primera División', 2, 2, 0, `
Albion|21403|61
Boston River|9999|60
Central Español|131688|67
Cerro|5490|63
Cerro Largo|9902|61
Danubio|4817|64
Defensor Sporting|1007|62
Maldonado|10000|61
Juventud|8416|61
Liverpool|5492|58
Montevideo City|19002|60
Montevideo Wanderers|5501|63
Nacional|2684|69
Peñarol|2683|69
Progreso|6866|60
Racing|9903|59`, { bottomGreen: 2 }),
  preset('Venezuela', 'Venezuelan Primera División', 2, 2, 2, `
Puerto Cabello|18995|54
Anzoátegui|13783|55
Carabobo|6037|59
Caracas|4811|59
La Guaira|17090|60
Táchira|4818|58
Metropolitanos|13481|56
Monagas|6041|62
Portuguesa|6762|64
Rayo Zuliano|21850|60
Trujillanos|5268|57
Zamora|6763|56`),
  preset('Australia', 'Australian A-League', 6, 6, 0, `
Adelaide|5321|67
Auckland|22344|66
Brisbane|5326|70
Central Coast|5325|69
Macarthur|19340|68
Melbourne City|11143|74
Melbourne Victory|5328|67
Newcastle|5323|67
Perth|5322|66
Sydney|5327|71
Wellington|8352|70
Western Sydney|13696|71`, { playoff: { size: 6, draw: 'seeded', formats: ['single', 'legs', 'single'] } }),
  preset('Saudi Arabia', 'Saudi Pro League', 3, 3, 2, `
Abha|21833|64
Al Ahli|8346|63
Al Diriyah|131746|68
Al Ettifaq|8363|78
Al Faisaly|21446|73
Al Fateh|13033|66
Al Fayha|21827|64
Al Hazem|21964|67
Al Hilal|929|69
Al Ittihad|2276|69
Al Khaleej|21829|63
Al Kholood|22028|69
Al Nassr|817|81
Al Qadsiah|22022|67
Al Riyadh|21965|68
Al Shabab|793|70
Al Taawoun|18459|69
Neom|130899|64`),
  preset('South Africa', 'South African Premiership', 2, 2, 2, `
AmaZulu|7079|65
Chippa|11913|57
Durban City|22348|62
Golden Arrows|7077|60
Kaizer Chiefs|7081|66
Kruger|22350|60
Mamelodi|7084|60
Marumo|13317|58
Milford|21990|59
Orlando Pirates|7085|61
Polokwane City|7099|59
Sekhukhune|20814|57
Richards Bay|18825|62
Siwelele|131361|60
Stellenbosch|18615|67
TS Galaxy|19298|59`),
  preset('Mexico', 'Mexican Liga BBVA', 8, 8, 0, `
América|227|74
Atlante|226|62
Atlas|216|68
Atlético de San Luis|15720|63
Cruz Azul|218|74
Juárez|17851|63
Guadalajara|219|70
León|228|64
Monterrey|220|69
Necaxa|229|69
Pachuca|234|62
Puebla|231|60
Pumas|233|63
Querétaro|222|61
Santos|225|63
Tigres|232|64
Tijuana|10125|61
Toluca|223|63`, { playoff: { size: 8, draw: 'seeded', formats: ['legs', 'legs', 'legs'] } }),
  preset('United States', 'MLS', 0, 0, 0, `
Nashville|18986|71
Inter Miami|20232|78
New England|189|76
Chicago|182|69
Charlotte|21300|68
Philadelphia|10739|76
Columbus|183|73
Orlando City|12011|67
Cincinnati|18267|69
RB New York|190|74
New York City|17606|76
Toronto|7318|76
Atlanta United|18418|74
D.C. United|193|75
Montréal|9720|74
Vancouver|9727|74
Dallas|185|70
St. Louis|21812|69
San Jose|191|67
Houston Dynamo|6077|68
LAFC|18966|73
Portland|9723|74
Seattle|9726|74
Real Salt Lake|4771|74
Minnesota|17362|72
LA Galaxy|187|76
San Diego|22529|69
Austin|20906|70
Sporting KC|186|67
Colorado|184|68`, { divisionColors: { green: 8, blue: 0, red: 0 }, divisions: [{ id: 'east', name: 'Eastern' }, { id: 'west', name: 'Western' }], playoff: { size: 16, draw: 'seeded', formats: ['single', 'single', 'single', 'best3'], separateDivisions: true } })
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
  ['Germany', 'Fortuna|https://commons.wikimedia.org/wiki/Special:FilePath/Fortuna_D%C3%BCsseldorf.svg|74'],
  ['Brazil', 'CSA|https://commons.wikimedia.org/wiki/Special:FilePath/CSA_logo.png|68'],
  ['Austria', 'Mattersburg|https://logo-index.com/wp-content/uploads/2026/06/mattersburg.svg|70'],
  ['Austria', 'Klagenfurt|https://upload.wikimedia.org/wikipedia/commons/a/a6/Logo_of_the_Austria_Klagenfurt.png|69']
].map(([country, entry]) => ({ ...club(entry), country }));

export const clubs = [...leagues.flatMap((league) => league.teams), ...unassigned]
  .sort((a, b) => a.name.localeCompare(b.name));
export const countries = [...new Set(clubs.map((team) => team.country))].sort();
