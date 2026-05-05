const sendEmail = require('./utils/sendEmail');
require('dotenv').config();

async function test() {
  console.log('Sending test email...');
  await sendEmail({
    to: 'test@example.com',
    subject: 'System Test',
    html: '<h1>If you see this, the notification engine works!</h1>'
  });
  console.log('Done.');
}
test();
