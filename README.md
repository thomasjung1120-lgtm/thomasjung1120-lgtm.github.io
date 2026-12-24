# thomas jung's website

Every page is a plain text file. On github.com, open a file, click the pencil, edit, then click "Commit changes". The site updates in a minute or two.

| to change | edit |
|---|---|
| about me text | `index.md` |
| email, links | `_config.yml` |
| a project | its file in `_projects/` |
| animations and buttons | `assets/interactions.js` (each effect is its own block) |
| colours, font, spacing | `assets/style.css` (colours are the first two lines) |

Capitals are fine to type. The site shows everything in lowercase.

## Add a project

1. In `_projects/`, create a file such as `my-project.md`. The file name becomes the web address.
2. Paste this and fill it in:

```
---
title: my project
summary: one sentence for the projects list.
date_label: 2027
status: in progress
order: 3
photo: /images/my-project/cover.jpg
---

short summary paragraph.

## process

## problems and solutions

## results

## build log

### jan 12, 2027

what i did today.
```

`order` sets the position in the list (1 is the top). Put new build log entries above older ones.

`next-project.md` is the "coming soon" placeholder. Delete it when you don't need it.

## Add photos

Upload to a folder in `images/`, then write this where the photo should go:

`![what the photo shows](/images/my-project/photo.jpg)`

Keep photos under about 1 MB so pages load quickly.

## Resume

The resume is not on the site. "request resume" on the home page opens an email to you. The wording is in `_layouts/home.html`. Do not upload the pdf here: this repository is public.

## For Claude

Jekyll site on GitHub Pages, no plugins or theme. Keep it minimal: one column, one accent colour. The interactions live in `assets/interactions.js`; do not add more unless asked, and keep them working with a keyboard, on phones and with reduced motion. Lowercase comes from CSS. Never invent project results or log entries.
