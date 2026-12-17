# Sprite Workshop — Sprite Sheet Generator

[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/DryanFTH/sprite-generator)

**Live demo:** <https://dryanfth.github.io/sprite-generator/>

A static, browser-only tool that combines multiple images into a single sprite
sheet, then lets you download the sheet and a `sprites.json` atlas that maps each
source image to its pixel rectangle.

All processing happens in your browser. No file is uploaded, and no image data
leaves the page.

## What it does

- Add many images at once, or in separate batches, via file picker or drag-and-drop.
- Reorder files with accessible move buttons, or pointer drag-and-drop on desktop.
- Optionally normalize every image to the largest cell size, with optional smoothing.
- See a live Canvas preview with dimensions, file count, and animation status.
- Play animated GIFs inside the preview.
- Export **PNG**, **JPG** (with selectable background color), and **WebP**.
- Export animated **GIF** when at least one uploaded file is a GIF.
- Download `sprites.json`, a separate atlas describing where each image sits on the sheet.
- Switch between English and Indonesian, and light and dark themes.

## Requirements

- **pnpm** (the project's package manager).
- A current, secure-context browser that supports the
  [`ImageDecoder`](https://developer.mozilla.org/docs/Web/API/ImageDecoder) API
  (for example recent Chrome or Edge). Decoding is validated by the browser, not
  by file extension, so unsupported files fail with a clear message instead of
  breaking valid uploads.

## Getting started

```bash
pnpm install
pnpm dev        # start the dev server (Vite, http://localhost:5173)
```

Other scripts:

```bash
pnpm build          # type-check and build for production
pnpm preview        # preview the production build
pnpm test           # run unit tests (Vitest)
pnpm lint           # run oxlint
pnpm format:check   # check formatting
pnpm format:write   # apply formatting
```

## How to use

1. Add images with the upload button or by dropping files onto the upload area.
2. Review the decoded files, their dimensions, and animation status.
3. Reorder files with the move buttons, or drag them on desktop.
4. Optionally enable **normalize** to fit all images to the largest cell, then
   enable **smoothing** if you want resampled edges. Smoothing starts disabled for
   crisp pixel art.
5. Watch the live preview. If a GIF is present, use play/pause.
6. Pick a language and theme if you want.
7. Choose an export format and download the sheet. For JPG, pick the background
   color first.
8. Use **Download JSON** to get `sprites.json` independently of the image export.

## Using `sprites.json`

`sprites.json` is an atlas map: it tells you, for each source image, the rectangle
inside the exported sprite sheet. It is useful for game engines, UI code, and asset
pipelines that need to address individual frames of one texture instead of loading
many files.

Each image key is the source filename **without its extension**. Duplicate
basenames never overwrite each other; the second and later copies get a ` (2)`,
` (3)`, and so on. A reserved `_meta` key holds sheet-wide information.

Each image entry has:

| Field    | Meaning                                                        |
| -------- | -------------------------------------------------------------- |
| `startX` | Left pixel of the image on the sheet (top-left origin).        |
| `startY` | Top pixel of the image on the sheet.                           |
| `sizeX`  | Drawn width in pixels (after normalization, if enabled).       |
| `sizeY`  | Drawn height in pixels.                                        |

The `_meta` entry has:

| Field          | Meaning                                                            |
| -------------- | ------------------------------------------------------------------ |
| `animated`     | `true` if at least one source has multiple frames.                 |
| `frameCount`   | Highest animated frame count, or `1` for a static sheet.           |
| `frameDelayMs` | Average frame delay in milliseconds (animated sheets only).        |
| `cellWidth`    | Cell width in the grid.                                            |
| `cellHeight`   | Cell height in the grid.                                           |
| `gap`          | Gap between cells in output pixels.                                |

### Example

```json
{
  "hero": { "startX": 0, "startY": 0, "sizeX": 64, "sizeY": 64 },
  "enemy": { "startX": 82, "startY": 8, "sizeX": 32, "sizeY": 48 },
  "_meta": {
    "animated": true,
    "frameCount": 6,
    "frameDelayMs": 100,
    "cellWidth": 64,
    "cellHeight": 64,
    "gap": 2
  }
}
```

### Reading the atlas in code

Rectangle math: `startX/startY` is the top-left corner, and `sizeX/sizeY` is the
drawn size. Images are centered inside their cell, so these coordinates already
account for centering — draw the image 1:1 at this rectangle, no further offset.

```ts
type SpriteRect = { startX: number; startY: number; sizeX: number; sizeY: number };
type SpriteMeta = {
  animated: boolean;
  frameCount: number;
  frameDelayMs?: number;
  cellWidth: number;
  cellHeight: number;
  gap: number;
};

const atlas: Record<string, SpriteRect | SpriteMeta> = await (
  await fetch('sprites.json')
).json();

const { _meta, ...images } = atlas as Record<string, SpriteRect | SpriteMeta> & {
  _meta: SpriteMeta;
};

function drawSprite(
  ctx: CanvasRenderingContext2D,
  sheet: CanvasImageSource,
  name: string,
  x: number,
  y: number,
) {
  const rect = images[name] as SpriteRect;
  ctx.drawImage(sheet, rect.startX, rect.startY, rect.sizeX, rect.sizeY, x, y, rect.sizeX, rect.sizeY);
}
```

Notes when consuming the atlas:

- Coordinates use **output pixels** of the exported sheet, matching the preview.
- `sizeX/sizeY` are the **actual drawn dimensions**, not the maximum cell size.
  When normalization is off they equal the decoded image dimensions.
- Animated sheets describe the whole grid once; `_meta.frameDelayMs` and
  `_meta.frameCount` drive playback. Frame-by-frame offsets are not included
  because every source contributes the same number of cells per frame.
- Reordering or adding/removing images changes the atlas; download JSON again
  after any change you want reflected.

## Project structure

```text
src/
  components/        UI components, workspace sections, Shadcn primitives
  lib/               image decoding, layout, rendering, export, metadata, locale
  types/            module declarations
tests/               unit tests for decoding, layout, rendering, and metadata
```

## Acknowledgements

The UI uses the **[64pixelcn](https://github.com/driwcoder/64pixelcn)** pixel-art
component kit — a shadcn/ui-based library with a retro gaming look for React and
Tailwind v4. Its components and design tokens are reused for the workspace
surfaces, controls, and pixel styling.

## License

Released under the [MIT License](./LICENSE).

Copyright (c) 2026 DryanFTH. Use, copy, modify, and distribute freely; keep the
copyright notice and license text with copies of the software.
