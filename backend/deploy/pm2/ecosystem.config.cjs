// PM2 process definition for the production API.
// Started/reloaded by deploy/scripts/release.sh — do not start it by hand from a release folder.
const APP_ROOT = '/var/www/ghumo-northeast/api';

module.exports = {
  apps: [
    {
      name: 'ghumone-api',
      cwd: `${APP_ROOT}/current`,
      script: 'dist/main.js',
      // One process: the booking expiry cron must not run in several workers.
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '20s',
      max_memory_restart: '512M',
      kill_timeout: 10000,
      time: true,
      out_file: `${APP_ROOT}/shared/logs/api.out.log`,
      error_file: `${APP_ROOT}/shared/logs/api.err.log`,
      merge_logs: true,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
