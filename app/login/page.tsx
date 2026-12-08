"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "../components/shared";
import Icon from "../components/app-icon";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"professional" | "caregiver">("caregiver");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, role };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos completar el acceso.");
        setLoading(false);
        return;
      }
      router.push("/adultos");
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor. Inténtalo de nuevo.");
      setLoading(false);
    }
  }

  function fillAccount(demoEmail: string) {
    setMode("login");
    setEmail(demoEmail);
    setPassword("emocontex123");
    setError("");
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-label="Acceso al espacio adulto">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Logo />
          <Link className="text-button" href="/">
            Volver al inicio
          </Link>
        </div>

        <div>
          <h1 style={{ fontSize: 26 }}>
            {mode === "login" ? "Ingresar al espacio adulto" : "Crear cuenta de acompañante"}
          </h1>
          <p style={{ color: "var(--muted)", marginTop: 6 }}>
            {mode === "login"
              ? "Inicia sesión para gestionar historias, sesiones y seguimiento."
              : "Regístrate como profesional de Psicología o como familiar/cuidador."}
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "selected" : ""}
            onClick={() => { setMode("login"); setError(""); }}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "selected" : ""}
            onClick={() => { setMode("register"); setError(""); }}
          >
            Crear cuenta
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <>
              <label>
                Nombre o alias
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Psic. Ana o Mamá de Lucía"
                />
              </label>
              <label>
                Rol en la plataforma
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value === "professional" ? "professional" : "caregiver")
                  }
                >
                  <option value="caregiver">Familiar o cuidador (prepara y acompaña sesiones)</option>
                  <option value="professional">Profesional de Psicología (edita y publica historias)</option>
                </select>
              </label>
            </>
          )}

          <label>
            Correo electrónico
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.pe"
            />
          </label>

          <label>
            Contraseña
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
            />
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button className="button primary full-width" type="submit" disabled={loading}>
            {loading
              ? "Ingresando…"
              : mode === "login"
                ? "Entrar al espacio adulto"
                : "Registrarme y entrar"}
            <Icon name="arrow" size={17} />
          </button>
        </form>

        <div className="auth-demo-box">
          <strong>Cuentas de acceso rápido para pruebas:</strong>
          <div className="auth-demo-actions">
            <button
              type="button"
              className="button secondary"
              onClick={() => fillAccount("profesional@emocontex.pe")}
            >
              Usar cuenta Profesional
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => fillAccount("cuidador@emocontex.pe")}
            >
              Usar cuenta Cuidador
            </button>
          </div>
          <span>Clave por defecto: <code>emocontex123</code></span>
        </div>
      </section>
    </main>
  );
}
