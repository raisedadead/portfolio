# AGENTS.md

This file holds the durable rules for this project. Before you work on a topic, read its guide in `docs/agents/`.

## Rules

- Keep this file to durable project decisions. Put topic detail in a guide in `docs/agents/`.
- Do not repeat global instructions, code-derived facts, version details, or incident history.
- Follow the existing directory structure. Store an asset with similar assets.
- Do not add output folders, galleries, reports, or duplicate guides unless the operator asks.
- Remove temporary work after use.
- The site is a comic book: inked panels, halftone dots, and a story where a superhero fights bugs and vulnerabilities.
- When you polish the site, keep the superhero, the comic lettering, and the brand palette of orange, peach, teal, and mint.
- Reuse the shared panels, cards, buttons, and chips in `src/components/comic/` and `src/styles/global.css`. Use the mint button only for the main action of a view.
- “Book a meeting” is the mint button. A link to another page (`PageLink`) is the same button in cream, with small words on a tag. A sound burst (`sound-button`) acts on the page, and an editor’s note (`editor-note`) is a small aside. Always keep a plain word that tells where it leads.
- Load art, sound, and third-party scripts only when the visitor needs them.

## Topic guides

- [Tooling](docs/agents/tooling.md): run, build, test, lint, or deploy the site.
- [Cloudflare](docs/agents/cloudflare.md): change `cloudflare.config.ts`, bindings, previews, builds, or deploys.
- [EmDash](docs/agents/emdash.md): change EmDash config, content, media, or the admin.
- [Article covers](docs/agents/article-covers.md): create or replace an article cover.
- [Story art](docs/agents/story-art.md): draw or change a picture of the comic.
