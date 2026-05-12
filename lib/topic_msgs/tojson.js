const process = require('child_process');
process.execSync('pbjs -t json msgs.proto --keep-case > msgs.json');
