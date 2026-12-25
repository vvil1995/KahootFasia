# Fàsia Travel · Primera expedició

L’accés des de Fàsia Verse conserva l’alumne i la imatge de perfil. Obrir directament el joc sense sessió activa una partida local sense crèdit. Des del directori arrel, executa `python -m http.server 8123` i després `python tests/travel.py` en una altra terminal. La prova substitueix les peticions a perfils per una rèplica en memòria.

## Campanya

Cada parada és un nivell amb tres dificultats que comparteixen puntuació i premi. Les estrelles, els bitllets permanents i els records es deriven de la millor marca. Un 10 amb pistes dona dues estrelles. El repàs posterior queda fora dels deu intents inicials. La pràctica permet estudiar sense obrir rutes. El passaport conserva les últimes 30 arribades. El país diari canvia a mitjanit UTC. El rànquing mostra fins a 30 alumnes amb almenys un domini.

## Dades i ampliacions

- `missions.js` defineix les regions, la seqüència i les parades. Conserva els identificadors i afegeix les regions al final de les disponibles. Actualitza el límit d’obertura d’`engine.js`, les opcions de filtre i el total d’estrelles quan s’ampliï la campanya.
- `geo/maps.js` conté els contorns SVG. Les claus de cada mapa corresponen als identificadors de les parades. El mapamundi és equirectangular. Els mapes d’estudi estan ajustats a una finestra de 1000 × 560. No serveixen per mesurar distàncies. Cal ampliar també el mapa de trajectes per sortir d’Europa. Vegeu [fonts i autoria](geo/fonts.txt), [llicència dels mapes administratius](geo/maps.txt) i [llicència de banderes](geo/flags.txt).
- `questions.js` construeix les proves per concepte. Cada àmbit necessita quatre respostes diferents per a la dificultat mitjana. Revisa els distractors, les traduccions i les pistes locals. `characters.js` conté personatges, maletes i transports.
- `progress.js` desa les dades a profiles.challenge_state.travel i els recomptes a stats.travel. La revisió i el saldo condicionen l’actualització conjunta. El client genera les puntuacions. No hi ha validació antifrau al servidor. Els altres jocs comparteixen el camp JSON i no s’ha de jugar simultàniament amb el mateix perfil en diverses pestanyes. Cal connexió per al perfil escolar. Una ronda interrompuda torna a començar.
- `challenges.js` s’integra al catàleg i a la cua del perfil. Els identificadors de les fites són estables. Quan arribin els avatars, caldrà conciliar les fites ja assolides amb owned_skins i owned_frames, també per als alumnes que les tinguin marcades com a completades.
- Falten sis expedicions. Per a cada regió calen fitxes, geometries, coordenades, banderes quan correspongui, fotos acreditades, preguntes, rutes i records. L’Amèrica del Nord inclourà el Carib i l’Amèrica Central. L’Antàrtida pot fer servir bases científiques i accidents geogràfics en lloc de països.

## Encàrrec visual pendent

Cada record es presenta ara amb una postal fotogràfica del lloc. Per a les miniatures, es proposen WebP transparents de 512 × 512 amb un 8% de marge, sense text ni marc, llum càlida i perspectiva de tres quarts. Noms previstos dins d’assets/records.

| Fitxer | Origen | Motiu |
|---|---|---|
| mad.webp | Madrid | Ventall de Sant Isidre |
| and.webp | Andalusia | Rajola geomètrica de Granada |
| gal.webp | Galícia | Petxina de pelegrí |
| bal.webp | Illes Balears | Siurell de fang pintat |
| bcn.webp | Barcelona | Drac de trencadís |
| gir.webp | Girona | Mosca de Sant Narcís |
| tar.webp | Tarragona | Castell humà en miniatura de fusta |
| lle.webp | Lleida | Pera de Lleida |
| fr.webp | França | Torre Eiffel en miniatura |
| pt.webp | Portugal | Rajola blava portuguesa |
| it.webp | Itàlia | Arc romà de pedra |
| de.webp | Alemanya | Rellotge de cucut |
| gb.webp | Regne Unit | Pont articulat de Londres |
| gr.webp | Grècia | Branca d’olivera |

Per al premi final calen un avatar llegendari d’explorador de 512 × 1024 i un marc quadrat transparent de 1024 × 1024 amb el centre lliure. Falta definir quines altres fites rebran avatars.
