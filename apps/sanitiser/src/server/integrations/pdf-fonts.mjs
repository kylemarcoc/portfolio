import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { GlobalFonts } from '@napi-rs/canvas';

// Resolve at runtime so bundlers cannot substitute internal module IDs.
const nodeRequire = createRequire(join(process.cwd(), 'package.json'));
export const standardFontDataUrl =
  join(dirname(nodeRequire.resolve('pdfjs-dist/package.json')), 'standard_fonts') + '/';

export const measurementFontFamily = 'Sanitiser PDF Sans';
if (!GlobalFonts.has(measurementFontFamily)) {
  const registered = GlobalFonts.registerFromPath(
    join(standardFontDataUrl, 'LiberationSans-Regular.ttf'),
    measurementFontFamily,
  );
  if (!registered) throw new Error('The bundled PDF measurement font could not be loaded.');
}
