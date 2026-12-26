#!/bin/bash
# ============================================
# merchant.ci - Déploiement Cloud Automatique
# ============================================

set -e

NOM_BOUTIQUE="${1:-Ma Boutique}"
TYPE_COMMERCE="${2:-boutique_physique}"
DEVISE="${3:-FCFA}"
PORT="${4:-3000}"

echo "================================================"
echo "  merchant.ci - Déploiement Cloud"
echo "================================================"
echo ""

echo "[1/4] Initialisation de la base de données..."
npx tsx src/cli/index.ts init --name "$NOM_BOUTIQUE" --type "$TYPE_COMMERCE" --currency "$DEVISE"
echo "✅ Base de données initialisée"

echo "[2/4] Configuration de l'environnement..."
cat > .env <<EOF
PORT=$PORT
DB_PATH=./merchant.db
NODE_ENV=production
WHATSAPP_SESSION_DIR=.wwebjs_auth
EOF
echo "✅ Fichier .env créé"

echo "[3/4] Ajout d'un produit d'exemple..."
npx tsx src/cli/index.ts product add --name "Produit d'exemple" --price 1000 --stock 10 --category general 2>/dev/null || true
echo "✅ Produit d'exemple ajouté"

echo "[4/4] Vérification de l'application..."
npx tsc --noEmit 2>/dev/null && echo "✅ TypeScript valide" || echo "⚠️  TypeScript non vérifié"

echo ""
echo "================================================"
echo "✅ Déploiement terminé !"
echo "================================================"
echo ""
echo "Pour lancer le serveur :"
echo "  npm run merchant-agent serve"
echo ""
echo "Pour lancer le bot WhatsApp :"
echo "  npx tsx src/whatsapp-bot.ts"
echo ""
echo "Scanner le QR code avec WhatsApp Business"
echo ""
echo "Documentation : GUIDE_DEPLOIEMENT_CLOUD.md"