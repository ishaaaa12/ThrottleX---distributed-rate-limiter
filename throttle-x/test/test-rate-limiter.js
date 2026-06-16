const axios = require('axios');

async function burst(size) {
  const requests = [];

  for (let i = 0; i < size; i++) {
    requests.push(
      axios.post(
        'http://localhost:3000/rate-limiter/check',
        {
          userId: '123',
          resource: 'login-api',
        },
      ),
    );
  }

  return Promise.all(requests);
}

async function run() {
  let allowed = 0;
  let blocked = 0;

  // Burst #1
  let results = await burst(100);

  results.forEach(r => {
    r.data.allowed
      ? allowed++
      : blocked++;
  });

  console.log('Burst 1');

  await new Promise(r =>
    setTimeout(r, 30000),
  );

  // Burst #2
  results = await burst(100);

  results.forEach(r => {
    r.data.allowed
      ? allowed++
      : blocked++;
  });

  console.log({
    allowed,
    blocked,
  });
}

run();