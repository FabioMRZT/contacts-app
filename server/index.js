const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "contacts.json");

// s'assure que le dossier data existe
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
// s'assure que le fichier existe
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([]), "utf-8");

// helpers lecture/écriture
function readContacts() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}
function writeContacts(contacts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(contacts, null, 2), "utf-8");
}

// petite validation
function validateContact(body, forUpdate = false) {
  const errors = [];
  const { name, email, phone, favorite } = body;

  if (!forUpdate || "name" in body) {
    if (typeof name !== "string" || !name.trim()) errors.push("Le nom est requis.");
  }
  if ("email" in body && typeof email !== "string") errors.push("Email invalide.");
  if ("phone" in body && typeof phone !== "string") errors.push("Téléphone invalide.");
  if ("favorite" in body && typeof favorite !== "boolean") errors.push("favorite doit être un booléen.");

  return errors;
}

// --- Routes --- //

// liste + recherche simple ?q=...
app.get("/api/contacts", (req, res) => {
  const q = (req.query.q || "").toLowerCase();
  let contacts = readContacts();
  if (q) {
    contacts = contacts.filter(c =>
      (c.name || "").toLowerCase().includes(q) ||
      (c.email || "").toLowerCase().includes(q) ||
      (c.phone || "").toLowerCase().includes(q)
    );
  }
  // tri par nom
  contacts.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  res.json(contacts);
});

// créer
let nextId = 1; // sera recalculé au démarrage
(function initNextId() {
  const cs = readContacts();
  nextId = cs.reduce((max, c) => Math.max(max, c.id || 0), 0) + 1;
})();

app.post("/api/contacts", (req, res) => {
  const errors = validateContact(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const { name, email = "", phone = "", favorite = false } = req.body;
  const contacts = readContacts();

  const contact = { id: nextId++, name: name.trim(), email: email.trim(), phone: phone.trim(), favorite };
  contacts.push(contact);
  writeContacts(contacts);
  res.status(201).json(contact);
});

// mettre à jour (partiel)
app.patch("/api/contacts/:id", (req, res) => {
  const id = Number(req.params.id);
  const contacts = readContacts();
  const idx = contacts.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: "Contact introuvable." });

  const errors = validateContact(req.body, true);
  if (errors.length) return res.status(400).json({ errors });

  const updated = { ...contacts[idx], ...req.body };
  if (typeof updated.name === "string") updated.name = updated.name.trim();
  if (typeof updated.email === "string") updated.email = updated.email.trim();
  if (typeof updated.phone === "string") updated.phone = updated.phone.trim();

  contacts[idx] = updated;
  writeContacts(contacts);
  res.json(updated);
});

// supprimer
app.delete("/api/contacts/:id", (req, res) => {
  const id = Number(req.params.id);
  const contacts = readContacts();
  const idx = contacts.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: "Contact introuvable." });

  contacts.splice(idx, 1);
  writeContacts(contacts);
  res.status(204).end();
});

const PORT = 4000;
app.listen(PORT, () => console.log(`API contacts: http://localhost:${PORT}`));
