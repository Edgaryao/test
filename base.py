from http.server import HTTPServer, BaseHTTPRequestHandler
import sqlite3
from datetime import datetime
import json

DB_FILE = "meteo.db"


# --- Initialisation de la base de données ---
def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS historique (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nom TEXT,
            latitude REAL,
            longitude REAL,
            date TEXT,
            source TEXT
        )
    """
    )
    conn.commit()
    conn.close()
    print("Base de données prête.")


init_db()


# --- Enregistrer une position ---
def save_position(lat, lon, source="GPS", nom=None):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO historique (nom, latitude, longitude, date, source) VALUES (?, ?, ?, ?, ?)",
        (nom, lat, lon, datetime.now().strftime("%d/%m/%Y %H:%M:%S"), source),
    )
    conn.commit()
    conn.close()


# --- Récupérer l'historique ---
def get_historique():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        "SELECT latitude, longitude, date, source, nom FROM historique ORDER BY id DESC"
    )
    rows = cursor.fetchall()
    conn.close()
    return [
        {
            "latitude": r[0],
            "longitude": r[1],
            "date": r[2],
            "source": r[3],
            "nom": r[4],
        }
        for r in rows
    ]


# --- Headers CORS (obligatoires pour fetch depuis le navigateur) ---
def add_cors_headers(handler):
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    handler.send_header("Access-Control-Allow-Headers", "Content-Type")


# --- Gestionnaire HTTP ---
class SimpleHandler(BaseHTTPRequestHandler):

    def do_OPTIONS(self):
        self.send_response(200)
        add_cors_headers(self)
        self.end_headers()

    def do_GET(self):
        if self.path == "/historique":
            try:
                data = get_historique()
                body = json.dumps(data).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                add_cors_headers(self)
                self.end_headers()
                self.wfile.write(body)
                print(f"[GET /historique] {len(data)} entrées envoyées.")
            except Exception as e:
                print(f"[ERREUR GET] {e}")
                self.send_response(500)
                add_cors_headers(self)
                self.end_headers()
        else:
            self.send_response(404)
            add_cors_headers(self)
            self.end_headers()

    def do_POST(self):
        if self.path == "/save":
            try:
                length = int(self.headers.get("Content-Length", 0))
                body = self.rfile.read(length)
                data = json.loads(body)

                lat = data.get("latitude")
                lon = data.get("longitude")
                source = data.get("source", "GPS")
                nom = data.get("nom", None)

                if lat is None or lon is None:
                    self.send_response(400)
                    add_cors_headers(self)
                    self.end_headers()
                    self.wfile.write(b"Erreur : latitude et longitude requis")
                    return

                save_position(lat, lon, source, nom)
                print(f"[POST /save] Position enregistrée : lat={lat}, lon={lon}")

                self.send_response(200)
                add_cors_headers(self)
                self.end_headers()
                self.wfile.write(b"Position enregistree avec succes")

            except Exception as e:
                print(f"[ERREUR POST] {e}")
                self.send_response(500)
                add_cors_headers(self)
                self.end_headers()
                self.wfile.write(str(e).encode())
        else:
            self.send_response(404)
            add_cors_headers(self)
            self.end_headers()

    # Désactive les logs HTTP par défaut (trop verbeux)
    def log_message(self, format, *args):
        pass


# --- Lancement du serveur ---
server = HTTPServer(("localhost", 5000), SimpleHandler)
print("✅ Serveur lancé sur http://localhost:5000")
print("   En attente de requêtes... (Ctrl+C pour arrêter)")
server.serve_forever()
