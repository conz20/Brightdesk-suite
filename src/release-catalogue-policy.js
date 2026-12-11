'use strict';

const { compareStableReleaseVersions } = require('./release-manifest-trust');

function evaluateSignedReleasePolicy({
  verification,
  installedVersion = null,
  highestAcceptedVersion = null
} = {}) {
  if (!verification || verification.valid !== true || !verification.manifest
    || typeof verification.manifest.releaseVersion !== 'string') {
    return Object.freeze({
      accepted: false,
      reason: 'signature-not-verified',
      updateAvailable: false,
      nextHighestAcceptedVersion: highestAcceptedVersion
    });
  }

  const candidateVersion = verification.manifest.releaseVersion;
  if (compareStableReleaseVersions(candidateVersion, candidateVersion) !== 0) {
    return Object.freeze({
      accepted: false,
      reason: 'unsupported-release-version',
      updateAvailable: false,
      nextHighestAcceptedVersion: highestAcceptedVersion
    });
  }

  for (const [label, prior] of [
    ['installed-version', installedVersion],
    ['highest-accepted-version', highestAcceptedVersion]
  ]) {
    if (prior === null || prior === undefined) continue;
    const comparison = compareStableReleaseVersions(candidateVersion, prior);
    if (comparison === null) {
      return Object.freeze({
        accepted: false,
        reason: 'invalid-' + label,
        updateAvailable: false,
        nextHighestAcceptedVersion: highestAcceptedVersion
      });
    }
    if (comparison < 0) {
      return Object.freeze({
        accepted: false,
        reason: label === 'installed-version' ? 'downgrade-blocked' : 'replayed-release-blocked',
        updateAvailable: false,
        nextHighestAcceptedVersion: highestAcceptedVersion
      });
    }
  }

  const installedComparison = installedVersion
    ? compareStableReleaseVersions(candidateVersion, installedVersion)
    : null;
  const highestComparison = highestAcceptedVersion
    ? compareStableReleaseVersions(candidateVersion, highestAcceptedVersion)
    : null;

  let nextHighestAcceptedVersion = candidateVersion;
  if (highestAcceptedVersion && highestComparison !== 1) {
    nextHighestAcceptedVersion = highestAcceptedVersion;
  }

  return Object.freeze({
    accepted: true,
    reason: 'verified',
    releaseVersion: candidateVersion,
    updateAvailable: installedComparison === 1,
    alreadyInstalled: installedComparison === 0,
    nextHighestAcceptedVersion
  });
}

module.exports = { evaluateSignedReleasePolicy };
