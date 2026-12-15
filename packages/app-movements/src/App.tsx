import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MovementsList } from "./pages/MovementsList";
import { MovementDetail } from "./pages/MovementDetail";
import { CreateMovement } from "./pages/CreateMovement";

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-2xl px-4 py-4">
            <span className="text-lg font-semibold text-brand-600">📊 Movimientos</span>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<MovementsList />} />
          <Route path="/movements/:id" element={<MovementDetail />} />
          <Route path="/new" element={<CreateMovement />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
