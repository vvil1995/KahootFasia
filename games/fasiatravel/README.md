# Fàsia Travel 2.0

Des del catàleg de Fàsia Verse, obre el perfil de l’alumne i tria Fàsia Travel. Sense perfil, el navegador conserva una partida local sense monedes.

## Guia de classe

Cada minijoc té el seu progrés. Tria una zona i després la dificultat. Fàcil ofereix dues respostes, mitjana en proposa quatre o demana relacionar parelles, i difícil demana escriure. Les activitats de localització es fan directament al mapa. El trencaclosques sempre demana arrossegar. Els botons + i − canvien l’escala, i es pot desplaçar el mapa ampliat. A fàcil, «Centra» ajuda a situar la peça. L’ampliació lateral d’una peça petita és una referència visual.

En qualsevol dificultat, un 80% obre el grup següent. El 90% dona dues estrelles i el 100% sense pistes en dona tres. El segell requereix el final de la zona. Un grup superat obre el següent per a les tres dificultats, amb marques separades. Cada grup oficial paga una sola moneda entre totes les dificultats. El repàs i la pràctica lliure no paguen ni desbloquegen. En el repte diari, el país canvia a mitjanit UTC. La primera resposta compta per a les estrelles i el nombre de pistes determina els punts.

## Catàleg i criteris

- 193 membres de l’ONU més la Santa Seu i Palestina. S’exclouen dependències i altres entitats amb reconeixement parcial com a nivells separats. Rússia figura a Europa, Egipte a Àfrica i Turquia, Xipre, el Caucas meridional i el Kazakhstan a Àsia. Amèrica Central i el Carib formen part d’Amèrica del Nord. L’Antàrtida només té geografia física.
- Els 195 estats apareixen una vegada a cada final mundial. Banderes i Capitals intercalen continents. El trencaclosques mundial canvia de mapa en passar de continent. Es pot sortir després de cada resposta desada i tornar a obrir el mateix nivell i dificultat.
- Els mapes són esquemàtics. Cada regió comparteix escala entre peces i tauler. Rússia es retalla a la vista europea, es prioritzen territoris principals i les Canàries es desplacen en els mapes estatals. Els contorns simplificats no resolen disputes territorials. Els accidents físics es representen amb punts de referència, no amb àrees o cursos fluvials sencers.
- Ceuta i Melilla figuren amb les autonomies i no se sumen a les 50 províncies. La secció catalana cobreix 42 comarques i l’Aran, que té règim especial. La base territorial catalana correspon a la versió 2025. Vallès Occidental i Canàries admeten les dues capitals. Valladolid es presenta com a seu de la Junta, Yaren com a seu del govern de Nauru i Ramal·lah com a seu administrativa palestina.

## Manteniment

El catàleg compartit és a geo/catalog.js, les col·leccions a content.js i la progressió a academy.js. puzzle.js reutilitza exactament el traçat de cada territori. Les dades anteriors es mantenen a challenge_state.travel. L’acadèmia utilitza el subobjecte academy amb claus de nivell i dificultat, intents, errors, sessions i premis. No s’importen marques de missions mixtes com si fossin finals especialitzats. Les fites noves no concedeixen avatars ni marcs. Cal connexió per al desament escolar. Evita jugar simultàniament amb el mateix perfil en altres jocs que escriuen al mateix document de desafiaments.

Caràtules definitives recomanades: 1280 × 800 píxels, proporció 16:10, WebP, composició centrada i un marge del 10%. Una per cadascun dels vuit jocs. Els títols es dibuixen a la interfície.

[Fonts i crèdits](geo/fonts.txt) · [Banderes](geo/flags.txt) · [Contorns administratius](geo/maps.txt)

Des de l’arrel, executa `node tests/travel.mjs`. Per a les proves de navegador, arrenca `python -m http.server 8123` i executa `python tests/travel.py` en una altra terminal. Les proves de navegador intercepten les peticions a perfils.
