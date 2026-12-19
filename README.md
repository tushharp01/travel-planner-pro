# ✈️ Travel Planner Pro

A fast, private trip planner that runs entirely in your browser. Plan your itinerary, track your budget, build a packing list and keep notes, with **no backend, no sign-up and no dependencies**.

## Features

- **Multiple trips** with destination, dates, currency and total budget
- **Day-by-day itinerary** grouped by date and sorted by time, with place, category and cost
- **Budget tracker** with spent / remaining / planned totals, progress bar and per-category breakdown
- **Packing checklist** with progress and a one-click starter list
- **Notes** for bookings, addresses and ideas
- **Export / import** your data as JSON (backup or move between devices)
- **Print-friendly** layout for a paper copy
- **Light and dark mode**, responsive on phones
- Data is stored in your browser's `localStorage` and never leaves your device

## Quick start

No build step is needed.

1. Download or clone this repository
2. Open `index.html` in any modern browser

Or serve it locally:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Project structure

```
travel-planner-pro/
├── index.html   # markup and dialogs
├── style.css    # styling (light/dark, responsive, print)
├── app.js       # all application logic
├── README.md
├── LICENSE
└── .gitignore
```

## Publish to GitHub

```bash
cd travel-planner-pro
git init
git add .
git commit -m "Initial commit: Travel Planner Pro"
git branch -M main
git remote add origin https://github.com/<your-username>/travel-planner-pro.git
git push -u origin main
```

### Host it free with GitHub Pages

1. In your repository, go to **Settings → Pages**
2. Under **Build and deployment**, choose **Deploy from a branch**
3. Select branch `main` and folder `/ (root)`, then **Save**
4. After a minute your app is live at `https://<your-username>.github.io/travel-planner-pro/`

## Data and privacy

Everything is saved locally in your browser. Clearing site data removes your trips, so use **Export data** regularly to keep a backup. Use **Import data** to restore it.

## Roadmap ideas

- Drag-and-drop reordering of activities
- Map links for places
- Currency conversion
- Shareable read-only trip links
- PWA / offline install support

## Contributing

Issues and pull requests are welcome. Please keep the project dependency-free and test in both light and dark mode.

## License

Released under the [MIT License](LICENSE).
