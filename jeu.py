#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
LE MARCHE PERDU — petit jeu de combat au tour par tour (terminal).
Lancer :  py jeu.py
Python 3.8+ requis, aucune dépendance externe.
Objectif : survivre à trois adversaires. Score = PV restants + 5 x potions restantes.
"""

import random
import sys

MAX_PV = 40
SOIN_POTION = 10

ADVERSEURS = [
    {"nom": "le client râleur", "pv": 16, "pv_max": 16, "atk": (3, 5),
     "parler": "« Alors, ça coûte combien, ça ? »"},
    {"nom": "le douanier curieux", "pv": 22, "pv_max": 22, "atk": (4, 7),
     "parler": "« Montre-moi tout ce que tu as, moi je tout vois. »"},
    {"nom": "le fournisseur grognon", "pv": 30, "pv_max": 30, "atk": (6, 9),
     "parler": "« Tu paies ou tu pars. »"},
]


def barre(pv, max_pv):
    rempli = max(0, min(20, round(20 * pv / max_pv)))
    return "[" + "#" * rempli + "-" * (20 - rempli) + f"] {pv}/{max_pv}"


def lire_choix(invite, options):
    while True:
        try:
            reponse = input(invite).strip().lower()
        except EOFError:
            print("\nFin de la partie. À bientôt au marché !")
            sys.exit(0)
        if reponse in options:
            return reponse
        print("  Choix invalide. Tape a (attaquer), d (se défendre) ou p (potion).")


def tour_combat(joueur, adverse, numero):
    print(f"\n--- Vague {numero}/3 : {adverse['nom'].capitalize()} ---")
    print(adverse["parler"])
    while adverse["pv"] > 0:
        print(f"\n{adverse['nom'].capitalize()} : {barre(adverse['pv'], adverse['pv_max'])}")
        print(f"Toi : {barre(joueur['pv'], MAX_PV)}   Potions : {joueur['potions']}")
        options = ["a", "d"] + (["p"] if joueur["potions"] > 0 else [])
        choix = lire_choix("Ton tour (a/d/p) : ", options)

        if choix == "a":
            degats = random.randint(4, 8)
            adverse["pv"] -= degats
            print(f"Tu attaques : {degats} dégâts.")
        elif choix == "d":
            joueur["defense"] = True
            print("Tu te croucas, prêt à encaisser.")
        else:
            joueur["potions"] -= 1
            soin = min(SOIN_POTION, MAX_PV - joueur["pv"])
            joueur["pv"] += soin
            print(f"Tu bois une potion : {soin} PV récupérés. (potions restantes : {joueur['potions']})")

        if adverse["pv"] <= 0:
            print(f"\n{adverse['nom'].capitalize()} s'est effondré !")
            continue

        if joueur["defense"]:
            degats = random.randint(*adverse["atk"]) // 2
            joueur["defense"] = False
            print(f"{adverse['nom'].capitalize()} attaque, mais ta défense réduit les dégâts : {degats}.")
        else:
            degats = random.randint(*adverse["atk"])
            joueur["pv"] -= degats
            print(f"{adverse['nom'].capitalize()} t'attaque : {degats} dégâts.")

        if joueur["pv"] <= 0:
            joueur["pv"] = 0
            print(f"\n{barre(joueur['pv'], MAX_PV)}")
            return False
    return True


def jouer_partie():
    joueur = {"pv": MAX_PV, "potions": 4, "defense": False}
    print("\n" + "=" * 46)
    print("  LE MARCHE PERDU")
    print("=" * 46)
    print("Tu es un vendeur de cosmétiques dans un marché abandonné.")
    print("Trois adversaires se dressent sur ton rayon. Survivre = victoire.\n")
    for numero, adverse in enumerate(ADVERSEURS, start=1):
        if not tour_combat(joueur, adverse, numero):
            print(f"\nTu as perdu avec {joueur['potions']} potion(s) en réserve.")
            return False
    score = joueur["pv"] + 5 * joueur["potions"]
    print("\n" + "=" * 46)
    print("  VICTOIRE ! Le marché t'appartient.")
    print(f"Score : {score}  (PV restants : {joueur['pv']} + 5 x potions : {joueur['potions']})")
    print("=" * 46)
    return True


def main():
    while True:
        jouer_partie()
        try:
            encore = input("\nRejouer ? (o/n) : ").strip().lower()
        except EOFError:
            print("\nÀ bientôt !")
            return
        if encore not in ("o", "oui", "y", "yes"):
            print("Merci d'avoir joué !")
            return


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nPartie interrompue. À bientôt !")