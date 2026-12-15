# Kory's Dashboards (hub)

A static landing page that lists every dashboard as a card. Live at https://keadlekory-art.github.io/

Everything on the page comes from **dashboards.json**. Adding a dashboard means adding one entry.

## Add a dashboard

Open `dashboards.json` and add an object to the `dashboards` array:

```json
{
  "name": "My New Dashboard",
  "description": "One or two sentences about what it shows.",
  "url": "https://example.com/my-dashboard",
  "category": "Dashboards",
  "bot": "Research Director",
  "icon": "📊",
  "updated": "2026-12-14",
  "access": "public"
}
```

| Field | Meaning |
|---|---|
| name | Card title |
| description | Short summary |
| url | Real link. Other sites open in a new tab |
| category | Group heading and filter chip. Use an existing one or invent a new one: new categories appear automatically |
| bot | Managing bot, shown as "Managed by ..." |
| icon | One emoji |
| updated | `YYYY-MM-DD`. Cards are sorted newest first within a category |
| access | Optional. `public` or `private` (shows a "Sign-in required" lock badge) |

To give a new category a description, add `{ "id": "My Category", "description": "..." }` to the `categories` array. That array also sets the display order.

## Publish

```bash
git add -A && git commit -m "Add <dashboard name>" && git push
```

GitHub Pages rebuilds in about a minute.

## Run locally

The page loads dashboards.json with fetch, so serve it over http:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Files

- `index.html`: page structure
- `css/style.css`: dark theme (matches the Grok Dashboard)
- `js/app.js`: renders cards, category chips and search (press `/` to focus search)
- `dashboards.json`: the data
