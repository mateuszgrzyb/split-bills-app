Rachunko

Aplikacja do wspólnego ewidencjonowania wydatków i rozliczania ich w grupie.

Technologie

Frontend: HTML, CSS i JavaScript

Backend: Python i FastAPI

Baza danych: PostgreSQL

ORM: SQLAlchemy

Aktualny stan

Backend udostępnia rejestrację i logowanie, zarządzanie grupami oraz wydatkami grupowymi, a także GET /api/health.

Uwierzytelnieni użytkownicy mogą tworzyć grupy, dołączać do nich za pomocą udostępnianego kodu i wspólnie zarządzać wydatkami.

Kwoty wydatków są przechowywane jako wartości dziesiętne z dokładnością do dwóch miejsc po przecinku.

Frontend nadal jest demonstracyjnym widokiem z przykładowymi danymi i nie korzysta jeszcze z API grup.

## Grupy i wydatki

Wszystkie endpointy grup wymagają tokenu Bearer uzyskanego przez `/auth/login`. Właściciel grupy zostaje jej pierwszym członkiem. Dołączanie jest idempotentne: ponowne użycie własnego kodu zaproszenia zwraca grupę bez tworzenia duplikatu członkostwa. Członkowie mogą wyświetlać szczegóły i wspólnie dodawać, edytować oraz usuwać wydatki; użytkownicy spoza grupy otrzymują 404.

| Metoda | Endpoint | Opis |
| --- | --- | --- |
| `POST` | `/groups` | Tworzy grupę (`{"name": "Wyjazd"}`); odpowiedź zawiera identyfikator i kod zaproszenia. |
| `GET` | `/groups` | Zwraca grupy bieżącego użytkownika. |
| `POST` | `/groups/join` | Dołącza do grupy przez `{"invite_code": "..."}`. |
| `GET` | `/groups/{group_id}` | Zwraca szczegóły grupy i jej członków. |
| `GET` | `/groups/{group_id}/expenses` | Zwraca wydatki grupy. |
| `POST` | `/groups/{group_id}/expenses` | Dodaje wydatek (`{"name": "Bilety", "amount": "125.50"}`). |
| `PATCH` | `/groups/{group_id}/expenses/{expense_id}` | Zmienia nazwę i/lub kwotę wydatku. |
| `DELETE` | `/groups/{group_id}/expenses/{expense_id}` | Usuwa wydatek. |

Kwota musi być dodatnia i mieć maksymalnie dwie cyfry po przecinku. Używaj wartości dziesiętnej, np. `"125.50"`, zamiast obliczeń zmiennoprzecinkowych.

Nowe API używa tabel `expense_groups`, `group_memberships` i `expenses`. Starsze tabele `groups`, `participants` i `bills`, jeśli istnieją w bazie, pozostają nietknięte i ich dane nie są automatycznie przenoszone do nowego API. `create_all()` tworzy brakujące tabele, ale nie modyfikuje istniejących tabel ani nie migruje danych.

Struktura projektu

Rachunko/
├── backend/
│   ├── app/
│   │   ├── api/routes/health.py
│   │   ├── create_tables.py
│   │   ├── database.py
│   │   ├── main.py
│   │   └── models.py
│   └── requirements.txt
└── frontend/
    ├── css/
    ├── js/
    └── index.html

Uruchomienie lokalne (Windows)

Wymagania

Python

PostgreSQL

pgAdmin lub inne narzędzie do zarządzania PostgreSQL

1. Utwórz bazę PostgreSQL

Uruchom usługę PostgreSQL. Jeśli baza rachunko jeszcze nie istnieje, otwórz w pgAdmin Query Tool połączony z bazą postgres i wykonaj:

CREATE DATABASE rachunko;

To polecenie tworzy bazę. Tabele zostaną utworzone w kolejnym kroku na podstawie modeli SQLAlchemy.

2. Przygotuj backend

W terminalu PowerShell, z katalogu głównego repozytorium:

Set-Location .\backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\requirements.txt

Utwórz plik backend/.env i wpisz adres połączenia:

DATABASE_URL=postgresql+psycopg://postgres:TWOJE_HASLO@localhost:5432/rachunko

Zastąp TWOJE_HASLO hasłem użytkownika PostgreSQL. Jeśli używasz innego użytkownika, hosta lub portu, zmień odpowiednie wartości. Nie dodawaj pliku .env do repozytorium.

3. Utwórz tabele

Będąc w katalogu backend, uruchom:

.\.venv\Scripts\python.exe -m app.create_tables

Polecenie utworzy brakujące tabele. Nie zmienia kolumn w tabelach, które już istnieją.

4. Uruchom API

W tym samym terminalu, nadal z katalogu backend, uruchom:

.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

API będzie dostępne pod http://127.0.0.1:8000.

Dokumentacja API: http://127.0.0.1:8000/docs

Status API: http://127.0.0.1:8000/api/health

5. Uruchom frontend

Zostaw API działające. Otwórz drugi terminal w katalogu głównym projektu i uruchom:

py -m http.server 5500 --directory frontend

Otwórz http://127.0.0.1:5500 w przeglądarce. Frontend sprawdza status API, ale nadal pokazuje przykładowe dane. Formularz nie zapisuje wydatków w bazie.

Uwagi

Dane dostępowe do PostgreSQL przechowuj lokalnie w backend/.env.

Po zmianie modeli ponowne uruchomienie create_tables nie zaktualizuje istniejących kolumn ani nie przeniesie danych ze starszych tabel.

