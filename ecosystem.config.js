module.exports = {
  apps: [{
    name: 'lovecare-website',
    script: 'npx',
    args: 'live-server --port=3000 --host=0.0.0.0 --no-browser',
    cwd: '/home/user/webapp',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'development',
      PORT: 3000
    }
  }]
};
