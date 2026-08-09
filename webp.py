# ==========================================================================
# RENDOXAR HQ - WEBP CONVERTER TOOL (V3 MASTER EDITION)
# ==========================================================================
import os
import time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

# Versuche Windows msvcrt fuer Instant-Tastendruck zu laden
try:
    import msvcrt
    HAS_MSVCRT = True
except ImportError:
    HAS_MSVCRT = False

def get_instant_key(valid_keys, default='1'):
    """Liest eine einzelne Taste ohne Enter-Druck unter Windows aus."""
    if not HAS_MSVCRT:
        res = input().strip().lower()
        return res if res in valid_keys else default
    
    while True:
        char = msvcrt.getch().decode('utf-8', errors='ignore').lower()
        if char in valid_keys:
            print(char) # Tastendruck im Terminal anzeigen
            return char
        elif char in ('\r', '\n'): # Enter druecken waehlt Standard
            print(default)
            return default

print("========================================")
print(" Rendoxar HQ - WebP-Umwandler V3 MASTER ")
print("   [+] INSTANT-KEYS & SMART SEARCH [+]  ")
print("========================================")

# 1. Der ultimative Verzeichnis-Schutz (Whitelist)
erlaubter_pfad = r"e:\007 python scripte\1- bilder umwandeln"
aktueller_pfad = os.getcwd().lower()

if aktueller_pfad != erlaubter_pfad:
    print("\n[!] ALARM: Falscher Arbeitsordner!")
    print(f"[!] Du bist hier: {os.getcwd()}")
    print(f"[!] Das Tool darf AUSSCHLIESSLICH hier ausgefuehrt werden:\n[!] {erlaubter_pfad}")
    print("\n[!] Script wird aus Sicherheitsgruenden sofort blockiert.")
    input("Druecke Enter zum Beenden...")
    exit()

# 2. Unterordner-Abfrage
print("\n[?] Sollen Unterordner ebenfalls durchsucht werden? (j/n): ", end="", flush=True)
recursive_choice = get_instant_key(['j', 'n'], default='n')
use_recursive = (recursive_choice == 'j')

# 3. Qualitäts-Profil wählen
print("\n[?] Wähle das Kompressions-Profil:")
print("    [1] Web-Standard (75% - Empfohlen für Rendoxar HQ)")
print("    [2] High-Quality (90% - Für hochauflösende Artworks)")
print("    [3] Extrem-Kompression (50% - Für minimale Dateigröße)")
print("    Deine Wahl [1/2/3] (Standard: 1): ", end="", flush=True)

qual_choice = get_instant_key(['1', '2', '3'], default='1')
quality_map = {'1': 75, '2': 90, '3': 50}
target_quality = quality_map[qual_choice]
print(f" -> Profil geladen: {target_quality}% Qualität\n")

print("Starter Motor... Suche Bilder...")

# Dateisuche (Rekursiv oder nur Hauptordner)
dateien = []
valid_extensions = ('.png', '.jpg', '.jpeg')

if use_recursive:
    for root, _, files in os.walk('.'):
        for file in files:
            if file.lower().endswith(valid_extensions):
                rel_path = os.path.normpath(os.path.join(root, file))
                dateien.append(rel_path)
else:
    dateien = [
        d for d in os.listdir('.') 
        if os.path.isfile(d) and d.lower().endswith(valid_extensions)
    ]

dateien.sort()

if not dateien:
    print("\nKeine Bilder (PNG/JPG) zum Umwandeln gefunden!")
    input("Druecke Enter zum Beenden...")
    exit()

# Vorschau
print(f"[VORSCHAU] Gefunden: {len(dateien)} Bilder.")
print(f"Beispiel 1: '{dateien[0]}' -> '{dateien[0].rsplit('.', 1)[0] + '.webp'}'")
if len(dateien) > 1:
    print(f"Letztes Bild: '{dateien[-1]}' -> '{dateien[-1].rsplit('.', 1)[0] + '.webp'}'")

print("\n[?] Alles korrekt? Umwandlung starten? (j/n): ", end="", flush=True)
start_choice = get_instant_key(['j', 'n'], default='j')

if start_choice != 'j':
    print("\nAbbruch! Es wurde nichts verändert.")
    input("\nDruecke Enter zum Beenden...")
    exit()

def konvertiere_bild(datei):
    """Konvertiert ein einzelnes Bild und gibt die Speicherstatistik zurück."""
    try:
        neuer_name = datei.rsplit('.', 1)[0] + '.webp'
        alt_groesse = os.path.getsize(datei)
        
        with Image.open(datei) as bild:
            # Farbraum-Sicherheit: CMYK/Palette in RGB bzw. RGBA wandeln
            if bild.mode in ("RGBA", "LA") or (bild.mode == "P" and "transparency" in bild.info):
                bild = bild.convert("RGBA")
            else:
                bild = bild.convert("RGB")
                
            bild.save(neuer_name, 'webp', quality=target_quality, method=6)
            
        neu_groesse = os.path.getsize(neuer_name)
        gespart = alt_groesse - neu_groesse
        print(f"[OK] {datei} -> {neuer_name} (Gespart: {gespart / 1024:.1f} KB)")
        return alt_groesse, neu_groesse
    except Exception as e:
        print(f"[FEHLER] Bei {datei}: {e}")
        return 0, 0

# Multi-Threading Start
start_zeit = time.time()
gesamt_alt = 0
gesamt_neu = 0

max_workers = os.cpu_count() or 4
print(f"\n[TURBO] Zünde {max_workers} CPU-Threads ({target_quality}% Qualität)...\n")

with ThreadPoolExecutor(max_workers=max_workers) as executor:
    ergebnisse = list(executor.map(konvertiere_bild, dateien))

for alt, neu in ergebnisse:
    gesamt_alt += alt
    gesamt_neu += neu

dauer = time.time() - start_zeit
gespart_mb = (gesamt_alt - gesamt_neu) / (1024 * 1024)
prozent = ((gesamt_alt - gesamt_neu) / gesamt_alt * 100) if gesamt_alt > 0 else 0

print("\n========================================")
print("         UMWANDLUNG ABGESCHLOSSEN       ")
print("========================================")
print(f"[-] Verarbeitete Bilder:  {len(dateien)}")
print(f"[-] Benoetigte Zeit:     {dauer:.2f} Sekunden")
print(f"[-] Speicher vorher:     {gesamt_alt / (1024*1024):.2f} MB")
print(f"[-] Speicher nachher:    {gesamt_neu / (1024*1024):.2f} MB")
print(f"[+] GESPART INSGESAMT:   {gespart_mb:.2f} MB ({prozent:.1f}%)")
print("========================================")

# Aufräumen
print("\n[?] Sollen die alten Originaldateien (PNG/JPG) gelöscht werden? (j/n): ", end="", flush=True)
loesch_choice = get_instant_key(['j', 'n'], default='n')

if loesch_choice == 'j':
    for datei in dateien:
        try:
            os.remove(datei)
            print(f"Geloescht: {datei}")
        except Exception as e:
            print(f"Fehler beim Loeschen von {datei}: {e}")
    print("\n[!] Originaldateien wurden entfernt. Ordner bereinigt.")
else:
    print("\n[i] Originaldateien wurden behalten.")

input("\nDruecke Enter zum Beenden...")
