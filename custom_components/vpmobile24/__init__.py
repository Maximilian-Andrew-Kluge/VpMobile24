"""The vpmobile24 integration."""
from __future__ import annotations

import asyncio
import hashlib
import logging
import shutil
from datetime import timedelta
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.helpers import device_registry as dr
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.util import dt as dt_util

from .const import POLL_DEFAULTS, DOMAIN, CONF_EXCLUDED_SUBJECTS, CONF_CLASS_NAME, CONF_SELECTED_COURSES, CONF_SERVER, DEFAULT_BASE_URL, DOWNLOAD_SERVERS, CONF_DEMO_MODE, VERSION
from .api_new import Stundenplan24API, Stundenplan24AuthError, Stundenplan24NotFoundError
from .changes import snapshot, compare_day

_LOGGER = logging.getLogger(__name__)

def _looks_like_course_group(label: str) -> bool:
    """True if a label denotes a selectable parallel course group.

    Matches:
    - Per-teacher labels like "InfPA (Mn)"
    - Labels ending in a digit: "la1", "7INb1", "6cTC2"
    - Labels starting with one or more digits followed by letters: "6acdSPA",
      "6LRS", "67DaZ" (year-group prefixed courses)

    Plain subjects ("MA", "EN", "PH") match none of the above.
    """
    label = (label or "").strip()
    if len(label) < 2:
        return False
    # Per-teacher label "Course (Teacher)"
    if label.endswith(")") and "(" in label:
        return True
    # Ends with a digit and has letters: "la1", "7INb1", "6cTC2"
    if label[-1].isdigit() and any(c.isalpha() for c in label):
        return True
    # Starts with digit(s) followed by letters: "6acdSPA", "6LRS", "67DaZ"
    if label[0].isdigit() and any(c.isalpha() for c in label):
        return True
    return False


def _course_selection_excludes(lesson: dict, selected_courses) -> bool:
    """Return True if a lesson belongs to a course group the user did NOT pick.

    Teacher-aware: prefers the lesson's ``course_key`` ("Course (Teacher)"),
    and stays backward compatible with selections stored as the plain course
    name (Ku2). Only course groups are whitelisted — plain subjects are never
    dropped by this function.
    """
    if not selected_courses:
        return False
    selected = set(selected_courses)
    course_key = (lesson.get("course_key") or "").strip()
    course = (lesson.get("course") or "").strip()

    # If either identifier is explicitly selected, keep the lesson.
    if course_key and course_key in selected:
        return False
    if course and course in selected:
        return False

    # Otherwise: drop it only if it actually looks like a course group.
    if course_key and _looks_like_course_group(course_key):
        return True
    if course and _looks_like_course_group(course):
        return True
    return False


PLATFORMS: list[Platform] = [Platform.SENSOR, Platform.CALENDAR, Platform.BUTTON]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

# The canonical URL for the card resource (versioned for cache-busting)
CARD_URL_WWW = f"/local/vpmobile24/vpmobile24-card.js?v={VERSION}"

# All known URL patterns that belong to this card (old or alternative paths)
_CARD_URL_PATTERNS = [
    "vpmobile24-card.js",
    "/vpmobile24/card.js",
    "/local/vpmobile24/card.js",
    "/hacsfiles/vpmobile24/",
    "/local/community/vpmobile24/",
]


def _copy_card_to_www(hass: HomeAssistant) -> str | None:
    """Copy the card JS to www/vpmobile24/. Returns the destination path or None."""
    try:
        src = Path(__file__).parent / "vpmobile24-card.js"
        if not src.exists():
            _LOGGER.error("VpMobile24: card source not found: %s", src)
            return None
        dst_dir = Path(hass.config.path("www")) / "vpmobile24"
        dst_dir.mkdir(parents=True, exist_ok=True)
        dst = dst_dir / "vpmobile24-card.js"
        shutil.copy2(str(src), str(dst))
        _LOGGER.info("VpMobile24: card copied to %s", dst)
        return str(dst)
    except Exception as err:
        _LOGGER.error("VpMobile24: failed to copy card: %s", err)
        return None


async def _async_register_lovelace_resource(hass: HomeAssistant) -> None:
    """Ensure the card is registered as a Lovelace resource with the correct URL.

    - If a resource with the correct URL already exists: do nothing.
    - If a resource with an old/wrong URL exists: update it to the correct URL.
    - If no resource exists at all: create one.
    """
    try:
        lovelace = hass.data.get("lovelace")
        if not lovelace or not hasattr(lovelace, "resources"):
            _LOGGER.debug("VpMobile24: Lovelace resource store not available yet")
            return

        resources = lovelace.resources
        try:
            await resources.async_load()
        except Exception:
            pass

        existing = resources.async_items()

        # Find any existing resource that belongs to this card
        correct_id = None   # ID of a resource already at the correct URL
        wrong_id = None     # ID of a resource at a wrong/old URL

        for item in existing:
            url = item.get("url", "")
            if url == CARD_URL_WWW:
                correct_id = item.get("id")
                break  # already correct, nothing to do
            for pattern in _CARD_URL_PATTERNS:
                if pattern in url:
                    wrong_id = item.get("id")
                    _LOGGER.info(
                        "VpMobile24: found card resource with wrong URL '%s', will update to '%s'",
                        url, CARD_URL_WWW,
                    )
                    break

        if correct_id is not None:
            _LOGGER.debug("VpMobile24: card resource already correct (%s)", CARD_URL_WWW)
            return

        if wrong_id is not None:
            # Update existing wrong entry to correct URL
            await resources.async_update_item(
                wrong_id, {"res_type": "module", "url": CARD_URL_WWW}
            )
            _LOGGER.info("VpMobile24: card resource updated to %s", CARD_URL_WWW)
        else:
            # No entry found at all — create one
            await resources.async_create_item(
                {"res_type": "module", "url": CARD_URL_WWW}
            )
            _LOGGER.info("VpMobile24: card resource registered: %s", CARD_URL_WWW)

    except Exception as err:
        _LOGGER.warning(
            "VpMobile24: could not register Lovelace resource: %s. "
            "Please add manually: %s (JavaScript module)",
            err, CARD_URL_WWW,
        )

async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up vpmobile24 from a config entry."""
    hass.data.setdefault(DOMAIN, {})

    # ── Migration check: warn user to re-setup if coming from old version ──
    try:
        from homeassistant.helpers.issue_registry import async_create_issue, IssueSeverity
        from .repairs import VERSIONS_REQUIRING_RECONFIG

        stored_version = entry.data.get("_version", "")
        if stored_version in VERSIONS_REQUIRING_RECONFIG:
            async_create_issue(
                hass,
                DOMAIN,
                "reconfig_required",
                is_fixable=True,
                severity=IssueSeverity.WARNING,
                translation_key="reconfig_required",
                translation_placeholders={"version": stored_version},
            )
            _LOGGER.warning(
                "VpMobile24: Migration from v%s detected — user should re-add the integration.",
                stored_version,
            )
    except Exception as _repair_err:
        _LOGGER.debug("VpMobile24: repairs module not available: %s", _repair_err)

    server_key = entry.options.get(CONF_SERVER) or entry.data.get(CONF_SERVER, "www")
    base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
    api = Stundenplan24API(
        school_id=entry.data["school_id"],
        username=entry.data["username"],
        password=entry.data["password"],
        base_url=base_url,
    )

    account = (api.school_id, api.username, api.password, server_key, entry.data.get("teacher_short"))
    coordinator = VpMobile24DataUpdateCoordinator(
        hass,
        api,
        entry.options.get(CONF_CLASS_NAME) or entry.data.get("class_name"),
        entry.options.get(CONF_EXCLUDED_SUBJECTS, entry.data.get(CONF_EXCLUDED_SUBJECTS, [])),
        entry.options.get(CONF_SELECTED_COURSES, entry.data.get(CONF_SELECTED_COURSES, [])),
        entry_id=entry.entry_id,
        teacher_short=entry.data.get("teacher_short"),
        is_demo=entry.data.get(CONF_DEMO_MODE, False),
    )
    try:
        if not coordinator.is_demo:
            coordinator.store = _schedule_store(hass, entry)
            await coordinator.restore_schedule()
        await coordinator.async_config_entry_first_refresh()
    except Exception:
        await api.async_close()
        raise

    hass.data[DOMAIN][entry.entry_id] = coordinator

    # Register device — always use the effective class (options override data)
    device_registry = dr.async_get(hass)
    school_id = entry.data["school_id"]
    teacher_short = entry.data.get("teacher_short")
    effective_class = entry.options.get(CONF_CLASS_NAME) or entry.data.get("class_name", "")
    if teacher_short:
        device_id = f"{school_id}_lehrer_{teacher_short}"
        device_name = f"VpMobile24 – {teacher_short} ({school_id})"
    else:
        device_id = f"{school_id}_{effective_class}" if effective_class else school_id
        device_name = (
            f"VpMobile24 \u2013 {effective_class} ({school_id})"
            if effective_class
            else f"VpMobile24 ({school_id})"
    )

    # Remove any stale devices for this config entry that have a different identifier
    # (happens when class was changed via options flow)
    for dev in list(device_registry.devices.values()):
        if entry.entry_id in dev.config_entries:
            if (DOMAIN, device_id) not in dev.identifiers:
                _LOGGER.info(
                    "VpMobile24: removing stale device %s (old class)", dev.name
                )
                device_registry.async_remove_device(dev.id)

    device_registry.async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(DOMAIN, device_id)},
        name=device_name,
        manufacturer="VpMobile24",
        model="Stundenplan Integration",
        sw_version=VERSION,
    )

    # Options update listener — apply new class/subjects immediately without HA restart
    async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
        new_class = entry.options.get(CONF_CLASS_NAME) or entry.data.get("class_name")
        new_excluded = entry.options.get(CONF_EXCLUDED_SUBJECTS, entry.data.get(CONF_EXCLUDED_SUBJECTS, []))
        new_selected = entry.options.get(CONF_SELECTED_COURSES, entry.data.get(CONF_SELECTED_COURSES, []))
        coord = hass.data[DOMAIN][entry.entry_id]
        current_server = entry.options.get(CONF_SERVER) or entry.data.get(CONF_SERVER, "www")
        if account != (entry.data["school_id"], entry.data["username"], entry.data["password"],
                       current_server, entry.data.get("teacher_short")):
            await hass.config_entries.async_reload(entry.entry_id)
            return
        class_changed = coord.class_name != new_class
        if class_changed:
            old_class = coord.class_name  # save before overwriting
            coord.class_name = new_class
            coord._week_data_cache = {}
            coord._current_week_monday = None
            coord._week_data = None
            _LOGGER.info("VpMobile24: class changed to %s, cache cleared", new_class)

            # Update entry title
            school_id = entry.data["school_id"]
            new_title = f"VpMobile24 \u2013 {new_class} ({school_id})" if new_class else f"VpMobile24 ({school_id})"
            hass.config_entries.async_update_entry(entry, title=new_title)

            # Update device name
            device_registry = dr.async_get(hass)
            device_id = f"{school_id}_{new_class}" if new_class else school_id
            device = device_registry.async_get_device(identifiers={(DOMAIN, device_id)})
            if not device:
                # Old device with old class name — find and update it
                old_device_id = f"{school_id}_{old_class}" if old_class else school_id
                device = device_registry.async_get_device(identifiers={(DOMAIN, old_device_id)})
            if device:
                device_registry.async_update_device(
                    device.id,
                    name=new_title,
                    new_identifiers={(DOMAIN, device_id)},
                )

        coord._change_baseline = {}  # Configuration edits are not timetable changes.
        coord.excluded_subjects = new_excluded
        coord.selected_courses  = new_selected
        # If state_code changed, refresh holiday data immediately
        await coord._async_update_holidays()
        # Force a full reload — the class may have changed, so the cached days
        # (holding the old class' data) must be dropped.
        if hasattr(coord, "async_force_refresh"):
            await coord.async_force_refresh()
        else:
            await coord.async_request_refresh()

    entry.async_on_unload(entry.add_update_listener(_async_options_updated))

    # Copy card to www on every setup (ensures file is always up to date)
    await hass.async_add_executor_job(_copy_card_to_www, hass)
    # Register / fix the Lovelace resource URL
    await _async_register_lovelace_resource(hass)

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    return True


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Set up the vpmobile24 component."""
    await hass.async_add_executor_job(_copy_card_to_www, hass)
    # Register / fix the Lovelace resource URL (fires after HA is ready)
    async def _register_after_start(_event=None) -> None:
        await _async_register_lovelace_resource(hass)
    hass.bus.async_listen_once("homeassistant_started", _register_after_start)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    if unload_ok := await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        coordinator = hass.data[DOMAIN].pop(entry.entry_id)
        await coordinator.api.async_close()

    return unload_ok


def _schedule_store(hass, entry):
    return Store(hass, 1, f"{DOMAIN}.{entry.entry_id}.schedule", private=True)


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Remove local school data when the integration entry is deleted."""
    await _schedule_store(hass, entry).async_remove()


class VpMobile24DataUpdateCoordinator(DataUpdateCoordinator):
    """Class to manage fetching data from the API."""

    def __init__(self, hass: HomeAssistant, api: Stundenplan24API, class_name: str | None = None, excluded_subjects: list[str] | None = None, selected_courses: list[str] | None = None, entry_id: str | None = None, teacher_short: str | None = None, is_demo: bool = False) -> None:
        """Initialize."""
        self.api = api
        self.class_name = class_name
        self.teacher_short = teacher_short  # teacher abbreviation for teacher mode
        self.is_demo = is_demo
        self.excluded_subjects = excluded_subjects or []
        self.selected_courses = selected_courses or []  # whitelist of Ku2 groups
        self._entry_id = entry_id  # store entry_id for holiday lookups
        self._week_data = None
        self._week_data_cache = {}
        self._current_week_monday = None
        self._holiday_data: list = []
        self._holiday_cache_key = None
        self._holiday_next_fetch = None
        self.last_successful_update = None
        self.failed_dates: list[str] = []
        self._change_baseline = {}
        self.store = None
        self._last_save = None
        self._checked = {}
        self.stale_minutes = 30
        self.last_error = None
        self._force_refresh = False  # set by reload button to bypass the day cache
        super().__init__(
            hass,
            _LOGGER,
            name=DOMAIN,
            update_interval=timedelta(minutes=5),
        )

    def _publish_changes(self, today):
        """Compare successfully fetched days; first sight and restarts stay silent."""
        entry = self.hass.config_entries.async_get_entry(self._entry_id)
        enabled = bool(entry and entry.options.get("enable_change_events", False))
        if not enabled or self.is_demo:
            self._change_baseline = {}
            return
        self._change_baseline = {d: v for d, v in self._change_baseline.items() if d >= today}
        # A withdrawn/unpublished day is not evidence of cancelled lessons.
        for day in set(self._change_baseline) - set(self._week_data_cache):
            if day not in self.failed_dates:
                self._change_baseline.pop(day, None)
        for day, data in sorted(self._week_data_cache.items()):
            if day < today or day in self.failed_dates:
                continue
            lessons = [item for item in data.get("lessons", []) + data.get("changes", [])
                       if not _course_selection_excludes(item, self.selected_courses)
                       and item.get("subject") not in self.excluded_subjects
                       and item.get("course") not in self.excluded_subjects]
            current = snapshot(lessons)
            previous = self._change_baseline.get(day)
            self._change_baseline[day] = current
            if previous is None:
                continue
            for change in compare_day(previous, current, day):
                self.hass.bus.async_fire("vpmobile24_schedule_changed", {
                    "entry_id": self._entry_id, **change,
                })

    async def async_force_refresh(self) -> None:
        """Bypass all intervals but keep the last plan until a replacement arrives."""
        self._force_refresh = True
        await self.async_request_refresh()

    def _resolve_original_subject(self, base_schedule, weekday_index, period, course):
        """Return the original subject for a cancelled slot, or '' if ambiguous."""
        if course:
            return base_schedule.get((weekday_index, period, course), "")
        candidates = [
            subj for (wd, per, _crs), subj in base_schedule.items()
            if wd == weekday_index and per == period
        ]
        unique = list(dict.fromkeys(candidates))
        return unique[0] if len(unique) == 1 else ""

    def _is_parallel_course_cancellation(self, base_schedule, weekday_index, period, cancel_course):
        """Return True if the cancellation is for a parallel course the student doesn't attend.

        If the cancelled entry has a specific course (Ku2) AND
        that course does NOT appear in base_schedule for any weekday/period
        (meaning the student is not enrolled in it) → it's not relevant.
        But if there's no course info, we keep it (safe default).
        """
        if not cancel_course:
            return False
        # Check if this course appears anywhere in the student's base_schedule
        student_has_course = any(
            crs == cancel_course
            for (wd, per, crs) in base_schedule.keys()
        )
        # If the student never has this course → it's a parallel group they don't attend
        if not student_has_course:
            return True
        # The student does have this course somewhere → keep the cancellation
        return False

    def _profile(self):
        identity = (self.api.school_id, self.api.username, self.api.base_url,
                    self.class_name, self.teacher_short)
        return hashlib.sha256(repr(identity).encode()).hexdigest()

    async def restore_schedule(self):
        """Only restore recent plans for the same school, account and class."""
        from datetime import date, datetime

        try:
            saved = await self.store.async_load()
            if not saved or saved["profile"] != self._profile():
                return
            last = datetime.fromisoformat(saved["last"])
            if not timedelta(0) <= dt_util.utcnow() - last <= timedelta(days=7):
                return
            days = saved["days"]
            for key, day in days.items():
                date.fromisoformat(key)
                for field in ("lessons", "changes", "additional_info"):
                    if not isinstance(day[field], list) or not all(isinstance(x, dict) for x in day[field]):
                        return
            self._week_data_cache = days
            self.last_successful_update = last
        except Exception:
            _LOGGER.warning("Ignoring unreadable VpMobile24 schedule cache")

    def _interval(self, target, today, monday, now, options):
        def minutes(key):
            return options.get(key, POLL_DEFAULTS[key])

        if any(h["startDate"][:10] <= today.isoformat() <= h["endDate"][:10]
               for h in self._holiday_data):
            return minutes("poll_holidays")
        if now.hour < 6 or now.hour >= 22:
            return minutes("poll_night")
        if target <= today:
            return minutes("poll_today")
        if target == today + timedelta(days=1):
            return minutes("poll_tomorrow")
        week = (target - monday).days // 7
        return minutes(("poll_week", "poll_next_week", "poll_following_week")[week])

    async def _refresh_days(self, today, monday):
        """Check today's plan first, then fetch up to three other dates at once."""
        now = dt_util.now()
        utc = dt_util.utcnow()
        entry = self.hass.config_entries.async_get_entry(self._entry_id)
        options = entry.options if entry else {}
        targets = [today] + [monday + timedelta(days=i) for i in range(19)
                             if i % 7 < 5 and monday + timedelta(days=i) != today]
        active = {day.isoformat() for day in targets}
        self._week_data_cache = {k: v for k, v in self._week_data_cache.items() if k in active}
        self._checked = {k: v for k, v in self._checked.items() if k in active}
        force, self._force_refresh = self._force_refresh, False
        due = []
        self.stale_minutes = max(30, self._interval(today, today, monday, now, options) + 10)
        for day in targets:
            checked = self._checked.get(day.isoformat())
            if force or checked is None or (
                day >= today and utc - checked >= timedelta(
                    minutes=self._interval(day, today, monday, now, options)
                )
            ):
                due.append(day)
        if not due:
            return

        self.last_error = None
        profile_class = self.class_name
        successes = 0
        changed = False
        while due:
            size = 1 if due[0] == today else 3
            batch, due = due[:size], due[size:]
            results = await asyncio.gather(
                *(self.api.async_get_schedule(day, self.class_name, self.teacher_short)
                  for day in batch), return_exceptions=True
            )
            if self.class_name != profile_class:
                raise UpdateFailed("Class changed during refresh")
            for day, result in zip(batch, results):
                key = day.isoformat()
                if isinstance(result, asyncio.CancelledError):
                    raise result
                if isinstance(result, Stundenplan24AuthError):
                    self.last_error = "authentication"
                    raise result
                if isinstance(result, Stundenplan24NotFoundError):
                    changed |= self._week_data_cache.pop(key, None) is not None
                elif isinstance(result, Exception):
                    if isinstance(result, TimeoutError):
                        self.last_error = "timeout"
                    elif isinstance(result, OSError):
                        self.last_error = "connection"
                    else:
                        self.last_error = "request_failed"
                    self.failed_dates.append(key)
                    self._checked.pop(key, None)
                    continue
                else:
                    data = {field: result.get(field, []) for field in
                            ("lessons", "changes", "additional_info")}
                    data["timestamp"] = result.get("timestamp", "")
                    changed |= self._week_data_cache.get(key) != data
                    self._week_data_cache[key] = data
                successes += 1
                self._checked[key] = utc
            if not successes and self.last_error in ("timeout", "connection"):
                self.failed_dates.extend(d.isoformat() for d in due)
                for key in self.failed_dates:
                    self._checked.pop(key, None)
                break

        if not successes and not self._week_data_cache:
            raise UpdateFailed("Schedule unavailable and no cached plan")
        if not self.failed_dates:
            self.last_successful_update = utc
        checkpoint = not self._last_save or utc - self._last_save >= timedelta(hours=6)
        if self.store and self.last_successful_update and (changed or (successes and checkpoint)):
            payload = {"profile": self._profile(), "days": dict(self._week_data_cache),
                       "last": self.last_successful_update.isoformat()}
            try:
                await self.store.async_save(payload)
                self._last_save = utc
            except Exception:
                _LOGGER.warning("Could not save VpMobile24 offline schedule")
                self._last_save = None

    async def _async_update_data(self):
        """Update data via library."""
        try:
            _LOGGER.debug("Starting data update...")

            self.failed_dates = []

            # ── Demo mode: return static test data ───────────────────────────
            if getattr(self, "is_demo", False):
                from .demo import get_demo_data_student, get_demo_data_teacher
                if getattr(self, "teacher_short", None):
                    data = get_demo_data_teacher(self.teacher_short or "DEM")
                else:
                    data = get_demo_data_student(self.class_name or "10b")
                # Also populate week cache for week table sensor
                from datetime import date as _date
                monday = _date.today() - __import__('datetime').timedelta(days=_date.today().weekday())
                all_w = data.get("week_lessons", []) + data.get("week_changes", [])
                self._week_data_cache = {}
                for lesson in all_w:
                    d = lesson.get("date", "")
                    if d not in self._week_data_cache:
                        self._week_data_cache[d] = {"lessons": [], "changes": [], "additional_info": [], "timestamp": data.get("timestamp", "")}
                    if lesson.get("is_change"):
                        self._week_data_cache[d]["changes"].append(lesson)
                    else:
                        self._week_data_cache[d]["lessons"].append(lesson)
                # Per-day additional info (Tagesinfos) for the daily info row
                for d, info in (data.get("week_additional_info", {}) or {}).items():
                    if d not in self._week_data_cache:
                        self._week_data_cache[d] = {"lessons": [], "changes": [], "additional_info": [], "timestamp": data.get("timestamp", "")}
                    self._week_data_cache[d]["additional_info"].append(info)
                self.last_successful_update = dt_util.utcnow()
                return data

            from datetime import date
            today = dt_util.now().date()
            today_str = today.isoformat()

            days_since_monday = today.weekday()
            monday_this_week = today - timedelta(days=days_since_monday)
            monday_str = monday_this_week.isoformat()

            self._current_week_monday = monday_str
            week_dates = []
            for i in range(5):
                week_dates.append((monday_this_week + timedelta(days=i)).isoformat())

            if self._week_data is None:
                self._week_data = {
                    "lessons": [],
                    "changes": [],
                    "additional_info": [],
                    "timestamp": "",
                    "days_loaded": 0
                }

            await self._refresh_days(today, monday_this_week)
            await self._async_update_holidays()

            # ----------------------------------------------------------------
            # Build base_schedule: normal timetable without substitutions.
            # Key: (weekday_index, period, course) -> subject
            # Using course distinguishes AGs that share the same period,
            # e.g. "Toepfern" vs "Lernwerkstatt" both in period 7.
            # ----------------------------------------------------------------
            base_schedule = {}

            for date_str in week_dates:
                if date_str in self._week_data_cache:
                    cached_day = self._week_data_cache[date_str]
                    try:
                        date_obj = date.fromisoformat(date_str)
                        weekday_index = date_obj.weekday()

                        for lesson in cached_day.get("lessons", []):
                            period = lesson.get("period", "")
                            subject = lesson.get("subject", "")
                            course = lesson.get("course", "")
                            is_change = lesson.get("is_change", False)

                            if period and subject and not is_change and subject not in ["\u2014", "", " "]:
                                key = (weekday_index, period, course)
                                if key not in base_schedule:
                                    base_schedule[key] = subject
                    except ValueError:
                        continue

            _LOGGER.debug(f"Base schedule created with {len(base_schedule)} entries")

            # ----------------------------------------------------------------
            # Build student_courses: use selected_courses whitelist if set,
            # otherwise fall back to deriving from cache.
            # ----------------------------------------------------------------
            if self.selected_courses:
                # User explicitly chose which course groups they attend
                student_courses: set[str] = set(self.selected_courses)
            else:
                student_courses = set()
                for date_str in week_dates:
                    if date_str in self._week_data_cache:
                        for lesson in self._week_data_cache[date_str].get("lessons", []):
                            subj   = lesson.get("subject", "")
                            course = lesson.get("course", "")
                            course_key = lesson.get("course_key", "")
                            is_chg = lesson.get("is_change", False)
                            if is_chg:
                                continue
                            if not subj or subj.strip() in ["\u2014", "---", "", "-", " "]:
                                continue
                            if course:
                                student_courses.add(course)
                            if course_key:
                                student_courses.add(course_key)
                            student_courses.add(subj)

            _LOGGER.debug(f"Student courses: {sorted(student_courses)}")

            # ----------------------------------------------------------------
            # Assemble filtered week data
            # ----------------------------------------------------------------
            all_lessons = []
            all_changes = []
            all_additional_info = []
            latest_timestamp = ""

            for date_str in week_dates:
                if date_str in self._week_data_cache:
                    cached_day = self._week_data_cache[date_str]
                    try:
                        date_obj = date.fromisoformat(date_str)
                        day_name = date_obj.strftime("%A")
                        weekday_index = date_obj.weekday()

                        for lesson in cached_day.get("lessons", []):
                            subject = lesson.get("subject", "")
                            period  = lesson.get("period", "")
                            lesson_course = lesson.get("course", "")

                            # Whitelist filter (teacher-aware): skip lessons of a
                            # course group the user did not select. Matches on
                            # "Course (Teacher)" and stays backward compatible.
                            if _course_selection_excludes(lesson, self.selected_courses):
                                continue

                            if not subject or subject.strip() in ["\u2014", "", " "]:
                                # Cancelled lesson
                                if lesson_course and lesson_course in self.excluded_subjects:
                                    continue
                                # Only filter by student_courses if this looks like a course group
                                if lesson_course and lesson_course not in student_courses and _looks_like_course_group(lesson_course):
                                    continue
                                original_subject = self._resolve_original_subject(
                                    base_schedule, weekday_index, period, lesson_course
                                )
                                if original_subject and original_subject in self.excluded_subjects:
                                    continue
                            elif subject in self.excluded_subjects:
                                continue
                            # Skip normal lessons for courses the student doesn't attend
                            elif lesson_course and lesson_course not in student_courses and lesson_course in self.excluded_subjects:
                                continue

                            lesson_copy = lesson.copy()
                            lesson_copy["date"] = date_str
                            lesson_copy["day_name"] = day_name
                            all_lessons.append(lesson_copy)

                        for change in cached_day.get("changes", []):
                            subject = change.get("subject", "")
                            period  = change.get("period", "")
                            change_course = change.get("course", "")

                            # Whitelist filter (teacher-aware): skip changes for a
                            # course group the user did not select.
                            if _course_selection_excludes(change, self.selected_courses):
                                continue

                            if not subject or subject.strip() in ["\u2014", "", " "]:
                                if change_course and change_course in self.excluded_subjects:
                                    continue
                                # Only filter by student_courses if this looks like a course group
                                if change_course and change_course not in student_courses and _looks_like_course_group(change_course):
                                    continue
                                # No course field: try to resolve via base_schedule
                                original_subject = self._resolve_original_subject(
                                    base_schedule, weekday_index, period, change_course
                                )
                                if original_subject and original_subject in self.excluded_subjects:
                                    continue
                            elif subject in self.excluded_subjects:
                                continue

                            change_copy = change.copy()
                            change_copy["date"] = date_str
                            change_copy["day_name"] = day_name
                            all_changes.append(change_copy)

                        for info in cached_day.get("additional_info", []):
                            info_text = info.get("text", "") if isinstance(info, dict) else str(info)
                            if info_text and info_text not in [
                                i.get("text", "") if isinstance(i, dict) else str(i)
                                for i in all_additional_info
                            ]:
                                all_additional_info.append(info)

                        if date_str == today_str or not latest_timestamp:
                            latest_timestamp = cached_day.get("timestamp", "")

                    except ValueError:
                        continue

            self._week_data = {
                "lessons": all_lessons,
                "changes": all_changes,
                "additional_info": all_additional_info,
                "timestamp": latest_timestamp,
                "days_loaded": len([d for d in week_dates if d in self._week_data_cache])
            }

            _LOGGER.debug(f"Week data assembled: {len(all_lessons)} lessons from {self._week_data['days_loaded']} days (after filtering excluded subjects), {len(all_additional_info)} additional_info")

            today_lessons = [l for l in all_lessons if l.get("date") == today_str]
            today_changes = [c for c in all_changes if c.get("date") == today_str]

            _LOGGER.debug(f"Today's data extracted: {len(today_lessons)} lessons, {len(today_changes)} changes")

            self._publish_changes(today_str)

            if not all_lessons and not all_changes:
                _LOGGER.info("No schedule data available (possibly school holidays)")
                return {
                    "lessons": [],
                    "changes": [],
                    "additional_info": [],
                    "date": today_str,
                    "timestamp": "",
                    "week_lessons": [],
                    "week_changes": []
                }

            today_data = {
                "lessons": today_lessons,
                "changes": today_changes,
                "additional_info": all_additional_info,
                "date": today_str,
                "timestamp": latest_timestamp,
                "week_lessons": all_lessons,
                "week_changes": all_changes,
            }

            _LOGGER.debug("Data update completed successfully")

            # ── Fetch school holidays from ferien-api.de ────────────────────
            return today_data

        except Stundenplan24AuthError as auth_err:
            _LOGGER.error("VpMobile24: Authentication failed — credentials may have changed: %s", auth_err)
            raise ConfigEntryAuthFailed(
                "Authentication failed. Please update your password."
            ) from auth_err
        except UpdateFailed:
            raise
        except Exception as e:
            _LOGGER.error(f"Error updating data: {e}")
            raise UpdateFailed(f"Error updating VpMobile24 data: {e}") from e

    async def _async_update_holidays(self) -> None:
        """Fetch school holidays from ferien-api.de for the configured state."""
        try:
            state_code = ""
            if self._entry_id:
                entry = self.hass.config_entries.async_get_entry(self._entry_id)
                if entry:
                    state_code = (
                        entry.options.get("state_code")
                        or entry.data.get("state_code", "")
                    )

            _LOGGER.debug("VpMobile24 holidays: entry_id=%s state_code=%s", self._entry_id, state_code)

            if not state_code:
                self._holiday_data = []
                self._holiday_cache_key = None
                self._holiday_next_fetch = None
                _LOGGER.debug("VpMobile24: no state_code configured, skipping holiday fetch")
                return

            # Convert DE-SN → SN for ferien-api.de
            if state_code.startswith("DE-"):
                state_code = state_code[3:]

            _LOGGER.debug("VpMobile24: fetching holidays for state %s", state_code)

            from datetime import date
            today = dt_util.now().date()
            year = today.year

            cache_key = (state_code, year)
            now = dt_util.utcnow()
            if self._holiday_cache_key != cache_key:
                self._holiday_data = []
                self._holiday_cache_key = cache_key
                self._holiday_next_fetch = None
            if self._holiday_next_fetch and now < self._holiday_next_fetch:
                return
            # Back off on errors; successful complete fetches are valid for a day.
            self._holiday_next_fetch = now + timedelta(hours=1)
            all_holidays = []
            successful_years = 0
            rate_limited = False
            import aiohttp
            async with aiohttp.ClientSession() as session:
                for y in [year, year + 1]:
                    url = f"https://ferien-api.de/api/v1/holidays/{state_code}/{y}"
                    try:
                        async with session.get(url, timeout=aiohttp.ClientTimeout(total=10)) as resp:
                            if resp.status == 200:
                                data = await resp.json()
                                if isinstance(data, list):
                                    successful_years += 1
                                    for h in data:
                                        all_holidays.append({
                                            "startDate": h.get("start", ""),
                                            "endDate": h.get("end", ""),
                                            "name": [{"language": "DE", "text": h.get("name", "Ferien").title()}],
                                        })
                                    _LOGGER.debug("VpMobile24: loaded %d entries for %s/%s", len(data), state_code, y)
                            elif resp.status == 429:
                                # Rate limited by ferien-api.de — temporary, keep old data
                                rate_limited = True
                                _LOGGER.debug("VpMobile24: ferien-api.de rate-limited (429) for %s/%s, keeping cached data", state_code, y)
                            else:
                                _LOGGER.debug("VpMobile24: ferien-api.de returned %s for %s/%s", resp.status, state_code, y)
                    except Exception as err:
                        _LOGGER.debug("VpMobile24: could not fetch holidays for %s/%s: %s", state_code, y, err)

            if successful_years == 2:
                self._holiday_next_fetch = now + timedelta(days=1)
                self._holiday_data = all_holidays
            elif all_holidays:
                # Preserve the previously fetched year if only one request worked.
                merged = {(h["startDate"], h["endDate"]): h for h in self._holiday_data}
                merged.update({(h["startDate"], h["endDate"]): h for h in all_holidays})
                self._holiday_data = list(merged.values())
                _LOGGER.debug("VpMobile24: total %d holiday entries loaded for %s", len(self._holiday_data), state_code)
            elif rate_limited:
                # Don't wipe previously loaded holidays just because of a temporary 429
                _LOGGER.debug("VpMobile24: holiday fetch skipped for %s (rate-limited), keeping %d cached entries",
                              state_code, len(self._holiday_data))
            else:
                _LOGGER.debug("VpMobile24: no holiday data loaded for %s", state_code)
        except Exception as err:
            _LOGGER.debug("VpMobile24: could not fetch holidays: %s", err)

