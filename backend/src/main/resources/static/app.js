let currentUser = null;
let cachedObjects = [];
let cachedUsers = [];
let cachedRentals = [];

function switchAuth(mode) {
  document.getElementById('switch-login').classList.toggle('active', mode === 'login');
  document.getElementById('switch-register').classList.toggle('active', mode === 'register');
  document.getElementById('login-form').style.display = mode === 'login' ? 'block' : 'none';
  document.getElementById('register-form').style.display = mode === 'register' ? 'block' : 'none';
  hideAlert('auth-alert');
}

function showAlert(id, text, isOk) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = 'alert ' + (isOk ? 'ok' : 'err');
  if (id === 'app-alert') setTimeout(() => hideAlert(id), 4500);
}

function hideAlert(id) {
  document.getElementById(id).className = 'alert';
}

function toggleTheme() {
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem('objectrent_theme', isDark ? 'dark' : 'light');
  document.getElementById('theme-toggle').textContent = isDark ? 'Light' : 'Dark';
}

function enterApp(user) {
  currentUser = user;
  localStorage.setItem('objectrent_user', JSON.stringify(user));
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-screen').style.display = 'block';
  document.getElementById('nav-user-name').textContent = user.name;
  const roleEl = document.getElementById('nav-user-role');
  roleEl.textContent = user.role;
  roleEl.className = 'role-pill' + (user.role === 'ADMIN' ? ' admin' : '');
  document.getElementById('bookings-title').textContent =
    user.role === 'ADMIN' ? 'All Bookings (Admin View)' : 'My Bookings & Listing Rentals';
  refreshData();
}

function logout() {
  currentUser = null;
  localStorage.removeItem('objectrent_user');
  document.getElementById('app-screen').style.display = 'none';
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('login-form').reset();
  switchAuth('login');
}

function showPanel(name, btn) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(b => b.classList.remove('active'));
  document.getElementById('panel-' + name).classList.add('active');
  if (btn) btn.classList.add('active');
  refreshData();
}

// AUTH
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: document.getElementById('login-email').value.trim(),
      password: document.getElementById('login-password').value
    })
  });
  const data = await res.json();
  if (res.ok) enterApp(data);
  else showAlert('auth-alert', 'Account not found or wrong password. Click "Create Account" if you are new.', false);
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('/api/users/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('reg-name').value.trim(),
      email: document.getElementById('reg-email').value.trim(),
      password: document.getElementById('reg-password').value,
      role: document.getElementById('reg-role').value
    })
  });
  const data = await res.json();
  if (res.ok) {
    showAlert('auth-alert', `Account created as ${data.role}! Signing you in...`, true);
    setTimeout(() => enterApp(data), 500);
  } else {
    showAlert('auth-alert', data.error || 'Could not register account.', false);
  }
});

// DATA
async function refreshData() {
  const [objRes, rentRes, userRes] = await Promise.all([
    fetch('/api/objects'),
    fetch('/api/rentals'),
    fetch('/api/users')
  ]);
  cachedObjects = await objRes.json();
  cachedRentals = await rentRes.json();
  cachedUsers = await userRes.json();

  updateStats();
  renderObjects();
  renderBookings();
}

function updateStats() {
  document.getElementById('stat-total').textContent = cachedObjects.length;
  document.getElementById('stat-available').textContent = cachedObjects.filter(o => o.available).length;
  document.getElementById('stat-booked').textContent = cachedObjects.filter(o => !o.available).length;
  document.getElementById('stat-mine').textContent =
    cachedObjects.filter(o => Number(o.ownerId) === Number(currentUser.id)).length;
}

function renderObjects() {
  const grid = document.getElementById('objects-grid');
  const query = document.getElementById('search-input').value.trim().toLowerCase();
  const cat = document.getElementById('category-filter').value;
  const status = document.getElementById('status-filter').value;

  const filtered = cachedObjects.filter(o => {
    const matchText =
      !query ||
      o.name.toLowerCase().includes(query) ||
      (o.description || '').toLowerCase().includes(query) ||
      (o.address || '').toLowerCase().includes(query);
    const matchCat = cat === 'ALL' || o.category === cat;
    const isMine = Number(o.ownerId) === Number(currentUser.id);
    const matchStatus =
      status === 'ALL' ||
      (status === 'AVAILABLE' && o.available) ||
      (status === 'BOOKED' && !o.available) ||
      (status === 'MINE' && isMine);
    return matchText && matchCat && matchStatus;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="muted-sm">No matching listings found.</p>';
    return;
  }

  grid.innerHTML = '';
  filtered.forEach(o => {
    const isAvail = Boolean(o.available);
    const isOwner = Number(o.ownerId) === Number(currentUser.id);
    const canManage = isOwner || currentUser.role === 'ADMIN';
    const ownerObj = cachedUsers.find(u => Number(u.id) === Number(o.ownerId));
    const activeRental = cachedRentals.find(
      r => Number(r.objectId) === Number(o.id) && r.status === 'ACTIVE'
    );
    const renterObj = activeRental
      ? cachedUsers.find(u => Number(u.id) === Number(activeRental.userId))
      : null;

    const statusBadge = !isAvail
      ? '<span class="badge badge-booked">Booked</span>'
      : isOwner
        ? '<span class="badge badge-owner">Your Listing</span>'
        : '<span class="badge badge-avail">Available</span>';

    const actionBtn = !isAvail
      ? '<button class="btn btn-sm btn-disabled" disabled>Booked</button>'
      : isOwner
        ? '<button class="btn btn-sm btn-disabled" disabled title="You cannot book your own item">Your Item</button>'
        : `<button class="btn btn-sm btn-primary" onclick='openBookModal(${JSON.stringify(o)})'>Book Now</button>`;

    const renterBox = !isAvail && (isOwner || currentUser.role === 'ADMIN') && activeRental
      ? `<div class="muted-sm" style="margin-bottom:12px; padding:10px; border-radius:10px; background:var(--surface-alt); border:1px solid var(--border);">
           <strong>Booked by:</strong> ${renterObj ? `${renterObj.name} (${renterObj.email})` : `User #${activeRental.userId}`}<br>
           <strong>Period:</strong> ${activeRental.startDate} → ${activeRental.endDate}<br>
           <strong>Payment:</strong> ${activeRental.paymentMethod || 'UPI'} (${activeRental.paymentStatus || 'PAID'})
         </div>`
      : '';

    const card = document.createElement('div');
    card.className = 'obj-card';
    card.innerHTML = `
      <div>
        <div class="obj-top">
          <div>
            <h3 class="obj-title">${o.name}</h3>
            <div class="obj-meta">${o.category} · ${ownerObj ? 'by ' + ownerObj.name : '#' + o.id}</div>
          </div>
          ${statusBadge}
        </div>
        <p class="obj-desc">${o.description || 'No description provided.'}</p>
        <div class="muted-sm" style="margin-bottom:12px;">
          <strong>Pickup / Return:</strong> ${o.address || 'Not specified'}
        </div>
        ${renterBox}
      </div>
      <div>
        <div class="obj-price">₹${Number(o.dailyPrice).toFixed(2)} <span>/ day</span></div>
        <div class="btn-group">
          ${actionBtn}
          ${canManage ? `<button class="btn btn-sm btn-warning" onclick='editObject(${JSON.stringify(o)})'>Edit</button>` : ''}
          ${canManage ? `<button class="btn btn-sm btn-danger" onclick="deleteObject(${o.id})">Delete</button>` : ''}
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

function renderBookings() {
  const tbody = document.getElementById('bookings-tbody');
  const visible = currentUser.role === 'ADMIN'
    ? cachedRentals
    : cachedRentals.filter(r => {
        const obj = cachedObjects.find(o => Number(o.id) === Number(r.objectId));
        return Number(r.userId) === Number(currentUser.id) || (obj && Number(obj.ownerId) === Number(currentUser.id));
      });

  if (visible.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="muted-sm">No bookings yet.</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  visible.forEach(r => {
    const obj = cachedObjects.find(o => Number(o.id) === Number(r.objectId));
    const renter = cachedUsers.find(u => Number(u.id) === Number(r.userId));
    const owner = obj ? cachedUsers.find(u => Number(u.id) === Number(obj.ownerId)) : null;

    const isRenter = Number(r.userId) === Number(currentUser.id);
    const isOwner = obj && Number(obj.ownerId) === Number(currentUser.id);
    const payStatus = r.paymentStatus || 'PAID';

    // Show the OTHER person's contact details clearly
    let contactHtml = '';
    if (currentUser.role === 'ADMIN') {
      contactHtml = `<strong>Renter:</strong> ${renter ? `${renter.name} (${renter.email})` : 'User #' + r.userId}<br>
                     <strong>Owner:</strong> ${owner ? `${owner.name} (${owner.email})` : 'Unknown'}`;
    } else if (isRenter) {
      contactHtml = `<strong>Owner:</strong> ${owner ? `${owner.name}<br><span class="muted-sm">${owner.email}</span>` : 'Not available'}`;
    } else if (isOwner) {
      contactHtml = `<strong>Renter:</strong> ${renter ? `${renter.name}<br><span class="muted-sm">${renter.email}</span>` : 'User #' + r.userId}`;
    }

    // Action column: Renter gets Return button; Owner sees "Rented Out" (or Returned)
    let actionHtml = '<span class="muted-sm">Returned</span>';
    if (r.status === 'ACTIVE') {
      if (isRenter || currentUser.role === 'ADMIN') {
        actionHtml = `<button class="btn btn-sm btn-success" onclick="returnBooking(${r.id})">Return</button>`;
      } else {
        actionHtml = '<span class="badge badge-owner">With Renter</span>';
      }
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>#${r.id}</td>
      <td>
        <strong>${obj ? obj.name : 'Object #' + r.objectId}</strong><br>
        <span class="muted-sm">${obj && obj.address ? obj.address : 'No address'}</span>
      </td>
      <td>${contactHtml}</td>
      <td>${r.startDate} → ${r.endDate}</td>
      <td>
        <strong>₹${Number(r.totalPrice).toFixed(2)}</strong><br>
        <span class="muted-sm">${r.paymentMethod || 'UPI'} · ${payStatus}</span>
      </td>
      <td><span class="badge ${r.status === 'ACTIVE' ? 'badge-active' : 'badge-avail'}">${r.status}</span></td>
      <td>${actionHtml}</td>
    `;
    tbody.appendChild(tr);
  });
}

// OBJECT CRUD
document.getElementById('obj-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('obj-id').value;
  const existing = id ? cachedObjects.find(o => String(o.id) === String(id)) : null;

  const payload = {
    name: document.getElementById('obj-name').value.trim(),
    category: document.getElementById('obj-category').value,
    dailyPrice: parseFloat(document.getElementById('obj-price').value),
    address: document.getElementById('obj-address').value.trim(),
    description: document.getElementById('obj-desc').value.trim(),
    available: existing ? existing.available : true,
    ownerId: existing ? existing.ownerId : currentUser.id
  };

  const res = await fetch(id ? `/api/objects/${id}` : '/api/objects', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    showAlert('app-alert', id ? 'Listing updated.' : 'Listing published!', true);
    resetObjectForm();
    showPanel('browse', document.querySelectorAll('.nav-link')[0]);
  } else {
    showAlert('app-alert', 'Failed to save listing.', false);
  }
});

function editObject(o) {
  document.getElementById('obj-form-title').textContent = `Edit Listing #${o.id}`;
  document.getElementById('obj-id').value = o.id;
  document.getElementById('obj-name').value = o.name;
  document.getElementById('obj-category').value = o.category;
  document.getElementById('obj-price').value = o.dailyPrice;
  document.getElementById('obj-address').value = o.address || '';
  document.getElementById('obj-desc').value = o.description || '';
  document.getElementById('obj-submit-btn').textContent = 'Save Changes';
  document.getElementById('obj-cancel-btn').style.display = 'inline-block';
  showPanel('add', document.querySelectorAll('.nav-link')[1]);
}

function resetObjectForm() {
  document.getElementById('obj-form').reset();
  document.getElementById('obj-id').value = '';
  document.getElementById('obj-form-title').textContent = 'List a New Object';
  document.getElementById('obj-submit-btn').textContent = 'Publish Listing';
  document.getElementById('obj-cancel-btn').style.display = 'none';
}

async function deleteObject(id) {
  if (!confirm(`Delete listing #${id}?`)) return;
  await fetch(`/api/objects/${id}`, { method: 'DELETE' });
  showAlert('app-alert', 'Listing deleted.', true);
  refreshData();
}

// BOOKING MODAL
function openBookModal(o) {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('book-obj-id').value = o.id;
  document.getElementById('book-obj-price').value = o.dailyPrice;
  document.getElementById('modal-obj-name').textContent = `Book: ${o.name}`;
  document.getElementById('modal-obj-rate').textContent = `₹${Number(o.dailyPrice).toFixed(2)} per day`;
  document.getElementById('modal-obj-address').textContent = `Pickup / Return: ${o.address || 'Not specified'}`;
  document.getElementById('book-start').value = today;
  document.getElementById('book-end').value = today;
  updatePricePreview();
  document.getElementById('book-modal').classList.add('open');
}

function closeBookModal() {
  document.getElementById('book-modal').classList.remove('open');
}

function updatePricePreview() {
  const price = parseFloat(document.getElementById('book-obj-price').value) || 0;
  const start = new Date(document.getElementById('book-start').value);
  const end = new Date(document.getElementById('book-end').value);
  let days = Math.round((end - start) / (1000 * 60 * 60 * 24));
  if (isNaN(days) || days <= 0) days = 1;
  document.getElementById('book-total-preview').textContent = `₹${(price * days).toFixed(2)} (${days} day${days > 1 ? 's' : ''})`;
}

document.getElementById('book-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const paymentMethod = document.getElementById('book-payment-method').value;
  const res = await fetch('/api/rentals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: currentUser.id,
      objectId: Number(document.getElementById('book-obj-id').value),
      startDate: document.getElementById('book-start').value,
      endDate: document.getElementById('book-end').value,
      paymentMethod,
      paymentStatus: paymentMethod === 'Cash on Pickup' ? 'PENDING' : 'PAID'
    })
  });
  const data = await res.json();
  closeBookModal();

  if (res.ok) {
    showAlert('app-alert', `Booking #${data.id} confirmed! Total: ₹${Number(data.totalPrice).toFixed(2)} (${data.paymentMethod} — ${data.paymentStatus}).`, true);
  } else {
    showAlert('app-alert', data.error || 'Booking failed.', false);
  }
  refreshData();
});

async function returnBooking(id) {
  await fetch(`/api/rentals/${id}/return`, { method: 'PUT' });
  showAlert('app-alert', 'Object returned and available for booking again.', true);
  refreshData();
}

// INIT
if (localStorage.getItem('objectrent_theme') === 'dark') {
  document.body.classList.add('dark');
  document.getElementById('theme-toggle').textContent = 'Light';
}
const savedUser = localStorage.getItem('objectrent_user');
if (savedUser) enterApp(JSON.parse(savedUser));