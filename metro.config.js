// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
// The bundler sees only server/src, which runs inside the app in the temporary direct mode (see CLAUDE.md).
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const server = path.join(__dirname, 'server').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(new RegExp(`^${server}[\\\\/](node_modules|netlify|test|public)[\\\\/].*`));

const shims = { mongodb: 'src/direct/mongodb.ts', 'node:crypto': 'src/direct/crypto.ts' };
config.resolver.resolveRequest = (context, name, platform) =>
  shims[name] ? { type: 'sourceFile', filePath: path.join(__dirname, shims[name]) } : context.resolveRequest(context, name, platform);
module.exports = config;
