module.exports = {
  presets: ['@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['.'],
        alias: {
          '@': './src',
        },
        extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
      },
    ],
    // 允许在构建期通过环境变量注入后端地址：METRO_API_BASE=http://<ip>:3000 yarn ios
    ['transform-inline-environment-variables', {include: ['METRO_API_BASE']}],
  ],
};
