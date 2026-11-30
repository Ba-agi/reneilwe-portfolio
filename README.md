# The Reneilwe Experience: portfolio website

A plain website: no build step, no installs. Upload this whole folder to any web host and it works.

## What is in the folder

| File / folder     | What it is                                                              |
|-------------------|-------------------------------------------------------------------------|
| `index.html`      | The page itself: every section's structure and most of the wording       |
| `css/styles.css`  | All the styling: colours, fonts, layout, animation                       |
| `js/content.js`   | The editable data: activations, social posts, CV details, case studies   |
| `js/app.js`       | The behaviour: 3D character, map, scrolling effects                      |
| `js/geo.js`       | Map data for the globe on the landing                                    |
| `assets/`         | All images, videos, the 3D character and the CV PDF                      |

## Put it online (pick one)

**Netlify Drop (quickest, free)**
1. Go to https://app.netlify.com/drop
2. Drag the `reneilwe-portfolio` folder onto the page.
3. You get a live link in about a minute. Create a free account to keep it and to rename the link.

**GitHub Pages (free, keeps a history of every change)**
1. Create a GitHub account and a new public repository.
2. Upload everything inside this folder (so `index.html` is at the top level).
3. Settings > Pages > Source: "Deploy from a branch", branch `main`, folder `/ (root)`.

**Any other host** (Vercel, Cloudflare Pages, cPanel, etc.): upload the folder contents so `index.html` sits at the root.

## Common edits

Open the file in any text editor (Notepad, VS Code), change the text between the quotes or tags, save, re-upload.

| To change...                                   | Edit...                                                        |
|------------------------------------------------|----------------------------------------------------------------|
| Landing name, tagline, buttons                 | `index.html`, search for `id="top"`                            |
| Digital Desk chapter headlines and text        | `index.html`, search for `id="digital-desk"`                   |
| Contact email, LinkedIn, Instagram, TikTok     | `index.html`, search for `id="contact"`                        |
| Education, experience, certifications, tools   | `js/content.js`, search for `cv:`                              |
| Brand activations (events, dates, photos)      | `js/content.js`, search for `activations`                      |
| Social Mode videos and captions                | `js/content.js`, search for `social`                           |
| Marketing DNA thoughts and evidence            | `js/content.js`, search for `dna:`                             |
| The CV download                                | Replace `assets/documents/Reneilwe_Moagi_CV.pdf` (same name)   |
| A photo                                        | Replace the file in `assets/` using the same file name         |
| Brand pink / background white                  | `css/styles.css`, search for `--pink` and `--paper`            |
| Map location                                   | `js/app.js`, search for `Auckland Park`                        |

After editing: with Netlify, drag the folder onto your site's "Deploys" page again. With GitHub Pages, upload the changed file to the repository.

## Notes

- The page needs an internet connection for its fonts (Google Fonts) and the 3D library (three.js from a public CDN).
- Opening `index.html` by double-clicking works for a quick look, but the 3D character only loads when the folder is served by a web host.
