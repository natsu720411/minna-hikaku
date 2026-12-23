import { spawnSync } from 'node:child_process';

const run = (file, target, extra = []) => {
  const result = spawnSync(process.execPath, [file, `--target=${target}`, ...extra], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
};

run('scripts/generate-category-details.mjs', 'public');
run('scripts/generate-legacy-product-details.mjs', 'public');
run('scripts/expand-category-comparisons.mjs', 'public');
run('scripts/expand-legacy-comparisons.mjs', 'public');
run('scripts/generate-expansion-categories.mjs', 'public', ['--root']);
run('scripts/apply-gsc-growth-pages.mjs', 'public');
run('scripts/add-five-categories.mjs', 'public');
run('scripts/apply-windsor-gsc-optimizations.mjs', 'public');
run('scripts/add-more-categories-2026.mjs', 'public');
run('scripts/add-large-appliances.mjs', 'public');
run('scripts/generate-verified-earphone-additions.mjs', 'public');
run('scripts/normalize-sitemaps.mjs', 'public');
run('scripts/enhance-price-transparency.mjs', 'public');
run('scripts/enhance-product-seo.mjs', 'public');
run('scripts/build-product-catalog.mjs', 'public');
run('scripts/enhance-buying-navigation.mjs', 'public');
run('scripts/generate-editorial-guides.mjs', 'public');
run('scripts/enhance-merchant-guides.mjs', 'public');
run('scripts/enable-site-experience.mjs', 'public');
run('scripts/enhance-purchase-intent.mjs', 'public');

run('scripts/enhance-verified-search.mjs', 'public');

run('scripts/search-guidance.mjs', 'public');

run('scripts/enhance-ctr-guides.mjs', 'public');
