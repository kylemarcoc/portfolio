import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const outputPath = process.argv[2];
if (!outputPath) throw new Error('Pass the target Pages index.html path.');

const configuredUrl = process.env.SANITISER_PUBLIC_URL?.trim();
let redirect = '';
let destination = '';

if (configuredUrl) {
  const url = new URL(configuredUrl);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('SANITISER_PUBLIC_URL must be an HTTPS URL without credentials.');
  }
  destination = url.href;
  const safeScriptUrl = JSON.stringify(destination).replaceAll('<', '\\u003c');
  const safeLinkUrl = destination
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  redirect = `<meta http-equiv="refresh" content="0;url=${safeLinkUrl}"><script>window.location.replace(${safeScriptUrl});</script>`;
}

const content = destination
  ? `Sanitiser runs on its own Node server. If you are not redirected, use the link below.`
  : `The sanitiser backend has not been deployed yet. GitHub Pages cannot process uploaded PDFs.`;
const link = destination
  ? `<a href="${destination.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">Open the sanitiser</a>`
  : `<a href="https://github.com/kylemarcoc/portfolio">Deployment information</a>`;
const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>Sanitiser</title>
    ${redirect}
  </head>
  <body>
    <main>
      <h1>Sanitiser</h1>
      <p>${content}</p>
      ${link}
    </main>
  </body>
</html>
`;

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, html);
