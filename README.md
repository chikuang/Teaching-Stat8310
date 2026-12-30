# STAT 8310 - Bayesian Data Analysis

November 1, 2026

**Chi-Kuang Yeh**\
*Georgia State University*

## Description

This is the repo for the course STAT 8310 - Bayesian Data Analysis
offered at Georgia State University in Spring 2027.

Course website: <https://chikuang.github.io/teaching/2027S_stat8310/>

The `2027S` branch starts from the previous offering. Dates and course
arrangements are tentative.

## Build and publish

Run `quarto render --to pdf`, then `quarto render --to html --no-clean`
from this directory to retain both formats in `_book/`. The project uses
frozen results for unchanged chapters. Publish `_book/` to
`teaching/2027S_stat8310/` in `chikuang/chikuang.github.io`.

## Navigation links

The homepage topic table links to all planned chapters and appendices.
Course references, topic roadmaps, software documentation, and project
resources are clickable in HTML and PDF. Local links use chapter `.qmd`
files so both formats resolve their own destinations.

## PDF style

The PDF follows the STAT 8670 / STAT 8561 course-note layout: a
dedicated cover, section headings, running course/section headers, and
linked course footers. `pdf-page-style.tex` uses darker Cosmo blues
(`#1D5FA6`, `#163E68`, `#3B5F85`) for legibility on white.
`pdf-environments.tex` and the PDF-only Lua filters provide coloured,
breakable theorem/example boxes and wrapped code listings. HTML keeps
the existing Cosmo theme.

## HTML code folding

R code is collapsed by default. Click **Show R code** to expand an
executable example and click again to collapse it. Static R/JAGS
snippets use **Show code**. Quarto’s native disclosure controls support
keyboard access and use the course’s Cosmo-blue palette. Results and
figures are displayed outside the folded code, in pale blue output
panels with a visible **Output** label and a darker left border.

Use the chapter controls to expand or collapse all code and adjust the
text size of code and console output. Use Quarto IDs such as
`{#exm-rate-comparison}` and cite them with `@exm-rate-comparison`.
The chapter source contains the title as a heading inside each numbered
block. Quarto numbers examples, definitions, theorems and algorithms.

## HTML lecture slides

The homepage includes the generated directory from `_slides/_list.md`.
Edit the chapter slides in `lectures.txt`, `simulation.txt` and `models.txt`.
Each deck starts with a single hash heading. A line beginning with a colon
starts an outline section. Each following line represents one slide, with
a vertical bar separating fields. The final page poses a question.

The ordered sessions in _slides/sessions.txt determine lecture numbers.
The filenames remain stable for bookmarked links. Each session header
contains a title and the first heading of each of the two teaching
blocks, separated by vertical bars. The first new slide is the warm-up.
The remaining new slides follow the shared material and end in a question.

For each teaching or practice slide, _slides/steps.txt lists the heading,
an optional section anchor in the notes and three steps. Use vertical bars
between these fields. Keep headings unique across all lectures.

Each entry in _slides/guides.txt supplies four definitions, the heading
after which to place a figure, its accessible description and three
worked steps. The figures use ggplot2 and ragg in _slides/figures.R. The notes
use the same files in lectures/figures. Keep the Quarto figure IDs in
the form fig-read-NAME so the Notes link can open the matching figure.
Press N for notation or G for the illustrated example on any lecture
page. Escape closes the reference panel without changing slides.

Generate all statistical charts with ggplot2 and give each one a legend.
The two concept diagrams are built in _slides/diagrams.R.
The interactive plots in _slides/demos.R use svglite and jsonlite to bundle
each slider setting as a vector graphic. Each lecture loads only its own
bundles from lectures/plots. For plots without an embedded key, the notes
and lecture viewer share the entries in _slides/plot-keys.json.

The builder writes each lecture and also combines its complete sequence
of slides into the chapter deck after a clickable chapter index. Press O
for the current deck's outline. Keep the chapter order, status and dates
in the Planned Topics table in index.qmd. The same rows generate the web
directory and the PDF links.

The GSU mark comes from the instructor’s website. The
[Sleepimon logo](https://raw.githubusercontent.com/sleepimon/.github/main/profile/assets/sleepimon.jpg)
is bundled with the slides for offline use.

The examples run with R, JAGS, rjags and coda. The build uses Node and KaTeX
for local equation typesetting. No external slide server is needed.

```sh
npm ci --prefix _slides --ignore-scripts
node _slides/build.mjs
quarto render --to pdf --no-clean
quarto render --to html --no-clean
```

Publish the complete book including the lectures directory. Arrow keys
navigate, O opens the outline and F toggles full screen. The page number
returns to the matching lecture on the homepage. The Notes link opens
the corresponding chapter or numbered example in a separate tab.
