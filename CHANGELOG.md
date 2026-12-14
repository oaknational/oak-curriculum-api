# Changelog

## [1.4.1](https://github.com/oaknational/oak-curriculum-api/compare/v1.4.0...v1.4.1) (2026-12-14)

### Bug Fixes

* apply the subject allow-list to the unit summary ([2b64ac2](https://github.com/oaknational/oak-curriculum-api/commit/2b64ac22514beedf1845fb50f5fba5b2725f4c4f))

## [1.4.0](https://github.com/oaknational/oak-curriculum-api/compare/v1.3.3...v1.4.0) (2026-12-14)

### Features

* validate the unit filter as a slug from v1 ([6cb1665](https://github.com/oaknational/oak-curriculum-api/commit/6cb16651ba5ba719dd7bc1afb4e77085ff820d09))

## [1.3.3](https://github.com/oaknational/oak-curriculum-api/compare/v1.3.2...v1.3.3) (2026-12-14)

### Bug Fixes

* pass the unit filter as a GraphQL variable ([8dd7d18](https://github.com/oaknational/oak-curriculum-api/commit/8dd7d182917dfcd52b1bd5f5f0634e609aff84d1))

## [1.3.2](https://github.com/oaknational/oak-curriculum-api/compare/v1.3.1...v1.3.2) (2026-12-08)

### Bug Fixes

* stop a URL ssl param overriding the database CA ([a9d7749](https://github.com/oaknational/oak-curriculum-api/commit/a9d77499b2406148afaf394ef92ee37f87934534))

## [1.3.1](https://github.com/oaknational/oak-curriculum-api/compare/v1.3.0...v1.3.1) (2026-12-07)

### Bug Fixes

* connect directly to Postgres instead of Prisma Accelerate ([7e2d704](https://github.com/oaknational/oak-curriculum-api/commit/7e2d704db0603abdd16585551551c970d653c804))

## [1.3.0](https://github.com/oaknational/oak-curriculum-api/compare/v1.2.0...v1.3.0) (2026-11-27)

### Features

* add lesson guide to the lesson assets endpoints ([0536cf6](https://github.com/oaknational/oak-curriculum-api/commit/0536cf6680b6342336a36163b8f22b3c4efdc9ff))

## [1.2.0](https://github.com/oaknational/oak-curriculum-api/compare/v1.1.1...v1.2.0) (2026-11-27)

### Features

* add equipment to lesson summary ([c43f254](https://github.com/oaknational/oak-curriculum-api/commit/c43f2549c6c255d5cbdd296e61442a874fbe54e0))

### Bug Fixes

* correctly return 404 on no videos ([5e37c3f](https://github.com/oaknational/oak-curriculum-api/commit/5e37c3fbb54ab3511a0c191063426ea2e1ebef00))
* don't returning video when it's not available ([7eaac34](https://github.com/oaknational/oak-curriculum-api/commit/7eaac3480da323aff24cbe67a02bb7fea8a33f8c))

## [1.1.1](https://github.com/oaknational/oak-curriculum-api/compare/v1.1.0...v1.1.1) (2026-11-05)

### Bug Fixes

* run on node 24.22.2 and read ci node version from engines ([e4fba6e](https://github.com/oaknational/oak-curriculum-api/commit/e4fba6ec415991b8a365e5905c07a7a65d40e790))

## [1.1.0](https://github.com/oaknational/oak-curriculum-api/compare/v1.0.1...v1.1.0) (2026-09-30)

### Features

* redirect asset downloads to signed storage urls ([#338](https://github.com/oaknational/oak-curriculum-api/issues/338)) ([894173e](https://github.com/oaknational/oak-curriculum-api/commit/894173ed786260cfe6ac1cbc3a00ec9e6e535586))

## [1.0.1](https://github.com/oaknational/oak-curriculum-api/compare/v1.0.0...v1.0.1) (2026-09-18)

### Bug Fixes

* expose `link` and rate limit header on CORS ([86b5240](https://github.com/oaknational/oak-curriculum-api/commit/86b52400644cb872a1bdab0c335bc7d7bbc2913c))

## [1.0.0](https://github.com/oaknational/oak-curriculum-api/compare/v0.11.2...v1.0.0) (2026-09-15)

### ⚠ BREAKING CHANGES

* The API's URL major is bound to the package major, so 1.0.0 is
served at /api/v1. /api/v0 stays in place, frozen to fixes, and continues to
serve identical responses — no existing consumer needs to change anything today.

This is the deliberate 0.x to 1.0.0 move: the API leaves public alpha, and from
here a breaking change mints /api/v2 and freezes /api/v1 rather than changing a
live major in place.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>

### Features

* advertise /api/v1 as the successor to /api/v0 ([e1baeb6](https://github.com/oaknational/oak-curriculum-api/commit/e1baeb68476903affe449eac8cbddf5ec7420c10))
* serve the API at /api/v1 alongside the frozen /api/v0 ([a1fc931](https://github.com/oaknational/oak-curriculum-api/commit/a1fc93179bb299c3887c3280c6cdb1eee52148fa))

### Bug Fixes

* let a frozen document link to its successor ([8313e2e](https://github.com/oaknational/oak-curriculum-api/commit/8313e2e98897c848e5b532ec060fa52c77e583a0))
* pin a frozen major's OpenAPI version to when it was last current ([2fc1add](https://github.com/oaknational/oak-curriculum-api/commit/2fc1add50c6eb583feea583e1e81291f3580d654))

## [0.11.2](https://github.com/oaknational/oak-curriculum-api/compare/v0.11.1...v0.11.2) (2026-09-09)

### Bug Fixes

* we were missing child subjects from filters ([#357](https://github.com/oaknational/oak-curriculum-api/issues/357)) ([77ef3a6](https://github.com/oaknational/oak-curriculum-api/commit/77ef3a637696049f472a20b0397ef13a8ecddd81))

## [0.11.1](https://github.com/oaknational/oak-curriculum-api/compare/v0.11.0...v0.11.1) (2026-09-08)

### Bug Fixes

* some lesson assets from science were 404'ing ([#355](https://github.com/oaknational/oak-curriculum-api/issues/355)) ([900613f](https://github.com/oaknational/oak-curriculum-api/commit/900613fbff8735846f101ae2607c584ce7d0eac7))

## [0.11.0](https://github.com/oaknational/oak-openapi/compare/v0.10.0...v0.11.0) (2026-08-14)

### Features

* all video asset types now redirect to source ([820d707](https://github.com/oaknational/oak-openapi/commit/820d70773fee70a0d5f4b309b80b512b7ec66379))

## [0.10.0](https://github.com/oaknational/oak-openapi/compare/v0.9.0...v0.10.0) (2026-08-12)

### Features

* pagination on ks/subject/[assets|units] ([96b4990](https://github.com/oaknational/oak-openapi/commit/96b4990c3d4354e130842f71a5ca8fd5c5c078c5))

## [0.9.0](https://github.com/oaknational/oak-openapi/compare/v0.8.0...v0.9.0) (2026-08-12)

### Features

* remove /changelog endpoints in favour of GitHub Releases ([5bdec66](https://github.com/oaknational/oak-openapi/commit/5bdec66c08e28630cd38745161a198b88e7d1df8))

### Bug Fixes

* give valid example sequence slug ([2a512f5](https://github.com/oaknational/oak-openapi/commit/2a512f58b2c49bf92a483dac9426b95f78b8466b))
* mostly around the description for /keywords ([bc2d876](https://github.com/oaknational/oak-openapi/commit/bc2d876ff7aa520a92d390c5879a753fd725c2d3))
* provide non-restricted example lesson ([a938933](https://github.com/oaknational/oak-openapi/commit/a938933f1d2fa3c0e18baa51271b8045944c4e51))

<!-- Everything ABOVE this marker is generated by semantic-release on release,
     newest first. Do not edit it by hand.

     Everything BELOW is the hand-written historical record, migrated from the
     retired GET /changelog endpoint and preserved verbatim. semantic-release
     inserts new releases directly beneath the "# Changelog" title, so this
     marker and everything under it stays put. See docs/RELEASING.md. -->

## 0.7.0 (2026-05-21)

- `/subjects/{subject}` now exposes `ks4ProgrammeFactors.childSubject` for
  subjects split into child subjects at KS4 (currently science → biology,
  chemistry, combined-science, physics)
- Removed the per-sequence `ks4Options` field from `sequenceSlugs[]` in
  `/subjects`, `/subjects/{subject}`, and `/subjects/{subject}/sequences`
  responses; the variant is still encoded in the sequenceSlug suffix

## 0.6.0 (2026-02-19)

- Change to how blocked content is handled, using BAD_REQUEST & `.data.cause`
  instead of 451

## 0.5.0 (2025-03-06)

- PPTX used for slideDeck assets
- All video assets now fully downloadable in mp4 format
- New `/threads/*` endpoints

## 0.4.0 (2025-02-07)

- Added `/sequences/*` and `/subjects/*` endpoints, and add support for unit
  optionality

## 0.3.0 (2024-10-21)

- Add `attribution` to asset endpoints

## 0.2.0 (2024-06-07)

- Quiz and questions now include starterQuiz and exitQuiz as keys to the
  results, and separate the questions into their own array

## 0.1.1 (2024-04-17)

- Change `slug` and `title` to `unitSlug` and `unitTitle`, or `lessonSlug` etc
- `/search/lessons/text-similarity` changed to `/search/lessons`

## 0.1.0 (2024-03-19)

- Initial beta release
