const tg = window.Telegram?.WebApp;
const API = '/api/v1/public';

const $ = (id) => document.getElementById(id);
const show = (id, on = true) => ($(id).hidden = !on);
const money = (v) => `${Number(v).toLocaleString('en-ET', { maximumFractionDigits: 2 })} ETB`;

const state = { rooms: [], chosen: null, query: null };

if (tg) {
  tg.ready();
  tg.expand();
  const who = tg.initDataUnsafe?.user;
  if (who) $('fullName').value = [who.first_name, who.last_name].filter(Boolean).join(' ');
}

// Default to tonight through tomorrow so the first search always returns something sensible.
const iso = (d) => d.toISOString().slice(0, 10);
const today = new Date();
const tomorrow = new Date(today.getTime() + 86400000);
$('from').value = iso(today);
$('to').value = iso(tomorrow);
$('from').min = iso(today);
$('to').min = iso(tomorrow);

function fail(id, message) {
  const el = $(id);
  el.textContent = message;
  el.hidden = !message;
}

async function call(path, options) {
  const response = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || 'Something went wrong');
  return body.data;
}

$('search').onclick = async () => {
  fail('dates-error', '');
  const query = {
    from: $('from').value,
    to: $('to').value,
    adults: $('adults').value,
    children: $('children').value,
  };
  if (!query.from || !query.to) return fail('dates-error', 'Pick both dates.');
  if (query.to <= query.from) return fail('dates-error', 'Check out must be after check in.');

  $('search').disabled = true;
  $('search').textContent = 'Searching...';

  try {
    const data = await call(`/availability?${new URLSearchParams(query)}`);
    state.rooms = data.rooms;
    state.query = query;
    renderRooms(data);
  } catch (error) {
    fail('dates-error', error.message);
  } finally {
    $('search').disabled = false;
    $('search').textContent = 'Find rooms';
  }
};

function renderRooms(data) {
  const list = $('rooms');
  list.innerHTML = '';
  $('rooms-summary').textContent = `${data.guests} guest(s), ${$('from').value} to ${$('to').value}`;

  if (!data.rooms.length) {
    list.innerHTML = '<p class="empty">No rooms free for those dates. Try different nights.</p>';
  }

  for (const room of data.rooms) {
    const button = document.createElement('button');
    button.className = 'room';
    button.innerHTML = `
      <span>
        <span class="name">Room ${room.number}</span><br />
        <span class="meta">${room.type.name} up to ${room.type.capacity} guests, ${room.nights} night(s)</span>
      </span>
      <span class="price">${money(room.total)}</span>`;
    button.onclick = () => choose(room);
    list.appendChild(button);
  }

  show('step-rooms');
  show('step-details', false);
  $('step-rooms').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function choose(room) {
  state.chosen = room;
  $('chosen').textContent = `Room ${room.number}, ${room.type.name}, ${room.nights} night(s), ${money(room.total)}`;
  show('step-details');
  $('step-details').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('back').onclick = () => {
  show('step-details', false);
  $('step-rooms').scrollIntoView({ behavior: 'smooth', block: 'start' });
};

$('book').onclick = async () => {
  fail('book-error', '');
  const payload = {
    ...state.query,
    roomId: state.chosen.id,
    fullName: $('fullName').value.trim(),
    phone: $('phone').value.trim(),
    email: $('email').value.trim(),
    notes: $('notes').value.trim(),
    initData: tg?.initData || undefined,
    // Inside Telegram we pay in the chat; a plain browser falls back to hosted checkout.
    paymentMethod: tg?.initData ? 'telegram' : 'chapa',
  };

  if (payload.fullName.length < 2) return fail('book-error', 'Enter your full name.');
  if (payload.phone.length < 7) return fail('book-error', 'Enter a phone number we can reach.');

  $('book').disabled = true;
  $('book').textContent = 'Creating booking...';

  try {
    const booking = await call('/bookings', { method: 'POST', body: JSON.stringify(payload) });

    if (booking.invoiceLink && tg?.openInvoice) return payInTelegram(booking);

    // Telegram blocks window.open inside a Mini App, so hand the URL to the client instead.
    if (tg?.openLink) tg.openLink(booking.checkoutUrl);
    else window.location.href = booking.checkoutUrl;
  } catch (error) {
    fail('book-error', error.message);
  } finally {
    $('book').disabled = false;
    $('book').textContent = 'Continue to payment';
  }
};

// Telegram reports the outcome itself, so the page only has to say what happened. The booking
// is confirmed by the successful_payment update the bot receives, never by this callback.
function payInTelegram(booking) {
  tg.openInvoice(booking.invoiceLink, (status) => {
    if (status === 'paid') {
      $('book').textContent = 'Paid';
      fail('book-error', '');
      show('step-details', false);
      show('step-done');
      $('done-detail').textContent =
        `Room ${booking.room.number}, ${booking.checkIn} to ${booking.checkOut}. ` +
        `Reference #${booking.reservationId}.`;
      return;
    }

    $('book').disabled = false;
    $('book').textContent = 'Continue to payment';
    if (status === 'failed') fail('book-error', 'That payment did not go through. Try again.');
    if (status === 'cancelled') fail('book-error', 'Payment cancelled. Your room is held briefly.');
  });
}
