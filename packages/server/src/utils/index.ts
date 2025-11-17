export { getBasePath } from './basePath';
export * from './homeDir';

export default {
    getBasePath,
    homeDir: {
        getHomeDir: require('./homeDir').getHomeDir,
        getHomePath: require('./homeDir').getHomePath,
        getDocumentsDir: require('./homeDir').getDocumentsDir,
        getDownloadsDir: require('./homeDir').getDownloadsDir,
        getDesktopDir: require('./homeDir').getDesktopDir,
        createScriptDBDir: require('./homeDir').createScriptDBDir,
        getScriptDBDir: require('./homeDir').getScriptDBDir,
        homePathExists: require('./homeDir').homePathExists
    }
};