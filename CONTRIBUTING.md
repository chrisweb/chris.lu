# Contributing to chris.lu

## contributing (help / PRs appreciated 😊)

this is my personal blog, but if you found a typo, outdated information, a dead link or a bug, then your help is very welcome. If you have an idea for a new article or a bigger change, please start a [discussion](https://github.com/chrisweb/chris.lu/discussions) first, before you put a lot of work into it

please first open a ticket on the [github issues page](https://github.com/chrisweb/chris.lu/issues) of this project and explain what fix or improvement you want to provide (remember the github ticket number, you will need it for the commit message later on). For a small fix like a typo you don't need a ticket, just open a pull request

go to the [github page of this project](https://github.com/chrisweb/chris.lu) and hit the fork button (uncheck "Copy the `main` branch only"), then clone your fork:

```shell
git clone https://github.com/YOUR_GITHUB_USER/chris.lu.git
```

the work on the next release happens in the `preview` branch, start your changes from there:

```shell
git checkout preview
```

when you are done, run the linting and the build and have a look at your changes in the browser (see below), then commit them (if your commit is related to a ticket, start your commit message with "#TICKET_NUMBER", this will "link" the commit to the ticket)

```shell
git commit -m "#TICKET_NUMBER commit message"
```

now open the github page of your fork and hit the pull request button, the pull request goes into the `preview` branch (`main` is what is live on [chris.lu](https://chris.lu))

## development: setup

install a current version of [Node.js](https://nodejs.org) (22.13.0 or newer), then install the dependencies and start the development server:

```shell
npm ci
npm run dev
```

the [README](README.md) has a list of all commands and some help if something does not work

## development: linting

```shell
npm run lint
```

it checks the code and the articles (`npm run lint-fix` fixes what it can). There must be no errors, there are a few known warnings, please don't add new ones. It also checks the code style: 4 spaces, single quotes and no semicolons

## development: build

```shell
npm run build
```

the build also checks the types, but it does not run the linting

## development: testing

there are no automated tests, so please check your changes in the browser, at least on the size of a phone and of a desktop screen

if you changed the header animation (`components/neonRoad`) or updated three.js:

* press start and compare the scene with the static image that is visible before you press start, a three.js update can change the colors without any error
* if the scene looks different on purpose, then the static image (`public/assets/images/neonroad/fallback.png`) needs to be updated too
* check it in more than one browser

## articles

each article is a `page.mdx` file in `app/web_development`, the [README explains how to create one](README.md#creating-content)

* if you update an article, then also update the `modified` date at the top of the file
* some tutorials are about an older version of a tool on purpose (for example Next.js 15 or ESLint 9), fixes are welcome, but please don't update those to a newer version, they are for readers who still use the older one
* if you add or change links, then run `npm run check-urls` to find dead ones

## dependencies

* use exact versions (no `^` or `~`) and commit the `package-lock.json` together with the `package.json`
* please don't use `npm audit fix` or `overrides`, update the package that causes the problem instead
* some packages need to get updated together: `next` with all `@next/*` packages, `react` with `react-dom` and `@react-three/fiber`, `three` with `postprocessing`
* if you found a problem in one of [my own packages](README.md#my-own-packages), then please open the ticket in the repository of that package

## license

the code of this repository is licensed under MIT, the written content under CC BY-NC-SA 4.0 (see the [license document](LICENSE)), the same applies to your contributions
