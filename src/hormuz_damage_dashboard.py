"""Render anonymous ship damage statistics from dated, reconciled maritime incident reports."""
from datetime import date, timedelta
from html import escape
import json
from collections import defaultdict

START = '<!-- hormuz-damage-dashboard:start -->'
END = '<!-- hormuz-damage-dashboard:end -->'


def longest_run(values, target):
    longest = current = 0
    for value in values:
        current = current + 1 if value == target else 0
        longest = max(longest, current)
    return longest


def render(data, weapons, extension):
    from src.hormuz_civilian_ownership import render as render_extension
    end = date.fromisoformat(data['coverage_end'])
    start = end - timedelta(days=89)
    daily = {date.fromisoformat(row['date']): row['damaged'] for row in data['days']}
    period = [start + timedelta(days=i) for i in range(90)]
    flags = [daily.get(day, 0) > 0 for day in period]
    no_damage = longest_run(flags, False)
    damage = longest_run(flags, True)
    def metric(value, label, detail=''):
        if value is None:
            return ''
        return f'<div class="hormuz-metric"><strong>{value:,}</strong><span>{escape(label)}</span><small>{escape(detail)}</small></div>'

    ukmto = data['ukmto_context']
    total_damage = sum(row['damaged'] for row in data['days'])
    overview = ''.join([
        metric(total_damage, 'Ship damage records', 'Documented since 28 Feb 2026 · at least'),
        metric(data['ships_sunk_in_list'], 'Ships sunk', 'Confirmed · at least'),
        metric(data['confirmed_seafarer_fatalities'], 'Crew members lost', 'Confirmed · at least'),
    ])
    pattern = ''.join([
        metric(no_damage, 'Days without recorded damage', 'Longest gap in the last 90 days'),
        metric(damage, 'Days with recorded damage', 'Longest run in the last 90 days'),
    ])
    outcomes = ''.join([
        metric(data['repairable_immobilized'], 'Ships disabled and repaired', 'Documented minimum'),
        metric(data['oil_barrels_lost'], 'Oil barrels lost', 'Documented minimum'),
        metric(data['containers_lost'], 'Containers lost', 'Documented minimum'),
        metric(ukmto['required_assistance'], 'Required assistance', 'UKMTO · 17 Aug–16 Dec'),
        metric(ukmto['total_loss'], 'Reported total losses', 'UKMTO · 17 Aug–16 Dec'),
    ])
    comparison = ''.join([
        metric(ukmto['damage_reports'], 'Damage reports', '28 Feb–16 Dec'),
        metric(ukmto['all_events'], 'Maritime events', '28 Feb–16 Dec'),
        metric(ukmto['injury_or_fatalities'], 'Injuries or fatalities', 'Combined · 28 Feb–16 Dec'),
    ])
    cargo_review = ''.join(
        f'<li>{escape(item["finding"])} <a href="{escape(item["source"], quote=True)}">Source</a></li>'
        for item in data.get('cargo_evidence_review', {}).get('findings', [])
    )
    events = defaultdict(dict)
    for row in data['days']:
        events[row['date']].update(damaged=row['damaged'], sunk=row['sunk'])
    for day, count in data.get('crew_deaths_by_day', {}).items():
        events[day]['crew'] = count
    for row in data.get('unconfirmed_sinkings', []):
        events[row['date']]['sunk_unconfirmed'] = row['count']
    for key, field in [('missile_hits', 'missile'), ('verified_mine_hits', 'mine')]:
        groups = defaultdict(set)
        for row in weapons[key]:
            status = row.get('evidence', 'confirmed')
            groups[(row['date'], status)].add(row['vessel_key'])
        for (day, status), vessels in groups.items():
            events[day][f'{field}_{status}'] = len(vessels)
    for row in data.get('additional_outcomes', []):
        for field in ('immobilized', 'missile_confirmed', 'missile_unconfirmed'):
            if field in row:
                events[row['date']][field] = events[row['date']].get(field, 0) + row[field]
    for claim in weapons['mine_claims']:
        events[claim['date']]['mine_claimed'] = claim['count']
    for row in extension['land_incidents']:
        field = 'land_unconfirmed' if row['evidence'] == 'unconfirmed' else 'land_debris' if row['weapon'] == 'Interception debris' else 'land_strike'
        events[row['date']][field] = events[row['date']].get(field, 0) + 1
    calendar_data = json.dumps({'coverage_start': data['coverage_start'], 'coverage_end': data['coverage_end'],
                                'days': [{'date': day, **values} for day, values in sorted(events.items())]},
                               separators=(',', ':')).replace('<', '\\u003c')
    status = data.get('us_status')
    status_box = ''
    if status:
        status_box = f'''<section class="hormuz-status" aria-label="US administration position on the Strait of Hormuz">
    <div class="hormuz-status-position"><span class="hormuz-status-label">US administration position</span><strong>{escape(status['position'])}</strong><p>{escape(status['blockade'])}</p><small>Position reviewed 20 Dec 2026 · <a href="{escape(status['white_house'], quote=True)}">White House, 28 Aug</a> · <a href="{escape(status['policy'], quote=True)}">CENTCOM blockade</a> · <a href="{escape(status['recent_us_statement'], quote=True)}">State Department, 9 Dec</a></small></div>
    <div class="hormuz-status-conditions"><span class="hormuz-status-label">Maritime conditions</span><strong>{escape(status['threat'])} threat</strong><p>Traffic remains restricted; vessel strikes and harassment continue.</p><small><a href="{escape(status['independent'], quote=True)}">JMIC, 20 Dec</a> · status does not certify safe transit.</small></div>
  </section>'''
    legend = ['● Ship damage', '× Sunk', '✦ Crew lost', '▲ Missile', '◇ Mine claim', '■ Disabled / repaired', '▣ Land strike', '▧ Land debris', '– No ship record', '? Outside ship coverage']
    if any(values.get('mine_confirmed') for values in events.values()):
        legend.insert(4, '◆ Mine')
    if data['oil_barrels_lost'] is not None:
        legend.append('◉ Oil barrels lost')
    if data['containers_lost'] is not None:
        legend.append('▤ Containers lost')
    legend_html = ''.join(f'<span>{escape(label)}</span>' for label in legend)
    return f'''{START}
<section class="hormuz-dashboard" aria-label="Strait of Hormuz drone and missile strikes and maritime damage" id="hormuz-dashboard">
  <h1>The Strait of Hormuz • Drone and Missile Strikes</h1>
  <p class="hormuz-intro">Maritime damage of all recorded causes · Persian Gulf, Strait of Hormuz and Gulf of Oman · Ship records through {end:%d %b %Y}</p>
  <div class="hormuz-metric-grid hormuz-overview" aria-label="Documented damage and losses">{overview}</div>
  {status_box}
  <section class="hormuz-calendar-section" aria-labelledby="hormuz-calendar-title">
    <div class="hormuz-section-heading"><h2 id="hormuz-calendar-title">Damage calendar</h2><label><input type="checkbox" id="hormuz-include-unconfirmed" checked> Include unconfirmed</label></div>
    <div class="hormuz-calendar-legend" aria-label="Calendar symbols">{legend_html}</div>
    <p class="hormuz-coverage-caption">Dashed amber = unresolved reports · Land symbols show selected incident dates · Gaps in ship reporting do not establish safe passage.</p>
    <div id="hormuz-calendar" aria-label="Current week and three calendar months"></div>
    <script id="hormuz-calendar-data" type="application/json">{calendar_data}</script>
  </section>
  {render_extension(extension)}
  <section class="hormuz-pattern" aria-labelledby="hormuz-pattern-title">
    <h2 id="hormuz-pattern-title">90-day pattern</h2>
    <p class="hormuz-coverage-caption">{start:%d %b} – {end:%d %b %Y} · All recorded causes.</p>
    <div class="hormuz-metric-grid hormuz-pattern-grid">{pattern}</div>
  </section>
  <details class="hormuz-detail" id="hormuz-outcomes"><summary>Ship outcomes and assistance</summary><div class="hormuz-metric-grid">{outcomes}</div><p>Assistance includes different outcomes; the repaired vessel count reflects documented repair. The earlier UKMTO report on <a href="{escape(ukmto['earlier_total_loss']['source'], quote=True)}">6 November</a> recorded {ukmto['earlier_total_loss']['count']} total losses within its earlier reporting scope.</p></details>
  <details class="hormuz-detail" id="hormuz-coverage"><summary>Sources and coverage</summary><p>Reconciled <a href="{escape(data['source'], quote=True)}">IMO records</a> and corroborating maritime reports. Independent <a href="{escape(ukmto['source'], quote=True)}">UKMTO regional report</a> totals follow a different reporting scope and overlap the dated records.</p><div class="hormuz-metric-grid">{comparison}</div><p>Weapon-specific strike-free streaks and cargo loss quantities are unavailable. {escape(status["conditions"]) if status else ""} Mine claims use statement dates. Sinking outcomes are attached to the originating damage incident; confirmed sinkings are included in damage totals.</p>{'<ul>'+cargo_review+'</ul>' if cargo_review else ''}<p><a href="#hormuz-daily-damage">Daily records and reconciliation</a></p></details>
</section>
{END}'''



def render_daily(data):
    evidence = ''.join(
        f'<li>{escape(item["date"])} · {escape(item["basis"])} <a href="{escape(item["source"], quote=True)}">Source</a>'
        + ''.join(f' · <a href="{escape(url, quote=True)}">Supporting source</a>' for url in item.get("related_sources", [])) + '</li>'
        for item in data['supplement'] + data.get('unconfirmed_sinkings', []) + data.get('additional_outcomes', [])
    )
    rows = ''.join(f'<tr><th scope="row">{escape(row["date"])}</th><td>{row["damaged"]}</td><td>{row["sunk"]}</td></tr>' for row in reversed(data['days']))
    return f'<section class="hormuz-history" id="hormuz-daily-damage"><details class="hormuz-detail"><summary>Daily damage records</summary><p>{sum(row["damaged"] for row in data["days"])} documented dated damage records after reconciliation of IMO, UKMTO, JMIC and IFC-IOR sources. The IMO table alone explicitly documented 165 damage records. All causes; days without a listed record are omitted.</p><details><summary>Source reconciliation</summary><ul>{evidence}</ul></details><div class="hormuz-incident-scroll"><table aria-label="Daily documented ship damage"><thead><tr><th>Date</th><th>Damaged</th><th>Sunk (included)</th></tr></thead><tbody>{rows}</tbody></table></div></details></section>'
