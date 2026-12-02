module.exports = {
  flowFile: require('node:path').join(__dirname, 'flows.json'),
  uiHost: '127.0.0.1',
  uiPort: 18816,
  httpAdminRoot: '/editor',
  editorTheme: { tours: false },
  functionExternalModules: false,
  externalModules: { autoInstall: false, palette: { allowInstall: false, allowUpload: false } },
  httpNodeCors: false,
  apiMaxLength: '64kb',
};
