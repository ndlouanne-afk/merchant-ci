export const NouchiTerms = {
  stock: {
    title: "Gestion Stock",
    subtitle: "Ton stock, ton bizness",
    product: "Produit",
    products: "Produits",
    category: "Catégorie",
    categories: "Catégories",
    quantity: "Quantité",
    minStock: "Seuil alerte",
    currentStock: "Stock actuel",
    unit: "Unité",
    price: "Prix",
    purchasePrice: "Prix achat",
    salePrice: "Prix vente",
    value: "Valeur",
    totalValue: "Valeur totale",
    movements: "Mouvements",
    movement: "Mouvement",
    type: "Type",
    reason: "Raison",
    reference: "Référence",
    date: "Date",
    performedBy: "Effectué par",
    notes: "Notes",
    addProduct: "Ajouter produit",
    editProduct: "Modifier produit",
    deleteProduct: "Supprimer produit",
    search: "Rechercher...",
    filter: "Filtrer",
    allCategories: "Toutes catégories",
    lowStock: "Stock bas",
    outOfStock: "Rupture",
    inStock: "En stock",
    actions: "Actions",
    save: "Enregistrer",
    cancel: "Annuler",
    confirm: "Confirmer",
    delete: "Supprimer",
    view: "Voir",
    export: "Exporter",
    import: "Importer",
    print: "Imprimer",
  },
  alerts: {
    title: "Alertes Stock",
    subtitle: "Reste alerte, ton stock te parle",
    noAlerts: "Y'a pas d'alerte, tout est bon chef!",
    acknowledged: "Vu et validé",
    acknowledge: "J'ai vu",
    unacknowledged: "Non lu",
    level: {
      info: "Info",
      warning: "Attention",
      critical: "Urgent",
      rupture: "RUPTURE",
    },
    messages: {
      info: "Stock correct, surveille quand même",
      warning: "Ça commence à chauffer, commande bientôt",
      critical: "Là c'est chaud! Commande MAINTENANT",
      rupture: "RUPTURE TOTALE! Y'a plus rien!",
    },
    nouchiMessages: {
      info: "Le stock il est tranquille, mais garde l'œil ouvert hein",
      warning: "Ça commence à sentir le roussi, faut passer commande vite fait",
      critical: "Là c'est grave grave! Si tu commandes pas, tu vas perdre des clients",
      rupture: "RUPTURE TOTALE! Y'a même pas une miette! Tes clients ils vont aller ailleurs!",
    },
  },
  movements: {
    title: "Historique Mouvements",
    subtitle: "Tout ce qui rentre et qui sort",
    types: {
      entree: "Entrée",
      sortie: "Sortie",
      ajustement: "Ajustement",
      perte: "Perte",
      retour: "Retour",
      transfert: "Transfert",
    },
    nouchiTypes: {
      entree: "Ça rentre",
      sortie: "Ça sort",
      ajustement: "On a réglé",
      perte: "Ça a perdu",
      retour: "Ça revient",
      transfert: "Ça bouge",
    },
    noMovements: "Y'a pas encore de mouvement",
    totalIn: "Total entrées",
    totalOut: "Total sorties",
    balance: "Solde",
  },
  suppliers: {
    title: "Fournisseurs",
    subtitle: "Tes partenaires bizness",
    addSupplier: "Ajouter fournisseur",
    editSupplier: "Modifier fournisseur",
    name: "Nom",
    contactName: "Contact",
    phone: "Téléphone",
    email: "Email",
    address: "Adresse",
    city: "Ville",
    paymentTerms: "Conditions paiement",
    isActive: "Actif",
    noSuppliers: "Pas encore de fournisseur",
  },
  purchaseOrders: {
    title: "Commandes Fournisseurs",
    subtitle: "Ce que t'as commandé pour remplir le stock",
    createOrder: "Nouvelle commande",
    editOrder: "Modifier commande",
    supplier: "Fournisseur",
    items: "Articles",
    status: {
      draft: "Brouillon",
      sent: "Envoyée",
      confirmed: "Confirmée",
      partial: "Partielle",
      received: "Reçue",
      cancelled: "Annulée",
    },
    nouchiStatus: {
      draft: "En préparation",
      sent: "Partie chez le fournisseur",
      confirmed: "Le fournisseur a validé",
      partial: "Il a livré une partie",
      received: "Tout est arrivé",
      cancelled: "Annulée",
    },
    expectedDate: "Date prévue",
    receivedDate: "Date réception",
    receive: "Réceptionner",
    noOrders: "Pas encore de commande fournisseur",
  },
  dashboard: {
    title: "Tableau de Bord Stock",
    subtitle: "Vue d'ensemble de ton bizness",
    totalProducts: "Total produits",
    lowStockCount: "Produits stock bas",
    outOfStockCount: "Produits en rupture",
    stockValue: "Valeur stock",
    recentAlerts: "Alertes récentes",
    recentMovements: "Mouvements récents",
    topCategories: "Top catégories",
    lowStockProducts: "Produits à surveiller",
    outOfStockProducts: "Produits en rupture",
  },
  common: {
    loading: "Chargement...",
    error: "Erreur",
    success: "Succès",
    warning: "Attention",
    info: "Info",
    confirm: "Confirmer",
    cancel: "Annuler",
    save: "Enregistrer",
    edit: "Modifier",
    delete: "Supprimer",
    view: "Voir",
    add: "Ajouter",
    search: "Rechercher",
    filter: "Filtrer",
    sort: "Trier",
    refresh: "Actualiser",
    export: "Exporter",
    print: "Imprimer",
    close: "Fermer",
    back: "Retour",
    next: "Suivant",
    previous: "Précédent",
    page: "Page",
    of: "sur",
    showing: "Affichage",
    results: "résultats",
    noData: "Aucune donnée",
    yes: "Oui",
    no: "Non",
    ok: "OK",
  },
  nouchi: {
    greeting: "Bienvenue dans ton gestionnaire stock!",
    welcomeBack: "Content de te revoir chef!",
    stockHealthy: "Ton stock il est en forme!",
    stockWarning: "Attention, y'a des produits qui fatiguent",
    stockCritical: "Ça chauffe grave! Faut agir vite!",
    stockRupture: "RUPTURE! Y'a des produits qui manquent!",
    actionNeeded: "Faut passer commande patron!",
    orderPlaced: "Commande partie! Le fournisseur va livrer",
    orderReceived: "Marchandise reçue! Stock rempli",
    adjustmentMade: "Ajustement fait, c'est bon",
    settingsSaved: "Réglages enregistrés!",
    productAdded: "Produit ajouté au stock!",
    productUpdated: "Produit modifié!",
    productDeleted: "Produit supprimé!",
    alertAcknowledged: "Alerte vue, on continue!",
    welcome: "Bienvenue! Ici on gère ton stock comme un pro",
    tipOfTheDay: "Astuce du jour",
    tips: [
      "Fixe tes seuils d'alerte selon la vitesse de vente",
      "Vérifie ton stock chaque matin avant d'ouvrir",
      "Commande avant la rupture, pas après!",
      "Note les pertes pour pas répéter les mêmes erreurs",
      "Tes fournisseurs sont tes partenaires, traite-les bien",
    ],
  },
};

export function getNouchiMessage(key: string, params?: Record<string, string>): string {
  const keys = key.split(".");
  let value: unknown = NouchiTerms;

  for (const k of keys) {
    if (value && typeof value === "object" && k in value) {
      value = (value as Record<string, unknown>)[k];
    } else {
      return key;
    }
  }

  let message = String(value);

  if (params) {
    for (const [param, val] of Object.entries(params)) {
      message = message.replace(new RegExp(`{${param}}`, "g"), val);
    }
  }

  return message;
}

export function getStockAlertMessage(
  productName: string,
  currentStock: number,
  minStock: number,
  customerName?: string,
  customerPhone?: string,
): { level: "info" | "warning" | "critical" | "rupture"; message: string; messageNouchi: string } {
  const customerSuffix = customerName ? ` (dernier acheteur: ${customerName}${customerPhone ? " - " + customerPhone : ""})` : "";

  if (currentStock <= 0) {
    return {
      level: "rupture",
      message: `RUPTURE: ${productName} - Stock épuisé!${customerSuffix}`,
      messageNouchi: `RUPTURE TOTALE! ${productName} y'a plus rien!${customerName ? ` Le dernier client ${customerName} a vidé le stock!` : " Tes clients ils vont aller ailleurs!"}`,
    };
  }

  const ratio = currentStock / minStock;

  if (ratio <= 0.5) {
    return {
      level: "critical",
      message: `CRITIQUE: ${productName} - Stock: ${currentStock}/${minStock}${customerSuffix}`,
      messageNouchi: `Là c'est grave pour ${productName}! Il reste ${currentStock} sur ${minStock} minimum.${customerName ? ` Le dernier client ${customerName} a acheté le reste.` : ""} Commande MAINTENANT!`,
    };
  }

  if (ratio <= 1) {
    return {
      level: "warning",
      message: `ATTENTION: ${productName} - Stock bas: ${currentStock}/${minStock}${customerSuffix}`,
      messageNouchi: `Ça commence à sentir le roussi pour ${productName}. Il reste ${currentStock}/${minStock}.${customerName ? ` Le dernier client ${customerName} a acheté.` : ""} Faut commander vite!`,
    };
  }

  if (ratio <= 1.5) {
    return {
      level: "info",
      message: `INFO: ${productName} - Stock: ${currentStock}/${minStock}${customerSuffix}`,
      messageNouchi: `${productName} il est tranquille avec ${currentStock}, mais garde l'œil sur le seuil ${minStock}.`,
    };
  }

  return {
    level: "info",
    message: `OK: ${productName} - Stock: ${currentStock}/${minStock}${customerSuffix}`,
    messageNouchi: `${productName} c'est bon, t'as ${currentStock} en stock.`,
  };
}

export function formatCurrencyFCFA(amount: number): string {
  return new Intl.NumberFormat("fr-CI", {
    style: "currency",
    currency: "XOF",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberCI(num: number): string {
  return new Intl.NumberFormat("fr-CI").format(num);
}

export function getRandomTip(): string {
  const tips = NouchiTerms.nouchi.tips;
  return tips[Math.floor(Math.random() * tips.length)];
}