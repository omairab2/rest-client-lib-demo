import type { ReactNode } from "react";
import "@fontsource/nunito-sans/latin-400.css";
import "@fontsource/nunito-sans/latin-600.css";
import "@fontsource/nunito-sans/latin-700.css";
import "./theme.css";


export function AppShell({ section, children }: { section: "accounts" | "movements"; children: ReactNode }) {
  const accounts = section === "accounts";
  return (
    <div className="bank-shell" data-section={section}>
      <header className="bank-header">
        <div className="bank-header-inner">
          <div className="bank-identity">
            <span className="bank-logo" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                {accounts ? <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h4" /></>
                  : <><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" /></>}
              </svg>
            </span>
            <div><p className="bank-eyebrow">CONSUMIDOR {accounts ? "A" : "B"}</p><p className="bank-name">{accounts ? "Cuentas" : "Movimientos"}</p></div>
          </div>
          <span className="bank-demo-badge">Datos de demo</span>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
