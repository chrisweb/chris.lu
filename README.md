<a href="https://chris.lu">
  <img src=".github/banner.webp" alt="chris.lu banner: an 80s style landscape with a road, palm trees and a city in front of the sunset" />
</a>

# chris.lu

Hello World! 👋

This repository contains the source code for my blog ([chris.lu](https://chris.lu))

On [chris.lu](https://chris.lu), you will find my tutorials and can learn more about me

## Technologies used

During development, I wrote a ["Next.js static first starterkit" tutorial](https://chris.lu/web_development/tutorials/next-js-static-first-mdx-starterkit) showcasing the technologies used in this blog. My favorite approach when working with Next.js is to start with a static core, later you can add dynamic islands where necessary.

* [Next.js](https://nextjs.org/) (App Router and Turbopack) and [React](https://react.dev/) (with the React Compiler)
* [TypeScript](https://www.typescriptlang.org/), also for the links between pages (typed routes)
* [MDX](https://mdxjs.com/) for the content
* [three.js](https://threejs.org/) and [react-three-fiber](https://github.com/pmndrs/react-three-fiber) for the header animation
* [ESLint](https://eslint.org/) (flat config) for the code and the content
* [Vercel](https://vercel.com/) for the hosting

### Content & MDX

There is no CMS, the articles (and most other pages) are MDX files in the `app/` directory. I added MDX support using **@next/mdx** and these plugins (the configuration is in [next.config.ts](next.config.ts) and [lib/mdx](lib/mdx)):

* **Remark plugins**: `remark-frontmatter`, `remark-mdx-frontmatter`, [remark-table-of-contents](https://github.com/chrisweb/remark-table-of-contents) (my own), `remark-gfm`
* **Rehype plugins**: `rehype-pretty-code` (code highlighting using [shiki](https://shiki.style/)), `rehype-slug`, `rehype-mdx-import-media`, `rehype-autolink-headings`, [rehype-github-alerts](https://github.com/chrisweb/rehype-github-alerts) (my own)

### Header animation

I had a lot of fun doing my 80s style [WebGL](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API) header animation (the source is in [components/neonRoad](components/neonRoad)), to see it visit [chris.lu](https://chris.lu) and press start:

* the ground, the sun and the city are drawn in code instead of using images, the mountains are different on every visit
* the road reflects the scene, the palm trees move in the wind and the windows of the city light up one after the other
* it only gets loaded after you press start, a loading screen shows the progress
* it pauses when you scroll away and lowers its resolution on slow devices
* if a browser can't display it, then you will see a static image instead

### Music player

On the top right there is a jukebox like music player, in a wide window you also see the waveform of the song, click on it (or drag it) to jump to another position. The songs are made by some amazing artists, you will find all of them in the [music credits](public/assets/music/CREDITS.txt).

### My own packages

I use this blog to test the beta versions of my open source packages in a real project:

| Package                                                                          | What it does on chris.lu                                                            |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [web-audio-api-player](https://github.com/chrisweb/web-audio-api-player)         | plays the music                                                                     |
| [waveform-visualizer](https://github.com/chrisweb/waveform-visualizer)           | draws the waveform of the song                                                      |
| [waveform-data-generator](https://github.com/chrisweb/waveform-data-generator)   | creates the data for the waveforms (not a dependency, the data is part of the code) |
| [remark-table-of-contents](https://github.com/chrisweb/remark-table-of-contents) | creates the table of contents of the articles                                       |
| [rehype-github-alerts](https://github.com/chrisweb/rehype-github-alerts)         | adds alerts (notes, tips, warnings) like the ones on GitHub                         |

## Quick Start

You need **Node.js** >= 22.13.0 (to check your version use `node -v`) and **npm** (comes with Node.js), there are no environment variables to set.

1. Clone the repository:
   ```bash
   git clone https://github.com/chrisweb/chris.lu.git
   cd chris.lu
   ```

1. Install the dependencies:
   ```bash
   npm i
   ```

1. Start the development server:
   ```bash
   npm run dev
   ```

1. Open <http://localhost:3000> in your browser

### Troubleshooting

* **Port already in use**: use another port with `npm run dev -- -p 3001`
* **"Cannot find module" after removing a dependency**: stop the development server, delete the `.next/dev` directory and start it again

## Commands

| Command                | What it does                                                       |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run dev`          | starts the development server                                      |
| `npm run dev-ssl`      | same, but using https (Next.js creates a self signed certificate)  |
| `npm run build`        | creates the production build, it does NOT lint                     |
| `npm start`            | starts the production build                                        |
| `npm run lint`         | checks the code and the content, use it before every commit        |
| `npm run lint-fix`     | same, but also fixes what can be fixed automatically               |
| `npm run lint-nocache` | lints without the cache, in case the result looks wrong            |
| `npm run check-urls`   | searches for dead links in the content, I use it from time to time |

## Creating content

1. Create a directory in `app/web_development/posts/` or `app/web_development/tutorials/` (its name will be the URL) and add a `page.mdx` file
1. Add the frontmatter at the top of the file:
   ```yaml
   ---
   title: Your post title
   description: A short description, search engines will display it
   keywords: ['keyword', 'another keyword']
   published: 2027-01-01T10:00:00.000Z
   modified: 2027-01-01T10:00:00.000Z
   permalink: https://chris.lu/web_development/posts/your-post
   section: Web development
   ---
   ```
1. Below the frontmatter, export the `metadata` (it is easiest to copy that part from an existing article)
1. Add the `%toc%` placeholder where you want the table of contents to appear
1. Put the images in `public/assets/images/` and use a relative path to display them: `![description](../../../../public/assets/images/your-image.png)`
1. For the image that social networks display, add an entry to [shared/image-info.ts](shared/image-info.ts) or put an `opengraph-image.tsx` next to your page

More details about the architecture (and why some things are the way they are) are in the [CLAUDE.md](CLAUDE.md), it is meant for AI agents but is useful for humans too.

## Feedback & bug reports

If you have feedback or want to discuss something, please use the [chris.lu github discussions](https://github.com/chrisweb/chris.lu/discussions), and if you find a bug, please report it using the [github issues](https://github.com/chrisweb/chris.lu/issues)

You want to fix something yourself? The [contributing guide](CONTRIBUTING.md) explains how.

## License

The code is licensed under MIT, the written content under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (see the [license document](LICENSE)). The songs have their own licenses, they are listed in the [music credits](public/assets/music/CREDITS.txt).
