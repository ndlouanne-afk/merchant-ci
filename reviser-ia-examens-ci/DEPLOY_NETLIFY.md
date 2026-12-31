# Déploiement sur Netlify — Ropero

## Configuration

Le fichier `netlify.toml` à la racine configure le déploiement :

- **Commande de build** : `npm run build` (compilation TypeScript vers `dist-client`)
- **Dossier publié** : `dist-client`
- **Redirections** :
  - Les appels `/api/*` sont envoyés vers le serveur backend (Render/VPS)
  - Le routage SPA (`/*` → `/index.html`) permet la navigation côté client

## Étapes de déploiement

1. Connectez votre dépôt GitHub sur [Netlify](https://app.netlify.com/)
2. Importez le dépôt `ndlouanne-afk/merchant-ci`
3. Netlify détectera `netlify.toml` et déploiera automatiquement

## Variables d'environnement

Configurez sur Netlify si nécessaire :
- `BACKEND_URL` : URL de votre serveur API (Render ou VPS)

## Serveur backend

Le frontend est statique (Netlify), le backend doit être hébergé séparément (ex: Render, VPS). Le frontend appelle l'API via les redirections définies dans `netlify.toml`.

## Coût

L'application est gratuite pour les élèves. Une contribution Mobile Money de 1 500 FCFA/mois est proposée en option.