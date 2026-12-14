"""Config flow for vpmobile24 integration."""
from __future__ import annotations

import asyncio
import logging
from typing import Any
from datetime import date, timedelta

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.const import CONF_PASSWORD, CONF_USERNAME
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers import selector

from .api_new import Stundenplan24API, Stundenplan24AuthError, Stundenplan24NotFoundError
from .const import (
    POLL_DEFAULTS,
    CONF_SCHOOL_ID,
    CONF_CLASS_NAME,
    CONF_EXCLUDED_SUBJECTS,
    CONF_SELECTED_COURSES,
    CONF_STATE_CODE,
    CONF_CUSTOM_HOLIDAYS,
    CONF_SERVER,
    CONF_TEACHER_SHORT,
    CONF_USER_MODE,
    CONF_DEMO_MODE,
    CONF_ENABLE_CALENDAR,
    DEFAULT_BASE_URL,
    DOWNLOAD_SERVERS,
    DOMAIN,
    GERMAN_STATES,
)

_LOGGER = logging.getLogger(__name__)


async def _connection_error(api: Stundenplan24API) -> str | None:
    """Map the connection test to a form error in setup, reauth and options."""
    try:
        return None if await api.async_test_connection() else "cannot_connect"
    except Stundenplan24AuthError:
        return "invalid_auth"


def _is_course_group(s: str) -> bool:
    """Return True if this looks like a parallel course group.

    Two signals mark a course group the user should opt into:
    1. A per-teacher course label like "InfPA (Mn)" — a course name with a
       teacher abbreviation in parentheses.
    2. A label ending in a digit: "la1", "7INb1", "6cTC2".
    3. A label starting with digit(s) followed by letters: "6acdSPA", "6LRS",
       "67DaZ" — year-group prefixed courses.

    Plain subjects like "EN", "MA", "PH" match none of the above.
    """
    s = (s or "").strip()
    if len(s) < 2:
        return False
    # Per-teacher label "Course (Teacher)"
    if s.endswith(")") and "(" in s:
        return True
    # Ends with a digit and has letters: "la1", "7INb1"
    if s[-1].isdigit() and any(c.isalpha() for c in s):
        return True
    # Starts with digit(s) followed by letters: "6acdSPA", "6LRS", "67DaZ"
    if s[0].isdigit() and any(c.isalpha() for c in s):
        return True
    return False


async def _collect_selectable_labels(api, check_date: date, class_name: str) -> set[str]:
    """Collect selectable subject/course labels for one date.

    Returns a set containing:
      * plain subjects (e.g. "MA", "EN") — default ON, uncheck to exclude;
      * per-teacher course labels from the <Kurse> catalogue and from the plan
        (e.g. "InfPA (Mn)", "InfPA (Mrt)", "la1") — default OFF, opt-in.
    """
    found: set[str] = set()
    try:
        schedule_data = await api.async_get_schedule(
            target_date=check_date,
            class_name=class_name,
        )
    except Stundenplan24AuthError:
        raise
    except Exception as err:  # noqa: BLE001
        _LOGGER.debug("Could not fetch schedule for %s: %s", check_date, err)
        return found

    def _valid_subject(subject: str) -> bool:
        return bool(
            subject
            and not subject.startswith("KPL")
            and not subject.startswith("---")
            and not subject.startswith("Pause")
            and not subject.startswith("Mittagspause")
            and not subject.lower().startswith("frei")
            and 2 <= len(subject) <= 10
        )

    # 1) Course catalogue (<Kurse>): each course+teacher combination.
    for course in schedule_data.get("courses", []):
        label = (course.get("label") or "").strip()
        if label and 2 <= len(label) <= 24:
            found.add(label)

    # 2) Plan entries: plain subjects + per-teacher course keys.
    for entry in schedule_data.get("lessons", []) + schedule_data.get("changes", []):
        subject = (entry.get("subject") or "").strip()
        course_key = (entry.get("course_key") or "").strip()
        if _valid_subject(subject):
            found.add(subject)
        if (
            course_key
            and not course_key.startswith("KPL")
            and not course_key.startswith("---")
            and 2 <= len(course_key) <= 24
            and course_key != subject
        ):
            found.add(course_key)
    return found


class ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for vpmobile24."""

    VERSION = 1

    @staticmethod
    def async_get_options_flow(config_entry):
        """Return the options flow handler."""
        return OptionsFlowHandler(config_entry)

    def __init__(self):
        """Initialize config flow."""
        self._api = None
        self._config_data = {}
        self._available_subjects = []
        self._available_classes = []

    async def async_step_user(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Step 1 — choose user type."""
        if user_input is not None:
            user_type = user_input.get("user_type", "schueler")
            self._config_data["user_type"] = user_type
            if user_type == "demo":
                return await self.async_step_demo()
            return await self.async_step_credentials()

        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema({
                vol.Required("user_type", default="schueler"): vol.In({
                    "schueler": "Schüler",
                    "lehrer": "Lehrer",
                    "custom": "Benutzerdefiniert …",
                    "demo": "Demo Modus",
                }),
            }),
        )

    async def async_step_credentials(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Step 1b — school ID, password and server."""
        errors: dict[str, str] = {}
        user_type = self._config_data.get("user_type", "schueler")

        if user_input is not None:
            if user_type == "custom":
                self._config_data[CONF_SCHOOL_ID] = user_input[CONF_SCHOOL_ID]
                self._config_data[CONF_PASSWORD] = user_input[CONF_PASSWORD]
                self._config_data[CONF_SERVER] = user_input.get(CONF_SERVER, "www")
                return await self.async_step_custom_username()

            resolved_username = user_type  # "schueler" or "lehrer"
            try:
                server_key = user_input.get(CONF_SERVER, "www")
                base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
                self._api = Stundenplan24API(
                    school_id=user_input[CONF_SCHOOL_ID],
                    username=resolved_username,
                    password=user_input[CONF_PASSWORD],
                    base_url=base_url,
                )
                connection_error = await _connection_error(self._api)
                if connection_error:
                    errors["base"] = connection_error
                else:
                    self._config_data.update(user_input)
                    self._config_data[CONF_USERNAME] = resolved_username
                    self._config_data[CONF_SERVER] = next(
                        (k for k, v in DOWNLOAD_SERVERS.items() if v == self._api.base_url),
                        server_key,
                    )
                    if user_type == "lehrer":
                        self._config_data[CONF_USER_MODE] = "teacher"
                        return await self.async_step_teacher()
                    else:
                        self._config_data[CONF_USER_MODE] = "student"
                        try:
                            self._available_classes = await self._api.async_get_classes()
                        except Exception:
                            self._available_classes = []
                        return await self.async_step_class()
            except Exception:
                _LOGGER.exception("Unexpected exception")
                errors["base"] = "unknown"
            finally:
                if self._api and errors:
                    await self._api.async_close()

        return self.async_show_form(
            step_id="credentials",
            data_schema=vol.Schema({
                vol.Required(CONF_SCHOOL_ID): str,
                vol.Required(CONF_PASSWORD): str,
                vol.Optional(CONF_SERVER, default="www"): vol.In(list(DOWNLOAD_SERVERS.keys())),
            }),
            errors=errors,
        )

    async def async_step_custom_username(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Step 1b — custom username input."""
        errors: dict[str, str] = {}

        if user_input is not None:
            custom_username = user_input.get(CONF_USERNAME, "").strip()
            if not custom_username:
                errors[CONF_USERNAME] = "cannot_connect"
            else:
                try:
                    server_key = self._config_data.get(CONF_SERVER, "www")
                    base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
                    self._api = Stundenplan24API(
                        school_id=self._config_data["school_id"],
                        username=custom_username,
                        password=self._config_data[CONF_PASSWORD],
                        base_url=base_url,
                    )
                    connection_error = await _connection_error(self._api)
                    if connection_error:
                        errors["base"] = connection_error
                    else:
                        self._config_data[CONF_USERNAME] = custom_username
                        self._config_data[CONF_SERVER] = next(
                            (k for k, v in DOWNLOAD_SERVERS.items() if v == self._api.base_url),
                            server_key,
                        )
                        try:
                            self._available_classes = await self._api.async_get_classes()
                        except Exception:
                            self._available_classes = []
                        return await self.async_step_class()
                except Exception:
                    _LOGGER.exception("Unexpected exception")
                    errors["base"] = "unknown"
                finally:
                    if self._api and errors:
                        await self._api.async_close()

        return self.async_show_form(
            step_id="custom_username",
            data_schema=vol.Schema({
                vol.Required(CONF_USERNAME): str,
            }),
            errors=errors,
        )

    async def async_step_demo(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Demo mode — choose between student or teacher demo profile."""
        if user_input is not None:
            demo_type = user_input.get("demo_type", "schueler")
            if demo_type == "lehrer":
                self._config_data = {
                    CONF_SCHOOL_ID: "00000000",
                    CONF_USER_MODE: "teacher",
                    CONF_TEACHER_SHORT: "DEM",
                    CONF_DEMO_MODE: True,
                    "username": "demo",
                    "password": "demo",
                    CONF_SERVER: "www",
                }
                await self.async_set_unique_id("demo_lehrer_DEM")
                self._abort_if_unique_id_configured()
                return self.async_create_entry(
                    title="VpMobile24 – Demo Lehrer (DEM)",
                    data=self._config_data,
                )
            else:
                self._config_data = {
                    CONF_SCHOOL_ID: "00000000",
                    CONF_USER_MODE: "student",
                    CONF_CLASS_NAME: "10b",
                    CONF_DEMO_MODE: True,
                    "username": "demo",
                    "password": "demo",
                    CONF_SERVER: "www",
                }
                await self.async_set_unique_id("demo_schueler_10b")
                self._abort_if_unique_id_configured()
                return self.async_create_entry(
                    title="VpMobile24 – Demo Schüler (10b)",
                    data=self._config_data,
                )

        return self.async_show_form(
            step_id="demo",
            data_schema=vol.Schema({
                vol.Required("demo_type", default="schueler"): vol.In({
                    "schueler": "Demo Schüler",
                    "lehrer": "Demo Lehrer",
                }),
            }),
        )

    async def async_step_teacher(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Select a suggested teacher abbreviation or enter a missing one."""
        errors: dict[str, str] = {}

        if user_input is not None:
            teacher_short = user_input.get(CONF_TEACHER_SHORT, "").strip().upper()
            if not teacher_short:
                errors[CONF_TEACHER_SHORT] = "invalid_teacher"
            else:
                self._config_data[CONF_TEACHER_SHORT] = teacher_short
                school_id = self._config_data.get(CONF_SCHOOL_ID, "")
                await self.async_set_unique_id(f"{school_id}_lehrer_{teacher_short}")
                self._abort_if_unique_id_configured()
                self._preview_next = "holidays"
                return await self.async_step_preview()

        # Load teacher list if not yet loaded
        if not hasattr(self, "_available_teachers"):
            try:
                self._available_teachers = await self._api.async_get_teachers()
            except Exception:
                self._available_teachers = []

        if self._available_teachers:
            schema = vol.Schema({
                vol.Required(CONF_TEACHER_SHORT): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=self._available_teachers,
                        custom_value=True,
                        mode=selector.SelectSelectorMode.DROPDOWN,
                    )
                ),
            })
        else:
            # Fallback to text input if no teachers found
            schema = vol.Schema({
                vol.Required(CONF_TEACHER_SHORT): str,
            })

        return self.async_show_form(
            step_id="teacher",
            data_schema=schema,
            errors=errors,
        )

    async def async_step_class(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Step 2 — select class (dropdown if available, text input as fallback)."""
        errors: dict[str, str] = {}

        if user_input is not None:
            class_name = user_input.get(CONF_CLASS_NAME, "").strip()
            if not class_name:
                errors[CONF_CLASS_NAME] = "cannot_connect"
            else:
                self._config_data[CONF_CLASS_NAME] = class_name
                try:
                    all_subjects: set[str] = set()
                    today = date.today()
                    dates_to_check = [today + timedelta(days=i) for i in range(-7, 21)]

                    results = await asyncio.gather(*[
                        _collect_selectable_labels(self._api, d, class_name) for d in dates_to_check
                    ])
                    for s in results:
                        all_subjects.update(s)
                    self._available_subjects = sorted(list(all_subjects))
                    self._preview_next = "subjects"
                    return await self.async_step_preview()
                except Stundenplan24AuthError:
                    errors["base"] = "invalid_auth"
                except Exception:
                    errors["base"] = "cannot_connect"

        # Build schema: dropdown if classes available, text input otherwise
        if self._available_classes:
            class_schema = vol.Schema({
                vol.Required(CONF_CLASS_NAME): vol.In(self._available_classes),
            })
        else:
            class_schema = vol.Schema({
                vol.Required(CONF_CLASS_NAME): str,
            })

        return self.async_show_form(
            step_id="class",
            data_schema=class_schema,
            errors=errors,
        )

    async def async_step_preview(self, user_input=None):
        """Explain the actual probe result before completing setup."""
        if user_input is not None:
            if user_input.get("continue_setup", False):
                await self._api.async_close()
                return await getattr(self, f"async_step_{self._preview_next}")()
            if self._config_data.get(CONF_TEACHER_SHORT):
                return await self.async_step_teacher()
            return await self.async_step_class()
        found = successful = missing = failures = 0
        status = "empty"
        for offset in range(7):
            try:
                data = await self._api.async_get_schedule(
                    target_date=date.today() + timedelta(days=offset),
                    class_name=self._config_data.get(CONF_CLASS_NAME),
                    teacher_short=self._config_data.get(CONF_TEACHER_SHORT),
                )
                successful += 1
                found += len(data.get("lessons", [])) + len(data.get("changes", []))
            except Stundenplan24AuthError:
                status = "auth"
                break
            except Stundenplan24NotFoundError:
                missing += 1
            except Exception:
                failures += 1
        if status != "auth":
            status = "partial" if failures and (successful or missing) else "connection" if failures else "found" if found else "empty" if successful else "unpublished"
        return self.async_show_form(
            step_id="preview",
            data_schema=vol.Schema({vol.Optional("continue_setup", default=False): bool}),
            errors={},
            description_placeholders={"count": str(found), "status": {
                "found": ("Stundenplaneinträge gefunden.", "Timetable entries found."),
                "empty": ("Abruf erfolgreich, aber keine passenden Stunden. Klasse/Kürzel prüfen; Ferien oder freie Tage sind ebenfalls möglich.", "Fetch succeeded, but no matching lessons. Check class/abbreviation; holidays or days off are also possible."),
                "unpublished": ("Noch kein Tagesplan für diese 7 Tage veröffentlicht.", "No daily plan published for these 7 days yet."),
                "connection": ("Abruf fehlgeschlagen. Server oder Verbindung prüfen.", "Fetch failed. Check server or connection."),
                "partial": ("Nur ein Teil der Tage konnte geprüft werden.", "Only some days could be checked."),
                "auth": ("Anmeldung abgelehnt. Zugangsdaten prüfen und Einrichtung neu starten.", "Authentication rejected. Check credentials and restart setup."),
            }[status][0 if self.hass.config.language.startswith("de") else 1]},
        )

    async def async_step_subjects(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Handle subject selection."""

        if user_input is not None:
            # Normal subjects that were unchecked → excluded.
            # Course groups (e.g. "la1") that were checked → selected_courses.
            excluded_subjects = [
                s for s in self._available_subjects
                if not user_input.get(s, True) and not _is_course_group(s)
            ]
            selected_courses = [
                s for s in self._available_subjects
                if _is_course_group(s) and user_input.get(s, False)
            ]

            if excluded_subjects:
                self._config_data[CONF_EXCLUDED_SUBJECTS] = excluded_subjects
            if selected_courses:
                self._config_data[CONF_SELECTED_COURSES] = selected_courses

            # Go to holiday/state selection step
            await self.async_set_unique_id(
                f"{self._config_data.get(CONF_SCHOOL_ID, '')}_{self._config_data.get(CONF_CLASS_NAME, '')}"
            )
            self._abort_if_unique_id_configured()
            return await self.async_step_holidays()

        if not self._available_subjects:
            return self.async_show_form(
                step_id="subjects",
                data_schema=vol.Schema(
                    {
                        vol.Optional(
                            "continue",
                            default=True,
                        ): bool
                    }
                ),
            )

        schema_dict = {}
        for s in self._available_subjects:
            if _is_course_group(s):
                # Course groups default OFF — the user opts in to the ones they attend
                schema_dict[vol.Optional(s, default=False)] = bool
            else:
                # Normal subjects default ON — uncheck to exclude
                schema_dict[vol.Optional(s, default=True)] = bool

        return self.async_show_form(
            step_id="subjects",
            data_schema=vol.Schema(schema_dict),
        )

    async def async_step_holidays(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Step 4 — optional: select federal state for automatic holiday detection."""
        if user_input is not None:
            state_code = user_input.get(CONF_STATE_CODE, "")
            if state_code:
                self._config_data[CONF_STATE_CODE] = state_code

            class_name = self._config_data.get(CONF_CLASS_NAME, "")
            school_id = self._config_data.get(CONF_SCHOOL_ID, "")
            entry_title = f"VpMobile24 – {class_name} ({school_id})"

            await self.async_set_unique_id(f"{school_id}_{class_name}")
            self._abort_if_unique_id_configured()

            return self.async_create_entry(title=entry_title, data=self._config_data)

        state_options = {"": "— Kein Bundesland (deaktiviert) —"}
        state_options.update({k: v for k, v in GERMAN_STATES.items()})

        return self.async_show_form(
            step_id="holidays",
            data_schema=vol.Schema({
                vol.Optional(CONF_STATE_CODE, default=""): vol.In(state_options),
            }),
        )

    async def async_step_reauth(
        self,
        entry_data: dict[str, Any],
    ) -> FlowResult:
        """Handle re-authentication when credentials become invalid."""
        self._config_data = dict(entry_data)
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Confirm new credentials for re-authentication."""
        errors: dict[str, str] = {}

        if user_input is not None:
            new_password = user_input[CONF_PASSWORD]
            school_id = self._config_data[CONF_SCHOOL_ID]
            username = self._config_data[CONF_USERNAME]
            server_key = self._config_data.get(CONF_SERVER, "www")
            base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)

            api = Stundenplan24API(
                school_id=school_id,
                username=username,
                password=new_password,
                base_url=base_url,
            )
            try:
                connection_error = await _connection_error(api)
                if connection_error:
                    errors["base"] = connection_error
                else:
                    # Update the config entry with the new password
                    existing_entry = await self.async_set_unique_id(
                        self._config_data.get("_unique_id")
                        or self.context.get("unique_id")
                        or f"{school_id}_{self._config_data.get(CONF_CLASS_NAME, self._config_data.get(CONF_TEACHER_SHORT, ''))}"
                    )
                    new_data = dict(self._config_data)
                    new_data[CONF_PASSWORD] = new_password
                    # Also update server in case of fallback
                    new_data[CONF_SERVER] = next(
                        (k for k, v in DOWNLOAD_SERVERS.items() if v == api.base_url),
                        server_key,
                    )
                    self.hass.config_entries.async_update_entry(
                        self.hass.config_entries.async_get_entry(
                            self.context["entry_id"]
                        ),
                        data=new_data,
                    )
                    await self.hass.config_entries.async_reload(self.context["entry_id"])
                    return self.async_abort(reason="reauth_successful")
            except Exception:
                _LOGGER.exception("Unexpected exception during reauth")
                errors["base"] = "unknown"
            finally:
                await api.async_close()

        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=vol.Schema({
                vol.Required(CONF_PASSWORD): str,
            }),
            errors=errors,
            description_placeholders={
                "school_id": self._config_data.get(CONF_SCHOOL_ID, ""),
            },
        )


class OptionsFlowHandler(config_entries.OptionsFlow):
    """Options flow — change class and/or excluded subjects after initial setup."""

    def __init__(self, config_entry) -> None:
        """Initialize."""
        self._config_entry = config_entry
        self._available_subjects: list[str] = []
        self._new_class_name: str = ""
        self._change_subjects: bool = False
        self._available_classes: list[str] = []

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Step 1 — choose what to change."""
        if user_input is not None:
            change_class       = user_input.get("change_class", False)
            change_subjects    = user_input.get("change_subjects", False)
            change_holidays    = user_input.get("change_holidays", False)
            change_credentials = user_input.get("change_credentials", False)
            change_teacher     = user_input.get("change_teacher", False)
            enable_calendar    = user_input.get(CONF_ENABLE_CALENDAR, True)

            # Save enable_calendar immediately (it doesn't require further steps)
            new_options = dict(self._config_entry.options)
            for key, default in POLL_DEFAULTS.items():
                new_options[key] = user_input.get(key, new_options.get(key, default))
            new_options[CONF_ENABLE_CALENDAR] = enable_calendar
            new_options["enable_change_events"] = user_input.get("enable_change_events", False)
            self.hass.config_entries.async_update_entry(
                self._config_entry, options=new_options
            )

            if not any([change_class, change_subjects, change_holidays, change_credentials, change_teacher]):
                return self.async_create_entry(title="", data=new_options)

            if change_credentials:
                return await self.async_step_change_credentials()

            if change_teacher:
                return await self.async_step_change_teacher()

            if change_holidays and not change_class and not change_subjects:
                return await self.async_step_change_holidays()

            if change_class:
                self._change_subjects = change_subjects
                return await self.async_step_change_class()

            self._new_class_name = (
                self._config_entry.options.get(CONF_CLASS_NAME)
                or self._config_entry.data.get(CONF_CLASS_NAME, "")
            )
            return await self._load_subjects_and_show()

        current_class = (
            self._config_entry.options.get(CONF_CLASS_NAME)
            or self._config_entry.data.get(CONF_CLASS_NAME, "")
        )
        current_state = (
            self._config_entry.options.get(CONF_STATE_CODE)
            or self._config_entry.data.get(CONF_STATE_CODE, "")
        )
        current_teacher = self._config_entry.data.get(CONF_TEACHER_SHORT, "")
        state_label = GERMAN_STATES.get(current_state, "Nicht gesetzt") if current_state else "Nicht gesetzt"
        is_teacher_mode = bool(current_teacher)

        schema_dict: dict = {
            vol.Optional("enable_change_events", default=self._config_entry.options.get("enable_change_events", False)): bool,
            vol.Optional("change_holidays", default=False): bool,
            vol.Optional("change_credentials", default=False): bool,
            vol.Optional(
                CONF_ENABLE_CALENDAR,
                default=self._config_entry.options.get(CONF_ENABLE_CALENDAR, True),
            ): bool,
        }
        if is_teacher_mode:
            schema_dict[vol.Optional("change_teacher", default=False)] = bool
        else:
            schema_dict[vol.Optional("change_subjects", default=False)] = bool
            schema_dict[vol.Optional("change_class", default=False)] = bool

        for key, default in POLL_DEFAULTS.items():
            schema_dict[vol.Optional(key, default=self._config_entry.options.get(key, default))] = (
                selector.NumberSelector(selector.NumberSelectorConfig(
                    min=5, max=1440, step=5, mode=selector.NumberSelectorMode.BOX,
                    unit_of_measurement="min",
                ))
            )

        placeholders = {
            "current_class": current_teacher if is_teacher_mode else current_class,
            "current_state": state_label,
        }

        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(schema_dict),
            description_placeholders=placeholders,
        )

    async def async_step_change_credentials(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Change school ID, user type, password and/or server."""
        errors: dict[str, str] = {}

        if user_input is not None:
            user_type = user_input.get("user_type", "schueler")
            if user_type == "custom":
                # Save partial data and go to custom username step
                self._cred_data = {
                    CONF_SCHOOL_ID: user_input[CONF_SCHOOL_ID],
                    CONF_PASSWORD: user_input[CONF_PASSWORD],
                    CONF_SERVER: user_input.get(CONF_SERVER, "www"),
                }
                return await self.async_step_change_credentials_custom()

            resolved_username = user_type  # "schueler" or "lehrer"
            try:
                server_key = user_input.get(CONF_SERVER, "www")
                base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
                api = Stundenplan24API(
                    school_id=user_input[CONF_SCHOOL_ID],
                    username=resolved_username,
                    password=user_input[CONF_PASSWORD],
                    base_url=base_url,
                )
                connection_error = await _connection_error(api)
                corrected_key = next(
                    (k for k, v in DOWNLOAD_SERVERS.items() if v == api.base_url),
                    server_key,
                )
                await api.async_close()
                if connection_error:
                    errors["base"] = connection_error
                else:
                    new_data = dict(self._config_entry.data)
                    new_data[CONF_SCHOOL_ID] = user_input[CONF_SCHOOL_ID]
                    new_data[CONF_USERNAME]  = resolved_username
                    new_data[CONF_PASSWORD]  = user_input[CONF_PASSWORD]
                    new_data[CONF_SERVER]    = corrected_key
                    self.hass.config_entries.async_update_entry(
                        self._config_entry, data=new_data
                    )
                    return self.async_create_entry(title="", data=dict(self._config_entry.options))
            except Exception:
                errors["base"] = "unknown"

        current_school_id = self._config_entry.data.get(CONF_SCHOOL_ID, "")
        current_server    = (
            self._config_entry.options.get(CONF_SERVER)
            or self._config_entry.data.get(CONF_SERVER, "www")
        )

        return self.async_show_form(
            step_id="change_credentials",
            data_schema=vol.Schema({
                vol.Required(CONF_SCHOOL_ID, default=current_school_id): str,
                vol.Required("user_type", default="schueler"): vol.In({
                    "schueler": "Schüler",
                    "lehrer": "Lehrer",
                    "custom": "Benutzerdefiniert …",
                }),
                vol.Required(CONF_PASSWORD): str,
                vol.Optional(CONF_SERVER, default=current_server): vol.In(list(DOWNLOAD_SERVERS.keys())),
            }),
            errors=errors,
        )

    async def async_step_change_credentials_custom(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Enter custom username when changing credentials."""
        errors: dict[str, str] = {}

        if user_input is not None:
            custom_username = user_input.get(CONF_USERNAME, "").strip()
            if not custom_username:
                errors[CONF_USERNAME] = "cannot_connect"
            else:
                try:
                    cred = getattr(self, "_cred_data", {})
                    server_key = cred.get(CONF_SERVER, "www")
                    base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
                    api = Stundenplan24API(
                        school_id=cred[CONF_SCHOOL_ID],
                        username=custom_username,
                        password=cred[CONF_PASSWORD],
                        base_url=base_url,
                    )
                    connection_error = await _connection_error(api)
                    corrected_key = next(
                        (k for k, v in DOWNLOAD_SERVERS.items() if v == api.base_url),
                        server_key,
                    )
                    await api.async_close()
                    if connection_error:
                        errors["base"] = connection_error
                    else:
                        new_data = dict(self._config_entry.data)
                        new_data[CONF_SCHOOL_ID] = cred[CONF_SCHOOL_ID]
                        new_data[CONF_USERNAME]  = custom_username
                        new_data[CONF_PASSWORD]  = cred[CONF_PASSWORD]
                        new_data[CONF_SERVER]    = corrected_key
                        self.hass.config_entries.async_update_entry(
                            self._config_entry, data=new_data
                        )
                        return self.async_create_entry(title="", data=dict(self._config_entry.options))
                except Exception:
                    errors["base"] = "unknown"

        return self.async_show_form(
            step_id="change_credentials_custom",
            data_schema=vol.Schema({
                vol.Required(CONF_USERNAME): str,
            }),
            errors=errors,
        )

    async def async_step_change_teacher(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Change the teacher abbreviation."""
        errors: dict[str, str] = {}

        if user_input is not None:
            teacher_short = user_input.get(CONF_TEACHER_SHORT, "").strip().upper()
            if not teacher_short:
                errors[CONF_TEACHER_SHORT] = "invalid_teacher"
            else:
                new_data = dict(self._config_entry.data)
                new_data[CONF_TEACHER_SHORT] = teacher_short
                school_id = new_data.get(CONF_SCHOOL_ID, "")
                new_title = f"VpMobile24 \u2013 {teacher_short} ({school_id})"
                self.hass.config_entries.async_update_entry(
                    self._config_entry, data=new_data, title=new_title
                )
                return self.async_create_entry(title="", data=dict(self._config_entry.options))

        # Try to load teacher list for dropdown
        try:
            from .const import DEFAULT_BASE_URL, DOWNLOAD_SERVERS
            server_key = (
                self._config_entry.options.get(CONF_SERVER)
                or self._config_entry.data.get(CONF_SERVER, "www")
            )
            base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
            from .api_new import Stundenplan24API, Stundenplan24AuthError, Stundenplan24NotFoundError
            api = Stundenplan24API(
                school_id=self._config_entry.data[CONF_SCHOOL_ID],
                username=self._config_entry.data[CONF_USERNAME],
                password=self._config_entry.data[CONF_PASSWORD],
                base_url=base_url,
            )
            teachers = await api.async_get_teachers()
            await api.async_close()
        except Exception:
            teachers = []

        current_teacher = self._config_entry.data.get(CONF_TEACHER_SHORT, "")

        if teachers:
            schema = vol.Schema({
                vol.Required(CONF_TEACHER_SHORT, default=current_teacher): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=sorted(set(teachers) | ({current_teacher} if current_teacher else set())),
                        custom_value=True,
                        mode=selector.SelectSelectorMode.DROPDOWN,
                    )
                ),
            })
        else:
            schema = vol.Schema({
                vol.Required(CONF_TEACHER_SHORT, default=current_teacher): str,
            })

        return self.async_show_form(
            step_id="change_teacher",
            data_schema=schema,
            errors=errors,
        )

    async def async_step_change_holidays(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Change the federal state for holiday detection."""
        if user_input is not None:
            state_code = user_input.get(CONF_STATE_CODE, "")
            current_excluded = self._config_entry.options.get(
                CONF_EXCLUDED_SUBJECTS,
                self._config_entry.data.get(CONF_EXCLUDED_SUBJECTS, []),
            )
            current_selected = self._config_entry.options.get(
                CONF_SELECTED_COURSES,
                self._config_entry.data.get(CONF_SELECTED_COURSES, []),
            )
            current_class = (
                self._config_entry.options.get(CONF_CLASS_NAME)
                or self._config_entry.data.get(CONF_CLASS_NAME, "")
            )
            return self.async_create_entry(
                title="",
                data={
                    CONF_CLASS_NAME: current_class,
                    CONF_EXCLUDED_SUBJECTS: current_excluded,
                    CONF_SELECTED_COURSES: current_selected,
                    CONF_STATE_CODE: state_code,
                },
            )

        current_state = (
            self._config_entry.options.get(CONF_STATE_CODE)
            or self._config_entry.data.get(CONF_STATE_CODE, "")
        )
        state_options = {"": "— Kein Bundesland (deaktiviert) —"}
        state_options.update({k: v for k, v in GERMAN_STATES.items()})

        return self.async_show_form(
            step_id="change_holidays",
            data_schema=vol.Schema({
                vol.Optional(CONF_STATE_CODE, default=current_state): vol.In(state_options),
            }),
        )

    async def async_step_change_class(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Step 1b — enter or select a new class name."""
        if user_input is not None:
            self._new_class_name = user_input.get(CONF_CLASS_NAME, "").strip()
            if self._change_subjects:
                return await self._load_subjects_and_show()
            school_id = self._config_entry.data.get(CONF_SCHOOL_ID, "")
            new_title = (
                f"VpMobile24 \u2013 {self._new_class_name} ({school_id})"
                if self._new_class_name
                else f"VpMobile24 ({school_id})"
            )
            current_excluded = self._config_entry.options.get(
                CONF_EXCLUDED_SUBJECTS,
                self._config_entry.data.get(CONF_EXCLUDED_SUBJECTS, []),
            )
            return self.async_create_entry(
                title=new_title,
                data={
                    CONF_CLASS_NAME: self._new_class_name,
                    CONF_EXCLUDED_SUBJECTS: current_excluded,
                },
            )

        # Load available classes from XML if not already loaded
        if not self._available_classes:
            try:
                from .api_new import Stundenplan24API, Stundenplan24AuthError, Stundenplan24NotFoundError
                from .const import DEFAULT_BASE_URL, CONF_SERVER, DOWNLOAD_SERVERS
                server_key = (
                    self._config_entry.options.get(CONF_SERVER)
                    or self._config_entry.data.get(CONF_SERVER, "www")
                )
                base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
                api = Stundenplan24API(
                    school_id=self._config_entry.data[CONF_SCHOOL_ID],
                    username=self._config_entry.data[CONF_USERNAME],
                    password=self._config_entry.data[CONF_PASSWORD],
                    base_url=base_url,
                )
                self._available_classes = await api.async_get_classes()
                await api.async_close()
            except Exception:
                self._available_classes = []

        current_class = (
            self._config_entry.options.get(CONF_CLASS_NAME)
            or self._config_entry.data.get(CONF_CLASS_NAME, "")
        )

        if self._available_classes:
            schema = vol.Schema({
                vol.Required(CONF_CLASS_NAME, default=current_class): vol.In(self._available_classes)
            })
        else:
            schema = vol.Schema({
                vol.Required(CONF_CLASS_NAME, default=current_class): str
            })

        return self.async_show_form(
            step_id="change_class",
            data_schema=schema,
            errors={},
        )

    async def _load_subjects_and_show(self) -> FlowResult:
        """Fetch subjects for the selected class, then show subject step."""
        api = None
        try:
            server_key = (
                self._config_entry.options.get(CONF_SERVER)
                or self._config_entry.data.get(CONF_SERVER, "www")
            )
            base_url = DOWNLOAD_SERVERS.get(server_key, DEFAULT_BASE_URL)
            api = Stundenplan24API(
                school_id=self._config_entry.data[CONF_SCHOOL_ID],
                username=self._config_entry.data[CONF_USERNAME],
                password=self._config_entry.data[CONF_PASSWORD],
                base_url=base_url,
            )
            all_subjects: set[str] = set()
            today = date.today()
            dates_to_check = [today + timedelta(days=i) for i in range(-7, 21)]

            results = await asyncio.gather(*[
                _collect_selectable_labels(api, d, self._new_class_name) for d in dates_to_check
            ])
            for s in results:
                all_subjects.update(s)

            self._available_subjects = sorted(list(all_subjects))
            await api.async_close()
        except Exception as err:
            _LOGGER.error("Options flow: error fetching subjects: %s", err)
            if api:
                await api.async_close()
            current_class = (
                self._config_entry.options.get(CONF_CLASS_NAME)
                or self._config_entry.data.get(CONF_CLASS_NAME, "")
            )
            return self.async_show_form(
                step_id="change_class",
                data_schema=vol.Schema(
                    {vol.Required(CONF_CLASS_NAME, default=current_class): str}
                ),
                errors={"base": "cannot_connect"},
            )
        return await self.async_step_subjects()

    async def async_step_subjects(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Step 2 — choose which subjects to include (uncheck = exclude)."""
        if user_input is not None:
            excluded = [
                s for s in self._available_subjects
                if not user_input.get(s, True) and not _is_course_group(s)
            ]
            # selected_courses = course groups that are explicitly checked ON
            selected_courses = [
                s for s in self._available_subjects
                if _is_course_group(s) and user_input.get(s, False)
            ]
            old_class = (
                self._config_entry.options.get(CONF_CLASS_NAME)
                or self._config_entry.data.get(CONF_CLASS_NAME, "")
            )
            school_id = self._config_entry.data.get(CONF_SCHOOL_ID, "")
            new_title = (
                f"VpMobile24 \u2013 {self._new_class_name} ({school_id})"
                if self._new_class_name != old_class and self._new_class_name
                else ""
            )
            return self.async_create_entry(
                title=new_title,
                data={
                    CONF_CLASS_NAME: self._new_class_name,
                    CONF_EXCLUDED_SUBJECTS: excluded,
                    CONF_SELECTED_COURSES: selected_courses,
                },
            )

        if not self._available_subjects:
            return self.async_show_form(
                step_id="subjects",
                data_schema=vol.Schema(
                    {vol.Optional("continue", default=True): bool}
                ),
            )

        current_excluded = self._config_entry.options.get(
            CONF_EXCLUDED_SUBJECTS,
            self._config_entry.data.get(CONF_EXCLUDED_SUBJECTS, []),
        )
        current_selected = self._config_entry.options.get(
            CONF_SELECTED_COURSES,
            self._config_entry.data.get(CONF_SELECTED_COURSES, []),
        )

        schema_dict = {}
        for s in self._available_subjects:
            if _is_course_group(s):
                # Course groups: default OFF unless explicitly in selected_courses
                default_val = s in current_selected
            else:
                # Normal subjects: default ON unless in excluded
                default_val = s not in current_excluded
            schema_dict[vol.Optional(s, default=default_val)] = bool
        return self.async_show_form(
            step_id="subjects",
            data_schema=vol.Schema(schema_dict),
        )
