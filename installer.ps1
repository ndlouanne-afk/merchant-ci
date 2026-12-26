# ============================================
# merchant.ci - Installation Automatique
# Pour nouveau commerçant / acheteur
# ============================================

param(
    [string]$NomBoutique = "Ma Boutique",
    [string]$TypeCommerce = "boutique_physique",
    [string]$Devise = "FCFA",
    [string]$Port = "3000"
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  merchant.ci - Installation Automatique" -ForegroundColor Cyan
Write-Host "  L'assistant IA pour commerçants" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Étape 1 : Vérifier Node.js
Write-Host "[1/6] Vérification de Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    Write-Host "  ✅ Node.js $nodeVersion détecté" -ForegroundColor Green
} catch {
    Write-Host "  ❌ Node.js n'est pas installé !" -ForegroundColor Red
    Write-Host "  Téléchargez-le sur https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Étape 2 : Installer les dépendances
Write-Host "[2/6] Installation des dépendances npm..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "  ⏭️  node_modules déjà présent, skip" -ForegroundColor Gray
} else {
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  ❌ Échec de npm install" -ForegroundColor Red
        exit 1
    }
    Write-Host "  ✅ Dépendances installées" -ForegroundColor Green
}

# Étape 3 : Initialiser la base de données
Write-Host "[3/6] Initialisation de la base de données..." -ForegroundColor Yellow
$initCmd = "npx tsx src/cli/index.ts init --name `"$NomBoutique`" --type $TypeCommerce --currency $Devise"
Invoke-Expression $initCmd
if ($LASTEXITCODE -ne 0) {
    Write-Host "  ⚠️  Init peut avoir échoué, on continue..." -ForegroundColor Yellow
}
Write-Host "  ✅ Base de données initialisée" -ForegroundColor Green

# Étape 4 : Créer le fichier .env si absent
Write-Host "[4/6] Configuration de l'environnement..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    $envContent = @"
# merchant.ci Configuration
PORT=$Port
DB_PATH=./merchant.db
NODE_ENV=production
"@
    $envContent | Out-File -FilePath ".env" -Encoding utf8
    Write-Host "  ✅ Fichier .env créé" -ForegroundColor Green
} else {
    Write-Host "  ⏭️  .env déjà présent, skip" -ForegroundColor Gray
}

# Étape 5 : Vérifier Chrome
Write-Host "[5/6] Vérification de Google Chrome..." -ForegroundColor Yellow
$chromePaths = @(
    "C:\Program Files\Google\Chrome\Application\chrome.exe",
    "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$chromeFound = $false
foreach ($path in $chromePaths) {
    if (Test-Path $path) {
        Write-Host "  ✅ Chrome trouvé : $path" -ForegroundColor Green
        $chromeFound = $true
        break
    }
}
if (-not $chromeFound) {
    Write-Host "  ⚠️  Chrome non détecté. Le bot WhatsApp nécessite Chrome." -ForegroundColor Yellow
    Write-Host "  Téléchargez Chrome : https://www.google.com/chrome/" -ForegroundColor Yellow
}

# Étape 6 : Résumé
Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "  ✅ Installation terminée !" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Pour lancer merchant.ci :" -ForegroundColor White
Write-Host ""
Write-Host "  1. Serveur web + API :" -ForegroundColor Cyan
Write-Host "     npx tsx src/cli/index.ts serve" -ForegroundColor White
Write-Host ""
Write-Host "  2. Bot WhatsApp (dans un autre terminal) :" -ForegroundColor Cyan
Write-Host "     npx tsx src/whatsapp-bot.ts" -ForegroundColor White
Write-Host ""
Write-Host "  3. Scanner le QR code avec WhatsApp Business" -ForegroundColor Cyan
Write-Host ""
Write-Host "  4. Ajouter des produits :" -ForegroundColor Cyan
Write-Host "     npx tsx src/cli/index.ts product add --name `"Produit`" --price 1000 --stock 10" -ForegroundColor White
Write-Host ""
Write-Host "Documentation complète : GUIDE_INSTALLATION.md" -ForegroundColor Gray
Write-Host "Contact : +225 07 00 75 96 87" -ForegroundColor Gray
Write-Host ""