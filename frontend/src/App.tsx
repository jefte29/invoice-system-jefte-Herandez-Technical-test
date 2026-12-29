import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { LoginPage } from './features/auth/LoginPage'
import { LogoutPage } from './features/auth/LogoutPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { CustomerFormPage } from './features/customers/CustomerFormPage'
import { CustomerListPage } from './features/customers/CustomerListPage'
import { InvoiceDetailPage } from './features/invoices/InvoiceDetailPage'
import { InvoiceFormPage } from './features/invoices/InvoiceFormPage'
import { InvoiceListPage } from './features/invoices/InvoiceListPage'
import { ProductFormPage } from './features/products/ProductFormPage'
import { ProductListPage } from './features/products/ProductListPage'
import { MonthlyReportPage } from './features/reports/MonthlyReportPage'
import { NotFoundPage } from './pages/NotFoundPage'

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/facturas" replace />} />
          <Route path="facturas" element={<InvoiceListPage />} />
          <Route path="facturas/nueva" element={<InvoiceFormPage />} />
          <Route path="facturas/:id" element={<InvoiceDetailPage />} />
          <Route path="facturas/:id/editar" element={<InvoiceFormPage />} />
          <Route path="clientes" element={<CustomerListPage />} />
          <Route path="clientes/nuevo" element={<CustomerFormPage />} />
          <Route path="clientes/:id/editar" element={<CustomerFormPage />} />
          <Route path="productos" element={<ProductListPage />} />
          <Route path="productos/nuevo" element={<ProductFormPage />} />
          <Route path="productos/:id/editar" element={<ProductFormPage />} />
          <Route path="reportes" element={<MonthlyReportPage />} />
          <Route path="salir" element={<LogoutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
