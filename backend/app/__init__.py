"""ResumePilot Backend Package"""
import sys
import importlib.abc
import importlib.util
import os


class PurePythonCythonFinder(importlib.abc.MetaPathFinder):
    """
    Ensures SQLAlchemy loads its built-in pure-Python modules instead of
    Cython C-extension .pyd binaries, preventing AppLocker/WDAC DLL blocks on Windows.
    """
    def find_spec(self, fullname, path, target=None):
        if fullname.startswith("sqlalchemy.") and fullname.endswith("_cy"):
            py_name = fullname.split(".")[-1] + ".py"
            for p in path or []:
                candidate = os.path.join(p, py_name)
                if os.path.isfile(candidate):
                    return importlib.util.spec_from_file_location(fullname, candidate)
        return None


if not any(isinstance(finder, PurePythonCythonFinder) for finder in sys.meta_path):
    sys.meta_path.insert(0, PurePythonCythonFinder())
