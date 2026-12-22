# Snake

Klasyczna gra w przeglądarce, także na telefonie.

**[Otwórz aplikację](https://kacpero1406.github.io/snake-game/)**

![Autopilot na mapie Pokoje](docs/screenshot.png)

## Funkcje

- cztery mapy, trzy tempa gry i tryb przechodzenia przez krawędzie
- autopilot, który sam szuka drogi do jabłka
- tabela pięciu najlepszych wyników dla każdych ustawień
- strzałki, WSAD albo przesuwanie palcem, spacja to pauza
- co piąte jabłko pojawia się złote za 3 punkty i szybko znika

## Uruchomienie

```bash
npm start      # serwer lokalny, potrzebny Node.js
```

## Jak to działa

- Autopilot szuka najkrótszej drogi (BFS), a przed ruchem sprawdza, czy po zjedzeniu jabłka wąż dalej dosięgnie swojego ogona. Dzięki temu nie zamyka się w pułapce.
- Test uruchamia autopilota na każdej mapie i wymaga co najmniej 40 punktów.
- Szybkie naciśnięcie dwóch klawiszy trafia do kolejki, więc wąż nie zawraca sam w siebie.

## Ograniczenia

Wyniki zostają w przeglądarce. Wynik z autopilotem nie trafia do tabeli.

## Testy

```bash
npm test
```

## Technologie

JavaScript bez frameworka i zewnętrznych bibliotek, moduły ES, testy `node:test`, GitHub Actions, GitHub Pages.

---

[Więcej moich projektów](https://github.com/Kacpero1406)
