import { useEffect, useMemo, useState } from "react";

const API = "http://localhost:4000/api";

export default function App() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "" });
  const [error, setError] = useState("");

  async function load() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/contacts?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setContacts(data);
    } catch (e) {
      setError("Impossible de charger les contacts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]); // recharge quand on tape dans la recherche

  async function addContact(e) {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) {
      setError("Le nom est requis.");
      return;
    }
    const res = await fetch(`${API}/contacts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError((body.errors && body.errors.join(" ")) || "Erreur à la création.");
      return;
    }
    const newC = await res.json();
    setContacts((prev) => [...prev, newC].sort((a, b) => a.name.localeCompare(b.name, "fr")));
    setForm({ name: "", email: "", phone: "" });
  }

  async function removeContact(id) {
    if (!confirm("Supprimer ce contact ?")) return;
    const res = await fetch(`${API}/contacts/${id}`, { method: "DELETE" });
    if (res.status !== 204) return alert("Erreur de suppression.");
    setContacts((prev) => prev.filter((c) => c.id !== id));
  }

  function startEdit(c) {
    setEditId(c.id);
    setEditForm({ name: c.name, email: c.email || "", phone: c.phone || "" });
  }
  function cancelEdit() {
    setEditId(null);
    setEditForm({ name: "", email: "", phone: "" });
  }
  async function saveEdit(id) {
    const res = await fetch(`${API}/contacts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    if (!res.ok) return alert("Erreur de mise à jour.");
    const updated = await res.json();
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? updated : c)).sort((a, b) => a.name.localeCompare(b.name, "fr"))
    );
    cancelEdit();
  }

  async function toggleFavorite(c) {
    const res = await fetch(`${API}/contacts/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favorite: !c.favorite }),
    });
    if (!res.ok) return alert("Erreur de mise à jour.");
    const updated = await res.json();
    setContacts((prev) =>
      prev.map((x) => (x.id === updated.id ? updated : x)).sort((a, b) => a.name.localeCompare(b.name, "fr"))
    );
  }

  const favorites = useMemo(() => contacts.filter((c) => c.favorite), [contacts]);
  const others = useMemo(() => contacts.filter((c) => !c.favorite), [contacts]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f6f7f9",
        padding: 24,
        boxSizing: "border-box",
        fontFamily: "system-ui, Arial",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 900,
          background: "white",
          borderRadius: 14,
          boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
          padding: 20,
        }}
      >
        <h1 style={{ margin: 0, marginBottom: 6 }}>📇 Contact Manager</h1>
        <p style={{ marginTop: 0, color: "#555" }}>
          Ajoute, cherche, édite et étoile tes contacts.
        </p>

        {/* Barre d'outils */}
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher un nom, email, téléphone…"
            style={{ flex: 1, padding: 10, borderRadius: 10, border: "1px solid #ddd" }}
          />
          <button
            onClick={() => load()}
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", cursor: "pointer" }}
            title="Rafraîchir"
          >
            ↻
          </button>
        </div>

        {/* Formulaire ajout */}
        <form onSubmit={addContact} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 10, marginBottom: 18 }}>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nom *"
            style={{ padding: 10, borderRadius: 10, border: "1px solid #ddd" }}
          />
          <input
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Email"
            style={{ padding: 10, borderRadius: 10, border: "1px solid #ddd" }}
          />
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Téléphone"
            style={{ padding: 10, borderRadius: 10, border: "1px solid #ddd" }}
          />
          <button type="submit" style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #ddd", cursor: "pointer" }}>
            Ajouter
          </button>
        </form>

        {error && <p style={{ color: "crimson", marginTop: 0 }}>{error}</p>}
        {loading && <p>Chargement…</p>}

        {/* Favoris */}
        {favorites.length > 0 && (
          <>
            <h3 style={{ marginBottom: 8 }}>★ Favoris</h3>
            <ContactTable
              items={favorites}
              onEdit={startEdit}
              onDelete={removeContact}
              onToggleFavorite={toggleFavorite}
              editId={editId}
              editForm={editForm}
              setEditForm={setEditForm}
              saveEdit={saveEdit}
              cancelEdit={cancelEdit}
            />
          </>
        )}

        {/* Les autres */}
        <h3 style={{ marginBottom: 8, marginTop: favorites.length ? 16 : 0 }}>Tous les contacts</h3>
        <ContactTable
          items={others}
          onEdit={startEdit}
          onDelete={removeContact}
          onToggleFavorite={toggleFavorite}
          editId={editId}
          editForm={editForm}
          setEditForm={setEditForm}
          saveEdit={saveEdit}
          cancelEdit={cancelEdit}
        />
      </div>
    </div>
  );
}

function ContactTable({
  items,
  onEdit,
  onDelete,
  onToggleFavorite,
  editId,
  editForm,
  setEditForm,
  saveEdit,
  cancelEdit,
}) {
  if (items.length === 0) return <p style={{ color: "#555" }}>Aucun contact.</p>;

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "1px solid #eee" }}>
            <th style={{ padding: 10 }}>Nom</th>
            <th style={{ padding: 10 }}>Email</th>
            <th style={{ padding: 10 }}>Téléphone</th>
            <th style={{ padding: 10, width: 160 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
              <td style={{ padding: 10 }}>
                {editId === c.id ? (
                  <input
                    value={editForm.name}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    style={{ padding: 6, borderRadius: 6, border: "1px solid #ddd", width: "100%" }}
                  />
                ) : (
                  c.name
                )}
              </td>
              <td style={{ padding: 10 }}>
                {editId === c.id ? (
                  <input
                    value={editForm.email}
                    onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                    style={{ padding: 6, borderRadius: 6, border: "1px solid #ddd", width: "100%" }}
                  />
                ) : (
                  c.email || <span style={{ color: "#999" }}>—</span>
                )}
              </td>
              <td style={{ padding: 10 }}>
                {editId === c.id ? (
                  <input
                    value={editForm.phone}
                    onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                    style={{ padding: 6, borderRadius: 6, border: "1px solid #ddd", width: "100%" }}
                  />
                ) : (
                  c.phone || <span style={{ color: "#999" }}>—</span>
                )}
              </td>
              <td style={{ padding: 10, display: "flex", gap: 6 }}>
                <button
                  onClick={() => onToggleFavorite(c)}
                  title={c.favorite ? "Retirer des favoris" : "Mettre en favori"}
                  style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #ddd", cursor: "pointer" }}
                >
                  {c.favorite ? "★" : "☆"}
                </button>

                {editId === c.id ? (
                  <>
                    <button
                      onClick={() => saveEdit(c.id)}
                      style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #0a0", cursor: "pointer" }}
                    >
                      Enregistrer
                    </button>
                    <button
                      onClick={cancelEdit}
                      style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #aaa", cursor: "pointer" }}
                    >
                      Annuler
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => onEdit(c)}
                      style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #ddd", cursor: "pointer" }}
                    >
                      Éditer
                    </button>
                    <button
                      onClick={() => onDelete(c.id)}
                      style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #d00", cursor: "pointer" }}
                    >
                      Supprimer
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
