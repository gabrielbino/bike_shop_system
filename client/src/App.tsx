import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import ClientForm from "./pages/ClientForm";
import ClientDetails from "./pages/ClientDetails";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import OrderForm from "./pages/OrderForm";
import Services from "./pages/Services";
import Remarketing from "./pages/Remarketing";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";
import Users from "./pages/Users";
import ApproveQuote from "./pages/ApproveQuote";
import NotFound from "./pages/NotFound";

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/approve-quote/:orderId" component={ApproveQuote} />
      
      {/* Protected routes with DashboardLayout */}
      <Route path="/">
        <DashboardLayout>
          <Dashboard />
        </DashboardLayout>
      </Route>
      
      <Route path="/clients">
        <DashboardLayout>
          <Clients />
        </DashboardLayout>
      </Route>
      
      <Route path="/clients/new">
        <DashboardLayout>
          <ClientForm />
        </DashboardLayout>
      </Route>
      
      <Route path="/clients/:id/edit">
        <DashboardLayout>
          <ClientForm />
        </DashboardLayout>
      </Route>
      
      <Route path="/clients/:id">
        <DashboardLayout>
          <ClientDetails />
        </DashboardLayout>
      </Route>
      
      <Route path="/orders">
        <DashboardLayout>
          <Orders />
        </DashboardLayout>
      </Route>
      
      <Route path="/orders/new">
        <DashboardLayout>
          <OrderForm />
        </DashboardLayout>
      </Route>
      
      <Route path="/orders/:id">
        <DashboardLayout>
          <OrderDetails />
        </DashboardLayout>
      </Route>
      
      <Route path="/services">
        <DashboardLayout>
          <Services />
        </DashboardLayout>
      </Route>
      
      <Route path="/remarketing">
        <DashboardLayout>
          <Remarketing />
        </DashboardLayout>
      </Route>
      
      <Route path="/audit-logs">
        <DashboardLayout>
          <AuditLogs />
        </DashboardLayout>
      </Route>
      
      <Route path="/settings">
        <DashboardLayout>
          <Settings />
        </DashboardLayout>
      </Route>
      
      <Route path="/users">
        <DashboardLayout>
          <Users />
        </DashboardLayout>
      </Route>
      
      {/* Fallback */}
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
