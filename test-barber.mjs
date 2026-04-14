/**
 * ═══════════════════════════════════════════════════════════
 *  Barber-side test helper
 *  
 *  Run this while logged in as CUSTOMER on your phone.
 *  It will:
 *   1. Log in as barber via API
 *   2. Create a queue entry for the customer 
 *   3. Wait for you to see the queue card on your phone
 *   4. Start the service (simulating barber entering OTP)
 *  
 *  Usage:
 *    node test-barber.mjs              (default: 10s delay)
 *    node test-barber.mjs --delay 20   (20s delay before start)
 *    node test-barber.mjs --complete   (also complete after 30s)
 * ═══════════════════════════════════════════════════════════
 */

const API = 'http://localhost:3000/api/v1';
const CUSTOMER_PHONE = '+917322072676';
const BARBER_PHONE = '+918753122998';
const SALON_ID = 'c7d11e26-f456-43ce-b0b3-9fcfeafae3c7';
const DEV_OTP = '1234';

const args = process.argv.slice(2);
const delayIdx = args.indexOf('--delay');
const DELAY_SECONDS = delayIdx >= 0 ? parseInt(args[delayIdx + 1]) || 10 : 10;
const DO_COMPLETE = args.includes('--complete');

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function api(path, token, body) {
  const res = await fetch(`${API}${path}`, {
    method: body !== undefined ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  try { return { status: res.status, data: JSON.parse(text) }; }
  catch { return { status: res.status, data: text }; }
}

async function login(phone, role) {
  await api('/auth/otp/send', null, { phone, role });
  const { status, data } = await api('/auth/otp/verify', null, { phone, code: DEV_OTP, role });
  if (status !== 200) throw new Error(`Login failed: ${JSON.stringify(data)}`);
  return data;
}

async function main() {
  console.log('\n💈 BARBER-SIDE TEST HELPER\n');
  console.log('Make sure you are logged in as CUSTOMER on your phone.\n');

  // 1. Login as customer (to get userId) and barber
  console.log('Step 1: Logging in...');
  const customer = await login(CUSTOMER_PHONE, 'CUSTOMER');
  const barber = await login(BARBER_PHONE, 'BARBER');
  console.log(`  Customer: ${customer.userId}`);
  console.log(`  Barber:   ${barber.userId}\n`);

  // 2. Clean up any existing queue entries
  console.log('Step 2: Cleaning up queue...');
  const { data: queue } = await api(`/salons/${SALON_ID}/queue`, barber.accessToken);
  const entries = Array.isArray(queue) ? queue : (queue?.entries ?? []);
  for (const entry of entries) {
    if (['WAITING', 'CALLED', 'IN_CHAIR'].includes(entry.status)) {
      console.log(`  Completing stale entry ${entry.id} (${entry.status})`);
      await api(`/salons/${SALON_ID}/queue/complete`, barber.accessToken, { queueEntryId: entry.id });
    }
  }
  console.log('  Queue cleaned.\n');

  // 3. Get salon info for barberId/serviceId
  const { data: salon } = await api(`/salons/${SALON_ID}`, barber.accessToken);
  // Use "any available" (let backend auto-assign) unless --barber flag is passed
  const barberIdx = args.indexOf('--barber');
  const barberId = barberIdx >= 0
    ? args[barberIdx + 1] // explicit barber ID
    : undefined; // let backend auto-assign
  const serviceId = salon?.services?.[0]?.id || '5e99fc38-59fd-4067-a918-986aaa51783b';

  if (barberId) {
    const barberInfo = salon?.barbers?.find(b => b.id === barberId);
    console.log(`  Using specific barber: ${barberInfo?.firstName || barberId}`);
  } else {
    console.log('  Using "Any Available" (backend auto-assigns least busy barber)');
  }

  // 4. Join queue as customer
  console.log('Step 3: Joining queue as customer...');
  const joinBody = { serviceId };
  if (barberId) joinBody.barberId = barberId;
  const joinRes = await api(`/salons/${SALON_ID}/queue/join`, customer.accessToken, joinBody);
  if (joinRes.status !== 201 && joinRes.status !== 200) {
    console.log(`  ❌ Join failed: ${JSON.stringify(joinRes.data)}`);
    process.exit(1);
  }
  const queueEntryId = joinRes.data.id;
  console.log(`  ✅ Joined queue: ${queueEntryId}`);
  console.log(`  Service: ${joinRes.data.serviceName}\n`);

  // 5. Wait for customer to see queue card
  console.log(`Step 4: Waiting ${DELAY_SECONDS}s for you to see the queue card on your phone...`);
  console.log('  (Open Home screen, you should see the queue card)\n');
  for (let i = DELAY_SECONDS; i > 0; i--) {
    process.stdout.write(`  Starting service in ${i}s...\r`);
    await sleep(1000);
  }
  console.log('\n');

  // 6. Start service
  console.log('Step 5: 🚀 Starting service (simulating barber OTP entry)...');
  const startRes = await api(`/salons/${SALON_ID}/queue/start`, barber.accessToken, {
    queueEntryId,
  });
  if (startRes.status !== 201 && startRes.status !== 200) {
    console.log(`  ❌ Start failed: ${JSON.stringify(startRes.data)}`);
    process.exit(1);
  }
  console.log('  ✅ Service started! Check your phone — timer should appear.\n');

  if (DO_COMPLETE) {
    console.log('Step 6: Waiting 30s then completing service...');
    await sleep(30000);
    const completeRes = await api(`/salons/${SALON_ID}/queue/complete`, barber.accessToken, {
      queueEntryId,
    });
    console.log(`  Complete: ${completeRes.status}`);
    console.log('  ✅ Service completed! Phone should navigate to review screen.\n');
  } else {
    console.log('💡 To complete the service later, run:');
    console.log(`   node test-barber.mjs --complete\n`);
    console.log('Or manually:');
    console.log(`   curl -X POST ${API}/salons/${SALON_ID}/queue/complete \\`);
    console.log(`     -H "Authorization: Bearer ${barber.accessToken}" \\`);
    console.log(`     -H "Content-Type: application/json" \\`);
    console.log(`     -d '{"queueEntryId":"${queueEntryId}"}'\n`);
  }

  console.log('✅ Done!\n');
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
