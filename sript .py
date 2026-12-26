"""Compte à rebours graphique avec Tkinter.

Lance-le avec :  py "sript .py"
"""
import tkinter as tk


class FenetreCompteARebours:
    def __init__(self, root):
        self.root = root
        self.root.title("Compte à rebours")
        self.root.geometry("320x220")
        self.duree_par_defaut = 5
        self.en_cours = False
        self._after_id = None

        self.label = tk.Label(root, text=f"Temps restant : {self.duree_par_defaut} s", font=("Segoe UI", 14))
        self.label.pack(pady=(20, 10))

        self.bouton = tk.Button(root, text="Démarrer", command=self.demarrer)
        self.bouton.pack()

    def demarrer(self):
        if self.en_cours:
            return
        self.en_cours = True
        self.bouton.config(state=tk.DISABLED)
        self._tick(self.duree_par_defaut)

    def _tick(self, secondes_restantes):
        if secondes_restantes > 0:
            self.label.config(text=f"Temps restant : {secondes_restantes} s")
            self._after_id = self.root.after(1000, self._tick, secondes_restantes - 1)
        else:
            self.label.config(text="Temps écoulé !")
            self.en_cours = False
            self.bouton.config(state=tk.NORMAL, text="Recommencer")


if __name__ == "__main__":
    root = tk.Tk()
    FenetreCompteARebours(root)
    root.mainloop()
