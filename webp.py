import os
from PIL import Image

print("========================================")
print("      Rendoxar HQ - WebP-Umwandler      ")
print("    [+] ULTIMATIVER ORDNER-SCHUTZ [+]   ")
print("========================================")

# 1. Der ultimative Verzeichnis-Schutz (Whitelist)
# HINWEIS: Pass den Pfad hier an, falls dein Ordner anders heisst!
erlaubter_pfad = r"e:\007 python scripte\1- bilder umwandeln"
aktueller_pfad = os.getcwd().lower()

if aktueller_pfad != erlaubter_pfad:
    print("\n[!] ALARM: Falscher Arbeitsordner!")
    print(f"[!] Du bist hier: {os.getcwd()}")
    print("[!] Das Tool darf AUSSCHLIESSLICH hier ausgefuehrt werden:")
    print("[!] E:\007 Python Scripte\1- Datei Umwandeln")
    print("\n[!] Script wird aus Sicherheitsgruenden sofort blockiert.")
    input("Druecke Enter zum Beenden...")
    exit()

print("\nStarter Motor... Suche Bilder zum Umwandeln...")

# Sucht alle PNG und JPG im aktuellen Ordner
dateien = [d for d in os.listdir('.') if os.path.isfile(d) and d.lower().endswith(('.png', '.jpg', '.jpeg'))]
dateien.sort()

if not dateien:
    print("\nKeine Bilder (PNG/JPG) zum Umwandeln gefunden!")
    input("Druecke Enter zum Beenden...")
    exit()

# Vorschau erstellen
print(f"\n[VORSCHAU] Ich werde {len(dateien)} Bilder in WebP (Squoosh-Modus) umwandeln.")
print(f"Beispiel 1: '{dateien[0]}' wird zu '{dateien[0].rsplit('.', 1)[0] + '.webp'}'")
if len(dateien) > 1:
    print(f"Letztes Bild: '{dateien[-1]}' wird zu '{dateien[-1].rsplit('.', 1)[0] + '.webp'}'")

bestaetigung = input("\nAlles korrekt? Umwandlung starten? (j/n): ").strip().lower()

if bestaetigung == 'j':
    for datei in dateien:
        try:
            neuer_name = datei.rsplit('.', 1)[0] + '.webp'
            bild = Image.open(datei)
            # Der magische Befehl: Speichern als WebP im Squoosh-Modus
            bild.save(neuer_name, 'webp', quality=75, method=6)
            print(f"Erfolgreich konvertiert: {datei} -> {neuer_name}")
        except Exception as e:
            print(f"Fehler bei {datei}: {e}")
    print("\nFertig! Alle Bilder wurden mit maximaler Effizienz umgewandelt.")
else:
    print("\nAbbruch! Es wurde nichts veraendert.")

input("Druecke Enter zum Beenden...")
