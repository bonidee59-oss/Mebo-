# MêBO — Calculs de construction

Application de **dimensionnement béton armé**, **métrés & devis**, **planning** et **outils de chantier**.
Elle fonctionne **entièrement hors ligne** et se compile en :

- 📱 **APK Android** (Capacitor)
- 🖥️ **Installateur Windows `.exe`** + version portable (Electron)
- 🌐 **Web / PWA** installable (GitHub Pages)

Le tout est généré **automatiquement par GitHub Actions** : vous poussez le code, GitHub fabrique l'APK et l'`.exe`.

## Fonctionnalités

| Module | Contenu |
|---|---|
| **Poutre** | Flexion simple ELU (armatures simples/doubles), chapeaux sur appuis, effort tranchant, cadres |
| **Poteau** | Compression centrée, flambement (BAEL B.8.4), armatures longitudinales et transversales |
| **Semelle isolée** | Surface, hauteur, vérification de la contrainte du sol, nappes (méthode des bielles) |
| **Dalle pleine** | 1 ou 2 sens, appuis simples ou continue, armatures par mètre, effort tranchant |
| **Escalier** | Formule de Blondel, paillasse, charges, armatures de travée / appui / répartition |
| **Agglos** | Nombre de parpaings, pertes, mortier de joints, ciment, sable |
| **Mortier** | Enduit, chape, hourdage, bain de mortier : volume, ciment, sable, eau |
| **Métrés & devis (BoQ)** | Volumes de béton, coffrage, acier ; devis éditable, TVA, export **PDF** et **CSV** |
| **Formulation du béton** | Dosage ciment / sable / gravillons / eau (Bolomey), sacs, volumes |
| **Planning** | Diagramme de Gantt, dépendances, jours ouvrés (5/6/7 par semaine), export PDF |
| **Convertisseur** | Longueur, surface, volume, masse, force, pression, moment |
| **Exports** | Note de calcul **PDF**, plans/coupes **DXF** (AutoCAD, BricsCAD, LibreCAD…) |

> ⚠️ **Pré-dimensionnement uniquement** (BAEL 91 modifié 99, simplifié). Les résultats doivent être vérifiés par un ingénieur qualifié (ELS, flèche, sismique, vent, poinçonnement, ancrages, reconnaissance du sol…).

**Apparence** : mode automatique, clair ou sombre (*Plus d'options → Apparence*).

## Obtenir l'APK et l'.exe avec GitHub (le plus simple)

1. Créez un dépôt sur GitHub (par exemple `structura`) et envoyez-y tout le contenu de ce dossier :
   ```bash
   git init && git add . && git commit -m "Structura 1.0"
   git branch -M main
   git remote add origin https://github.com/VOTRE-COMPTE/structura.git
   git push -u origin main
   ```
2. Ouvrez l'onglet **Actions** : le workflow *Build Structura* démarre seul (≈ 10 à 15 min).
3. Une fois terminé, ouvrez l'exécution et téléchargez en bas de page, dans **Artifacts** :
   - `Structura-Android` → `Structura-android.apk`
   - `Structura-Windows` → `Structura-Setup-1.0.0.exe` (installateur) et `Structura-Portable-1.0.0.exe`
4. **Release publique avec liens de téléchargement** : créez une étiquette, GitHub publie les fichiers tout seul :
   ```bash
   git tag v1.0.0 && git push origin v1.0.0
   ```
5. **Version web (facultatif)** : *Settings → Pages → Source : GitHub Actions*. L'application sera en ligne et installable depuis le navigateur.

### Installer l'APK sur Android
Copiez `Structura-android.apk` sur le téléphone, ouvrez-le et autorisez « installer des applications inconnues ». Cet APK est signé en mode *debug* : parfait pour l'usage personnel et les tests.

### APK signé pour le Play Store (facultatif)
Ajoutez ces *secrets* dans **Settings → Secrets and variables → Actions** : `ANDROID_KEYSTORE_BASE64` (votre keystore `.jks` encodé en base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`. Le workflow produira alors aussi `Structura-android-release.apk` signé.

## Développer en local

```bash
npm test          # 16 tests du moteur de calcul (aucune installation requise)
npm run serve     # http://localhost:8080 — aucune dépendance
```

Compilation locale (nécessite `npm install`) :

```bash
npm install
npm run desktop                 # lancer la version Windows/Linux/macOS dans Electron
npm run win                     # installateur Windows → dist-win/ (à lancer sous Windows)
npm run android:init            # première fois : crée le projet Android (JDK 21 + Android SDK requis)
npm run android:build           # APK → android/app/build/outputs/apk/debug/app-debug.apk
```

## Structure du projet

```
web/                 Interface (HTML/CSS/JS modules, PWA hors ligne)
  js/engine.js         Moteur de calcul BAEL, métrés, béton, planning, unités
  js/calculators.js    Formulaires, rapports et dessins DXF de chaque module
  js/pdf.js, dxf.js    Générateurs PDF et DXF sans dépendance
  js/files.js          Enregistrement/partage (navigateur, Windows, Android)
electron/main.js     Fenêtre Windows
capacitor.config.json  Configuration Android
tests/               Tests du moteur de calcul
.github/workflows/   Compilation automatique APK + .exe + Pages
```

## Hypothèses de calcul

BAEL 91 modifié 99, ELU : 1,35 G + 1,5 Q, γb = 1,5, γs = 1,15, fissuration peu préjudiciable.
Poteau : méthode forfaitaire (λ ≤ 70). Dalle : coefficients μx, μy du BAEL (ν = 0). Béton : formule de Bolomey (G = 0,45 ; σ′c = 48 MPa).
La méthode complète est consultable dans l'application (menu *Aide & méthode*).

## Licence

MIT — voir `LICENSE`.
