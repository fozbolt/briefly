const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * Strips Push Notifications and Sign In with Apple entitlements
 * so Personal Teams can build without errors.
 */
module.exports = function stripEntitlements(config) {
  return withEntitlementsPlist(config, (mod) => {
    delete mod.modResults['aps-environment'];
    delete mod.modResults['com.apple.developer.applesignin'];
    return mod;
  });
};
