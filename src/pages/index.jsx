import { useCallback, useState, lazy, Suspense, useMemo } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useOutletContext,
} from "react-router-dom";
import MainLayout from "../layouts/MainLayout";

// Carga perezosa de componentes de página para reducir el bundle inicial y la memoria
const Dashboard = lazy(() => import("./Dashboard"));
const Stores = lazy(() => import("./Stores"));
const Users = lazy(() => import("./Users"));
const Products = lazy(() => import("./Products"));
const OrdersTable = lazy(() => import("./OrdersTable"));
const Price = lazy(() => import("./Price"));
const RecycleBin = lazy(() => import("./RecycleBin"));
const DetailsOrders = lazy(() => import("./DetailsOrders"));
const HelpDashboard = lazy(() => import("./HelpDashboard"));
const OrderTracking = lazy(() => import("./OrderTracking"));
// Componentes secundarios también lazy
const StoreDetail = lazy(() => import("../components/stores/StoreDetail"));
const ProductDetails = lazy(
  () => import("../components/products/ProductDetails"),
);

// Loading simplificado para evitar CLS
const PageLoader = () => (
  <div className="flex h-[60vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
  </div>
);

const DashboardWrapper = () => {
  const {
    isLoading,
    isFetching,
    error,
    tenants,
    marketplaceTenants,
    isAggregated,
    handleSelectOrderState,
  } = useOutletContext();

  return (
    <Dashboard
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      tenants={tenants}
      marketplaceTenants={marketplaceTenants}
      isAggregated={isAggregated}
      onSelectOrderState={handleSelectOrderState}
    />
  );
};

const StoresWrapper = () => {
  const { token, isLoading, error, authorizedTenants } = useOutletContext();

  return (
    <Stores
      token={token}
      isLoading={isLoading}
      error={error}
      authorizedTenants={authorizedTenants || []}
    />
  );
};

const StoreDetailWrapper = () => {
  const { token, user } = useOutletContext();
  return <StoreDetail token={token} currentUser={user} />;
};

const OrdersTableWrapper = () => {
  const {
    token,
    user,
    selectedTenantId,
    selectedTenantName,
    resolvedOrderState,
    marketplaceTenants,
  } = useOutletContext();

  const navigate = useNavigate();
  const [selectedOrder, setSelectedOrder] = useState(null);

  const availableMarketplaces = useMemo(() => {
    if (!Array.isArray(marketplaceTenants)) return [];

    const cleanMarketplaceName = (name) => {
      if (!name) return "";
      return String(name).replace(/[-_]+/g, " ").trim();
    };

    let rawNames = [];

    if (selectedTenantId) {
      const currentTenant = marketplaceTenants.find(
        (t) => t.tenantId === selectedTenantId || t.id === selectedTenantId,
      );
      if (currentTenant && Array.isArray(currentTenant.marketplaces)) {
        rawNames = currentTenant.marketplaces.map((m) => m.name);
      }
    } else {
      rawNames = marketplaceTenants.flatMap((t) =>
        Array.isArray(t.marketplaces) ? t.marketplaces.map((m) => m.name) : [],
      );
    }

    const uniqueRawNames = Array.from(new Set(rawNames.filter(Boolean)));

    return uniqueRawNames
      .map((rawName) => ({
        raw: rawName,
        clean: cleanMarketplaceName(rawName),
      }))
      .sort((a, b) => a.clean.localeCompare(b.clean));
  }, [marketplaceTenants, selectedTenantId]);

  const handleSelectOrder = useCallback(
    (order) => {
      const orderId = order?._id ?? order?.id ?? null;
      if (!orderId) {
        return;
      }
      setSelectedOrder(order);
      navigate(`/orders/${encodeURIComponent(orderId)}`, {
        state: {
          order,
          fromOrderState: resolvedOrderState,
        },
      });
    },
    [navigate, resolvedOrderState],
  );

  return (
    <OrdersTable
      token={token}
      selectedTenantId={selectedTenantId}
      selectedTenantName={selectedTenantName}
      selectedOrderState={resolvedOrderState}
      onSelectOrder={handleSelectOrder}
      user={user}
      availableMarketplaces={availableMarketplaces}
    />
  );
};
const OrderTrackingWrapper = () => {
  const { token, selectedTenantId, selectedTenantName, marketplaceTenants } =
    useOutletContext();

  const navigate = useNavigate();

  const availableMarketplaces = useMemo(() => {
    if (!Array.isArray(marketplaceTenants)) return [];

    const cleanMarketplaceName = (name) =>
      name ? String(name).replace(/[-_]+/g, " ").trim() : "";

    const rawNames = selectedTenantId
      ? marketplaceTenants
          .find(
            (t) => t.tenantId === selectedTenantId || t.id === selectedTenantId,
          )
          ?.marketplaces?.map((m) => m.name) || []
      : marketplaceTenants.flatMap((t) =>
          Array.isArray(t.marketplaces)
            ? t.marketplaces.map((m) => m.name)
            : [],
        );

    return Array.from(new Set(rawNames.filter(Boolean)))
      .map((rawName) => ({
        raw: rawName,
        clean: cleanMarketplaceName(rawName),
      }))
      .sort((a, b) => a.clean.localeCompare(b.clean));
  }, [marketplaceTenants, selectedTenantId]);

  const handleSelectOrder = useCallback(
    (order) => {
      const orderId = order?._id ?? order?.id ?? null;
      if (!orderId) return;

      navigate(`/orders/${encodeURIComponent(orderId)}`, {
        state: {
          order,
          from: "orders-tracking",
        },
      });
    },
    [navigate],
  );

  return (
    <OrderTracking
      token={token}
      selectedTenantId={selectedTenantId}
      selectedTenantName={selectedTenantName}
      onSelectOrder={handleSelectOrder}
      availableMarketplaces={availableMarketplaces}
    />
  );
};

const RecycleBinWrapper = () => {
  const { token, user, selectedTenantId } = useOutletContext();
  const navigate = useNavigate();

  const handleSelectOrder = useCallback(
    (order) => {
      const orderId = order?._id ?? order?.id ?? null;
      if (!orderId) {
        return;
      }
      navigate(`/orders/${encodeURIComponent(orderId)}`, {
        state: { order },
      });
    },
    [navigate],
  );

  return (
    <RecycleBin
      token={token}
      selectedTenantId={selectedTenantId}
      onSelectOrder={handleSelectOrder}
      user={user}
    />
  );
};

const DetailsRoute = () => {
  const { token, user, lastOrderState } = useOutletContext();
  const routeParams = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const fallbackOrder = location.state?.order ?? null;
  const lastKnownOrderState =
    location.state?.fromOrderState ?? lastOrderState ?? null;

  const handleCloseOrderDetails = useCallback(() => {
    if (location.state?.from === "orders-tracking") {
      navigate("/orders-tracking", { replace: true });
    } else if (lastKnownOrderState) {
      navigate(`/orders?state=${encodeURIComponent(lastKnownOrderState)}`, {
        replace: true,
      });
    } else {
      navigate("/orders", { replace: true });
    }
  }, [navigate, lastKnownOrderState, location.state]);

  return (
    <DetailsOrders
      token={token}
      orderId={routeParams.orderId ?? null}
      fallbackOrder={fallbackOrder}
      onClose={handleCloseOrderDetails}
      currentUser={user}
    />
  );
};

const ProductDetailsRoute = () => {
  const { token } = useOutletContext();
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const handleCloseProductDetails = useCallback(() => {
    if (location.state?.from === "price") {
      navigate("/price", { replace: true });
    } else {
      navigate("/products", { replace: true });
    }
  }, [navigate, location.state]);

  return (
    <ProductDetails
      token={token}
      productId={productId}
      onClose={handleCloseProductDetails}
    />
  );
};

const Index = ({ token, currentUser }) => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<MainLayout token={token} currentUser={currentUser} />}>
          <Route path="/" element={<DashboardWrapper />} />
          <Route path="/stores" element={<StoresWrapper />} />
          <Route path="/users" element={<Users />} />
          <Route path="/stores/:storeId" element={<StoreDetailWrapper />} />
          <Route path="/products" element={<Products />} />
          <Route
            path="/products/:productId"
            element={<ProductDetailsRoute />}
          />
          <Route path="/orders" element={<OrdersTableWrapper />} />
          <Route path="/price" element={<Price />} />
          <Route path="/help" element={<HelpDashboard />} />
          <Route path="/recycle" element={<RecycleBinWrapper />} />
          <Route
            path="/orders/detalle"
            element={<Navigate to="/orders" replace />}
          />
          <Route path="/orders/:orderId" element={<DetailsRoute />} />
          <Route path="/orders-tracking" element={<OrderTrackingWrapper />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default Index;
