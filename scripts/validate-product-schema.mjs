import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const targetName = process.argv.find((arg) => arg.startsWith('--target='))?.split('=')[1] || 'dist';
const targetDir = path.resolve(root, targetName);
const errors = [];

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return walk(full);
  return entry.isFile() && entry.name.endsWith('.html') ? [full] : [];
});

const hasProductType = (value) => Array.isArray(value) ? value.includes('Product') : value === 'Product';
let productNodes = 0;
let eligibleProductNodes = 0;
let jsonBlocks = 0;
const inspectNode = (node, rel, html) => {
  if (Array.isArray(node)) {
    node.forEach((item) => inspectNode(item, rel, html));
    return;
  }
  if (!node || typeof node !== 'object') return;

  const types = [node['@type']].flat();
  if (node.offers != null || types.some(type => ['Offer','AggregateOffer'].includes(type))) {
    errors.push(`${rel}: seller offer on a comparison site`);
  }
  if (hasProductType(node['@type'])) {
    productNodes++;
    if (!rel.includes('/products/') || !(node.review || node.aggregateRating)) {
      errors.push(`${rel}: Product requires a reviewed detail page`);
    } else eligibleProductNodes++;
  }

  for (const value of Object.values(node)) inspectNode(value, rel, html);
};

if (!fs.existsSync(targetDir)) throw new Error(`Target directory not found: ${targetDir}`);

for (const file of walk(targetDir)) {
  const rel = path.relative(targetDir, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');
  for (const match of html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    jsonBlocks += 1;
    try {
      inspectNode(JSON.parse(match[1].trim()), rel, html);
    } catch (error) {
      errors.push(`${rel}: invalid JSON-LD (${error.message}).`);
    }
  }
}

console.log(`Product schema validation: ${jsonBlocks} JSON-LD blocks, ${productNodes} Product nodes, ${eligibleProductNodes} eligible Product nodes, seller offers prohibited (${targetName}).`);
if (errors.length) {
  console.error(`Product schema validation failed with ${errors.length} error(s):`);
  errors.slice(0, 60).forEach((error) => console.error(`- ${error}`));
  if (errors.length > 60) console.error(`- ...and ${errors.length - 60} more`);
  process.exit(1);
}
