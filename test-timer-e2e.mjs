/**
 * E2E Test: Customer timer starts when barber enters OTP
 * 
 * Flow:
 * 1. Login as customer via OTP → get token
 * 2. Connect Socket.IO as customer → join customer room
 * 3. Login as barber via OTP → get token
 * 4. Find/create an active queue entry for the customer
 * 5. Call start-service API as barber
 * 6. Assert customer socket receives QUEUE_ENTRY_STARTED event
 */

import { io } from 'socket.io-client';

const API = 'http://localhost:3000';
const API_PREFIX = '/api/v1';
const CUSTOMER_PHONE = '+917322072676';
const BARBER_PHONE = '+918753122998';
const SALON_ID = 'c7d11e26-f456-43ce-b0b3-9fcfeafae3c7';
const DEV_OTP = '1234';

async function api(path, token, body) {
  const res = await fetch(`${API}${API_PREFIX}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  try { return { status: res.status, data: JSON.parse(text) }; } 
  catch { return { status: res.status, data: text }; }
}

async function login(phone, role) {
  console.log(`  Sending OTP to ${phone} (${role})...`);
  await api('/auth/otp/send', null, { phone, role });
  const { status, data } = await api('/auth/otp/verify', null, { phone, code: DEV_OTP, role });
  if (status !== 200) throw new Error(`Login failed: ${status} ${JSON.stringify(data)}`);
  console.log(`  ✅ Logged in as ${role}: userId=${data.userId}`);
  return data;
}

async function main() {
  console.log('\n🧪 E2E TEST: Customer receives SERVICE_STARTED event\n');

  // 1. Login as customer
  console.log('Step 1: Login as customer');
  const customer = await login(CUSTOMER_PHONE, 'CUSTOMER');

  // 2. Connect socket as customer
  console.log('\nStep 2: Connect Socket.IO as customer');
  const customerSocket = io(`${API}/queue`, {
    auth: { token: customer.accessToken },
    transports: ['websocket'],
  });

  const serviceStartedPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timeout: no QUEUE_ENTRY_STARTED event in 15s')), 15000);
    customerSocket.on('queue:entry:started', (payload) => {
      clearTimeout(timeout);
      resolve(payload);
    });
  });

  await new Promise((resolve, reject) => {
    customerSocket.on('connect', () => {
      console.log(`  ✅ Socket connected: ${customerSocket.id}`);
      // Join customer room
      customerSocket.emit('customer:join', { customerId: customer.userId });
      console.log(`  ✅ Joined room customer:${customer.userId}`);
      resolve();
    });
    customerSocket.on('connect_error', (err) => reject(new Error(`Socket connect failed: ${err.message}`)));
    setTimeout(() => reject(new Error('Socket connect timeout')), 10000);
  });

  // 3. Login as barber (small delay to ensure customer room join is processed)
  await new Promise(r => setTimeout(r, 500));
  console.log('\nStep 3: Login as barber');
  const barber = await login(BARBER_PHONE, 'BARBER');

  // 4. Find active queue entry OR create one
  console.log('\nStep 4: Find/create queue entry');
  const { data: queueData } = await api(`/salons/${SALON_ID}/queue`, barber.accessToken);
  console.log(`  Queue response:`, JSON.stringify(queueData).substring(0, 500));
  const entries = Array.isArray(queueData) ? queueData : (queueData?.entries ?? []);
  console.log(`  Queue entries: ${entries.length}`);

  let queueEntry = entries.find(
    e => ['WAITING', 'CALLED'].includes(e.status)
  );

  // If there's an IN_CHAIR entry for another test, skip it and create a new one
  if (!queueEntry) {
    // Find a service and barber for the salon
    const { data: salonData } = await api(`/salons/${SALON_ID}`, barber.accessToken);
    const barberId = salonData?.barbers?.[0]?.id || '85dcbffb-b640-4fd6-8a52-b4aa1df8de57';
    const serviceId = salonData?.services?.[0]?.id || '5e99fc38-59fd-4067-a918-986aaa51783b';
    console.log(`  Using barberId: ${barberId}, serviceId: ${serviceId}`);

    // Use customer join endpoint instead of walk-in
    console.log('  No WAITING/CALLED entry, customer joining queue...');
    const joinRes = await api(`/salons/${SALON_ID}/queue/join`, customer.accessToken, {
      barberId,
      serviceId,
    });
    console.log(`  Join result: ${joinRes.status}`, JSON.stringify(joinRes.data).substring(0, 300));

    if (joinRes.status === 201 || joinRes.status === 200) {
      // Call next to move to CALLED status
      const callRes = await api(`/salons/${SALON_ID}/queue/call-next`, barber.accessToken, {});
      console.log(`  Call-next result: ${callRes.status}`, JSON.stringify(callRes.data).substring(0, 200));

      // Refetch queue
      const { data: queueData2 } = await api(`/salons/${SALON_ID}/queue`, barber.accessToken);
      const entries2 = Array.isArray(queueData2) ? queueData2 : (queueData2?.entries ?? []);
      queueEntry = entries2.find(e => ['WAITING', 'CALLED'].includes(e.status));
    }
  }

  if (!queueEntry) {
    console.log('  ❌ Could not find/create queue entry');
    customerSocket.disconnect();
    process.exit(1);
  }

  console.log(`  ✅ Queue entry: ${queueEntry.id} (status: ${queueEntry.status})`);

  // 5. Start service
  console.log('\nStep 5: Start service');
  const startRes = await api(`/salons/${SALON_ID}/queue/start`, barber.accessToken, {
    queueEntryId: queueEntry.id,
  });
  console.log(`  Start result: ${startRes.status}`, JSON.stringify(startRes.data).substring(0, 300));

  if (startRes.status !== 201 && startRes.status !== 200) {
    console.log('  ❌ Start service failed');
    customerSocket.disconnect();
    process.exit(1);
  }

  // 6. Wait for customer to receive event
  console.log('\nStep 6: Waiting for QUEUE_ENTRY_STARTED event on customer socket...');
  try {
    const payload = await serviceStartedPromise;
    console.log('\n  ✅ SUCCESS: Customer received SERVICE_STARTED event!');
    console.log('  Payload:', JSON.stringify(payload, null, 2));
    customerSocket.disconnect();
    process.exit(0);
  } catch (err) {
    console.log(`\n  ❌ FAILED: ${err.message}`);
    customerSocket.disconnect();
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
