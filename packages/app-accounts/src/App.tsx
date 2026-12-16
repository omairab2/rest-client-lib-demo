import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AccountsList } from "./pages/AccountsList";
import { AccountDetail } from "./pages/AccountDetail";
import { AppShell, DemoScenarioPanel, DemoScenarioProvider } from "demo-ui";

function App() {
  return (
    <DemoScenarioProvider>
      <BrowserRouter>
      <AppShell section="accounts">
        <DemoScenarioPanel />
        <Routes>
          <Route path="/" element={<AccountsList />} />
          <Route path="/accounts/:id" element={<AccountDetail />} />
        </Routes>
      </AppShell>
      </BrowserRouter>
    </DemoScenarioProvider>
  );
}

export default App;
