# AI Trading Analyzer

Aide à la décision et paper trading. Aucun ordre n’est passé. Les signaux BUY/SELL sont expérimentaux :
les règles n’ont pas démontré de rentabilité en backtest.

## Lancer (tous les jours)
1. Vérifier que MariaDB est démarré.
2. Double-cliquer sur `start.bat`. Pour arrêter : fermer les quatre fenêtres.

## Installer sur une nouvelle machine
Prérequis : PHP 8.3+ (curl, fileinfo, gd, mbstring, openssl, pdo_mysql, pdo_sqlite, zip), Composer,
MariaDB, Node.js 20+, Python 3, Tesseract OCR. Dans `php.ini` : `upload_max_filesize = 12M`, `post_max_size = 25M`.

Créer la base `ai_trading`, copier `backend/.env.example` vers `backend/.env`, puis y définir :

    DB_CONNECTION=mariadb
    DB_DATABASE=ai_trading
    DB_USERNAME=root
    DB_PASSWORD=
    QUEUE_CONNECTION=database
    AI_SERVICE_URL=http://127.0.0.1:8001
    AI_SERVICE_KEY=(python -c "import secrets; print(secrets.token_hex(32))")
    SEED_EMAIL=
    SEED_PASSWORD=

Puis :

    cd backend
    composer install
    php artisan key:generate
    php artisan migrate
    php artisan db:seed

    cd ../ai-service
    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt

    cd ../frontend
    npm install

## Tests
    cd backend && php artisan test
    cd ai-service && .venv\Scripts\python -m pytest

## Backtest (CSV exporté de MetaTrader 5)
    cd ai-service
    .venv\Scripts\python backtest.py fichier.csv
    .venv\Scripts\python strategy_smc.py fichier.csv

## Sauvegarde
    mysqldump -u root -p ai_trading > sauvegarde.sql

Copier aussi `backend/storage/app/private` (captures) et `backend/.env` dans un endroit privé.

## Restauration
    mysql -u root -p ai_trading < sauvegarde.sql