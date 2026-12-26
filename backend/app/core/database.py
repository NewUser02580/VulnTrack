
import os
from pymongo import MongoClient

MONGO_URI = os.getenv(
    "MONGODB_URL",
    "mongodb://127.0.0.1:27017"
)

client = MongoClient(
    MONGO_URI,
    serverSelectionTimeoutMS=5000
)

database = client["vulntrack"]


def check_database_connection():
    client.admin.command("ping")
    return True
