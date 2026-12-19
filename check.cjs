const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/site.js', 'utf8');
new vm.Script(source);
const prepare = source.slice(source.indexOf('function prepareSummary()'), source.indexOf('async function copyOrder()'));
const translations = vm.runInNewContext(fs.readFileSync(__dirname + '/translations.js', 'utf8') + ';translations');
for (const lang of ['ru', 'az', 'en']) {
  const t = key => translations[lang][key];
  const context = { t, cart: [1, 0, 0, 0, 0, 0], details: { name: 'Test', cakeType: 'Custom' } };
  const shop = vm.runInNewContext(prepare + ';prepareSummary()', { ...context, summaryKind: 'order' });
  const custom = vm.runInNewContext(prepare + ';prepareSummary()', { ...context, summaryKind: 'custom' });
  assert.ok(shop.includes(t('productNames')[0]) && !shop.includes('Custom'));
  assert.ok(custom.includes('Custom') && !custom.includes(t('productNames')[0]));
}
console.log('Cart and custom order checks passed.');
