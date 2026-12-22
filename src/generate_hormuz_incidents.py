"""Render dated, sourced tanker counts into the native Hormuz reader."""
from collections import defaultdict
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
START = '<!-- hormuz-tanker-incidents:start -->'
END = '<!-- hormuz-tanker-incidents:end -->'


def render(data):
    sources = data['sources']

    def links(keys):
        return ' · '.join(
            f'<a href="{escape(sources[key]["url"], quote=True)}">{escape(sources[key]["label"])}</a>'
            for key in dict.fromkeys(keys)
        )

    def rows(records):
        grouped = defaultdict(dict)
        for item in records:
            grouped[(item['date'], item.get('evidence', 'confirmed'))][item['vessel_key']] = item
        result = []
        for (day, evidence), vessels in sorted(grouped.items(), reverse=True):
            items = list(vessels.values())
            locations = []
            for item in items:
                point = item['coordinates']
                label = (f'{point["lat"]}°, {point["lon"]}° (reported coordinates)'
                         if point else item['location'] + ' (approx.)')
                if label not in locations:
                    locations.append(label)
            citations = links(key for item in items for key in item['sources'])
            status = 'Confirmed' if evidence == 'confirmed' else 'Unconfirmed'
            result.append(f'<tr data-evidence="{evidence}"><th scope="row">{escape(day)}</th><td>{len(items)}</td>'
                          f'<td><span class="hormuz-evidence-badge">{status}</span></td>'
                          f'<td>{escape("; ".join(locations))}</td><td>{citations}</td></tr>')
        return '\n'.join(result)

    claims = '\n'.join(
        f'<tr data-evidence="unconfirmed"><th scope="row">{escape(item["date"])}</th><td>{item["count"]}</td>'
        f'<td><span class="hormuz-evidence-badge">Unconfirmed</span></td>'
        f'<td>{escape(item["location"])}</td><td>{links(item["sources"])}</td></tr>'
        for item in sorted(data['mine_claims'], key=lambda item: item['date'], reverse=True)
    )
    missile_rows = rows(data['missile_hits'])
    mine_rows = rows(data['verified_mine_hits'])
    mine_table = (f'<div class="hormuz-incident-scroll"><table><thead><tr><th>Date</th><th>Tankers</th><th>Evidence</th><th>Location</th><th>Sources</th></tr></thead><tbody>{mine_rows}</tbody></table></div>'
                  if mine_rows else '<p>0 verified mine-hit records in the reviewed sources. Actual daily totals remain unknown.</p>')
    return f'''{START}
<section class="hormuz-incidents" aria-labelledby="tanker-incidents-title">
  <details class="hormuz-detail"><summary id="tanker-incidents-title">Missile and mine evidence</summary>
  <p>Selected reports reviewed through {escape(data['reviewed_through'])}. Dates with qualifying reports only. IMO incident dates are used where available. Confirmed indicates corroborated impact and named-authority weapon attribution; unconfirmed indicates unresolved attribution or a claim.</p>
  <h3>Reported Iranian missile hits</h3>
  <div class="hormuz-incident-scroll"><table aria-label="Daily reported Iranian missile hits"><thead><tr><th>Incident date</th><th>Tankers</th><th>Evidence</th><th>Reported location</th><th>Sources</th></tr></thead><tbody>{missile_rows}</tbody></table></div>
  <h3>Verified naval mine hits</h3>
  {mine_table}
  <p>Review: {links(data['mine_review_sources'])}. Unidentified projectiles without a specific missile claim and identified drone-only strikes are outside these counts.</p>
  <section class="hormuz-mine-claims" data-evidence="unconfirmed"><h3>Selected Iranian mine-strike claims</h3>
    <p>Dates refer to the statements. Counts may overlap and cannot be added to the impact series.</p>
    <div class="hormuz-incident-scroll"><table aria-label="Selected unverified mine claims"><thead><tr><th>Statement date</th><th>Tankers claimed</th><th>Evidence</th><th>Reported area</th><th>Sources</th></tr></thead><tbody>{claims}</tbody></table></div>
  </section>
  <p class="hormuz-incident-limit">Exact missile-impact coordinates have not been verified for these records. A strike heatmap requires more geolocated observations.</p>
  </details>
</section>
{END}'''


def apply_page(text, section):
    if START in text:
        assert text.count(START) == text.count(END) == 1
        return re.sub(re.escape(START) + r'.*?' + re.escape(END), lambda _: section, text, flags=re.S)
    anchor = '<section class="hormuz-history">'
    assert text.count(anchor) == 1
    return text.replace(anchor, section + '\n' + anchor)


def generate():
    data = json.loads((ROOT / 'data/curated/hormuz_tanker_incidents.json').read_text())
    page = ROOT / 'web/hormuz.html'
    from src.hormuz_damage_dashboard import render as render_dashboard, render_daily, START as DASH_START, END as DASH_END
    damage = json.loads((ROOT / 'data/curated/hormuz_damage_daily.json').read_text())
    extension = json.loads((ROOT / 'data/curated/hormuz_land_ownership.json').read_text())
    text = apply_page(page.read_text(), render(data))
    text = re.sub(re.escape(DASH_START) + r'.*?' + re.escape(DASH_END), lambda _: render_dashboard(damage, data, extension), text, flags=re.S)
    text = re.sub(r'<section class="hormuz-history" id="hormuz-daily-damage">.*?</section>', lambda _: render_daily(damage), text, flags=re.S)
    page.write_text(text, encoding='utf-8')


if __name__ == '__main__':
    generate()
