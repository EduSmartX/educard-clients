module.exports = {
  project: {
    ios: {},
    android: {},
  },
  assets: ['./assets/fonts'],
  dependencies: {
    // Same build phase as @react-native-firebase/crashlytics declares (ios_config.sh), but
    // skipped when the build has no GoogleService-Info.plist. The "Copy Firebase config" phase
    // leaves it out when firebase/<APP_ENV>/ has no file (push off), and Crashlytics' own
    // validation would otherwise fail the build with "Could not get GOOGLE_APP_ID".
    // Applied by `pod install`.
    '@react-native-firebase/crashlytics': {
      platforms: {
        ios: {
          scriptPhases: [
            {
              name: '[RNFB] Crashlytics Configuration',
              execution_position: 'after_compile',
              input_files: [
                '${DWARF_DSYM_FOLDER_PATH}/${DWARF_DSYM_FILE_NAME}/Contents/Resources/DWARF/${TARGET_NAME}',
                '$(BUILT_PRODUCTS_DIR)/$(INFOPLIST_PATH)',
              ],
              script: [
                'set -e',
                'if [ ! -f "${BUILT_PRODUCTS_DIR}/${UNLOCALIZED_RESOURCES_FOLDER_PATH}/GoogleService-Info.plist" ]; then',
                '  echo "warning: No GoogleService-Info.plist in this build: Crashlytics skipped."',
                '  exit 0',
                'fi',
                'if [[ ${PODS_ROOT} ]]; then',
                '  "${PODS_ROOT}/FirebaseCrashlytics/run"',
                'else',
                '  "${PROJECT_DIR}/FirebaseCrashlytics.framework/run"',
                'fi',
                '',
              ].join('\n'),
            },
          ],
        },
      },
    },
  },
};
