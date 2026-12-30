import math
from datetime import datetime, date, timedelta, timezone

KAABA_LAT = 21.422487
KAABA_LNG = 39.826206

CALC_METHODS = {
    "dubai": {"name": "Dubai (IACAD)", "fajr": 18.2, "isha": 18.2, "isha_min": None},
    "mwl": {"name": "Muslim World League", "fajr": 18.0, "isha": 17.0, "isha_min": None},
    "isna": {"name": "ISNA (North America)", "fajr": 15.0, "isha": 15.0, "isha_min": None},
    "makkah": {"name": "Umm al-Qura (Makkah)", "fajr": 18.5, "isha": None, "isha_min": 90},
    "egypt": {"name": "Egyptian General Authority", "fajr": 19.5, "isha": 17.5, "isha_min": None},
    "karachi": {"name": "University of Islamic Sciences, Karachi", "fajr": 18.0, "isha": 18.0, "isha_min": None},
}

HIJRI_MONTHS = [
    "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
    "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Sha'ban",
    "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah"
]


def _d2r(d: float) -> float:
    return math.radians(d)


def _r2d(r: float) -> float:
    return math.degrees(r)


def _fix_angle(a: float) -> float:
    return a - 360.0 * math.floor(a / 360.0)


def _fix_hour(h: float) -> float:
    return h - 24.0 * math.floor(h / 24.0)


def julian_date(year: int, month: int, day: int) -> float:
    if month <= 2:
        year -= 1
        month += 12
    A = math.floor(year / 100.0)
    B = 2 - A + math.floor(A / 4.0)
    return math.floor(365.25 * (year + 4716)) + math.floor(30.6001 * (month + 1)) + day + B - 1524.5


def sun_position(jd: float):
    D = jd - 2451545.0
    g = _fix_angle(357.529 + 0.98560028 * D)
    q = _fix_angle(280.459 + 0.98564736 * D)
    L = _fix_angle(q + 1.915 * math.sin(_d2r(g)) + 0.020 * math.sin(_d2r(2 * g)))
    e = 23.439 - 0.00000036 * D
    RA = _r2d(math.atan2(math.cos(_d2r(e)) * math.sin(_d2r(L)), math.cos(_d2r(L)))) / 15.0
    eqt = q / 15.0 - _fix_hour(RA)
    decl = _r2d(math.asin(math.sin(_d2r(e)) * math.sin(_d2r(L))))
    return decl, eqt


def _sun_angle_time(jd: float, lat: float, angle: float, direction: str, midday: float) -> float:
    decl, _ = sun_position(jd)
    num = -math.sin(_d2r(angle)) - math.sin(_d2r(lat)) * math.sin(_d2r(decl))
    den = math.cos(_d2r(lat)) * math.cos(_d2r(decl))
    val = max(-1.0, min(1.0, num / max(1e-9, den)))
    t = _r2d(math.acos(val)) / 15.0
    return midday - t if direction == "ccw" else midday + t


def _asr_time(jd: float, lat: float, factor: int, midday: float) -> float:
    decl, _ = sun_position(jd)
    angle = -_r2d(math.atan(1.0 / (factor + math.tan(abs(_d2r(lat - decl))))))
    num = -math.sin(_d2r(angle)) - math.sin(_d2r(lat)) * math.sin(_d2r(decl))
    den = math.cos(_d2r(lat)) * math.cos(_d2r(decl))
    val = max(-1.0, min(1.0, num / max(1e-9, den)))
    return midday + _r2d(math.acos(val)) / 15.0


def gregorian_to_hijri(d: date) -> dict:
    jd = int(julian_date(d.year, d.month, d.day) + 0.5)
    l = jd - 1948440 + 10632
    n = int((l - 1) / 10631)
    l = l - 10631 * n + 354
    j = (int((10985 - l) / 5316)) * (int((50 * l) / 17719)) + (int(l / 5670)) * (int((43 * l) / 15238))
    l = l - (int((30 - j) / 15)) * (int((17719 * j) / 50)) - (int(j / 16)) * (int((15238 * j) / 43)) + 29
    m = int((24 * l) / 709)
    day = l - int((709 * m) / 24)
    year = 30 * n + j - 30
    month_name = HIJRI_MONTHS[max(0, min(11, m - 1))]
    return {
        "day": day,
        "month": m,
        "month_name": month_name,
        "year": year,
        "formatted": f"{day} {month_name} {year} AH"
    }


def compute_qibla(lat: float, lng: float) -> dict:
    phi1, phi2 = _d2r(lat), _d2r(KAABA_LAT)
    d_lambda = _d2r(KAABA_LNG - lng)
    y = math.sin(d_lambda) * math.cos(phi2)
    x = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(d_lambda)
    bearing = (_r2d(math.atan2(y, x)) + 360.0) % 360.0

    # Haversine distance to Makkah in km
    d_phi = phi2 - phi1
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    dist_km = 6371.0 * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    cardinal = dirs[int((bearing + 22.5) // 45) % 8]
    return {
        "bearing_deg": round(bearing, 1),
        "cardinal": cardinal,
        "distance_km": round(dist_km, 1),
    }


def _hours_to_hm(hours: float) -> tuple[int, int]:
    h = _fix_hour(hours + 0.5 / 60.0)
    hh = int(h)
    mm = int((h - hh) * 60)
    return hh, mm


def _format_time(hh: int, mm: int, use_24h: bool = False) -> str:
    if use_24h:
        return f"{hh:02d}:{mm:02d}"
    suffix = "am" if hh < 12 else "pm"
    h12 = hh % 12
    if h12 == 0:
        h12 = 12
    return f"{h12:02d}:{mm:02d} {suffix}"


def calculate_prayer_times(
    lat: float = 25.2048,
    lng: float = 55.2708,
    tz_offset: float = 4.0,
    method: str = "dubai",
    madhab: str = "standard",
    target_date: date | None = None,
    corrections: dict | None = None,
    use_24h: bool = False,
) -> dict:
    if target_date is None:
        target_date = datetime.now(timezone(timedelta(hours=tz_offset))).date()
    cfg = CALC_METHODS.get(method, CALC_METHODS["dubai"])
    corr = corrections or {}

    jd = julian_date(target_date.year, target_date.month, target_date.day) - lng / 360.0
    _, eqt = sun_position(jd + 0.5)
    midday = _fix_hour(12.0 - eqt) + tz_offset - lng / 15.0

    fajr_h = _sun_angle_time(jd + 5 / 24.0, lat, cfg["fajr"], "ccw", midday)
    sunrise_h = _sun_angle_time(jd + 6 / 24.0, lat, 0.833, "ccw", midday)
    dhuhr_h = midday + 1 / 60.0
    asr_factor = 2 if madhab.lower() == "hanafi" else 1
    asr_h = _asr_time(jd + 13 / 24.0, lat, asr_factor, midday)
    maghrib_h = _sun_angle_time(jd + 18 / 24.0, lat, 0.833, "cw", midday)
    if cfg["isha_min"] is not None:
        isha_h = maghrib_h + cfg["isha_min"] / 60.0
    else:
        isha_h = _sun_angle_time(jd + 18 / 24.0, lat, cfg["isha"], "cw", midday)

    # Prayerly extras: Duha (15 mins after sunrise) & Tahajjud (start of last third of night)
    duha_h = sunrise_h + 15.0 / 60.0
    night_len = _fix_hour(fajr_h - maghrib_h)
    tahajjud_h = _fix_hour(fajr_h - night_len / 3.0)

    raw_map = {
        "fajr": fajr_h,
        "sunrise": sunrise_h,
        "duha": duha_h,
        "dhuhr": dhuhr_h,
        "asr": asr_h,
        "maghrib": maghrib_h,
        "isha": isha_h,
        "tahajjud": tahajjud_h,
    }

    arabic_names = {
        "fajr": "الفجر",
        "sunrise": "الشروق",
        "duha": "الضحى",
        "dhuhr": "الظهر",
        "asr": "العصر",
        "maghrib": "المغرب",
        "isha": "العشاء",
        "tahajjud": "التهجد",
    }
    display_names = {
        "fajr": "Fajr",
        "sunrise": "Sunrise",
        "duha": "Duha",
        "dhuhr": "Dhuhr",
        "asr": "Asr",
        "maghrib": "Maghrib",
        "isha": "Isha",
        "tahajjud": "Tahajjud",
    }

    prayers = []
    for key in ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha", "tahajjud", "duha"]:
        adj_h = raw_map[key] + float(corr.get(key, 0)) / 60.0
        hh, mm = _hours_to_hm(adj_h)
        prayers.append({
            "key": key,
            "name": display_names[key],
            "arabic": arabic_names[key],
            "hour": hh,
            "minute": mm,
            "minutes_from_midnight": hh * 60 + mm,
            "time_12h": _format_time(hh, mm, False),
            "time_24h": _format_time(hh, mm, True),
            "formatted": _format_time(hh, mm, use_24h),
            "is_fard": key in ("fajr", "dhuhr", "asr", "maghrib", "isha"),
        })

    # Compute current active prayer window & Prayerly Green/Amber/Red on-time zone
    now_local = datetime.now(timezone(timedelta(hours=tz_offset)))
    now_mins = now_local.hour * 60 + now_local.minute + now_local.second / 60.0

    # Chronological timeline for window tracking
    seq = [p for p in prayers if p["key"] in ("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")]
    seq.sort(key=lambda x: x["minutes_from_midnight"])
    current_p = seq[-1]
    next_p = seq[0]
    next_is_tomorrow = True
    for i, p in enumerate(seq):
        if now_mins < p["minutes_from_midnight"]:
            next_p = p
            current_p = seq[i - 1] if i > 0 else seq[-1]
            next_is_tomorrow = False
            break

    cur_start = current_p["minutes_from_midnight"]
    nxt_start = next_p["minutes_from_midnight"] + (1440 if next_is_tomorrow else 0)
    adj_now = now_mins + (1440 if (next_is_tomorrow and now_mins < cur_start) else 0)
    window_total = max(1.0, nxt_start - cur_start)
    elapsed = max(0.0, adj_now - cur_start)
    remaining_mins = max(0.0, nxt_start - adj_now)
    progress = min(1.0, elapsed / window_total)

    if progress <= 0.35:
        zone = "green"
        zone_label = "Salah on time! (Early window)"
    elif progress <= 0.75:
        zone = "amber"
        zone_label = "Not Praying early!"
    else:
        zone = "red"
        zone_label = "Praying Salah very late!"

    return {
        "date": target_date.isoformat(),
        "hijri": gregorian_to_hijri(target_date),
        "method": method,
        "method_name": cfg["name"],
        "madhab": madhab,
        "qibla": compute_qibla(lat, lng),
        "prayers": prayers,
        "current_prayer": current_p,
        "next_prayer": next_p,
        "remaining_seconds": int(remaining_mins * 60),
        "window_progress": round(progress, 4),
        "prayerly_zone": zone,
        "prayerly_zone_label": zone_label,
    }
