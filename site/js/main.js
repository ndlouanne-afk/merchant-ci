/* ============================================================
   NOVA — interactions (menu mobile, filtres produits, panier)
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  initMenu();
  initFiltres();
  initPanier();
  initFormulaire();
  initAnnee();
});

/* ---------- Menu mobile ---------- */
function initMenu() {
  const burger = document.querySelector(".burger");
  const nav = document.querySelector(".navigation");
  if (!burger || !nav) return;
  burger.addEventListener("click", () => {
    burger.classList.toggle("actif");
    nav.classList.toggle("ouvert");
    burger.setAttribute("aria-expanded", nav.classList.contains("ouvert"));
  });
}

/* ---------- Filtres de la page Produits ---------- */
function initFiltres() {
  const boutons = document.querySelectorAll(".filtre");
  const cartes = document.querySelectorAll("#grille-produits .carte-produit");
  if (!boutons.length) return;

  boutons.forEach((bouton) => {
    bouton.addEventListener("click", () => {
      boutons.forEach((b) => b.classList.remove("actif"));
      bouton.classList.add("actif");
      const categorie = bouton.dataset.filtre;
      cartes.forEach((carte) => {
        const visible = categorie === "tous" || carte.dataset.categorie === categorie;
        carte.style.display = visible ? "" : "none";
      });
    });
  });
}

/* ---------- Panier ---------- */
const panier = { articles: [] };

function initPanier() {
  const boutonPanier = document.querySelector(".panier-bouton");
  const panneau = document.querySelector(".panier-panneau");
  const ajouts = document.querySelectorAll(".produit-ajout");

  ajouts.forEach((bouton) => {
    bouton.addEventListener("click", () => {
      const carte = bouton.closest(".carte-produit");
      const nom = carte.querySelector(".produit-nom").textContent;
      const prix = carte.dataset.prix;
      ajouterAuPanier(nom, Number(prix));
      bouton.textContent = "Ajouté ✓";
      setTimeout(() => (bouton.textContent = "Ajouter"), 1200);
    });
  });

  if (boutonPanier && panneau) {
    boutonPanier.addEventListener("click", () => panneau.classList.toggle("ouvert"));
  }
  afficherPanier();
}

function ajouterAuPanier(nom, prix) {
  const existant = panier.articles.find((a) => a.nom === nom);
  if (existant) existant.quantite += 1;
  else panier.articles.push({ nom, prix, quantite: 1 });
  afficherPanier();
}

function afficherPanier() {
  const compteur = document.querySelector(".panier-compteur");
  const liste = document.querySelector(".panier-liste");
  const total = document.querySelector(".panier-total-valeur");
  if (!compteur || !liste) return;

  const nb = panier.articles.reduce((s, a) => s + a.quantite, 0);
  const somme = panier.articles.reduce((s, a) => s + a.prix * a.quantite, 0);
  compteur.textContent = nb;

  if (!panier.articles.length) {
    liste.innerHTML = '<li class="panier-vide">Votre panier est vide.</li>';
  } else {
    liste.innerHTML = panier.articles
      .map(
        (a) =>
          `<li><span>${a.nom} × ${a.quantite}</span><strong>${(a.prix * a.quantite).toFixed(2)} €</strong></li>`
      )
      .join("");
  }
  if (total) total.textContent = `${somme.toFixed(2)} €`;
}

/* ---------- Formulaire de contact (démo côté client) ---------- */
function initFormulaire() {
  const formulaire = document.querySelector(".formulaire");
  const message = document.querySelector(".message-envoye");
  if (!formulaire) return;

  formulaire.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!formulaire.checkValidity()) {
      formulaire.reportValidity();
      return;
    }
    formulaire.reset();
    if (message) message.classList.add("visible");
  });
}

/* ---------- Année automatique dans le pied de page ---------- */
function initAnnee() {
  document.querySelectorAll("[data-annee]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
}
