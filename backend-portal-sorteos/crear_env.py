"""Crea el archivo .env a partir de .env.example, con una clave JWT propia de este equipo."""
import secrets
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
destino = RAIZ / ".env"

if destino.exists():
    print("El archivo .env ya existe. No se modificó.")
else:
    plantilla = (RAIZ / ".env.example").read_text(encoding="utf-8")
    destino.write_text(plantilla.replace("__SECRET_KEY__", secrets.token_hex(32)), encoding="utf-8")
    print("Archivo .env creado. Si MySQL tiene contraseña, edite DATABASE_PASSWORD.")
