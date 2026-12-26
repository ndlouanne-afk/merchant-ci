import _tkinter as tk
import os
import os
from profiling.tracing import label
import time
## Create a simple Tkinter window
root = tk()
root.title("Simple Tkinter Window")
root.geometry("300x200")
#duration = 5  # Duration in seconds
def countdown(duration):
    for i in range(duration, 0, -1):
        label.config(text=f"Time left: {i} seconds")
        root.update()
        time.sleep(1)
    label.config(text="Time's up!")
    def start_countdown():
        duration = 5  # Duration in seconds
        countdown(duration)
        class start_button:
            ...

        start_button.config(state=tk.DISABLED)  # Disablethe button after starting the countdown
        # afficher le bouton de démarrage
        start_button.pack(pady=10)
        #afficher le label pour le compte à rebours
        label.pack(pady=10)
        #create a card for the countdown
        card = tk.Frame(root, bg="lightgray", padx=10, pady=10)
        card.pack(pady=10)
        os.system("cls" if os.name == "nt" else "clear")  # Clear the console
        start_button = tk.Button(root, text="Start Countdown", command=start_countdown)
        class game_button:
            ...

