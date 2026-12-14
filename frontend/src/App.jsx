import { useEffect, useState } from "react";

const API = "/api/students";

export default function App() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", course: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadStudents() {
    setError("");
    try {
      const response = await fetch(API);
      if (!response.ok) throw new Error("Could not load students.");
      setStudents(await response.json());
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadStudents(); }, []);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function addStudent(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Could not save student.");
      }
      setForm({ name: "", email: "", course: "" });
      await loadStudents();
    } catch (err) {
      setError(err.message || "Unable to save student.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteStudent(id) {
    if (!window.confirm("Delete this student?")) return;
    try {
      const response = await fetch(`${API}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete student.");
      await loadStudents();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <span className="eyebrow">THREE-TIER CI/CD DEMO</span>
        <h1>Student Management</h1>
        <p>React frontend · Spring Boot API · MySQL database</p>
      </header>

      <main className="content">
        <section className="panel">
          <h2>Add a student</h2>
          <form onSubmit={addStudent} className="student-form">
            <label>Full name<input name="name" value={form.name} onChange={updateField} required maxLength="100" placeholder="e.g. Asha Sharma" /></label>
            <label>Email address<input name="email" type="email" value={form.email} onChange={updateField} required maxLength="150" placeholder="asha@example.com" /></label>
            <label>Course<input name="course" value={form.course} onChange={updateField} maxLength="100" placeholder="e.g. Computer Science" /></label>
            <button disabled={saving}>{saving ? "Saving..." : "Add student"}</button>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        <section className="panel">
          <div className="list-heading"><h2>Registered students</h2><span>{students.length} total</span></div>
          {loading ? <p>Loading students...</p> : students.length === 0 ? <p className="muted">No students yet. Add the first student above.</p> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Course</th><th></th></tr></thead>
                <tbody>{students.map(student => (
                  <tr key={student.id}>
                    <td>{student.name}</td><td>{student.email}</td><td>{student.course || "—"}</td>
                    <td><button className="delete" onClick={() => deleteStudent(student.id)}>Delete</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </main>
      <footer>Deployed with GitHub Actions on AWS EC2</footer>
    </div>
  );
}
