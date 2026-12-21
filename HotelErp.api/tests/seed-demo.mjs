#!/usr/bin/env node
// Puts demo data into a FRESH HotelErp database, through the API (no packages needed, Node 18 or newer).
//   node seed-demo.mjs
//   node seed-demo.mjs --host http://localhost:5224
// Do not run the test runner afterwards: the tests expect an empty database.

const args = process.argv.slice(2);
const host = (args.includes('--host') ? args[args.indexOf('--host') + 1] : 'http://localhost:5224').replace(/\/$/, '');

// The hotel's day (Ethiopia is UTC+3), plus a number of days
const day = (plus = 0) => new Date(Date.now() + 3 * 3600 * 1000 + plus * 86400000).toISOString().slice(0, 10);

const STANDARD = 1, DELUXE = 2, SUITE = 3;
let token = '';

async function call(method, path, body) {
    const headers = {};
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(host + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (!res.ok) throw new Error(`${method} ${path} answered ${res.status}: ${text.slice(0, 300)}`);
    return json;
}

const step = (text) => console.log('  ' + text);

async function main() {
    console.log('Seeding demo data into ' + host);

    const login = await call('POST', '/api/auth/login', { email: 'manager@gezana.local', password: 'Manager@123' });
    token = login.token;

    const already = await call('GET', '/api/guests?q=Tewodros');
    if (already.total > 0) {
        console.log('The demo data seems to exist already (guest Tewodros was found). Reset the database first.');
        return;
    }

    // ----- Packages -----
    console.log('Packages');
    for (const plan of [
        { name: 'Half Board', mealPlan: 'HalfBoard', price: 700 },
        { name: 'Full Board', mealPlan: 'FullBoard', price: 1100 },
    ]) {
        try {
            await call('POST', '/api/rate-plans', { ...plan, validFrom: '2026-01-01', validTo: '2030-12-31' });
            step('added ' + plan.name);
        } catch (e) {
            step('skipped ' + plan.name + ' (' + e.message.slice(0, 80) + ')');
        }
    }
    const plans = await call('GET', '/api/rate-plans');
    const roomOnly = plans.find((p) => p.name === 'Room Only').id;
    const bnb = plans.find((p) => p.name === 'Bed & Breakfast').id;

    // ----- Staff -----
    console.log('Staff');
    const almaz = await call('POST', '/api/users', { name: 'Almaz Tesfaye', email: 'almaz@gezana.local', password: 'Clean@1234', role: 'Housekeeping' });
    await call('POST', '/api/users', { name: 'Dawit Bekele', email: 'dawit@gezana.local', password: 'Front@4321', role: 'FrontDesk' });
    const marta = await call('POST', '/api/users', { name: 'Marta Alemayehu', email: 'marta@gezana.local', password: 'Clean@5678', role: 'Housekeeping' });
    await call('POST', `/api/users/${marta.id}/deactivate`);
    step('Almaz (housekeeping), Dawit (front desk), Marta (housekeeping, inactive)');

    // ----- Guests -----
    console.log('Guests');
    const newGuest = (fullName, phone, email) => call('POST', '/api/guests', { fullName, phone, email });
    const tewodros = await newGuest('Tewodros Alemu', '+251944556677', 'tewodros@example.com');
    const selamawit = await newGuest('Selamawit Bekele', '+251922334455', 'selam@example.com');
    const yonas = await newGuest('Yonas Tadesse', '+251933445566', null);
    const hanna = await newGuest('Hanna Girma', '+251955667788', null);
    const dawitM = await newGuest('Dawit Mekonnen', '+251966778899', null);
    step('5 guests');

    // ----- Bookings -----
    console.log('Bookings');
    const book = (guest, source, from, to, items) =>
        call('POST', '/api/reservations', {
            propertyId: 1, guestId: guest.id, source, checkIn: day(from), checkOut: day(to),
            items: items.map(([roomTypeId, ratePlanId, quantity]) => ({ roomTypeId, ratePlanId, quantity })),
        });

    const rTewodros = await book(tewodros, 'WalkIn', 0, 3, [[DELUXE, bnb, 1]]);
    const rSelamawit = await book(selamawit, 'Phone', 0, 2, [[DELUXE, bnb, 1]]);
    const rYonas = await book(yonas, 'WalkIn', 0, 1, [[STANDARD, roomOnly, 1]]);
    await book(hanna, 'Online', 3, 7, [[STANDARD, roomOnly, 2]]);
    await book(dawitM, 'Phone', 5, 12, [[SUITE, roomOnly, 1]]);
    const rCancelled = await book(hanna, 'Phone', 9, 11, [[STANDARD, roomOnly, 1]]);
    await call('POST', `/api/reservations/${rCancelled.id}/cancel`);
    step(`${rTewodros.reservationNo} Tewodros, ${rSelamawit.reservationNo} Selamawit (arrives today, not checked in), ${rYonas.reservationNo} Yonas, 2 future bookings, 1 cancelled`);

    // ----- Check-in, deposit and charges -----
    console.log('Check-in');
    const inTewodros = await call('POST', `/api/reservations/${rTewodros.id}/check-in`, {
        idType: 'NationalId', idNumber: 'ET5566778899', issuingCountry: 'Ethiopia', expiryDate: '2032-01-31',
    });
    const stayT = inTewodros.stays[0];
    await call('POST', `/api/folios/${stayT.folioId}/payments`, { amount: 3000, method: 'Cash', note: 'Deposit at check-in' });
    await call('POST', `/api/folios/${stayT.folioId}/charges`, { description: 'Mini-bar: two sodas', amount: 90 });

    const inYonas = await call('POST', `/api/reservations/${rYonas.id}/check-in`, {
        idType: 'Passport', idNumber: 'EP4455667', issuingCountry: 'Ethiopia', expiryDate: '2030-03-20',
    });
    const stayY = inYonas.stays[0];
    step(`Tewodros in room ${stayT.roomNo} (deposit 3,000 and a mini-bar charge), Yonas in room ${stayY.roomNo}`);

    // ----- Guest requests -----
    console.log('Guest requests');
    const request = (stay, body) => call('POST', `/api/stays/${stay.id}/requests`, body);
    const laundry = await request(stayT, { requestType: 'Laundry', description: 'Three shirts and a suit', priority: 'High', charge: 250 });
    await call('POST', `/api/guest-requests/${laundry.id}/assign`, { userId: almaz.id });
    await request(stayT, { requestType: 'Housekeeping', description: 'Extra towels', priority: 'Normal' });
    await request(stayY, { requestType: 'Maintenance', description: 'Air conditioner not working', priority: 'Urgent' });
    const wake = await request(stayT, { requestType: 'Other', description: 'Wake-up call at 6 am', priority: 'Normal' });
    await call('POST', `/api/guest-requests/${wake.id}/complete`, {});
    step('laundry (assigned to Almaz), towels, air conditioner (urgent), wake-up call (completed)');

    // ----- Rooms -----
    console.log('Rooms');
    const rooms = await call('GET', '/api/rooms?propertyId=1');
    const idOf = (no) => rooms.find((r) => r.roomNo === no).id;
    await call('PATCH', `/api/rooms/${idOf('103')}/status`, { status: 'Dirty' });
    await call('PATCH', `/api/rooms/${idOf('203')}/status`, { status: 'OutOfService' });
    step('room 103 dirty, room 203 out of service');

    console.log(`
Done. Sign-ins:
  manager@gezana.local   Manager@123
  frontdesk@gezana.local Front@123
  almaz@gezana.local     Clean@1234   (housekeeping)
  dawit@gezana.local     Front@4321   (front desk)
  marta@gezana.local     Clean@5678   (inactive: cannot sign in)
`);
}

main().catch((e) => {
    const refused = e.cause && e.cause.code === 'ECONNREFUSED';
    console.error(refused ? `Cannot reach ${host}. Start the API with dotnet run and try again.` : 'Stopped: ' + e.message);
    process.exit(1);
});