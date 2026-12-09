# What do people use AI for?

A short data analysis presentation and its Colab notebook, built on the
[Anthropic Economic Index](https://huggingface.co/datasets/Anthropic/EconomicIndex) (release 2026-06-26, CC-BY).

- `ai_usage_breakdown.ipynb` — the analysis. Upload it to Colab and run all; it reads the data from the web.
- `index.html`, `css/`, `js/`, `data/` — the presentation. Plain HTML, CSS and JavaScript, no build step.
- `scripts/build_data.py` — turns the dataset and map boundaries into `data/deck.json` and `data/maps.json`.
- `scripts/capture.py` — screenshots every slide.

Run the presentation locally:

```bash
python3 -m http.server
```

Then open http://127.0.0.1:8000/. Arrow keys or space move between slides, number keys jump, `L` switches Korean and English.

Map boundaries: Natural Earth (public domain) and southkorea-maps (KOSTAT 2018).

## Deploy

Every push to `main` deploys to Cloudflare through `.github/workflows/deploy.yml`.
It needs the repository secret `CLOUDFLARE_API_TOKEN` and the variable `CLOUDFLARE_ACCOUNT_ID`.
