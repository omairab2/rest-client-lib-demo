import { BrowserRouter, HashRouter, Route, Routes } from "react-router-dom";
import { AccountsList } from "./pages/AccountsList";
import { AccountDetail } from "./pages/AccountDetail";
import { AppShell, DemoScenarioPanel, DemoScenarioProvider } from "demo-ui";

const Router = import.meta.env.BASE_URL === "/" ? BrowserRouter : HashRouter;

function App() {
  return (
    <DemoScenarioProvider>
      <Router>
      <AppShell section="accounts">
        <DemoScenarioPanel />
        <Routes>
          <Route path="/" element={<AccountsList />} />
          <Route path="/accounts/:id" element={<AccountDetail />} />
        </Routes>
      </AppShell>
      </Router>
    </DemoScenarioProvider>
  );
}

export default App;
