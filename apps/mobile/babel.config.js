module.exports = {
  presets: [
    ['@react-native/babel-preset', { jsxImportSource: 'nativewind' }],
    'nativewind/babel',
  ],
  // react-native-worklets/plugin is registered by the nativewind/babel preset; presets run
  // after plugins, so it stays last as Reanimated requires. Do not add it here again.
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        alias: {
          '@': './src',
        },
      },
    ],
  ],
};
