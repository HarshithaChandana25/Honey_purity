"""Business logic and HTML rendering for the public Digital Honey Passport."""

from datetime import date, datetime
import html

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.honey_sample import HoneySample
from app.models.screening_result import ScreeningResult
from app.schemas.passport import (
    PublicPassportResponse,
    PublicScreeningObservations,
    PublicScreeningSummary,
)
from app.schemas.screening_result import RiskCategory

GENERAL_PASSPORT_DISCLAIMER = (
    "HoneyLens AI image screening provides visual quality risk indicators only. "
    "It does not verify chemical purity and does not replace accredited laboratory testing."
)

PENDING_SCREENING_DISCLAIMER = (
    "Screening Pending: No AI visual quality screening has been recorded for this sample yet. "
    "Visual screening never certifies chemical purity."
)

PLACEHOLDER_SCREENING_DISCLAIMER = (
    "Preliminary / Unavailable Screening: This record contains placeholder screening output "
    "recorded while automated ML risk scoring is unavailable. Image screening never certifies chemical purity."
)

COMPLETED_SCREENING_DISCLAIMER = (
    "AI Image Screening Completed: Risk category and visual observations reflect automated image "
    "analysis only and never claim or guarantee chemical purity."
)


def _normalize_risk(value: str | None) -> RiskCategory | None:
    if value in ("Low", "Medium", "High"):
        return value  # type: ignore[return-value]
    return None


def _build_screening_summary(latest: ScreeningResult | None) -> tuple[str, PublicScreeningSummary]:
    if latest is None:
        return (
            "Screening Pending",
            PublicScreeningSummary(
                screening_state="pending",
                status_label="Screening Pending",
                is_screened=False,
                is_placeholder=False,
                risk_category=None,
                prediction_confidence=None,
                model_version=None,
                screened_at=None,
                observations=None,
                disclaimer=PENDING_SCREENING_DISCLAIMER,
            ),
        )

    observations = PublicScreeningObservations(
        colour_analysis=latest.colour_analysis,
        texture_analysis=latest.texture_analysis,
        clarity_analysis=latest.clarity_analysis,
        crystallization_observations=latest.crystallization_observations,
        bubble_observations=latest.bubble_observations,
    )

    if latest.is_placeholder:
        return (
            "Preliminary / Unavailable (Placeholder Screening)",
            PublicScreeningSummary(
                screening_state="placeholder",
                status_label="Preliminary / Unavailable (Placeholder Screening)",
                is_screened=True,
                is_placeholder=True,
                risk_category=None,
                prediction_confidence=None,
                model_version=latest.model_version,
                screened_at=latest.screened_at,
                observations=observations,
                disclaimer=PLACEHOLDER_SCREENING_DISCLAIMER,
            ),
        )

    return (
        "AI Image Screened",
        PublicScreeningSummary(
            screening_state="completed",
            status_label="AI Image Screening Completed",
            is_screened=True,
            is_placeholder=False,
            risk_category=_normalize_risk(latest.risk_category),
            prediction_confidence=latest.prediction_confidence,
            model_version=latest.model_version,
            screened_at=latest.screened_at,
            observations=observations,
            disclaimer=COMPLETED_SCREENING_DISCLAIMER,
        ),
    )


def get_public_passport(db: Session, sample_id: str) -> PublicPassportResponse:
    """Fetch safe, read-only traceability and screening data for a Digital Honey Passport."""
    normalized_id = sample_id.strip()
    sample = (
        db.query(HoneySample)
        .filter(HoneySample.sample_id == normalized_id)
        .first()
    )
    if sample is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Digital Honey Passport for sample '{normalized_id}' was not found.",
        )

    latest_screening = (
        db.query(ScreeningResult)
        .filter(ScreeningResult.sample_id == sample.sample_id)
        .order_by(ScreeningResult.screened_at.desc(), ScreeningResult.id.desc())
        .first()
    )

    screening_status, screening_summary = _build_screening_summary(latest_screening)

    return PublicPassportResponse(
        sample_id=sample.sample_id,
        batch_number=sample.batch_number,
        producer_name=sample.producer_name,
        producer_location=sample.producer_location,
        honey_type=sample.honey_type,
        honey_source=sample.honey_source,
        harvest_date=sample.harvest_date,
        collection_date=sample.collection_date,
        registration_date=sample.created_at,
        status=sample.status,
        screening_status=screening_status,
        latest_risk_category=screening_summary.risk_category,
        latest_screening_date=screening_summary.screened_at,
        description=sample.description,
        screening=screening_summary,
        disclaimer=GENERAL_PASSPORT_DISCLAIMER,
    )


def _fmt_date(value: date | datetime | None) -> str:
    if value is None:
        return "Not Available"
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M UTC")
    return value.strftime("%Y-%m-%d")


def _esc(value: object) -> str:
    return html.escape(str(value)) if value is not None else ""


def render_public_passport_html(passport: PublicPassportResponse) -> str:
    """Render a responsive, read-only HTML Digital Honey Passport page."""
    screening = passport.screening
    if screening.screening_state == "pending":
        badge_class = "badge-pending"
        risk_display = "Screening Pending"
    elif screening.screening_state == "placeholder":
        badge_class = "badge-placeholder"
        risk_display = "Preliminary / Unavailable"
    else:
        risk_val = screening.risk_category or "Unclassified"
        badge_class = {
            "Low": "badge-low",
            "Medium": "badge-medium",
            "High": "badge-high",
        }.get(risk_val, "badge-pending")
        risk_display = f"{risk_val} Risk"

    confidence_display = (
        f"{screening.prediction_confidence * 100:.1f}%"
        if screening.prediction_confidence is not None
        else "Unavailable"
    )

    if screening.observations is not None:
        obs = screening.observations
        observations_html = f"""
        <div class="obs-grid">
          <div class="obs-item"><h3>Colour Analysis</h3><p>{_esc(obs.colour_analysis)}</p></div>
          <div class="obs-item"><h3>Texture Analysis</h3><p>{_esc(obs.texture_analysis)}</p></div>
          <div class="obs-item"><h3>Clarity Analysis</h3><p>{_esc(obs.clarity_analysis)}</p></div>
          <div class="obs-item"><h3>Crystallization Observations</h3><p>{_esc(obs.crystallization_observations)}</p></div>
          <div class="obs-item"><h3>Bubble Observations</h3><p>{_esc(obs.bubble_observations)}</p></div>
        </div>
        """
    else:
        observations_html = """
        <div class="empty-state">
          <strong>Screening Pending</strong>
          <p>No visual screening observations have been recorded for this honey sample yet.</p>
        </div>
        """

    description_block = (
        f'<div class="desc-box"><h3>Sample Notes</h3><p>{_esc(passport.description)}</p></div>'
        if passport.description
        else ""
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Digital Honey Passport | {_esc(passport.sample_id)}</title>
  <style>
    :root {{
      --bg: #fdf8ef;
      --surface: #ffffff;
      --border: #ecd9b5;
      --text: #2a2015;
      --muted: #6e5c45;
      --amber: #c97b14;
      --amber-soft: #fff3dc;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: linear-gradient(180deg, #fff8eb 0%, #f6ebd4 100%);
      color: var(--text);
      padding: 20px 14px 40px;
      line-height: 1.5;
    }}
    .container {{
      max-width: 820px;
      margin: 0 auto;
    }}
    .card {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      box-shadow: 0 12px 30px rgba(74, 48, 12, 0.08);
      overflow: hidden;
    }}
    .hero {{
      background: linear-gradient(135deg, #3a2610 0%, #734712 100%);
      color: #fffaf0;
      padding: 24px;
    }}
    .brand {{
      font-size: 13px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #f6c96b;
      font-weight: 700;
    }}
    h1 {{
      margin: 6px 0 10px;
      font-size: 26px;
      line-height: 1.2;
    }}
    .sample-pill {{
      display: inline-block;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(246, 201, 107, 0.45);
      padding: 6px 12px;
      border-radius: 999px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 14px;
      font-weight: 600;
    }}
    .section {{
      padding: 22px 24px;
      border-top: 1px solid #f2e6cf;
    }}
    .section h2 {{
      margin: 0 0 14px;
      font-size: 16px;
      color: #5b3b13;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }}
    .grid {{
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
    }}
    .field {{
      background: #fffcf6;
      border: 1px solid #f1e3c7;
      border-radius: 12px;
      padding: 12px 14px;
    }}
    .label {{
      font-size: 12px;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }}
    .value {{
      margin-top: 4px;
      font-size: 15px;
      font-weight: 600;
      word-break: break-word;
    }}
    .badge {{
      display: inline-block;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
    }}
    .badge-pending {{ background: #eef2f6; color: #3d4b5c; }}
    .badge-placeholder {{ background: #fff3cd; color: #7c5800; }}
    .badge-low {{ background: #e6f6ec; color: #196b38; }}
    .badge-medium {{ background: #fff0d6; color: #9a5700; }}
    .badge-high {{ background: #fde8e8; color: #9b1c1c; }}
    .obs-grid {{
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
      margin-top: 14px;
    }}
    .obs-item, .desc-box {{
      background: #fffcf6;
      border: 1px solid #f1e3c7;
      border-radius: 12px;
      padding: 12px 14px;
    }}
    .obs-item h3, .desc-box h3 {{
      margin: 0 0 4px;
      font-size: 13px;
      color: #6b4718;
    }}
    .obs-item p, .desc-box p {{
      margin: 0;
      font-size: 14px;
    }}
    .empty-state {{
      margin-top: 14px;
      padding: 16px;
      border-radius: 12px;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      color: #475569;
    }}
    .disclaimer {{
      background: var(--amber-soft);
      border: 1px solid #ecc67b;
      border-radius: 12px;
      padding: 14px 16px;
      font-size: 13px;
      color: #5c3d0c;
    }}
  </style>
</head>
<body>
  <main class="container">
    <article class="card">
      <header class="hero">
        <div class="brand">{_esc(passport.brand)} Traceability</div>
        <h1>{_esc(passport.title)}</h1>
        <div class="sample-pill">Sample ID: {_esc(passport.sample_id)}</div>
      </header>

      <section class="section">
        <h2>Batch &amp; Origin Details</h2>
        <div class="grid">
          <div class="field"><div class="label">Batch Number</div><div class="value">{_esc(passport.batch_number)}</div></div>
          <div class="field"><div class="label">Producer Name</div><div class="value">{_esc(passport.producer_name)}</div></div>
          <div class="field"><div class="label">Producer Location</div><div class="value">{_esc(passport.producer_location)}</div></div>
          <div class="field"><div class="label">Honey Type</div><div class="value">{_esc(passport.honey_type)}</div></div>
          <div class="field"><div class="label">Honey Source / Floral Origin</div><div class="value">{_esc(passport.honey_source)}</div></div>
          <div class="field"><div class="label">Harvest Date</div><div class="value">{_esc(_fmt_date(passport.harvest_date))}</div></div>
          <div class="field"><div class="label">Collection Date</div><div class="value">{_esc(_fmt_date(passport.collection_date))}</div></div>
          <div class="field"><div class="label">Registration Date</div><div class="value">{_esc(_fmt_date(passport.registration_date))}</div></div>
        </div>
        {description_block}
      </section>

      <section class="section">
        <h2>Quality Screening Summary</h2>
        <div class="grid">
          <div class="field">
            <div class="label">Screening Status</div>
            <div class="value"><span class="badge {badge_class}">{_esc(passport.screening_status)}</span></div>
          </div>
          <div class="field">
            <div class="label">Latest Risk Category</div>
            <div class="value">{_esc(risk_display)}</div>
          </div>
          <div class="field">
            <div class="label">Latest Screening Date</div>
            <div class="value">{_esc(_fmt_date(passport.latest_screening_date))}</div>
          </div>
          <div class="field">
            <div class="label">Prediction Confidence</div>
            <div class="value">{_esc(confidence_display)}</div>
          </div>
        </div>
        {observations_html}
      </section>

      <section class="section">
        <div class="disclaimer">
          <strong>Important Notice:</strong> {_esc(screening.disclaimer)}
        </div>
      </section>
    </article>
  </main>
</body>
</html>"""


def render_passport_not_found_html(sample_id: str) -> str:
    """Render a clean 404 HTML page when a scanned or requested sample ID does not exist."""
    safe_id = _esc(sample_id.strip())
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Digital Honey Passport Not Found</title>
  <style>
    body {{
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #fdf8ef;
      color: #2a2015;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 20px;
    }}
    .card {{
      max-width: 520px;
      background: #fff;
      border: 1px solid #ecd9b5;
      border-radius: 16px;
      padding: 28px;
      text-align: center;
      box-shadow: 0 10px 24px rgba(74, 48, 12, 0.08);
    }}
    .brand {{
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #b46a0d;
    }}
    h1 {{ margin: 8px 0 10px; font-size: 22px; }}
    p {{ color: #6e5c45; margin: 0; }}
    code {{
      background: #fff3dc;
      padding: 2px 6px;
      border-radius: 6px;
      color: #5c3d0c;
    }}
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">HoneyLens Digital Honey Passport</div>
    <h1>Passport Not Found</h1>
    <p>No registered honey sample was found for ID <code>{safe_id}</code>. Please verify the QR code or sample ID.</p>
  </div>
</body>
</html>"""
