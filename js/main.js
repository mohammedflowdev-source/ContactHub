

const $ = (selector) => document.querySelector(selector);

const elements = {
  container: $("#contactsContainer"),
  modal: $("#contactModal"),
  form: $("#contactForm"),
  name: $("#contactName"),
  phone: $("#contactPhone"),
  email: $("#contactEmail"),
  favorite: $("#contactFavorite"),
  emergency: $("#contactEmergency"),
  search: $("#searchInput"),
  modalTitle: $("#modalTitle"),
  submitBtn: $("#submitBtn"),
  total: $("#statTotal"),
  favorites: $("#statFavorites"),
  emergencyCount: $("#statEmergency"),
  headingCount: $("#headingCount"),
  sectionTitle: $("#sectionTitle"),
  sectionSubtitle: $("#sectionSubtitle"),
  favoritesPreview: $("#favoritesPreview"),
  emergencyPreview: $("#emergencyPreview")
};

const STORAGE_KEY = "contacthub_contacts_v1";

let contacts = loadContacts();
let currentView = "all";
let editingId = null;

function loadContacts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveContacts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

function createId() {
  return (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`);
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function normalizePhone(phone) {
  return phone.replace(/\D/g, "");
}

function showAlert(options) {
  if (window.Swal) {
    return Swal.fire({ confirmButtonColor: "#702cff", ...options });
  }
  alert(options.text || options.title || "ContactHub");
  return Promise.resolve({ isConfirmed: true });
}



function render() {
  const query = elements.search.value.trim().toLowerCase();

  let visible = contacts.filter(contact => {
    if (currentView === "favorites" && !contact.isFavorite) return false;
    if (currentView === "emergency" && !contact.isEmergency) return false;

    const searchable = `${contact.name} ${contact.phone} ${contact.email}`.toLowerCase();
    return searchable.includes(query);
  });

  visible.sort((a, b) => b.createdAt - a.createdAt);

  updateStats();
  renderSidePanel("favorites", elements.favoritesPreview);
  renderSidePanel("emergency", elements.emergencyPreview);

  if (!visible.length) {
    const emptyTitle = query ? "No contacts found" :
      currentView === "favorites" ? "No favorites yet" :
        currentView === "emergency" ? "No emergency contacts" : "No contacts found";

    const emptyText = query
      ? "Try another name, phone number, or email address."
      : currentView === "all"
        ? 'Click "Add Contact" to get started'
        : "Contacts you mark will appear here.";

    elements.container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-address-book"></i></div>
        <h3>${emptyTitle}</h3>
        <p>${emptyText}</p>
      </div>`;
    return;
  }

  elements.container.innerHTML = visible.map(contact => `
    <article class="contact-card">
      <div class="contact-top">
        <div class="contact-avatar">${escapeHTML(initials(contact.name))}</div>
        <div class="contact-meta">
          <h3>${escapeHTML(contact.name)}</h3>
          <p>${escapeHTML(contact.email)}</p>
        </div>
        <button class="mini-icon ${contact.isFavorite ? "is-favorite" : ""}"
          data-action="favorite" data-id="${escapeHTML(contact.id)}"
          aria-label="${contact.isFavorite ? "Remove from" : "Add to"} favorites"
          title="Toggle favorite"><i class="fa-solid fa-star"></i></button>
      </div>
      <div class="contact-lines">
        <div class="contact-line"><i class="fa-solid fa-phone"></i><span>${escapeHTML(contact.phone)}</span></div>
        <div class="contact-line"><i class="fa-regular fa-envelope"></i><span>${escapeHTML(contact.email)}</span></div>
      </div>
      <div class="contact-footer">
        <div class="contact-badges">
          ${contact.isFavorite ? '<span class="tag"><i class="fa-solid fa-star"></i> Favorite</span>' : ""}
          ${contact.isEmergency ? '<span class="tag emergency"><i class="fa-solid fa-heart-pulse"></i> Emergency</span>' : ""}
        </div>
        <div class="card-actions">
          <a class="card-action" href="tel:${escapeHTML(contact.phone.replace(/[^\d+]/g, ""))}" aria-label="Call" title="Call"><i class="fa-solid fa-phone"></i></a>
          <a class="card-action" href="mailto:${escapeHTML(contact.email)}" aria-label="Email" title="Email"><i class="fa-regular fa-envelope"></i></a>
          <button class="card-action" data-action="edit" data-id="${escapeHTML(contact.id)}" aria-label="Edit" title="Edit"><i class="fa-solid fa-pen"></i></button>
          <button class="card-action delete" data-action="delete" data-id="${escapeHTML(contact.id)}" aria-label="Delete" title="Delete"><i class="fa-regular fa-trash-can"></i></button>
        </div>
      </div>
    </article>
  `).join("");
}

function updateStats() {
  const favoriteCount = contacts.filter(contact => contact.isFavorite).length;
  const emergencyCount = contacts.filter(contact => contact.isEmergency).length;

  elements.total.textContent = contacts.length;
  elements.favorites.textContent = favoriteCount;
  elements.emergencyCount.textContent = emergencyCount;
  elements.headingCount.textContent = contacts.length;
}

function renderSidePanel(type, target) {
  const isFavorite = type === "favorites";
  const matching = contacts.filter(contact => isFavorite ? contact.isFavorite : contact.isEmergency)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3);

  if (!matching.length) {
    target.innerHTML = `<p class="panel-empty">${isFavorite ? "No favorites yet" : "No emergency contacts"}</p>`;
    return;
  }

  target.innerHTML = matching.map(contact => `
    <div class="preview-contact">
      <div class="preview-avatar">${escapeHTML(initials(contact.name))}</div>
      <div class="preview-info">
        <strong>${escapeHTML(contact.name)}</strong>
        <small>${escapeHTML(contact.phone)}</small>
      </div>
      <a class="preview-call" href="tel:${escapeHTML(contact.phone.replace(/[^\d+]/g, ""))}" aria-label="Call ${escapeHTML(contact.name)}"><i class="fa-solid fa-phone"></i></a>
    </div>
  `).join("");
}



function openModal() {
  elements.modal.classList.add("show");
  elements.modal.setAttribute("aria-hidden", "false");
  elements.name.focus();
}

function closeModal() {
  elements.modal.classList.remove("show");
  elements.modal.setAttribute("aria-hidden", "true");
  resetForm();
}

function resetForm() {
  elements.form.reset();
  editingId = null;
  elements.modalTitle.textContent = "Add New Contact";
  elements.submitBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add Contact';
  clearErrors();
}

function clearErrors() {
  document.querySelectorAll(".error-message").forEach(node => node.textContent = "");
  document.querySelectorAll(".input-wrap").forEach(node => node.classList.remove("invalid"));
}

function setError(input, message) {
  input.closest(".form-group").querySelector(".error-message").textContent = message;
  input.closest(".input-wrap").classList.add("invalid");
}

function validateForm() {
  clearErrors();

  const name = elements.name.value.trim();
  const phone = elements.phone.value.trim();
  const email = elements.email.value.trim();

  let valid = true;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const phoneClean = phone.replace(/[\s().-]/g, "");
  const phonePattern = /^\+?[0-9]{7,15}$/;

  if (name.length < 2) {
    setError(elements.name, "Please enter a name with at least 2 characters.");
    valid = false;
  } else if (/[<>]/.test(name)) {
    setError(elements.name, "Please enter a valid name.");
    valid = false;
  }

  if (!phonePattern.test(phoneClean)) {
    setError(elements.phone, "Enter a valid phone number (7–15 digits).");
    valid = false;
  }

  if (!emailPattern.test(email)) {
    setError(elements.email, "Enter a valid email address.");
    valid = false;
  }

  return valid;
}



elements.form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!validateForm()) return;

  const name = elements.name.value.trim();
  const phone = elements.phone.value.trim();
  const email = elements.email.value.trim();

  const duplicate = contacts.find(contact => {
    if (contact.id === editingId) return false;
    return normalizePhone(contact.phone) === normalizePhone(phone) ||
      contact.email.toLowerCase() === email.toLowerCase();
  });

  if (duplicate) {
    showAlert({
      icon: "warning",
      title: "Contact already exists",
      text: "A contact with this phone number or email is already saved."
    });
    return;
  }

  if (editingId) {
    const index = contacts.findIndex(contact => contact.id === editingId);
    if (index === -1) return;

    contacts[index] = {
      ...contacts[index],
      name, phone, email,
      isFavorite: elements.favorite.checked,
      isEmergency: elements.emergency.checked
    };

    saveContacts();
    closeModal();
    render();
    showAlert({ icon: "success", title: "Contact updated", text: `${name}'s details have been updated.` });
  } else {
    contacts.push({
      id: createId(),
      name, phone, email,
      isFavorite: elements.favorite.checked,
      isEmergency: elements.emergency.checked,
      createdAt: Date.now()
    });

    currentView = "all";
    elements.search.value = "";
    updateActiveView();
    saveContacts();
    closeModal();
    render();
    showAlert({ icon: "success", title: "Contact added", text: `${name} has been added to your contacts.` });
  }
});

function editContact(id) {
  const contact = contacts.find(item => item.id === id);
  if (!contact) return;

  editingId = id;
  elements.name.value = contact.name;
  elements.phone.value = contact.phone;
  elements.email.value = contact.email;
  elements.favorite.checked = Boolean(contact.isFavorite);
  elements.emergency.checked = Boolean(contact.isEmergency);

  elements.modalTitle.textContent = "Edit Contact";
  elements.submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Changes';
  openModal();
}



async function deleteContact(id) {
  const contact = contacts.find(item => item.id === id);
  if (!contact) return;

  const result = await showAlert({
    icon: "warning",
    title: "Delete this contact?",
    text: `${contact.name} will be permanently removed from this device.`,
    showCancelButton: true,
    confirmButtonText: "Yes, delete",
    cancelButtonText: "Cancel",
    confirmButtonColor: "#f01848",
    cancelButtonColor: "#858b96",
    reverseButtons: true
  });

  if (!result.isConfirmed) return;

  contacts = contacts.filter(item => item.id !== id);
  saveContacts();
  render();
  showAlert({ icon: "success", title: "Contact deleted", text: `${contact.name} has been removed.` });
}

function toggleFavorite(id) {
  const contact = contacts.find(item => item.id === id);
  if (!contact) return;
  contact.isFavorite = !contact.isFavorite;
  saveContacts();
  render();
}

function toggleEmergency(id) {
  const contact = contacts.find(item => item.id === id);
  if (!contact) return;
  contact.isEmergency = !contact.isEmergency;
  saveContacts();
  render();
}


elements.container.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  if (action === "favorite") toggleFavorite(id);
  if (action === "edit") editContact(id);
  if (action === "delete") deleteContact(id);
});



function updateActiveView() {
  document.querySelectorAll("[data-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.view === currentView);
  });

  const labels = {
    all: ["All Contacts", `Manage and organize your ${contacts.length} contacts`],
    favorites: ["Favorites", "Your starred contacts"],
    emergency: ["Emergency Contacts", "Important people for urgent calls"]
  };

  elements.sectionTitle.textContent = labels[currentView][0];
  elements.sectionSubtitle.textContent = labels[currentView][1];
}

document.querySelectorAll("[data-view]").forEach(button => {
  button.addEventListener("click", () => {
    currentView = button.dataset.view;
    updateActiveView();
    render();
  });
});

elements.search.addEventListener("input", render);



$("#openModalBtn").addEventListener("click", () => {
  resetForm();
  openModal();
});

$("#closeModalBtn").addEventListener("click", closeModal);
$("#cancelModalBtn").addEventListener("click", closeModal);

elements.modal.addEventListener("click", event => {
  if (event.target === elements.modal) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && elements.modal.classList.contains("show")) closeModal();

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    elements.search.focus();
  }
});

$("#notificationBtn").addEventListener("click", () => {
  showAlert({ icon: "info", title: "You're all caught up!", text: "There are no new notifications." });
});

$("#settingsBtn").addEventListener("click", () => {
  showAlert({ icon: "info", title: "ContactHub settings", text: "Your contacts are stored locally in this browser." });
});



updateActiveView();
render();
