# Changelog

## 2026-12-21
- The link preview image now has a text description for screen readers.
  fr: L'image d'aperçu du lien a maintenant une description textuelle pour les lecteurs d'écran.

## 2026-12-19
- The chess pages are open to everyone without signing in; the AI features, settings and status still need a Google sign-in.
  fr: Les pages d'échecs sont ouvertes à tous sans connexion; les fonctions d'IA, les réglages et l'état demandent toujours une connexion Google.
- Visits are counted with Google Analytics.
  fr: Les visites sont comptées avec Google Analytics.
- The sign-in tab shows the Chess Experience icon.
  fr: L'onglet de connexion affiche l'icône de Chess Experience.
- The sign-in page shows the Chess Experience logo over a soft, blurred view of the app.
  fr: La page de connexion affiche le logo de Chess Experience sur une vue floutée de l'application.

## 2026-12-18
- The Game tab has keyboard shortcuts: U or Z undoes a move, R resets, S skips the move animation, C and D copy or download the PGN, F copies the FEN, M mutes the narrator, + and - change its volume, and ? lists them.
  fr: L'onglet Partie a des raccourcis clavier : U ou Z annule un coup, R recommence, S passe l'animation du coup, C et D copient ou téléchargent le PGN, F copie le FEN, M coupe le narrateur, + et - règlent son volume, et ? affiche la liste.
- On phones, Performance leaves the More menu unless developer mode is on (add ?developer=1 to the address).
  fr: Sur téléphone, Performance disparaît du menu Plus, sauf en mode développeur (ajouter ?developer=1 à l'adresse).
- With no camera, the Game tab now says you can play right away with the mouse, instead of only telling you to plug one in.
  fr: Sans caméra, l'onglet Partie dit maintenant qu'on peut jouer tout de suite à la souris, au lieu de seulement demander de brancher une caméra.
- On phones, the 3D view opens with the whole table and its score panel in frame, not cut at the right edge.
  fr: Sur téléphone, la vue 3D s'ouvre avec toute la table et son panneau de score dans le cadre, sans être coupée à droite.
- On phones, the webcam picker in the Game tab no longer runs past the edge of its panel.
  fr: Sur téléphone, le choix de la webcam dans l'onglet Partie ne dépasse plus le bord de son panneau.
- The brand page is in French by default, with the same EN/FR switch and header as the other pages.
  fr: La page de marque est en français par défaut, avec le même bouton EN/FR et le même en-tête que les autres pages.
- The settings page is in French by default, with the same header as Status and Changelog (App, Status, Changelog, and an EN/FR switch).
  fr: La page des réglages est en français par défaut, avec le même en-tête que État et Journal des changements (Application, État, Journal des changements, et un bouton EN/FR).
- If a narrator voice fails to play, the app now shows why on screen, with a "Copy for AI" button, instead of staying silent.
  fr: Si une voix du narrateur ne joue pas, l'app affiche maintenant la raison à l'écran, avec un bouton « Copier pour l'IA », au lieu de rester muette.

## 2026-12-17
- The site has a /settings page to pick the theme and light, dark or system mode, and to clear saved settings.
  fr: Le site a une page /settings pour choisir le thème et le mode clair, sombre ou système, et effacer les réglages enregistrés.

## 2026-12-16
- The /brand page now has a Logotype section: the name "Chess XP" in Chakra Petch Bold, with downloads as SVG, transparent PNG and PNG on night.
  fr: La page /brand a maintenant une section Logotype : le nom « Chess XP » en Chakra Petch Gras, à télécharger en SVG, en PNG transparent et en PNG sur fond nuit.

## 2026-12-11
- Every error now appears on screen, including unexpected ones, with a "Copy for AI" button that copies a ready-to-paste prompt (secrets removed) for an AI assistant.
  fr: Chaque erreur s'affiche maintenant à l'écran, y compris les erreurs inattendues, avec un bouton « Copier pour l'IA » qui copie une demande prête à coller (secrets retirés) pour un assistant IA.

## 2026-12-10
- Every build has a version (v0.1.N) shown next to the build time, with links to new Status and Changelog pages; an Update chip appears when a newer version is deployed.
  fr: Chaque compilation a un numéro de version (v0.1.N) affiché près de l'heure de compilation, avec des liens vers les nouvelles pages État et Journal des changements; un bouton Mettre à jour apparaît quand une version plus récente est en ligne.
- The local dev server now uses its own port, 5187 (it fails with a clear message if taken); `launch.bat` starts it.
  fr: Le serveur local utilise maintenant son propre port, 5187 (il s'arrête avec un message clair s'il est occupé); `launch.bat` le démarre.
- Link previews (title, description, icon) and a favicon.ico; README.md is now in French with README.en.md in English; an API description is published at `/chess/openapi.json` and a public `/chess/api/health` was added.
  fr: Aperçus de lien (titre, description, icône) et favicon.ico; README.md est maintenant en français avec README.en.md en anglais; une description de l'API est publiée à `/chess/openapi.json` et un `/chess/api/health` public a été ajouté.
- Game tab: a Narrator button mutes the commentary, and a slider beside it sets its volume. Both are kept after a reload.
  fr: Onglet de partie : un bouton Narrator coupe les commentaires, et un curseur à côté règle leur volume. Les deux sont conservés après un rechargement.
- "Running slowly" only appears after 5 seconds of real slowness, not on a passing stutter. Setup Room: the unused Projectors slider is gone (outputs are set up in Projectors). Setup footer no longer overlaps the content.
- Setup: Cameras counts cameras that really send a picture ("1 of 3 working"); Launch gives every notice a "Fix in <step>" button; Projectors shows Calibrate, Open and Close with test patterns folded; Narration folds reorder and remove into one group; Voice folds server and voice fields under "Server and voices (advanced)"; Room shows the DMX address only when DMX is on.
- Top bar: the status menu keeps board, move and camera readings up front and folds speed, memory and build facts into "Technical details". On phones the pill is a dot and the Game tab no longer runs past the screen edge.
- Game tab: without a camera, "Play with the mouse" now works: the first click move opens the game. The panel button "More" is now "Options". World: the mouse wheel scrolls the page; Ctrl + wheel zooms the 3D view. Setup: Back and Next stay pinned at the bottom of each step.
## 2026-12-10
- Game tab: keyboard shortcuts to undo, reset, skip a move's animation, copy or download the game, and mute or adjust the narrator. Press ? for the list, which also opens on your first visit.
  fr: Onglet de partie : des raccourcis clavier pour annuler un coup, recommencer, passer l’animation d’un coup, copier ou télécharger la partie, et couper ou régler le narrateur. Appuyez sur ? pour voir la liste, qui s’ouvre aussi à votre première visite.
- Game tab: a Narrator button mutes the commentary, and a slider beside it sets its volume. Both are kept after a reload.
  fr: Onglet de partie : un bouton Narrator coupe les commentaires, et un curseur à côté règle leur volume. Les deux sont conservés après un rechargement.
- Game tab: one clear camera card ("Camera blocked", "Allow camera", "Play on screen") replaces four overlapping messages.
- Game tab: Flip, Takeback and More now show labels; Resign is red and asks before it ends the game; clocks appear once.
- Top bar: one status pill ("Ready" or the problem, like "Camera off") with every reading inside; undo, redo and Pause appear only when usable.
- Performance moved under More, next to Settings; `#/performance` now opens it. Tab numbers show while Alt is held.
- Assistant: a "Connect an AI key" card replaces the key form until you add one.
- Log: clearer empty state with a Start a game button.
- Setup: shorter text, "3 of 12" progress, "Next: <step name>", build info moved to the footer.
## 2026-12-09
- Browser tab titles follow one pattern: "Chess XP · Game" style, with the page name second (the start page is just "Chess XP"). The brand page is "Chess XP · Brand", and each projector window says "Chess XP · Projector 1 Output".
- The site has a /brand page with the Chess XP logo on dark and light, the knight alone, the brand colours with hex and rgb values, the typeface, and download links for the logo files.
  fr: Le site a une page /brand avec le logo de Chess XP sur fond sombre et clair, le cavalier seul, les couleurs de la marque avec leurs valeurs hex et rgb, la police, et des liens pour télécharger les fichiers du logo.

## 2026-12-08
- The Game tab has a panel beside the board showing the pieces each side has taken, drawn with your piece set. It follows the position you are looking at.
  fr: L’onglet de partie a un panneau à côté du plateau qui montre les pièces prises par chaque camp, dessinées avec votre jeu de pièces. Il suit la position que vous regardez.
- The Game tab has a labelled Flip Board button, and it now turns the 3D view around too. Your choice is kept after a reload.
  fr: L’onglet de partie a un bouton Flip Board bien identifié, qui retourne maintenant aussi la vue 3D. Votre choix est conservé après un rechargement.
