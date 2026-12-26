"""Quiz simple en ligne de commande.

Lance le jeu avec :  py sript.py
"""
import random

QUESTIONS = [
    ("Combien font 2 + 2 ?", ["4"]),
    ("Combien font 5 * 3 ?", ["15"]),
    ("Capitale de la France ?", ["paris"]),
    ("Quelle couleur obtient-on en mélangeant bleu et jaune ?", ["vert", "green"]),
    ("Combien de côtés a un hexagone ?", ["6", "six"]),
]


def normaliser(reponse):
    return reponse.strip().lower()


def est_correcte(reponse, bonnes_reponses):
    return normaliser(reponse) in [normaliser(r) for r in bonnes_reponses]


def poser_question(question, bonnes_reponses):
    while True:
        reponse = input(f"{question} ")
        if est_correcte(reponse, bonnes_reponses):
            print("Correct !")
            return True
        print("Incorrect, réessaie.")
        rejouer = input("Veux-tu réessayer cette question ? (oui/non) : ")
        if normaliser(rejouer) not in ("oui", "o", "yes", "y"):
            print(f"La bonne réponse était : {bonnes_reponses[0]}")
            return False


def jouer():
    print("=== Quiz ===")
    questions = QUESTIONS[:]
    random.shuffle(questions)
    score = 0
    for question, bonnes_reponses in questions:
        if poser_question(question, bonnes_reponses):
            score += 1
    print(f"\nScore : {score}/{len(questions)}")
    print("Merci d'avoir joué !")


def main():
    while True:
        jouer()
        encore = input("Refaire une partie ? (oui/non) : ")
        if normaliser(encore) not in ("oui", "o", "yes", "y"):
            print("À bientôt !")
            break


if __name__ == "__main__":
    main()
