# Notes sur les listes Python

fruits = ["pomme", "banane", "cerise"]

# Accéder aux éléments
fruits[0]        # "pomme"
fruits[-1]       # "cerise" (dernier élément)
fruits[0:2]      # ["pomme", "banane"] (tranche)

# Ajouter
fruits.append("kiwi")           # à la fin
fruits.insert(1, "orange")      # à une position précise
fruits.extend(["mangue", "poire"])

# Supprimer
fruits.remove("banane")         # par valeur
dernier = fruits.pop()          # retire et renvoie le dernier
del fruits[0]                   # par index

# Parcourir
for fruit in fruits:
    print(fruit)

for i, fruit in enumerate(fruits):
    print(i, fruit)

# Utilitaires
len(fruits)                     # nombre d'éléments
"kiwi" in fruits                # True ou False
sorted(fruits)                  # nouvelle liste triée
fruits.sort(reverse=True)       # tri sur place
fruits.reverse()                # inverse l'ordre

# Compréhension de liste
carres = [x**2 for x in range(10)]
pairs = [x for x in range(20) if x % 2 == 0]
