// Shared chat intelligence for merchant.ci — used by both the web API (/api/chat)
// and the WhatsApp bot message handler. Handles catalogue, stock, contact,
// negotiation offers and order intents in natural language (French).

import type { Agent } from "./core/agent.js";

export interface ChatResult {
  reply: string;
  orderId?: string;
}

interface Product {
  id: string;
  name: string;
  salePrice: number;
  purchasePrice: number;
  stock: number;
  minStock?: number;
  category?: string;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findProduct(products: Product[], query: string): Product | null {
  const q = normalize(query);
  if (!q) return null;
  // exact-ish contains match
  let best: { p: Product; score: number } | null = null;
  for (const p of products) {
    const name = normalize(p.name);
    if (name === q) return p;
    if (name.includes(q) || q.includes(name)) {
      const score = Math.min(name.length, q.length);
      if (!best || score > best.score) best = { p, score };
    }
  }
  if (best) return best.p;
  // token overlap
  const qTokens = q.split(" ").filter(Boolean);
  for (const p of products) {
    const nameTokens = normalize(p.name).split(" ").filter(Boolean);
    if (qTokens.some((t) => nameTokens.includes(t))) return p;
  }
  return null;
}

function parseAmount(text: string): number | null {
  // matches "1800", "1 800", "1800 fcfa", "1800f"
  const m = text.match(/(\d[\d\s.,]*)\s*(?:fcfa|f|francs?)?/i);
  if (!m) return null;
  const num = m[1].replace(/\s/g, "").replace(",", ".");
  const n = Number(num);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseQuantity(text: string): number {
  const m = text.match(/(\d+)\s*(?:x|fois|pieces?|unites?)?/i);
  // prefer explicit "x3" or leading number in order phrases
  const m2 = text.match(/(?:je veux|commande|achete|prends?)\s*(\d+)/i);
  if (m2) return Math.max(1, Number(m2[1]));
  if (m) return Math.max(1, Number(m[1]));
  return 1;
}

export async function handleChat(
  agent: Agent,
  senderJid: string,
  rawMessage: string,
  tenantId?: string,
  customerName?: string,
): Promise<ChatResult> {
  const tid = tenantId ?? agent.tenantIdValue ?? "default";
  const name = (customerName || "Client").trim();
  const text = (rawMessage ?? "").trim();
  const lower = text.toLowerCase();

  const stock = agent.getModuleSync<any>("stock");
  const orders = agent.getModuleSync<any>("orders");
  const pricing = agent.getModuleSync<any>("pricing");
  const abonnement = agent.getModuleSync<any>("abonnement");

  // ---- abonnement check: initiate trial on first message, enforce lock if expired ----
  await abonnement.onFirstMessage(tid, senderJid);
  const subStatus = await abonnement.getStatus(tid);

  const isMerchant = senderJid === subStatus.merchantJid || senderJid.includes(subStatus.merchantJid || "NEVER_MATCH");

  if (subStatus.locked) {
    return {
      reply: `⚠️ *Votre essai gratuit est terminé.*\n\nVotre bot est en lecture seule. Pour continuer à passer des commandes, veuillez souscrire à l'abonnement : *1 500 FCFA / mois*.\n\n` +
        `MTN : *150*1*1*1500*+225 07 00 75 96 87#\n` +
        `Orange : #144*1500*+225 07 00 75 96 87#\n` +
        `Indiquez *ABONNEMENT* après le transfert.`,
    };
  }

  // ---- Merchant Onboarding / Configuration ----
  if (isMerchant && (lower.startsWith("type") || lower.includes("configurer"))) {
    const types = ["boutique_physique", "ecommerce", "marche", "food_truck", "salon_coiffure", "garage", "restaurant", "service", "autre"];
    const typeMatch = types.find(t => lower.includes(t));

    if (typeMatch) {
      await agent.db.config.set({ type: typeMatch as any }, tid);
      return {
        reply: `✅ *Configuration mise à jour !*\n\nVotre type de commerce est maintenant défini sur : *${typeMatch.replace("_", " ")}*.\n\nVotre assistant est prêt à accueillir vos clients. Tapez *aide* pour voir ce que je peux faire.`,
      };
    }

    return {
      reply: `🛠️ *Configuration de votre commerce*\n\nQuel est votre type d'activité ? Répondez avec l'un des mots-clés suivants :\n\n` +
        types.map(t => `• *TYPE ${t}*`).join("\n") +
        `\n\nExemple : "TYPE restaurant"`,
    };
  }

  // ---- Client purchase verification (access control) ----
  // Only allow customers who have purchased from a subscribed merchant to interact
  // Exception: ABONNEMENT keyword is always allowed, and the MERCHANT is always allowed
  const isAbonnementKeyword = lower.includes("abonnement");
  if (!isAbonnementKeyword && !isMerchant) {
    const customerOrders = await orders.findAll({ customerName: name }, tid);
    const hasPurchased = customerOrders.length > 0;
    if (!hasPurchased) {
      return {
        reply: `⚠️ *Accès restreint*\n\nVous ne pouvez interagir avec ce bot que si vous avez déjà acheté des produits chez un commerçant qui s'est abonné à merchant.ci.\n\nSi vous êtes un nouveau client, demandez au commerçant de s'abonner d'abord, ou tapez *ABONNEMENT* pour souscrire directement.`,
      };
    }
  }

  const products: Product[] = (await stock?.listProducts?.(undefined, tid)) ?? [];

  // ---- greetings / help ----
  if (!text || lower === "bonjour" || lower === "salut" || lower === "hello" || lower === "hi") {
    return {
      reply: `Bonjour *${name}* ! 🇨🇮 Bienvenue sur merchant.ci. Je suis votre assistant commercial virtuel. Comment puis-je vous aider aujourd'hui ? (Tapez *produits*, *stock*, *aide* ou proposez un prix).`,
    };
  }
  if (lower === "aide" || lower === "help" || lower === "/help") {
    return {
      reply: `🤖 *Assistant merchant.ci* :\n• *produits* ou *catalogue* : Voir nos produits et prix en FCFA\n• *stock* : Vérifier la disponibilité\n• *contact* : Joindre le commerçant (+225 07 00 75 96 87)\n• Proposez un prix : "Je peux vous payer 1800 FCFA pour un savon ?"\n• Commandez : "Je veux 3 savons noir"`,
    };
  }
  if (lower.includes("produit") || lower.includes("catalogue") || lower.includes("stock")) {
    if (products.length === 0) {
      return { reply: `Désolé ${name}, aucun produit n'est enregistré pour le moment.` };
    }
    return {
      reply:
        `📦 *Catalogue & Stocks (merchant.ci) :*\n\n` +
        products.map((p) => `• *${p.name}* — ${p.salePrice} FCFA (Stock: ${p.stock})`).join("\n"),
    };
  }
  if (lower.includes("contact") || lower.includes("telephone") || lower.includes("whatsapp") || lower.includes("tel")) {
    return {
      reply: `📞 Vous pouvez joindre directement le commerçant sur WhatsApp au *+225 07 00 75 96 87* ou par e-mail à support@merchant.ci.`,
    };
  }

  // ---- negotiation offer detection ----
  // patterns: "je peux vous payer X", "je vous donne X", "X fcfa pour", "X pour un/le"
  const isOffer =
    /payer|donne|offre|propose|fcfa/i.test(text) &&
    /\d/.test(text) &&
    !/je veux|commande|achete|prends/i.test(lower);

  if (isOffer) {
    const amount = parseAmount(text);
    // product query: text after "pour (un|le|la|les|des)?" up to ?
    const prodMatch = text.match(/pour (?:un |une |le |la |les |des )?(.+?)(?:\?|$)/i);
    const prodQuery = prodMatch ? prodMatch[1].trim() : text;
    const product = findProduct(products, prodQuery) ?? (products.length === 1 ? products[0] : null);

    if (!product) {
      return {
        reply: `Je n'ai pas identifié le produit. Nos produits : ${products.map((p) => p.name).join(", ")}. Précisez, ex. "Je peux vous payer 1800 FCFA pour un ${products[0]?.name ?? "savon"} ?"`,
      };
    }
    if (amount === null) {
      return { reply: `Quel montant proposez-vous pour *${product.name}* (prix affiché ${product.salePrice} FCFA) ?` };
    }

    const cost = product.purchasePrice ?? 0;
    const minAcceptable = Math.round(cost * 1.1); // keep at least 10% margin
    const sale = product.salePrice;

    if (amount >= sale) {
      return {
        reply: `✅ D'accord *${name}* ! ${amount} FCFA pour *${product.name}*, c'est le prix. Voulez-vous commander ? Dites "Je veux 1 ${product.name}".`,
      };
    }
    if (amount >= minAcceptable) {
      return {
        reply: `🤝 Marché conclu *${name}* ! J'accepte ${amount} FCFA pour *${product.name}* (au lieu de ${sale} FCFA). Pour confirmer : "Je veux 1 ${product.name}".`,
      };
    }
    // counter-offer: ~92% of sale price, but not below minAcceptable
    const counter = Math.max(minAcceptable, Math.round(sale * 0.92));
    if (counter >= sale) {
      return {
        reply: `❌ Désolé *${name}*, ${amount} FCFA est trop bas pour *${product.name}* (coût ${cost} FCFA). Le meilleur prix possible est ${sale} FCFA. Pas de négociation possible en dessous.`,
      };
    }
    return {
      reply: `🤔 ${amount} FCFA est un peu bas pour *${product.name}* (prix ${sale} FCFA). Je peux descendre à *${counter} FCFA*. Vous acceptez ? (Dites "Je veux 1 ${product.name}" pour valider à ce prix, ou proposez un autre montant.)`,
    };
  }

  // ---- order intent detection ----
  const isOrder =
    /je veux|je voudrais|commande|achete|prends|donne-moi|donnez/i.test(lower) && /\d/.test(lower + " 1");
  // also allow "savon noir" without number -> default 1
  const wantsProduct = products.some((p) => normalize(text).includes(normalize(p.name).split(" ")[0]));
  const orderLike = isOrder || (wantsProduct && /\d/.test(text));

  if (orderLike) {
    // quantity
    let qty = parseQuantity(text);
    if (!/\d/.test(text)) qty = 1;
    // product query: strip leading verbs/numbers
    let prodQuery = text
      .replace(/je (veux|voudrais)|commande|achete|prends|donne-moi|donnez/gi, "")
      .replace(/\d+/g, "")
      .trim();
    const product = findProduct(products, prodQuery) ?? (products.length === 1 ? products[0] : null);

    if (!product) {
      return {
        reply: `Quel produit souhaitez-vous commander ? Disponibles : ${products.map((p) => p.name).join(", ")}. Ex. "Je veux 2 ${products[0]?.name ?? "savon"}".`,
      };
    }
    if (product.stock < qty) {
      return {
        reply: `⚠️ Stock insuffisant pour *${product.name}* : seulement ${product.stock} disponible(s), vous en demandez ${qty}.`,
      };
    }

    try {
      const order = await orders.createOrder({
        items: [{ productId: product.id, quantity: qty }],
        customerName: name,
        paymentMethod: "cash",
        tenantId: tid,
      });
      const total = order?.total ?? product.salePrice * qty;
      // Trigger WhatsApp order confirmation notification
      const notif = agent.getModuleSync<any>("notifications");
      if (notif?.notifyOrderCreated) {
        await notif.notifyOrderCreated({ id: order?.id, customerName: name, total, customerId: customerName });
      }
      return {
        reply: `✅ Commande enregistrée *${name}* !\n• *${product.name}* × ${qty}\n• Total : *${total} FCFA*\nStatut : en attente de paiement. Répondez *PAIEMENT* pour confirmer. (N° ${order?.id ?? ""})`,
        orderId: order?.id,
      };
    } catch (err: any) {
      return { reply: `❌ Erreur lors de la commande : ${err?.message ?? "inconnue"}.` };
    }
  }

  // ---- payment confirmation (client paid) ----
  if (lower.includes("confirme") || lower.includes("recu") || lower.match(/^paye\s+\S+/)) {
    const refMatch = text.match(/(CMD-\d+-[a-f0-9]+)/i);
    if (refMatch) {
      const ref = refMatch[1];
      try {
        const updated = await orders?.markOrderPaid?.(ref, undefined, tid);
        if (updated) {
          return { reply: `✅ Paiement confirmé pour la commande *${ref}* (${updated.total} FCFA). Merci *${name}* !`, orderId: ref };
        }
      } catch {
        // fall through
      }
      return { reply: `❌ Impossible de confirmer le paiement de *${ref}*. Vérifiez la référence.` };
    }
  }

  // ---- payment instructions ----
  if (lower.includes("paiement") || lower.includes("payer") || lower.includes("paye")) {
    let pending: any[] = [];
    try {
      pending = (await orders?.listOrders?.({ paymentStatus: "pending" }, tid)) ?? [];
    } catch {
      pending = [];
    }
    // filter to this customer's pending orders in a shared bot context
    const mine = pending.filter((o: any) => !o.customerName || o.customerName === name);
    if (mine.length === 0) {
      return { reply: `Aucune commande en attente de paiement, *${name}*. Commandez d'abord un produit.` };
    }
    const last = mine[mine.length - 1];
    const merchantPhone = "+225 07 00 75 96 87";
    return {
      reply:
        `💳 *Paiement Mobile Money* — Commande ${last.id}\n` +
        `Montant : *${last.total} FCFA*\n\n` +
        `MTN : *150*1*1*${last.total}*${merchantPhone}#${last.id}#\n` +
        `Orange : #144*${last.total}*${merchantPhone}#\n` +
        `Wave : ouvrez l'app Wave → Payer → ${merchantPhone}\n` +
        `Moov : *155*${last.total}*${merchantPhone}#\n\n` +
        `Indiquez la référence ${last.id} lors du transfert.`,
    };
  }

  // ---- abonnement (offre commerciale) ----
  if (lower.includes("abonnement") || lower.includes("s'abonner") || lower.includes("abonner") || lower.includes("combien") || lower.includes("prix") || lower.includes("tarif")) {
    const merchantPhone = "+225 07 00 75 96 87";
    return {
      reply:
        `💳 *Abonnement merchant.ci — 1 500 FCFA / mois*\n\n` +
        `Votre assistant commercial virtuel sur WhatsApp : catalogue, stock, commandes, factures et suivi client.\n\n` +
        `*Pour vous abonner :*\n` +
        `MTN : *150*1*1*1500*${merchantPhone}#\n` +
        `Orange : #144*1500*${merchantPhone}#\n` +
        `Wave : ouvrez l'app Wave → Payer → ${merchantPhone}\n` +
        `Moov : *155*1500*${merchantPhone}#\n\n` +
        `Indiquez "ABONNEMENT" lors du transfert. Votre bot est activé dès confirmation du paiement.` +
        `\n\nBesoin d'aide ? Écrivez *bonjour*.`,
    };
  }

  // ---- fallback ----
  return {
    reply: `J'ai bien reçu votre message, *${name}* : "${rawMessage}". Tapez *aide* pour voir les options, ou proposez un prix / commandez un produit.`,
  };
}
