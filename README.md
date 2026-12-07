# Personal portfolio

A lightweight personal portfolio for the SITE 1101 individual project at ADA University. It is built with plain HTML, CSS, and JavaScript, with no build step or external JavaScript dependencies, and can be published on GitHub Pages.

## Pages

- `index.html` — introduction and a preview of the three course projects.
- `about.html` — student background and an interactive field-notes exercise. Answers are saved in the visitor's browser; detected person names in the first answer are searched on Wikipedia and Openverse.
- `projects.html` — Project 1, Hour of Code, and Robotics.
- `uppgrader.html` — the Uppgrader wheel, token earners, and aesthetic collection.
- `assets/` — styles, the site script, original SVG illustrations, project photos, and the authorized portrait-hover audio recording.

The default portfolio presentation uses a restrained black-and-white editorial layout. Unlocked Uppgrader designs remain available as alternate looks.

**Uppgrader** is a fictional style-drop game. It starts with 3 tokens; choose a 1-, 2-, or 3-token wager. Win chances are 20%, 27%, and 50%, respectively. The stationary full-circle dial shows the success chance as a green sector; a clockwise-spinning pointer must stop in green to win. A win opens a second, case-style reel that awards one unowned design, with a celebratory animation and synthesized chime. There are 13 original themes: Rare Neo-brutalism, Pixel art, and Voxel Workshop; Epic Y2K, Wabi-sabi, Neon Coastline, and Heartline RPG; Mythic Ethereal, Bohemian, Cinder Crown, and Aether Arena; Legendary Synthwave and Final Chamber. Initial drop odds are Rare 56%, Epic 28%, Mythic 14%, and Legendary 2%; available odds adjust as designs are unlocked. Each new design can be equipped immediately from the case reveal or later from the collection. Equipping a look changes the portfolio's typography, layout, shapes, and visual style. The game-inspired themes use original names and artwork with broad genre cues, not copied game assets or interfaces.

Earn 1 token for each minute the website is open, or use the Token clicker to earn 1 token per 50 clicks. Enter `HESOYAM` in the secret code field on Uppgrader to add 150 tokens; it no longer unlocks designs. The balance, clicker progress, unlocked designs, and equipped theme are saved in local storage. Passive timer progress lasts for the current browser tab session and does not accrue while the site is closed. At zero tokens, the Home page project previews are locked until you earn more. No real money or prizes are involved.

## Before publishing

- Review the home-page portrait and its `alt` text before publishing.
- Hovering over the home-page portrait plays `assets/erika_phonk.mp3` and stops and rewinds it when the pointer leaves. Some browsers may block sound until the visitor interacts with the page.
- The project detail page includes photos for the gates, Hour of Code, and robotics projects; the home-page previews still use original illustrations.
- Review the project descriptions and add any remaining public project links.
- Preview all pages on desktop and mobile, and check that every image and link works.

The About-page field-notes answers are stored in the current browser and are not published. To find a related image, only a detected person's name from the first answer is searched on Wikipedia and Openverse. Image credits link to their source and license; a Google Images search link is provided if neither service finds an image.

## Preview locally

Open `index.html` in a browser, or use the VS Code Live Server extension. No install or build command is required.

## Publish with GitHub Pages

This repository is named `balenciaga-gucci.github.io`, so GitHub Pages can serve it at `https://balenciaga-gucci.github.io/` after Pages is enabled for the repository. In GitHub, open **Settings → Pages**, choose the `main` branch and `/ (root)` as the publishing source, and save. Push your site files to the `main` branch first.
