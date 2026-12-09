// Offline approximation of the checked-in Netlify rules used by these tests.
// Requests are fulfilled from disk, not forwarded to Netlify.
const fs = require('node:fs');
const path = require('node:path');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

module.exports = function siteRoutes(root) {
  const rules = fs.readFileSync(path.join(root, '_redirects'), 'utf8').split('\n')
    .map(line => line.trim()).filter(line => line && !line.startsWith('#'))
    .map(line => line.split(/\s+/));
  const normalize = url => url.replace(/(?<=[^/])\/$/, '');
  return route => {
    if (route.request().method() !== 'GET') return route.abort();
    const pathname = new URL(route.request().url()).pathname;
    const rule = rules.find(([from]) => from.endsWith('/*')
      ? pathname.startsWith(from.slice(0, -1)) : normalize(from) === normalize(pathname));
    const file = path.join(root, rule?.[1] || (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep) || !types[path.extname(file)] || !fs.existsSync(file)) {
      return route.fulfill({ status: 404, body: 'Not found' });
    }
    return route.fulfill({ status: rule ? parseInt(rule[2], 10) : 200, contentType: types[path.extname(file)], path: file });
  };
};
