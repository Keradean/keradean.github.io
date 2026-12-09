"use strict";

/* Läuft vor dem ersten Zeichnen (ohne defer). Markiert, dass JavaScript aktiv ist,
   damit das Einblenden beim Scrollen die Elemente erst dann verbirgt und nichts aufblitzt.
   Liegt in einer eigenen Datei, damit die Content-Security-Policy kein Inline-Skript erlauben muss. */
document.documentElement.classList.add("js");
