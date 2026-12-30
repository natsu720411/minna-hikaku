import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const targetName = process.argv.find((arg) => arg.startsWith('--target='))?.split('=')[1] || 'dist';
const targetDir = path.resolve(root, targetName);

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return walk(full);
  return entry.isFile() && entry.name.endsWith('.html') ? [full] : [];
});

const hasProductType = (value) => Array.isArray(value) ? value.includes('Product') : value === 'Product';
const replaceProductType = (value) => {
  if (Array.isArray(value)) return value.map((type) => type === 'Product' ? 'Thing' : type);
  return value === 'Product' ? 'Thing' : value;
};

const repairNode = (node, context) => {
  if (Array.isArray(node)) {
    node.forEach((item) => repairNode(item, context));
    return;
  }
  if (!node || typeof node !== 'object') return;

  if (hasProductType(node['@type'])) {
    // This site compares products. A displayed reference price is not a seller offer.
    // Handle both authored and generated JSON-LD, including nested list items.
    if (Object.hasOwn(node, 'offers')) {
      delete node.offers;
      context.offersRemoved++;
    }
    if (!context.isProductPage || !(node.review || node.aggregateRating)) {
      node['@type'] = replaceProductType(node['@type']);
      for (const key of ['brand','category','review','aggregateRating','sku','gtin','mpn','additionalProperty']) delete node[key];
      context.productsDowngraded++;
    }
  }

  for (const value of Object.values(node)) repairNode(value, context);
};

if (!fs.existsSync(targetDir)) throw new Error(`Target directory not found: ${targetDir}`);

let changedFiles = 0;
let offersRemoved = 0;
let productsDowngraded = 0;
let jsonErrors = 0;

for (const file of walk(targetDir)) {
  const rel = path.relative(targetDir, file).replace(/\\/g, '/');
  const isProductPage = /(^|\/)products\/[^/]+\/index\.html$/.test(rel);
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  const context = { isProductPage, offersRemoved: 0, productsDowngraded: 0 };

  html = html.replace(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, (full, raw) => {
    let data;
    try {
      data = JSON.parse(raw.trim());
    } catch {
      jsonErrors += 1;
      return full;
    }
    repairNode(data, context);
    return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
  });

  if (html !== before) {
    fs.writeFileSync(file, html);
    changedFiles += 1;
  }
  offersRemoved += context.offersRemoved;
  productsDowngraded += context.productsDowngraded;
}

if (jsonErrors) console.warn(`Product schema repair skipped ${jsonErrors} invalid JSON-LD block(s).`);
console.log(`Product schema repair: ${changedFiles} HTML files changed, ${offersRemoved} seller offer fields removed, ${productsDowngraded} comparison Product nodes changed to Thing (${targetName}).`);
