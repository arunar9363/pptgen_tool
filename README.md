# PPT-Gen tool

Turn Markdown files into editable PowerPoint presentations. Build a deck from notes or reports, review the slides in your browser, and download a widescreen `.pptx`.

## Quick start

You’ll need **Node.js 18 or later** and **npm**. Clone the repository, then run these commands from its root directory.

```sh
npm ci --prefix backend
npm start
```

Open the app in your browser. [Open PPT-Gen tool](http://localhost:3000)

**Build PPT** runs on the app server and uses the Markdown you provide. Drafts are saved in the current browser.

## Build a presentation

1. Click **Select .md file**, drop a Markdown file into the workspace, or paste text in the **Markdown** tab. Use **Load example** to try it with sample content.
2. Choose **Editorial**, **Ledger**, or **After hours** in the **Deck** tab. You can also set the audience and target slide count.
3. Click **Build PPT**. The app builds the slides and downloads the PowerPoint file.
4. To revise the result, open the **Slides** view and use the **Slide** tab to edit titles, text, and speaker notes. Add, duplicate, reorder, or delete slides, then click **Export PowerPoint** for an updated file.

Markdown uploads support files up to **5 MB**. The editor supports decks of up to **30 slides**. The final slide count depends on the headings, text, and tables in your document.

### Example Markdown

```markdown
# Release readiness

## What’s ready

- The changes passed acceptance testing.
- The rollout checklist is complete.

## Rollout status

| Phase    | Status      |
| -------- | ----------- |
| Pilot    | Complete    |
| Rollout  | In progress |

## Next steps

- Review the pilot feedback.
- Confirm the rollout date.
```

Use `#` for the cover title and `##` for sections. The app turns paragraphs and lists into slide text and creates editable PowerPoint tables from Markdown tables.

## How it works

```mermaid
flowchart LR
    A["Markdown file or editor"] --> B["Parse Markdown with Marked"]
    B --> C["Preview and edit the slide plan"]
    C --> D["Export PowerPoint with PptxGenJS"]
```

Express serves the browser editor and the API. The editor sends Markdown to the server for parsing, then uses the returned slide plan for previews and export. During export, long slide titles are wrapped and sized to fit their text boxes.

## API

| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /api/health` | No body | JSON server status |
| `POST /api/plan` | Multipart form with an `mdFile` upload | JSON deck with a title and slides |
| `POST /api/export` | JSON with `deck` and an optional `theme` | Editable `.pptx` file |
| `POST /api/generate` | Markdown upload as `mdFile` or JSON with a `markdown` field | Groq-generated `.pptx` file |

For slide planning, optional `count` values are `6`, `10`, and `14`. Optional `audience` values are `general`, `executive`, `technical`, and `classroom`. For export, use `editorial`, `ledger`, or `afterhours` as the theme. The default is `editorial`.

The `/api/plan` endpoint also accepts a JSON body with a `markdown` field for Groq-assisted planning. To use that option or `/api/generate`, create `backend/.env` and set `GROQ_API_KEY`. Set `GROQ_MODEL` to choose a model. The default is `openai/gpt-oss-120b`.

## Project layout

| Path | Role |
| --- | --- |
| [`backend/server.js`](backend/server.js) | Express routes and static file serving |
| [`backend/markdownDeck.js`](backend/markdownDeck.js) | Markdown parsing and slide planning for **Build PPT** |
| [`backend/studioPptx.js`](backend/studioPptx.js) | PowerPoint export and slide layouts |
| [`frontend/public/`](frontend/public/) | Browser editor, styles, fonts, and slide previews |
| [`render.yaml`](render.yaml) | Render deployment configuration |

## License and author

PPT-Gen tool is released under the [MIT License](LICENSE). The bundled Instrument fonts use the SIL Open Font License. [Instrument Sans license](frontend/public/fonts/instrument-sans-OFL.txt) · [Instrument Serif license](frontend/public/fonts/instrument-serif-OFL.txt)

Built by [Arunn Pratap Singh](https://www.linkedin.com/in/arun-pratap-singh-944491292/).
