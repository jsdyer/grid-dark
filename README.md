# Grid Dark

[Compare utility and internet measurements](https://coolcode.ca/grid-dark/)

Explore Hurricane Fiona in Nova Scotia in 2022 and the November 2024 Vancouver Island windstorm. Match dated electricity bulletins with hourly provincial internet measurements, inspect the lowest hour by metric and download the comparison. Two recent views and a growing daily internet archive cover British Columbia and Nova Scotia.

<!-- coolcode:guide -->
Open Hurricane Fiona at 7 a.m. Atlantic time on September 24, 2022. Researchers count blocks of 256 internet addresses. Ten replies in one block still count as one block. Tests heard back from about 365 blocks across Nova Scotia that hour, compared with 793 in a typical hour before the storm. Published routes still covered 93.4% of their usual address space. Jump to the nearest timed power update, 53 hours later, to see how replies had changed. Neither percentage measures homes without service.
<!-- /coolcode:guide -->

The default chart shows percentage change. Zero means the hourly count matched the previous week’s median to the displayed precision. Use the chart selector to see the same measurement with the median set to 100%, or switch to counts. Saved links with `units=percent` still open the 100% view. The two signals each use their own typical count and share a percentage scale. The detailed count bars for the selected signal start at zero and use the same count scale. The electricity panel matches the selected hour or labels the nearest timed report and its distance in hours. It never estimates a customer count between reports. The 24-hour button advances by elapsed time, including across clock changes. An unavailable hour has no bar.

## Read the measures

[Georgia Tech IODA](https://ioda.inetintel.cc.gatech.edu/) provides regional active-probing and BGP measurements. An active-probing observation counts responsive /24 network blocks. BGP measures the visible routed address space in /24 units. An internet signal of 46% describes a relative measurement. It cannot give the fraction of homes that lost internet. A province-wide series can conceal a local failure. Coincident movements alone cannot identify the cause or an individual household's restoration time.

For each interval, the collector calculates hourly medians of native samples. At least half the expected samples must be present. It takes the median of usable hourly values in the seven days immediately preceding the interval and expresses each hour as a percentage of that baseline. At least 84 baseline hours are required. Missing hours appear as gaps and empty CSV values. Hour selection uses UTC internally and displays local time by default.

Power references contain original factual annotations linked to dated [BC Hydro](https://www.bchydro.com/news/press_centre/news_releases/2024/november-island-windstorm.html) and [Nova Scotia Power](https://www.nspower.ca/about-us/press-releases/2022/09/26/ns-power-hurricane-fiona-update) bulletins. They preserve approximate amounts, geography, publication precision and the measure in each bulletin. BC Hydro's later updates narrow to island customers. Nova Scotia Power's figures count cumulative restorations. Calendar-day-only updates cannot be matched to one hour. The launch edition has ten utility entries. Further power events are manually source-checked. Current utility maps are linked directly. See [BC Hydro legal](https://www.bchydro.com/siteinfo/legal.html), [Nova Scotia Power legal](https://www.nspower.ca/legal) and [IODA’s guidance for analyzing and sharing signal data](https://ioda.inetintel.cc.gatech.edu/reports/ioda-markup/).

## Missing readings and references

The [saved November 2026 example](https://coolcode.ca/grid-dark/?event=nov-2026&metric=ping-slash24&zone=local) preserves the December 4 edition in `web/nov-2026.json`. It contains derived hourly summaries and links to both provinces’ original IODA queries. The same gap appeared in both at the same UTC times. The source responses cannot explain why. A separate BGP gap lasted 103 unusable hours in Nova Scotia. One isolated BGP reading fell below the six-per-hour threshold. To reproduce the example use the exact linked queries and `summarize` with the Nov 26–Dec 3 local midnight bounds (exclusive end) and a seven-day lookback. Keep this example fixed when refreshing the rolling week.

Hourly arrays contain UTC epoch seconds, rounded percent or null, valid source reading count and the unrounded hourly block median or null. Rolling views keep measured block counts if the reference has fewer than 84 usable hours or a nonpositive median. Percentages then stay unavailable. This avoids rejecting a good current week because the preceding week had gaps. The daily percentage archive still requires both complete series with usable references. Entirely unusable current series and invalid storm references still fail collection. The chart and CSV retain missing values and distinguish them from measured zero. Query links preserve the selected hour when it remains in the window.

## Refresh and scope

A daily GitHub Action retrieves IODA regional signals for codes 583 and 576. It computes original summary statistics and links the dated source query for each series. It does not mirror the utility outage maps or republish the IODA raw series. The recent week ends before the previous local day to accommodate reporting delays. The archive retains its first complete daily result per province, with the capture's reference window identified. Data collection began November 19, 2026. A later run can fill a missing day within the rolling period. Coverage outside the two published storms and capture period is unavailable.

Use a current Python 3 standard library and Node. Run `python scripts/refresh.py` to retrieve data, `node --test tests/*.test.mjs` and `python -m unittest discover -s tests` for checks and `python scripts/build.py` for an offline build. Browser smoke tests exercise the storm and metric selectors, hour matching, CSV export, both recent provincial views and the phone layout before Pages deployment. Files are served statically.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
