'use strict';

/*
 * Customer release verification uses only owner-reviewed public keys.
 * No production key is provisioned in this change. Keep this allow-list empty
 * until the repository owner approves the matching key and the protected
 * release-signing secret is configured through GitHub settings.
 *
 * Never put a private signing key in this file or any customer installer.
 */
const TRUSTED_RELEASE_KEYS = Object.freeze({});

module.exports = { TRUSTED_RELEASE_KEYS };
