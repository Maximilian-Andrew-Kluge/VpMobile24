"""Constants for the vpmobile24 integration."""
import json
import os

DOMAIN = "vpmobile24"

# Version aus manifest.json lesen – so gibt es nur eine einzige Stelle
def _read_version() -> str:
    try:
        manifest_path = os.path.join(os.path.dirname(__file__), "manifest.json")
        with open(manifest_path, encoding="utf-8") as f:
            return json.load(f).get("version", "unknown")
    except Exception:
        return "unknown"

VERSION = _read_version()

# Configuration keys
CONF_SCHOOL_ID = "school_id"
CONF_USERNAME = "username"
CONF_PASSWORD = "password"
CONF_CLASS_NAME = "class_name"
CONF_EXCLUDED_SUBJECTS = "excluded_subjects"
CONF_SELECTED_COURSES = "selected_courses"  # whitelist of Ku2 course groups
CONF_STATE_CODE = "state_code"              # German federal state code (e.g. DE-BY)
CONF_CUSTOM_HOLIDAYS = "custom_holidays"    # list of {name, start, end} dicts
CONF_TEACHER_SHORT = "teacher_short"        # teacher abbreviation for teacher mode (e.g. "MUS")
CONF_USER_MODE = "user_mode"                # "student" or "teacher"
CONF_DEMO_MODE = "demo_mode"                # True wenn Demo-Modus aktiv
CONF_ENABLE_CALENDAR = "enable_calendar"    # True = Kalender-Entität anlegen (default True)

# Default values
DEFAULT_UPDATE_INTERVAL = 15  # minutes
DEFAULT_NAME = "VpMobile24"
DEFAULT_BASE_URL = "https://www.stundenplan24.de"

# Configuration key for the download server
CONF_SERVER = "server"

# Available download servers (value = base URL)
DOWNLOAD_SERVERS: dict[str, str] = {
    "www":      "https://www.stundenplan24.de",
    "zusatz1":  "https://z1.stundenplan24.de/schulen",
    "zusatz2":  "https://z2.stundenplan24.de/schulen",
    "zusatz3":  "https://z3.stundenplan24.de/schulen",
    "zusatz4":  "https://z4.stundenplan24.de/schulen",
    "zusatz5":  "https://z5.stundenplan24.de/schulen",
    "zusatz6":  "https://z6.stundenplan24.de/schulen",
    "zusatz7":  "https://z7.stundenplan24.de/schulen",
    "zusatz8":  "https://z8.stundenplan24.de/schulen",
    "zusatz9":  "https://z9.stundenplan24.de/schulen",
    "zusatz10": "https://z10.stundenplan24.de/schulen",
}

# German federal states for holiday lookup (ferien-api.de state codes)
GERMAN_STATES = {
    "BW": "Baden-Württemberg",
    "BY": "Bayern",
    "BE": "Berlin",
    "BB": "Brandenburg",
    "HB": "Bremen",
    "HH": "Hamburg",
    "HE": "Hessen",
    "MV": "Mecklenburg-Vorpommern",
    "NI": "Niedersachsen",
    "NW": "Nordrhein-Westfalen",
    "RP": "Rheinland-Pfalz",
    "SL": "Saarland",
    "SN": "Sachsen",
    "ST": "Sachsen-Anhalt",
    "SH": "Schleswig-Holstein",
    "TH": "Thüringen",
}

# Polling intervals in minutes, in five-minute steps.
POLL_DEFAULTS = {
    "poll_today": 5,
    "poll_tomorrow": 10,
    "poll_week": 30,
    "poll_next_week": 120,
    "poll_following_week": 360,
    "poll_night": 120,
    "poll_holidays": 360,
}
