import re
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

class DeadlineParserService:
    """
    Service for parsing deadline text into structured datetime.
    Supports:
    - dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd
    - 'tomorrow' / 'ngày mai'
    - 'next monday', 'next friday', etc.
    - 'friday 5 pm', '5 pm', '17:00'
    """
    DEFAULT_TIMEZONE = "Asia/Ho_Chi_Minh"

    @classmethod
    def parse_deadline(cls, raw_text: str, base_time: Optional[datetime] = None) -> Tuple[Optional[datetime], float]:
        """
        Returns (parsed_datetime_utc, confidence).
        If uncertain, returns (None, confidence).
        """
        if not raw_text or not raw_text.strip():
            return None, 0.0

        text = raw_text.strip().lower()
        now = base_time or datetime.now(timezone.utc)

        # 1. Check exact date formats: dd/mm/yyyy or dd-mm-yyyy
        match_dmy = re.search(r"\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b", text)
        if match_dmy:
            day, month, year = int(match_dmy.group(1)), int(match_dmy.group(2)), int(match_dmy.group(3))
            try:
                # Default to end of workday 17:00 UTC if no hour specified
                hour, minute = cls._extract_time(text) or (17, 0)
                dt = datetime(year, month, day, hour, minute, tzinfo=timezone.utc)
                return dt, 0.95
            except ValueError:
                pass

        # 2. Check exact ISO date: yyyy-mm-dd
        match_iso = re.search(r"\b(\d{4})-(\d{2})-(\d{2})\b", text)
        if match_iso:
            year, month, day = int(match_iso.group(1)), int(match_iso.group(2)), int(match_iso.group(3))
            try:
                hour, minute = cls._extract_time(text) or (17, 0)
                dt = datetime(year, month, day, hour, minute, tzinfo=timezone.utc)
                return dt, 0.95
            except ValueError:
                pass

        # 3. Check 'tomorrow' / 'ngày mai'
        if "tomorrow" in text or "ngày mai" in text:
            target_date = now + timedelta(days=1)
            hour, minute = cls._extract_time(text) or (17, 0)
            dt = datetime(target_date.year, target_date.month, target_date.day, hour, minute, tzinfo=timezone.utc)
            return dt, 0.90

        # 4. Check day of week (e.g. 'friday', 'thứ sáu', 'next monday')
        day_names = {
            "monday": 0, "thứ hai": 0, "thứ 2": 0,
            "tuesday": 1, "thứ ba": 1, "thứ 3": 1,
            "wednesday": 2, "thứ tư": 2, "thứ 4": 2,
            "thursday": 3, "thứ năm": 3, "thứ 5": 3,
            "friday": 4, "thứ sáu": 4, "thứ 6": 4,
            "saturday": 5, "thứ bảy": 5, "thứ 7": 5,
            "sunday": 6, "chủ nhật": 6,
        }

        for day_name, target_weekday in day_names.items():
            if day_name in text:
                current_weekday = now.weekday()
                days_ahead = (target_weekday - current_weekday) % 7
                if days_ahead == 0 or "next" in text:
                    days_ahead += 7
                target_date = now + timedelta(days=days_ahead)
                hour, minute = cls._extract_time(text) or (17, 0)
                dt = datetime(target_date.year, target_date.month, target_date.day, hour, minute, tzinfo=timezone.utc)
                return dt, 0.85

        # If unable to reliably parse into absolute datetime, return raw text with lower confidence
        return None, 0.40

    @staticmethod
    def _extract_time(text: str) -> Optional[Tuple[int, int]]:
        """Extract hour and minute from text like '5 pm', '17:00', '9:30 am'."""
        # Check 12-hour format e.g. '5 pm', '5:30 pm', '9 am'
        match_12h = re.search(r"\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b", text)
        if match_12h:
            h = int(match_12h.group(1))
            m = int(match_12h.group(2) or 0)
            meridiem = match_12h.group(3).lower()
            if meridiem == "pm" and h < 12:
                h += 12
            elif meridiem == "am" and h == 12:
                h = 0
            return h, m

        # Check 24-hour format e.g. '17:00', '09:30'
        match_24h = re.search(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", text)
        if match_24h:
            return int(match_24h.group(1)), int(match_24h.group(2))

        return None
