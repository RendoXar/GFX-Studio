# RENDOXAR // GFX STUDIO

**Desktop Studio · V1.3.0** — lokale Bildkonvertierung, Größenanpassung und Mehrfachausgabe. Nachfolger des Python-WebP-Konverters; unabhängig von RendoXar HQ und Control Center. Keine Konten, Cloud, Werbung oder Telemetrie. Keine Bilddaten verlassen die Anwendung.

## Start unter Windows
Node.js 22 oder neuer (mit npm) und Git für Quellcode-Updates installieren. Repository in den gewünschten Programmordner klonen und `Start.cmd` starten. Beim ersten Start werden die festgelegten Abhängigkeiten installiert; die anschließende Verarbeitung ist offline. `Update.cmd` funktioniert im Git-Checkout sowie ab V1.3.0 im portablen Paket. Portable Version: GFX Studio schließen, Update.cmd neben der EXE ausführen. Git und Node.js ≥22 müssen verfügbar sein. Der Updater lädt den aktuellen main-Quellstand, prüft Git-Dateihashes, Installationsnachweis, Syntax und unveränderte native Abhängigkeiten, installiert nur `resources/app` und prüft den Austausch. Bei Installationsfehler wird der alte Stand zurückgeholt. Bei geändertem Electron-/Sharp-Vertrag ist ein vollständiges Paket nötig. Originale, Exporte und AppData-Einstellungen werden nicht angefasst. Keine automatische Aktualisierung. Bei einem Fehler beim späteren Programmstart muss das vollständige vorige Paket erneut installiert werden. `npm run build:win` erstellt einen portablen Windows-x64-Programmordner in `release/`; der gesamte Ordner muss erhalten bleiben.

## Arbeitsweise
1. Bilder oder Ordner auswählen oder ins Importfeld ziehen. Unterordner optional.
2. Ausgabeprofile hinzufügen (maximal 20). WebP, JPEG, PNG, AVIF; individuelle Pixelmaße, Qualität, verlustfrei bei WebP/AVIF, Metadaten optional, Seitenverhältnis-Sperre.
3. Proportional, exakter Zuschnitt, einfarbige Auffüllung oder adaptiven Hintergrund wählen. Adaptiv erhält das vollständige Motiv und füllt freie Fläche mit einer weichgezeichneten, abgedunkelten Bildkopie. Neue Home-Profile verwenden diesen Modus; gespeicherte Profile bleiben unverändert. Keine KI oder neue Abhängigkeit. Bei neu erzeugtem Hintergrund muss die Metadatenübernahme deaktiviert sein. Bei exaktem Zuschnitt den Rahmen direkt im Originalbild verschieben, alternativ Pfeiltasten (Shift: 10 Pixel) oder Zentrieren. Der Rahmen verwendet den größtmöglichen Ausschnitt im Zielverhältnis; keine freie Größenänderung. Die Position gilt je Bild und Profil. Die Qualitätsregelung bleibt erhalten; die beiden alten Ausschnittregler entfallen. Keine Hochskalierung ohne Zustimmung; zu kleine Originale können bei exaktem Zuschnitt eine Fehlermeldung auslösen.
4. Vorher/Nachher vergleichen. Die Dateigröße wird aus der tatsächlich kodierten Ausgabe berechnet; die visuelle Vorschau ist eine verkleinerte Darstellung. Jede Ausgabe wird aus dem Original berechnet.
5. Arbeitsordner wählen und starten. Pro Motiv wird ein eigener Ordner erstellt. Optional Originalkopie archivieren oder Original nach erfolgreicher Prüfung verschieben. Verschieben ist standardmäßig aus und erfordert pro Auftrag eine ausdrückliche Bestätigung.

```
GFX RendoXar Studio/
  Start.cmd
  Update.cmd
  engine/
  desktop/
  01 - Originals/
    jurassic-park-1993/
      jurassic-park-1993-original.png
  02 - Export/
    jurassic-park-1993/
      jurassic-park-1993-home-960x499.webp
      jurassic-park-1993-filmcover-800x1200.webp
```

Der optionale Motivname gilt für das ausgewählte Bild. Sonst wird der Dateiname bereinigt. Kollidierende Namen erhalten -v002, -v003 usw. Keine vorhandene Datei wird überschrieben. Dateinamen verwenden die tatsächlichen Ausgabemaße, auch bei proportionaler Skalierung.

## Metadaten-Analyse
Die einklappbare Analyse vergleicht das Original mit der wirklich kodierten Ausgabe (nicht dem Vorschaubild). Erkannt werden EXIF, GPS-Hinweise, XMP, IPTC, Textfelder, Software-/Prompt-Hinweise und ICC-Profile. JPEG, PNG und WebP werden zusätzlich auf mögliche Herkunftscontainer geprüft. Dies ist keine C2PA-Signaturprüfung oder KI-Erkennung; andere Formate und pixelbasierte Wasserzeichen werden nicht auf Herkunft untersucht. Keine Rohwerte oder eingebetteten Texte gelangen in die Oberfläche. Die bisherige Metadatenoption bleibt unverändert; Standard ist Neukodierung ohne Übernahme gewöhnlicher Metadaten, Restbefunde werden angezeigt. Das Originalarchiv bleibt byteidentisch.

## Sicherheit
- Statische Einzelbilder, max. 64 MiB / 80 Megapixel pro Eingabe, max. 12.000 px pro Ausgabeseite / 80 Megapixel, max. 1000 Bilder je Auftrag.
- Eingabeverknüpfungen werden übersprungen. Ausgabeordner werden exklusiv reserviert.
- Kodierung, Dekodierung, Abmessungen und SHA-256 der geschriebenen Dateien werden geprüft.
- Verschieben erfolgt erst nach vollständiger Ausgabe und byteidentischer Archivkopie; bei Fehler verbleibt die Quelle. Bei einer Störung des Verschiebens verbleiben Kopie und Export. Originale im verwalteten Archiv oder Export werden nicht verschoben.
- Profile und Arbeitsordner werden lokal im Electron-Anwendungsdatenordner gespeichert. Keine automatische Löschung, keine Hintergrundroutine. Abbruch nach dem aktuellen Bild.
- Renderer: Sandbox, Context Isolation, schmale IPC-Schnittstelle, gesperrte Web-Navigation, keine Netzwerkzugriffe der Oberfläche.
- Die alte Python-Version bleibt über die Git-Historie erreichbar.

## Entwicklung
`npm install --include=optional`, `npm run check`, `npm test`, `npm start`. Bildverarbeitung mit Sharp/libvips. Keine Kopplung an das Homepage-Repository. RendoXar-Profile sind mitgelieferte, lokal editierbare Vorlagen.

## Lizenz
Copyright RendoXar. Die öffentliche Quellcode-Lizenz ist noch nicht festgelegt. Die Abhängigkeiten behalten ihre jeweiligen Lizenzen.

## V1.2.1
Dezenter, innenliegender neutraler Fokusindikator statt des doppelten cyanfarbenen Außenrahmens. Tastaturfokus bleibt sichtbar; Bildverarbeitung und Profile unverändert.

## V1.3.0
Direkter, verschiebbarer Zuschnittrahmen je Bild/Profil, ohne Ausschnittregler. Vier gruppierte Einstellungsbereiche mit kontextabhängigen Feldern. Portabler manueller Updater, keine neue Abhängigkeit.
