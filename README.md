# b-log

b-log 用 Markdown 和 JSON 管理文章。GitHub Actions 產生靜態頁，主站使用 Cloudflare Workers Static Assets，影音優先從 20i 讀取。詳見[部署與 MCP 發文流程](docs/cloudflare-workers.md)。

## Repository layout

- `index.html` - homepage with featured article, stream, and widgets.
- `post.html` - article page template used to generate static article routes.
- `assets/styles.css` - theme styles (light and dark friendly).
- `assets/main.js` - loader for posts, hero, taxonomy widgets, and article utilities.
- `content/posts/` - Markdown sources (`<slug>.md`).
- `data/posts.json` - catalog consumed by the site and agents.
- `feed.json` - JSON Feed mirror for RSS readers.
- `agent.md` - operating manual for AI collaborators.

## Post metadata schema

Add objects to `data/posts.json` with the following keys:

```json
{
  "slug": "stack-blueprint",
  "title": "Blueprint: Launching b-log on GitHub Pages",
  "summary": "Short teaser for the homepage stream.",
  "category": "Playbook",
  "author": "Jason Chien",
  "publishedAt": "2025-10-16T00:00:00.000Z",
  "updatedAt": "2025-10-16T00:00:00.000Z",
  "readingTime": "3 min",
  "tags": ["guides", "github-pages", "automation"],
  "accentColor": "#1d9bf0",
  "coverImage": "assets/covers/stack-blueprint.jpg"
}
```

Only `slug`, `title`, `summary`, `category`, `author`, `publishedAt`, and `tags` are required. `accentColor` controls the gradient hero if no `coverImage` is supplied.

## Getting started

1. Fork or clone the repository.
2. Install dependencies with `npm install --no-package-lock` on Node.js 24.
3. Run `npm run build:site` to generate the assets in `dist/site` and the sidebar Worker in `dist/worker`. Verify the combined pages with `npm run test:site`.
4. Preview locally with `npx wrangler dev --config dist/worker/wrangler.json`. The media routes run separately.

## Create a post

1. Duplicate a metadata object in `data/posts.json` with a new slug.
2. Write `content/posts/<slug>.md` in GitHub-flavoured Markdown.
3. Optional: add `coverImage` or tweak `accentColor` for custom hero styling.
4. Update `feed.json` to keep the feed in sync.
5. Commit the Markdown, JSON, and feed together.

## Customize the theme

- Adjust typography, spacing, or layout in `assets/styles.css`.
- Extend the sidebar by adding new widgets to `index.html` and `post.html`.
- Override hero gradients per post via the `accentColor` field.

## Automate with AI

Share `agent.md` with your co-author bot. It describes:

- Naming conventions and markdown formatting.
- Required metadata fields and ordering.
- How to keep the feed and catalog aligned.

Review diffs before merging to keep the repo clean and auditable.
