"""Render sourced land-impact records and anonymous ship ownership distributions."""
from collections import Counter
from html import escape


def source_link(url, label='Source'):
    return f'<a href="{escape(url, quote=True)}">{escape(label)}</a>'


def render_radial(values, title, center, center_label, percent=False):
    total = sum(values.values())
    assert total > 0
    segments = []
    legend = []
    offset = 0
    for index, (country, value) in enumerate(sorted(values.items(), key=lambda pair: -pair[1])):
        share = value / total * 100
        color = f'--owner-color-{index % 11}'
        arc = max(0, share - 0.42)
        display = f'{value}%' if percent else f'{value} · {share:.0f}%'
        segments.append(
            f'<circle cx="100" cy="100" r="77" pathLength="100" fill="none" stroke="var({color})" '
            f'stroke-width="28" stroke-dasharray="{arc:.6f} {100-arc:.6f}" '
            f'stroke-dashoffset="{-offset:.6f}" transform="rotate(-90 100 100)"><title>{escape(country)}: {display}</title></circle>'
        )
        legend.append(f'<li><span class="hormuz-owner-swatch" style="background:var({color})"></span>'
                      f'<span>{escape(country)}</span><strong>{display}</strong></li>')
        offset += share
    return f'''<div class="hormuz-owner-chart">
      <svg viewBox="0 0 200 200" role="img" aria-label="{escape(title, quote=True)}">
        <circle cx="100" cy="100" r="77" fill="none" stroke="var(--line)" stroke-width="28"/>
        {''.join(segments)}
        <text x="100" y="100" class="hormuz-owner-number" text-anchor="middle">{escape(center)}</text>
        <text x="100" y="118" class="hormuz-owner-unit" text-anchor="middle">{escape(center_label)}</text>
      </svg>
      <ul class="hormuz-owner-legend" aria-label="{escape(title, quote=True)} values">{''.join(legend)}</ul>
    </div>'''


def render(data):
    groups = []
    for country in data['countries']:
        rows = sorted((row for row in data['land_incidents'] if row['country'] == country),
                      key=lambda row: row['date'], reverse=True)
        confirmed = sum(row['evidence'] == 'confirmed' for row in rows)
        direct = sum(row['evidence'] == 'confirmed' and row['weapon'] != 'Interception debris' for row in rows)
        related = len(rows) - confirmed
        entries = []
        for row in rows:
            status = ('Debris impact' if row['weapon'] == 'Interception debris' else
                      'Documented impact' if row['evidence'] == 'confirmed' else 'Unresolved report')
            entries.append(f'''<li data-evidence="{escape(row['evidence'])}">
              <time datetime="{escape(row['date'])}">{escape(row['date'])}</time>
              <div><strong>{escape(row['category'])} · {escape(row['area'])}</strong>
              <small class="hormuz-land-weapon">{escape(row['weapon'])} · {status}</small>
              <p>{escape(row['note'])} {source_link(row['source'])}</p></div></li>''')
        related_label = f'<span data-evidence="unconfirmed"> · {related} unresolved</span>' if related else ''
        groups.append(f'''<details class="hormuz-detail hormuz-country">
          <summary><span>{escape(country)}</span><strong>{direct} strike records</strong></summary>
          <p>{confirmed} documented incidents, including {confirmed-direct} debris incidents{related_label}.</p>
          <ul class="hormuz-land-list">{''.join(entries)}</ul>
        </details>''')

    examples = Counter()
    for entry in data['ownership_examples']:
        examples[entry['country']] += entry['count']
    company_chart = render_radial(examples, 'Documented corporate ownership links by country',
                                 str(sum(examples.values())), 'owner links')
    evidence = ''.join(f'<li>{escape(row["country"])} · {escape(row["note"])} {source_link(row["source"])}</li>'
                       for row in data['ownership_examples'])
    registered = []
    for cohort in reversed(data['registered_owner']):
        percent = cohort['unit'] == 'percent'
        chart = render_radial(cohort['values'], f'Registered owner country, {cohort["period"]}',
                             '100%' if percent else str(cohort['total']), 'reported shares' if percent else 'incident records', percent)
        expanded = ' open' if cohort['period'] == 'November 2026' else ''
        registered.append(f'''<details class="hormuz-detail"{expanded}>
          <summary>{escape(cohort['period'])} · registered owners</summary>
          <p>{escape(cohort['scope'])} {source_link(cohort['source'], 'IFC-IOR report')}</p>{chart}
        </details>''')
    return f'''<section class="hormuz-land-section" id="hormuz-land" aria-labelledby="hormuz-land-title">
      <h2 id="hormuz-land-title">Civilian infrastructure on land</h2>
      <p class="hormuz-coverage-caption">Iran, Oman and the UAE coastal approaches · Selected countrywide incident records reviewed through {escape(data['reviewed_through'])}. Open a country for dates, weapon evidence and sources. Counts describe documented incidents; a single record may cover several buildings.</p>
      <div class="hormuz-country-list">{''.join(groups)}</div>
      <p class="hormuz-coverage-caption">Reports of unsuccessful or unidentified attacks remain in the evidence list. Civilian or dual-use infrastructure damage is reported without inferring targeting intent.</p>
    </section>
    <section class="hormuz-owner-section" id="hormuz-owners" aria-labelledby="hormuz-owner-title">
      <h2 id="hormuz-owner-title">Who owns the affected ships?</h2>
      <p class="hormuz-coverage-caption">Verified corporate ownership links across selected attacked ships. Joint ownership can cross borders. The sample is incomplete and measures ownership links, with no estimate of national financial losses.</p>
      {company_chart}
      <details class="hormuz-detail"><summary>Corporate ownership evidence</summary><ul>{evidence}</ul></details>
      <h3>Registered owner countries</h3>
      <p class="hormuz-coverage-caption">Indian Navy IFC-IOR reports give a broader monthly distribution. Registration country may differ from the country of the ultimate owner or the flag. Monthly cohorts overlap the maritime dashboard and are presented separately.</p>
      {''.join(registered)}
    </section>'''
