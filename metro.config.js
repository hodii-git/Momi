// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
// The server lives in this repository but is no part of the app, so the bundler never looks inside it.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const server = path.join(__dirname, 'server').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(new RegExp(`^${server}[\\\\/].*`));
module.exports = config;
