# Salary Anatomy

**Understand what you earn. See where it goes. Explore what could change.**

Salary Anatomy is an interactive U.S. salary visualization and financial awareness tool. Enter gross or take-home pay, withheld taxes and payroll deductions from your pay statement to see compensation at annual, quarterly, monthly, paycheck, weekly, daily and hourly scales.

The application includes four illustrative examples, a visual breakdown of every $100 earned and workday equivalents, a 50-state plus D.C. location comparison, an interactive guided tour, and downloadable PDF infographics with an optional location comparison report.

## Run locally

No package installation, API keys, or backend are required. Serve the repository root with any static HTTP server. For example:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000.

## GitHub Pages

[Open Salary Anatomy](https://jeffthomasiii.github.io/salary-anatomy/)

In the repository, navigate to **Settings → Pages**. Set the publishing source to **Deploy from a branch**, choose **main** and **/(root)**, and save. The application uses relative asset paths so it works under a GitHub Pages repository URL without modifications.

## Project structure

- `index.html` — app interface and core styling
- `app.js` — salary calculator and infographic
- `compare.js`, `compare.css` — comparison interface
- `tax-data.js`, `estimate.js` — tax data and estimation model
- `export.js` — client-side PDF
- `onboarding.js`, `onboarding.css` — tour and terms of use
- `tests/location-estimate.test.cjs` — regression and consistency tests
- `TAX_DATA.md` — estimation limitations and maintenance notes

## Testing

```sh
node tests/location-estimate.test.cjs
```

## Privacy and limitations

Salary inputs and comparisons are processed in the browser. The app does not use a salary database, remote calculation API or account system. Local storage remembers onboarding preferences. The location estimates are simplified educational planning scenarios, not tax-return calculations or a guarantee of actual withholding. See TAX_DATA.md for data dates, assumptions and limitations.

Migrated from the hosted Salary Anatomy application, version 8 (December 2026).

## License

Copyright © 2026 Jeff Thomas III. The source code is available under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/). See [LICENSE](LICENSE) for the licensing notice and additional public-app permission.

Everyone is welcome to use the publicly hosted application free of charge for its intended purpose, including at work, and to use their generated reports. Commercial redistribution, repackaging, resale, monetization of derivative software, or commercial hosting of copies requires separate permission. The source is source-available, not open source under the standard definition.
