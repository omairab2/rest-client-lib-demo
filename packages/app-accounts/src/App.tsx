import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AccountsList } from "./pages/AccountsList";
import { AccountDetail } from "./pages/AccountDetail";

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-2xl px-4 py-4">
            <span className="text-lg font-semibold text-brand-600">💳 Cuentas</span>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<AccountsList />} />
          <Route path="/accounts/:id" element={<AccountDetail />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
