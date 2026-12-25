export const regions = [
  [
    "espanya",
    "Espanya",
    "linx",
    "Soc el linx ibèric. Segueix les meves petjades entre el centre de la península i les illes!",
    -4,
    40,
    "cc",
  ],
  [
    "catalunya",
    "Catalunya",
    "ruc",
    "Soc el ruc català. Pas a pas, descobrirem quatre províncies i les seves comarques.",
    2,
    42,
    "sp",
  ],
  [
    "europa",
    "Europa",
    "guineu",
    "Soc la guineu. Segueix el rastre dels rius i fixa’t en les banderes!",
    15,
    51,
    "europe",
  ],
  ["africa", "Àfrica", "lleo", "", 19, 6],
  ["asia", "Àsia", "panda", "", 94, 41],
  [
    "america-nord",
    "Amèrica del Nord",
    "biso",
    "Inclou l’Amèrica Central i el Carib.",
    -108,
    48,
  ],
  ["america-sud", "Amèrica del Sud", "tuca", "", -60, -14],
  ["oceania", "Oceania", "cangur", "", 136, -25],
  ["antartida", "Antàrtida", "pingui", "Expedició especial", 15, -79],
].map(([id, name, guide, intro, x, y, map], r) => ({
  id,
  name,
  guide,
  intro,
  x,
  y,
  map,
  r,
}));
export const stops =
  `mad|0|Comunitat de Madrid|Madrid|Palau Reial|Madrid|castellà|cuit madrileny|voltor negre|Manzanares|riu|La serra de Guadarrama és al nord-oest de la comunitat.|Ventall de Sant Isidre|A les festes de Sant Isidre es balla el xotis.|tren|-3.7|40.4
and|0|Andalusia|Sevilla|Alhambra|Granada|castellà|gaspatxo|linx ibèric|Guadalquivir|riu|El desert de Tabernas és a la província d’Almeria.|Rajola de Granada|Els mosaics de l’Alhambra formen patrons geomètrics.|cotxe|-3.6|37.2
gal|0|Galícia|Santiago de Compostel·la|Catedral de Santiago|Santiago de Compostel·la|gallec i castellà|pop a la gallega|cavall gallec|Miño|riu|Les ries són valls inundades pel mar. La costa occidental mira a l’Atlàntic.|Petxina de pelegrí|La petxina és un símbol del camí de Sant Jaume.|tren|-8.54|42.88
bal|0|Illes Balears|Palma|Catedral de Palma|Palma|català i castellà|ensaïmada|ferreret|Tramuntana|serra|Mallorca és l’illa més gran de les Balears, al mar Mediterrani.|Siurell|Aquest xiulet mallorquí es fa amb fang.|vaixell|2.65|39.57
bcn|1|Barcelona|Barcelona|Sagrada Família|Barcelona|català i castellà|bombes de la Barceloneta|senglar|Llobregat|riu|Montserrat és una muntanya amb agulles de roca.|Drac de trencadís|El trencadís aprofita fragments de ceràmica.|tren|2.17|41.39|Barcelonès
gir|1|Girona|Girona|Catedral de Girona|Girona|català i castellà|xuixo|llúdriga|Onyar|riu|El cap de Creus és a l’extrem oriental dels Pirineus.|Mosca de Sant Narcís|La llegenda de les mosques explica com es va defensar Girona.|cotxe|2.82|41.98|Gironès
tar|1|Tarragona|Tarragona|Amfiteatre romà|Tarragona|català i castellà|romesco|flamenc|Ebre|riu|L’Ebre forma un delta abans d’arribar al Mediterrani.|Castell de fusta|A Valls va néixer la tradició de fer castells humans.|tren|1.25|41.12|Tarragonès
lle|1|Lleida|Lleida|Seu Vella|Lleida|català i castellà|caragols a la llauna|trencalòs|Segre|riu|La Pica d’Estats és al Pallars Sobirà. A l’Aran també es parla aranès.|Pera de Lleida|Els canals de reg afavoreixen els fruiters de la plana.|cotxe|.62|41.62|Segrià
fr|2|França|París|Torre Eiffel|París|francès|creps|marmota|Sena|riu|El Mont Blanc forma part dels Alps.|Torre en miniatura|La torre es va construir per a l’Exposició Universal de 1889.|tren|2.35|48.86
pt|2|Portugal|Lisboa|Torre de Belém|Lisboa|portuguès|pastís de nata|llop ibèric|Tejo|riu|Portugal mira a l’oceà Atlàntic.|Rajola blava|Moltes façanes portugueses estan cobertes de rajoles pintades.|avio|-9.14|38.72
it|2|Itàlia|Roma|Colosseu|Roma|italià|pizza napolitana|llop dels Apenins|Tíber|riu|Els Apenins recorren la península Itàlica.|Arc romà|El Colosseu era un amfiteatre amb graderies.|avio|12.49|41.89
de|2|Alemanya|Berlín|Porta de Brandenburg|Berlín|alemany|brètzel|cérvol|Spree|riu|La Selva Negra és al sud-oest del país.|Rellotge de cucut|Els tallers de la Selva Negra són famosos pels rellotges.|tren|13.4|52.52
gb|2|Regne Unit|Londres|Tower Bridge|Londres|anglès|peix amb patates|teixó|Tàmesi|riu|La Gran Bretanya és una illa de l’Atlàntic.|Pont articulat|El Tower Bridge s’obre per deixar passar vaixells.|tren|-.12|51.5
gr|2|Grècia|Atenes|Partenó|Atenes|grec|mussaca|foca monjo|Olimp|massís|El mar Egeu separa Grècia i Turquia.|Branca d’olivera|Als Jocs Olímpics antics els guanyadors rebien una corona d’olivera.|avio|23.73|37.98`
    .split("\n")
    .map((line) => {
      const [
        id,
        r,
        name,
        capital,
        monument,
        city,
        language,
        food,
        animal,
        land,
        type,
        fact,
        gift,
        story,
        vehicle,
        x,
        y,
        county,
      ] = line.split("|");
      return {
        id,
        r: +r,
        name,
        capital,
        monument,
        city,
        language,
        food,
        animal,
        land,
        type,
        fact,
        gift,
        story,
        vehicle,
        x: +x,
        y: +y,
        county,
        flag: ["es", "es-ct", id][r],
      };
    });
export const group = (r) => stops.filter((t) => t.r === r);
export const by = (id) => stops.find((t) => t.id === id);
