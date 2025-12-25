module.exports = {
  apps: [{
    name: 'grilletv-backend',
    script: '/snap/bin/node',
    args: 'node_modules/tsx/dist/cli.mjs watch src/server.ts',
    cwd: '/home/ubuntu/GrilleTV_Pro_V4/backend',
    interpreter: 'none',
    env: {
      NODE_ENV: 'production',
      PATH: '/snap/bin:/usr/bin:/usr/local/bin:/bin'
    },
    error_file: '/home/ubuntu/.pm2/logs/grilletv-backend-error.log',
    out_file: '/home/ubuntu/.pm2/logs/grilletv-backend-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    instances: 1,
    exec_mode: 'fork'
  }]
}

