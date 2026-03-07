'use strict';

// Loads the routes tree and prints all registered endpoints.
// No server start, no DB connection required.
//
// Works with Express 5 (which removed layer.regexp).
// Strategy: intercept Router.prototype.use() before loading routes to capture
// the mount path for each sub-router handle, then look it up during the walk.

const routes = [];
const mountPathsByHandle = new Map();

// Patch Router.prototype.use to record mount paths keyed by handler reference
const RouterLib = require('router');
const originalUse = RouterLib.prototype.use;
RouterLib.prototype.use = function (path, ...args) {
  if (typeof path === 'string') {
    for (const fn of args.flat(Infinity)) {
      if (typeof fn === 'function') mountPathsByHandle.set(fn, path);
    }
  }
  return originalUse.call(this, path, ...args);
};

// Require routes — passport mock prevents Google credential errors
const passport = require('passport');
if (!passport._strategies || !passport._strategies.google) {
  passport.use('google', { name: 'google', authenticate: () => {} });
}

const router = require('../src/routes');

// Restore original
RouterLib.prototype.use = originalUse;

function walk(stack, prefix) {
  for (const layer of stack || []) {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods)
        .filter((m) => layer.route.methods[m])
        .map((m) => m.toUpperCase());
      routes.push({
        method: methods.join(','),
        path: (prefix + layer.route.path).replace(/\/+/g, '/'),
      });
    } else if (layer.handle && layer.handle.stack) {
      const segment = mountPathsByHandle.get(layer.handle) || '';
      walk(layer.handle.stack, prefix + segment);
    }
  }
}

walk(router.stack, '');

if (routes.length === 0) {
  console.error('No routes found — router stack may be empty or structured unexpectedly.');
  process.exit(1);
}

const maxMethod = Math.max(...routes.map((r) => r.method.length), 6);
const maxPath = Math.max(...routes.map((r) => r.path.length), 4);

console.log('');
console.log(`  ${'METHOD'.padEnd(maxMethod)}  PATH`);
console.log(`  ${'─'.repeat(maxMethod)}  ${'─'.repeat(maxPath)}`);
for (const { method, path } of routes) {
  console.log(`  ${method.padEnd(maxMethod)}  ${path}`);
}
console.log('');
