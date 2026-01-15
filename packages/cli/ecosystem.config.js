module.exports = {
  apps: [{
    name: 'scriptdb',
    script: 'C:/Users/ondev/Projects/scriptdb/packages/cli/dist/index.js',
    interpreter: 'C:/Users/ondev/.bun/bin/bun.exe',
    interpreter_args: 'run',
    args: '_run_server',
    cwd: 'C:/Users/ondev/Projects/scriptdb/packages/cli',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      SCRIPTDB_DIST_PATH: 'C:/Users/ondev/Projects/scriptdb/packages/cli/dist/index.js',
      SCRIPTDB_LOG_FILE: 'C:/Users/ondev/.scriptdb/scriptdb.log'
    },
    error_file: 'C:/Users/ondev/.scriptdb/pm2-error.log',
    out_file: 'C:/Users/ondev/.scriptdb/pm2-out.log',
    log_file: 'C:/Users/ondev/.scriptdb/pm2-combined.log',
    time: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    pid_file: 'C:/Users/ondev/.scriptdb/scriptdb.pid'
  }]
};
