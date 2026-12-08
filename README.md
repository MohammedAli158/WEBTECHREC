# Record Lab — Web Technologies Record Simulator

A static, browser-side record generator based on the supplied Web Technologies laboratory record and the supplied 15-program source archive.

## Features

- Collects student identity and course details, then uses them across the record.
- Replaces placeholder values found in the program archive, including form fields, sample student records, marks, file content, MongoDB database names, collection names and the MongoDB URI.
- Generates a new random seed for every submission. It varies non-technical phrasing and section labels, selects alternate greeting/message wording, and creates a fresh sample lucky number.
- Exports an editable Word (`.docx`) record and a personalized source-code ZIP.
- Reuses the 19 output screenshots from the supplied reference DOCX.
- Runs entirely in the browser. No API, server, database, login, or environment variables are required for generation.
- Includes a local copy of JSZip, so no runtime CDN connection is needed.

## Local development

Requirements: Node.js 20 or newer.

```bash
npm run dev
```

Open `http://localhost:4173`.

## Production build

```bash
npm run build
npm run preview
```

The static website is copied to `dist/`.

## Deploy to Cloudflare Pages

Connect this repository to Cloudflare Pages and use:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` |
| Environment variables | None |

You can also upload the contents of `dist/` directly to Cloudflare Pages after running the build locally.

## How randomization works

Every click on **Generate record** creates a fresh seed (using Web Crypto where available). A seeded generator selects alternate phrasing, headings, greetings and sample messages, and creates a new random example value for Program 4. Program logic and technical requirements are kept intact. Program 4 retains `Math.random()` in its generated code, so the lucky value changes again when the code is executed.

The goal is controlled wording variation: the record can differ across generations for identical student details, while the concepts demonstrated by each experiment remain the same.

## Privacy and credentials

- Student details are processed locally in the open browser tab. There is no backend request and no analytics integration.
- The app does not save profile details. It stores only the previous sample lucky number locally so consecutive generations do not repeat it.
- The MongoDB URI is embedded in the exported program source because the sample database programs require it. The default is a local MongoDB URI. Do not enter production credentials or publish an export containing a real database password.
- Use a demonstration password in the form; never enter a personal account password.

## Source layout

```text
index.html
src/
  main.js
  styles.css
  core/
    variation.js
    placeholders.js
    generate-docx.js
    generate-zip.js
  data/
    catalog.json
images/               # reference output screenshots
_headers               # basic response headers for Cloudflare Pages
vendor/
  jszip.min.js
scripts/
  build.mjs
  serve.mjs
```

`src/data/catalog.json` contains metadata extracted from the Word record and source files extracted from the supplied ZIP. The entered data is never uploaded by Record Lab.
