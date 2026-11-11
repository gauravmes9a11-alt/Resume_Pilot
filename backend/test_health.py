import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import SessionLocal, init_db
from app.routers.health import get_health, get_system_overview

def test_endpoints():
    print("Initializing database...")
    init_db()

    db = SessionLocal()
    try:
        health = get_health(db=db)
        print("Health Endpoint output:", health.model_dump())
        assert health.status == "ok"
        assert health.database_connected is True
        assert health.storage_directories_ready is True

        overview = get_system_overview(db=db)
        print("System Overview output:", overview.model_dump())
        assert overview.counts["resumes"] == 0
        assert overview.counts["pending_changes"] == 0

        print("\nAll foundation endpoints verified and passed!")
    finally:
        db.close()

if __name__ == "__main__":
    test_endpoints()
