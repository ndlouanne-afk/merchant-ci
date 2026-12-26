# ðŸ“± Guide de Publication sur le Google Play Store â€” merchant.ci

> Guide complet pour gÃ©nÃ©rer l'application Android et la publier sur le Google Play Store.

---

## ðŸ› ï¸ Ce qui a Ã©tÃ© prÃ©parÃ© automatiquement
1. **Configuration Capacitor** (`capacitor.config.ts`) configurÃ©e avec le nom **merchant.ci** et l'ID d'application `ci.merchant.app`.
2. **Plateforme Android** initialisÃ©e dans le dossier `android/`.
3. **Landing page et interface** synchronisÃ©es comme point d'entrÃ©e de l'application mobile.

---

## ðŸš€ Ã‰tapes pour gÃ©nÃ©rer l'application Android (`.apk` ou `.aab`)

### PrÃ©requis sur votre ordinateur :
- **Android Studio** installÃ© (gratuit, depuis [developer.android.com](https://developer.android.com/studio)).
- **Java JDK** (inclus avec Android Studio).

### Ã‰tape 1 : Ouvrir le projet dans Android Studio
```powershell
npx cap open android
```
*(Cela va lancer Android Studio avec le projet prÃ©configurÃ©).*

### Ã‰tape 2 : GÃ©nÃ©rer l'App Bundle (`.aab`) pour le Play Store
1. Dans Android Studio, allez dans le menu supÃ©rieur : **Build** > **Generate Signed Bundle / APK...**
2. SÃ©lectionnez **Android App Bundle (.aab)** (requis par Google Play pour les nouvelles applications).
3. Cliquez sur **Create new...** pour crÃ©er votre clÃ© de signature (Keystore) :
   - Remplissez le chemin de sauvegarde, le mot de passe, la validitÃ© (ex: 25 ans) et vos informations (Nom, Organisation).
4. Choisissez la variante **release**.
5. Cliquez sur **Finish**.
6. Le fichier `.aab` sera gÃ©nÃ©rÃ© dans `android/app/release/app-release.aab`.

---

## ðŸŒ Publication sur la Console Google Play

1. Allez sur la [Google Play Console](https://play.google.com/console) ($25 de frais d'inscription uniques).
2. Cliquez sur **CrÃ©er une application** :
   - **Nom de l'app** : merchant.ci
   - **Langue par dÃ©faut** : FranÃ§ais
   - **Type d'app** : Application
   - **Gratuite / Payante** : Gratuit (ou payant selon vos abonnements)
3. Remplissez la fiche store :
   - Description courte et complÃ¨te
   - **Logo officiel** (`public/logo.png`)
   - Captures d'Ã©cran de l'application
4. Allez dans **Production** > **CrÃ©er une nouvelle version** :
   - Uploadez votre fichier `app-release.aab`.
   - Remplissez les notes de version.
5. Envoyez l'application en **rÃ©vision** (Google valide gÃ©nÃ©ralement l'application en 24 Ã  48 heures).

---

## ðŸ“ž Support & Contact
- **Email** : support@merchant.ci
- **WhatsApp** : +225 07 00 75 96 87
