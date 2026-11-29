import { Config } from '@remotion/cli/config';

Config.setEntryPoint('Root.tsx');
Config.setVideoImageFormat('jpeg');
Config.setLogLevel('verbose');
Config.setJpegQuality(95);
Config.setCrf(18);
Config.setColorSpace('bt709');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('swangle');

export default Config;