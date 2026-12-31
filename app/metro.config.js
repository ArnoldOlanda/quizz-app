const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The bundled game audio is Ogg Vorbis, which Metro does not treat as an asset
// by default (mp3, wav and m4a are). Without this the bundle fails to resolve
// `require('../assets/audio/music/lobby.ogg')`.
config.resolver.assetExts.push('ogg');

module.exports = config;
