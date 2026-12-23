# Grid Dark

[Compare utility and internet measurements](https://coolcode.ca/grid-dark/)

[Compare all 13 provinces and territories](https://coolcode.ca/grid-dark/#canada) using rolling internet measurements. Five historical views pair regional measurements with electricity records. Explore Hurricane Fiona in Nova Scotia and Prince Edward Island, the April 2023 ice storm in Ontario and Québec, or the November 2024 Vancouver Island windstorm.

<!-- coolcode:guide -->
At 9 a.m. Eastern on April 6, 2023, internet tests heard back from 13.3% fewer address blocks than usual in Québec and 0.8% fewer in Ontario. Open the Québec ice storm and select Ontario to inspect the same hour. Try the same comparison during Fiona in Nova Scotia and PEI. Across Canada shows the recent week for all ten provinces and three territories. Each block contains 256 possible addresses. A drop in replies cannot tell us how many homes lost power.
<!-- /coolcode:guide -->

The default chart shows percentage change. Zero means the hourly count matched the previous week’s median to the displayed precision. Use the chart selector to see the same measurement with the median set to 100%, or switch to counts. Saved links with `units=percent` still open the 100% view. The two signals each use their own typical count and share a percentage scale. The detailed count bars for the selected signal start at zero and use the same count scale. The electricity panel matches the selected hour or labels the nearest timed report and its distance in hours. It never estimates a customer count between reports. The 24-hour button advances by elapsed time, including across clock changes. An unavailable hour has no bar.

## Read the measures

[Georgia Tech IODA](https://ioda.inetintel.cc.gatech.edu/) provides regional active-probing and BGP measurements. An active-probing observation counts responsive /24 network blocks. BGP measures the visible routed address space in /24 units. An internet signal of 46% describes a relative measurement. It cannot give the fraction of homes that lost internet. A province-wide series can conceal a local failure. Coincident movements alone cannot identify the cause or an individual household's restoration time.

For each interval, the collector calculates hourly medians of native samples. At least half the expected samples must be present. It takes the median of usable hourly values in the seven days immediately preceding the interval and expresses each hour as a percentage of that baseline. At least 84 baseline hours are required. Missing hours appear as gaps and empty CSV values. Hour selection uses UTC internally and displays local time by default.

## Five historical comparisons

- [Fiona at 7 a.m. Atlantic, September 24, 2022](https://coolcode.ca/grid-dark/?event=fiona&hour=1664013600) shows 54% fewer blocks with replies in Nova Scotia and 53.8% fewer in PEI. [Nova Scotia Power](https://www.nspower.ca/about-us/press-releases/2022/09/26/ns-power-hurricane-fiona-update) reported cumulative restorations. [Maritime Electric’s filing, page 8](https://www.maritimeelectric.com/media/ve4jkkrx/app-for-recovery-of-fiona-restoration-costs-effective-mar-1-2024-filed-nov-2-2023.pdf#page=8) gives a count at daybreak. We leave the exact hour unknown.
- [Québec and Ontario at 9 a.m. Eastern, April 6, 2023](https://coolcode.ca/grid-dark/?event=ice-qc&hour=1680786000) show the same ice storm from opposite sides of the provincial boundary. [Hydro Ottawa](https://hydroottawa.com/en/news-releases/630-pm-update-restoration-efforts-focused-20-large-clusters) covers only part of Ontario. The [Hydro-Québec](https://news.hydroquebec.com/news/press-releases/all-quebec/hydro-quebec-provides-an-update-on-the-outages-1942.html) counts switch from Montréal to the wider service area. Follow the paired link to carry the exact hour, clock, measurement and units across the boundary.
- [Vancouver Island, November 2024](https://coolcode.ca/grid-dark/?event=island) compares the BC internet signal with [BC Hydro](https://www.bchydro.com/news/press_centre/news_releases/2024/november-island-windstorm.html) counts. Later updates narrow to island customers.

The 17 electricity entries preserve approximate amounts, scope and time precision. Their links lead to individual reports. A time refers to the count, which can precede publication. A date alone never generates an hourly match. These historical cases are reviewed manually. The regional electricity links give examples of providers or operators and may cover only part of a region. See [BC Hydro legal](https://www.bchydro.com/siteinfo/legal.html), [Nova Scotia Power legal](https://www.nspower.ca/legal) and [IODA’s guidance for analyzing and sharing signal data](https://ioda.inetintel.cc.gatech.edu/reports/ioda-markup/).

## Missing readings and references

The [saved November 2026 example](https://coolcode.ca/grid-dark/?event=nov-2026&metric=ping-slash24&zone=local) preserves the December 4 edition in `web/nov-2026.json`. It contains derived hourly summaries and links to both provinces’ original IODA queries. The same gap appeared in both at the same UTC times. The source responses cannot explain why. A separate BGP gap lasted 103 unusable hours in Nova Scotia. One isolated BGP reading fell below the six-per-hour threshold. To reproduce the example use the exact linked queries and `summarize` with the Nov 26–Dec 3 local midnight bounds (exclusive end) and a seven-day lookback. Keep this example fixed when refreshing the rolling week.

Hourly arrays contain UTC epoch seconds, rounded percent or null, valid source reading count and the unrounded hourly block median or null. Rolling views keep measured block counts if the reference has fewer than 84 usable hours or a nonpositive median. Percentages then stay unavailable. This avoids rejecting a good current week because the preceding week had gaps. The daily percentage archive still requires both complete series with usable references. Entirely unusable current series and invalid storm references still fail collection. The chart and CSV retain missing values and distinguish them from measured zero. Query links preserve the selected hour when it remains in the window.

## Refresh and scope

A daily GitHub Action retrieves both IODA signals for every region in `sources/regions.json` and the historical windows in `sources/bulletins.json`. Links point to the dated source queries. The app publishes hourly summaries and keeps the first complete daily result per region with its reference window. The BC and Nova Scotia archive began November 19, 2026. The other regions joined December 6, 2026. Later runs can fill gaps within the rolling period. Older BC and Nova Scotia links retain their original IDs.

The recent week excludes today and yesterday to allow reporting time. Its electricity links are separate from the measurements. The national chart uses one vertical percentage scale and a separate typical count for each region. Select a region to inspect its lowest measured hour. Those hours can differ across places, and missing samples can hide a lower value. A few blocks can change a small region’s percentage substantially.

Each region has a representative clock. Dates can differ from other communities in the region. The hourly bins start at that clock’s midnight, including the half-hour UTC offset in Newfoundland. For current views, fixed UTC−5 in [Manitoba](https://www.gov.mb.ca/timechange/) and UTC−7 in BC avoid incorrect fall clock changes in older timezone databases after 2026’s changes. The IANA Etc/GMT names have reversed signs. Review these entries if the clock rules change. Historical cases retain their dated regional zones.

Use a current Python 3 standard library and Node. Run `python scripts/refresh.py` to retrieve data, `node --test tests/*.test.mjs` and `python -m unittest discover -s tests` for checks and `python scripts/build.py` for an offline build. Browser smoke tests exercise the storm and metric selectors, hour matching, CSV export, all-region navigation and same-hour storm links and the phone layout before Pages deployment. Files are served statically.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/grid-dark/actions) with the [published freshness data](https://coolcode.ca/grid-dark/status.json).
<!-- /schedule-reliability -->
