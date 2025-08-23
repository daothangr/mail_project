const redis = require('redis');
const client = redis.createClient({ url: `redis://redis:6379` });

client.connect()
  .then(() => console.log('✅ Redis connected'))
  .catch(err => console.error('❌ Redis error', err));

client.on('error', (err) => console.error('Redis error', err));

module.exports = client;
