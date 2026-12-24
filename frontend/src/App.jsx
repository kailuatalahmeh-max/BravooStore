import "./App.css";
import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useCartStore } from "./store/useCartStore";
import { useStoreName } from "./hooks/useStoreName";
import { usePublicSettingsStore } from "./store/usePublicSettingsStore";
import { setDefaultTitle } from "./hooks/useSeo";
import Home from "./pages/home/Home";
import AddItemData from "./pages/addItemData/AddItemData";
import ItemDetails from "./pages/itemDetails/ItemDetails";
import AdminDashboard from "./pages/adminDashboard/AdminDashboard";
import NotFound from "./pages/notFound/NotFound";
import AdminManagement from "./pages/adminManagement/AdminManagement";
import NewAdminLogIn from "./pages/newAdminLogIn/NewAdminLogIn";
import SuperAdminManagement from "./pages/superAdminManagement/SuperAdminManagement";
import MyOrders from "./pages/myOrders/MyOrders";
import AdminOrders from "./pages/adminOrders/AdminOrders";
import AdminAnalytics from "./pages/adminAnalytics/AdminAnalytics";
import StoreSettings from "./pages/storeSettings/StoreSettings";
import Policies from "./pages/policies/Policies";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import BackButton from "./components/backButton/BackButton";
import ConfirmDialog from "./components/confirmDialog/ConfirmDialog";
import LanguageSwitcher from "./components/languageSwitcher/LanguageSwitcher";

function App() {
  const initGuestId = useCartStore((state) => state.initGuestId);
  const getData = useCartStore((state) => state.getCartData);
  const storeName = useStoreName();
  // formatPrice() reads the currency; when it loads or changes, App
  // renders again, and so do all the pages (none of them is memo)
  usePublicSettingsStore((state) => state.currency);

  // The browser tab shows the store name from Store settings (index.html
  // has the default, for link previews). Pages with their own SEO (useSeo)
  // show their own title instead.
  useEffect(() => {
    setDefaultTitle(storeName);
  }, [storeName]);

  useEffect(() => {
    initGuestId();
    getData();
  }, [initGuestId, getData]);

  return (
    <>
      <Toaster
        position="top-center"
        // فوق كل المودالات (السلة 9999999، نافذة التأكيد 10000000)
        containerStyle={{ zIndex: 100000000 }}
        toastOptions={{
          duration: 3500,

          success: {
            duration: 3000,
          },
          error: {
            duration: 6000,
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/itemDetails/:id" element={<ItemDetails />} />
        <Route path="/admin/logIn" element={<NewAdminLogIn />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/policies" element={<Policies />} />

        <Route
          path="/admin/control-items"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "moderator", "super_admin"]}
            >
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/control-items/add"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "moderator", "super_admin"]}
            >
              <AddItemData />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders-management"
          element={
            <ProtectedRoute allowedRoles={["moderator", "super_admin"]}>
              <AdminOrders />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/management"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <AdminManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/admins-management"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <SuperAdminManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <AdminAnalytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/store-settings"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <StoreSettings />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
      <BackButton />
      <LanguageSwitcher />
      <ConfirmDialog />
    </>
  );
}

export default App;
