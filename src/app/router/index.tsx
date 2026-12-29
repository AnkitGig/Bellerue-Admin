import { OperatorRevenue } from '../../modules/super-admin/revenue/pages/OperatorRevenue';
import { TripDetails } from '../../modules/super-admin/trips/pages/TripDetails';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { paths } from './paths';
import { LoginPage } from '../../modules/auth/pages/LoginPage';
import { OperatorRegisterPage } from '../../modules/auth/pages/OperatorRegisterPage';
import { DriverRegisterPage } from '../../modules/auth/pages/DriverRegisterPage';
import { AdminDashboard } from '../../modules/super-admin/dashboard/pages/AdminDashboard';
import { OperatorsList } from '../../modules/super-admin/operators/pages/OperatorsList';
import { OperatorRequests } from '../../modules/super-admin/operators/pages/OperatorRequests';
import { VehiclesList } from '../../modules/super-admin/vehicles/pages/VehiclesList';
import { OperatorVehicles } from '../../modules/operator/vehicles/pages/OperatorVehicles';
import { OperatorVehicleDetails } from '../../modules/operator/vehicles/pages/OperatorVehicleDetails';
import { OperatorDashboard } from '../../modules/operator/dashboard/pages/OperatorDashboard';
import { MyDrivers } from '../../modules/operator/drivers/pages/MyDrivers';
import { AddVehicle } from '../../modules/operator/vehicles/pages/AddVehicle';
import { EditVehicle } from '../../modules/operator/vehicles/pages/EditVehicle';
import { VehicleAssignments } from '../../modules/operator/assignments/pages/VehicleAssignments';
import { TripsList } from '../../modules/super-admin/trips/pages/TripsList';
import { RevenueDashboard } from '../../modules/super-admin/revenue/pages/RevenueDashboard';
import { MyTrips } from '../../modules/operator/trips/pages/MyTrips';
import { EarningsDashboard } from '../../modules/operator/earnings/pages/EarningsDashboard';
import { OperatorDetails } from '../../modules/super-admin/operators/pages/OperatorDetails';
import { CompanyProfile } from '../../modules/operator/company/pages/CompanyProfile';
import { DriversList } from '../../modules/super-admin/drivers/pages/DriversList';
import { DriverDetails } from '../../modules/operator/drivers/pages/DriverDetails';
import { AdminReports } from '../../modules/super-admin/reports/pages/AdminReports';
import { OperatorReports } from '../../modules/operator/reports/pages/OperatorReports';
import { AdminNotifications } from '../../modules/super-admin/notifications/pages/AdminNotifications';
import { AdminSettings } from '../../modules/super-admin/settings/pages/AdminSettings';
import { OperatorNotifications } from '../../modules/operator/notifications/pages/OperatorNotifications';
import { OperatorSettings } from '../../modules/operator/settings/pages/OperatorSettings';
import { VehicleDetails } from '../../modules/super-admin/vehicles/pages/VehicleDetails';
import { VehicleCategoriesList } from '../../modules/super-admin/vehicle-categories/pages/VehicleCategoriesList';
import { ForgotPasswordPage } from '../../modules/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../../modules/auth/pages/ResetPasswordPage';
import { RequestDetails } from '../../modules/operator/driver-requests/pages/RequestDetails';
export const router = createBrowserRouter([
  { path: paths.login, element: <LoginPage /> },
  { path: paths.register, element: <OperatorRegisterPage /> },
  { path: paths.driverRegister, element: <DriverRegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { element: <ProtectedRoute role="SUPER_ADMIN" />, children: [
    { path: paths.admin.dashboard, element: <AdminDashboard /> },
    { path: paths.admin.operators, element: <OperatorsList /> },
    { path: paths.admin.operatorRequests, element: <OperatorRequests /> },
    { path: paths.admin.trips, element: <TripsList /> },
    { path: paths.admin.revenue, element: <RevenueDashboard /> },
    { path: '/admin/operators/:id', element: <OperatorDetails /> },
    { path: paths.admin.drivers, element: <DriversList /> },
    { path: '/admin/drivers/:id', element: <DriverDetails /> },
    { path: paths.admin.reports, element: <AdminReports /> },
    { path: paths.admin.notifications, element: <AdminNotifications /> },
    { path: paths.admin.settings, element: <AdminSettings /> },
    { path: '/admin/vehicles/:id', element: <VehicleDetails /> },
    { path: '/admin/trips/:id', element: <TripDetails /> },
    { path: '/admin/revenue/:id', element: <OperatorRevenue /> },
    { path: paths.admin.vehicles, element: <VehiclesList /> },
    { path: paths.admin.vehicleCategories, element: <VehicleCategoriesList /> },
  ] },
  { element: <ProtectedRoute role="OPERATOR" />, children: [
    { path: paths.operator.dashboard, element: <OperatorDashboard /> },
    { path: paths.operator.vehicles, element: <OperatorVehicles /> },
    { path: '/operator/vehicles/add', element: <AddVehicle /> },
    { path: '/operator/vehicles/:id', element: <OperatorVehicleDetails /> },
    { path: '/operator/vehicles/:id/edit', element: <EditVehicle /> },
    { path: paths.operator.assignments, element: <VehicleAssignments /> },
    { path: paths.operator.trips, element: <MyTrips /> },
    { path: paths.operator.earnings, element: <EarningsDashboard /> },
    { path: paths.operator.company, element: <CompanyProfile /> },
    { path: '/operator/drivers/:id', element: <DriverDetails /> },
    { path: paths.operator.reports, element: <OperatorReports /> },
    { path: paths.operator.notifications, element: <OperatorNotifications /> },
    { path: paths.operator.settings, element: <OperatorSettings /> },
    { path: '/operator/driver-requests/:id', element: <RequestDetails /> },
    { path: '/operator/trips/:id', element: <TripDetails /> },
    { path: paths.operator.requests, element: <MyDrivers key="requests" requests /> },
    { path: paths.operator.drivers, element: <MyDrivers key="drivers" /> },
  ] },
  { path: '*', element: <Navigate to={paths.login} replace /> },
]);
