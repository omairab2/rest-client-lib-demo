import { BrowserRouter, HashRouter, Route, Routes } from "react-router-dom";
import { MovementsList } from "./pages/MovementsList";
import { MovementDetail } from "./pages/MovementDetail";
import { CreateMovement } from "./pages/CreateMovement";
import { AppShell, DemoScenarioPanel, DemoScenarioProvider } from "demo-ui";

const Router = import.meta.env.BASE_URL === "/" ? BrowserRouter : HashRouter;

function App() {
  return (
    <DemoScenarioProvider>
      <Router>
      <AppShell section="movements">
        <DemoScenarioPanel mutations />
        <Routes>
          <Route path="/" element={<MovementsList />} />
          <Route path="/movements/:id" element={<MovementDetail />} />
          <Route path="/new" element={<CreateMovement />} />
        </Routes>
      </AppShell>
      </Router>
    </DemoScenarioProvider>
  );
}

export default App;
