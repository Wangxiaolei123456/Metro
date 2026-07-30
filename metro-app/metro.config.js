const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro 配置
 * 如需支持 svg/图片等可在此扩展
 */
const config = {};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
