import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from fastapi.testclient import TestClient
from app.main import app

def run_feature_tests():
    with TestClient(app) as client:
        print("1. Testing Health & Diagnostics...")
        res = client.get("/api/v1/system/health")
        assert res.status_code == 200, f"Health check failed: {res.text}"
        print("   Health check OK")

        print("2. Testing Profile API...")
        res = client.get("/api/v1/profile")
        assert res.status_code == 200, f"Profile get failed: {res.text}"
        profile = res.json()
        print(f"   Profile retrieved for: {profile['full_name']}")

        res = client.put("/api/v1/profile", json={"target_role": "Full-Stack AI Engineer"})
        assert res.status_code == 200, f"Profile update failed: {res.text}"
        print("   Profile target role updated OK")

        print("3. Testing Achievements API...")
        res = client.post("/api/v1/achievements", data={
            "title": "Built Real-Time Resume Agent",
            "category": "project",
            "organization": "Independent Lab",
            "date_start": "2026-01",
            "date_end": "2026-05",
            "description": "Architected full-stack resume platform with FastAPI, React, Docker, achieving 99.9% uptime and 40% faster ATS parsing.",
        })
        assert res.status_code == 201, f"Achievement creation failed: {res.text}"
        achievement = res.json()
        ach_id = achievement["id"]
        print(f"   Achievement created: ID {ach_id} ({achievement['title']})")

        res = client.get("/api/v1/achievements")
        assert res.status_code == 200
        assert res.json()["total"] >= 1
        print("   Achievements listed OK")

        print("4. Testing Proposals Listing...")
        res = client.get("/api/v1/proposals")
        assert res.status_code == 200
        print("   Proposals retrieved OK")

    print("\n All new backend routers verified and operating correctly!")

if __name__ == "__main__":
    run_feature_tests()
