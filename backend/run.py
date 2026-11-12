import os
import sys
from pathlib import Path
import uvicorn

# Add backend directory to sys.path so 'app' module is directly resolvable
backend_dir = Path(__file__).resolve().parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.config import settings

if __name__ == "__main__":
    host = os.getenv("HOST", settings.HOST)
    port = int(os.getenv("PORT", settings.PORT))
    debug_mode = os.getenv("DEBUG", str(settings.DEBUG)).lower() in ("true", "1", "yes")

    uvicorn.run("app.main:app", host=host, port=port, reload=debug_mode)
