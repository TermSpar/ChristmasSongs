# Weihnachtslieder

A Christmas songbook website: a cover with the list of carols, and one tabbed page per carol.
It is plain HTML, CSS and JavaScript, with no build step, so GitHub Pages can serve it as it is.

## Folder layout

```
index.html              the only page; every song is shown inside it
data/songs.json         the list of songs and everything shown about them
assets/css/style.css    the look
assets/js/songbook.js   draws the tabs, cover and song pages from songs.json
assets/fonts/           Fraktur and serif fonts
assets/img/             paintings (cover and song pictures)
scores/<song>/          the sheet music for each song
downloads/              the printable PDF songbook
```

Each song has its own address, for example `…/index.html#gaudete`; a song's harmony version is at `…/index.html#gaudete-harmony`.

## Add a song

1. Make a folder `scores/<slug>/`, where `<slug>` is a short lower-case name with hyphens
   (for example `scores/adeste-fideles/`), and put the score in it:
   - `score.svg` (or `.png` / `.jpg`): the music
   - `score-phone.svg` (optional): a narrower version for phones
2. If the song has a picture, put it in `assets/img/`.
3. Add an entry to the `songs` list in `data/songs.json`, where it should appear in the tabs:

```json
{
  "slug": "adeste-fideles",
  "title": "Adeste fideles",
  "tab": "Adeste",
  "color": "burgundy",
  "picture": "nativity.jpg",
  "scores": [{ "src": "score.svg", "phone": "score-phone.svg" }],
  "credits": { "words": "John Francis Wade, 1751", "music": "John Francis Wade" }
}
```

That is all: the tab, the cover's contents list and the previous/next links update themselves.

### Song fields

| Field      | Needed | Meaning |
|------------|--------|---------|
| `slug`     | yes    | the folder name under `scores/` and the page address |
| `title`    | yes    | the heading |
| `tab`      | no     | a shorter name for the tab (defaults to the title) |
| `color`    | no     | title colour: `burgundy`, `green` or `navy` |
| `subtitle` | no     | a line under the title |
| `picture`  | no     | an image file in `assets/img/` |
| `style`    | no     | `chant` for square-note chant (narrower score) |
| `scores`   | yes    | one or more scores, shown in order; each has `src`, and may have `phone`, `label` (a heading above it) and `alt`; a picture score can instead have `phoneStrips` (`src` with `{n}`, `count`): smaller pieces shown one under another on phones |
| `verses`   | no     | extra verses printed under the score: `start` (first verse number), `lines` (pairs of lines), `after` (a closing line); `*text*` is set in italics |
| `note`     | no     | an italic note under the score |
| `credits`  | no     | `{ "words": …, "music": … }` or `{ "wordsAndMusic": … }` |
| `pdf` | optional: path of this song's pages from the full PDF, offered as a download |
| `harmony`  | no     | a second version shown as its own tab on the song page (address `#<slug>-harmony`): `label`, `scores`, optional `note` and `verses` (same form as above), and for chant an optional `drone` (`src`, `pitch`, `text`) |

The cover title, painting, Spotify playlist and PDF link are set at the top of `songs.json`.

## Publish on GitHub Pages

1. Upload everything in this folder to the repository, keeping the folders
   (drag the folders onto the GitHub upload page).
2. **Settings → Pages**: *Deploy from a branch*, `main`, `/ (root)`.

The `.nojekyll` file tells GitHub Pages to serve the files exactly as they are.

## Viewing it on your own computer

Because the page reads `data/songs.json`, opening `index.html` straight from disk will not load
the songs in most browsers. Run a small local server in this folder instead:

```
python3 -m http.server
```

and open <http://localhost:8000>.
