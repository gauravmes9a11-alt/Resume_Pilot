import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from fastapi.testclient import TestClient
from app.main import app

def run_tests():
    print("Initializing test client...")
    with TestClient(app) as client:
        print("Testing root endpoint...")
        response = client.get("/")
        assert response.status_code == 200, f"Root failed: {response.status_code}"
        print(f" Root endpoint OK: {response.json()['status']}")

        print("Testing health endpoint...")
        response = client.get("/api/v1/system/health")
        assert response.status_code == 200, f"Health failed: {response.status_code}"
        print(f" Health endpoint OK: {response.json()['status']}")

        print("Testing active resume endpoint...")
        response = client.get("/api/v1/resumes/active")
        assert response.status_code == 200, f"Active resume failed: {response.status_code}"
        print(f" Active resume OK: has_active={response.json().get('has_active')}")

    print("All backend checks succeeded!")

if __name__ == "__main__":
    run_tests()
