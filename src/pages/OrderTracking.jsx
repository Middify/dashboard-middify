import { useState, useEffect, useCallback } from "react";
import PropTypes from "prop-types";
import OrderJourneyStepper from "../components/orders/OrderJourneyStepper";
import { getOrdersTracking } from "../api/orders/getOrdersTracking";

const JOURNEY_HEADERS = [
  "Compra",
  "Ingreso Logis",
  "Importado",
  "Reservado",
  "Encajado",
  "Muelle",
  "Enviado",
  "En Preparación",
  "En Tránsito",
  "En Camino",
  "Entregado",
];

const CHANNEL_BADGES = {
  fcom: { label: "f.", bg: "bg-lime-400 text-white" },
  ripley: { label: "R", bg: "bg-slate-900 text-white" },
  paris: { label: "paris", bg: "bg-sky-500 text-white text-[9px]" },
  shopify: { label: "S", bg: "bg-emerald-500 text-white" },
  meli: { label: "ML", bg: "bg-yellow-400 text-slate-900" },
  woocommerce: { label: "W", bg: "bg-purple-600 text-white" },
  other: { label: "?", bg: "bg-slate-400 text-white" },
};

const formatCLP = (amount) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDateTime = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const OrderTracking = ({
  token = null,
  selectedTenantId = null,
  selectedTenantName = null,
  onSelectOrder = () => {},
  availableMarketplaces = [],
}) => {
  const [activeTab, setActiveTab] = useState("resumen");
  const [orders, setOrders] = useState([]);
  const [kpis, setKpis] = useState({
    ordersToday: 0,
    inTransit: 0,
    delivered: 0,
    incidents: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    marketPlace: "",
    startDate: "",
    endDate: "",
    courierName: "",
    shippingType: "",
    wmsStatus: "",
    pinflagStatus: "",
    hasReturn: "",
    search: "",
  });

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Reiniciar a página 1 al cambiar de tienda
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [selectedTenantId]);

  const fetchTracking = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getOrdersTracking({
        token,
        tenantId: selectedTenantId,
        tab: activeTab,
        page: pagination.page,
        pageSize: pagination.pageSize,
        filters,
      });

      setOrders(data.orders || []);
      setKpis(
        data.kpis || {
          ordersToday: 0,
          inTransit: 0,
          delivered: 0,
          incidents: 0,
        },
      );
      setPagination((prev) => ({
        ...prev,
        total: data.pagination?.total || 0,
        totalPages: data.pagination?.totalPages || 1,
      }));
    } catch (err) {
      console.error("Error cargando seguimiento de pedidos:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [
    token,
    selectedTenantId,
    activeTab,
    pagination.page,
    pagination.pageSize,
    filters,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTracking();
    }, 350);
    return () => clearTimeout(timer);
  }, [fetchTracking]);

  return (
    <div className="flex flex-col gap-4 pt-4">
      {/* 1. HEADER + TABS + 4 KPIS */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Seguimiento de Pedidos
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {selectedTenantName
              ? `Mostrando trazabilidad para ${selectedTenantName}`
              : "Mostrando trazabilidad de todas las tiendas"}
          </p>
          <div className="flex items-center gap-2 mt-3">
            {[
              { id: "resumen", label: "Resumen" },
              { id: "trazabilidad", label: "Trazabilidad" },
              { id: "incidencias", label: "Incidencias" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === tab.id
                    ? "bg-[#063279] text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tarjetas KPI */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              🛒
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Órdenes Hoy
              </p>
              <p className="text-lg font-extrabold text-slate-900">
                {kpis.ordersToday.toLocaleString("es-CL")}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              🚚
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                En Tránsito
              </p>
              <p className="text-lg font-extrabold text-slate-900">
                {kpis.inTransit.toLocaleString("es-CL")}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              ✓
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Entregadas
              </p>
              <p className="text-lg font-extrabold text-slate-900">
                {kpis.delivered.toLocaleString("es-CL")}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
              !
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Incidencias
              </p>
              <p className="text-lg font-extrabold text-red-600">
                {kpis.incidents.toLocaleString("es-CL")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. BARRA DE FILTROS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Canal
          </label>
          <select
            value={filters.marketPlace}
            onChange={(e) => updateFilter("marketPlace", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          >
            <option value="">Todos</option>
            {availableMarketplaces.length > 0 ? (
              availableMarketplaces.map((mp) => (
                <option key={mp.raw || mp} value={mp.raw || mp}>
                  {mp.clean || mp}
                </option>
              ))
            ) : (
              <>
                <option value="MELI_cl">Mercado Libre</option>
                <option value="fcom">Falabella</option>
                <option value="shopify">Shopify</option>
                <option value="paris">Paris</option>
                <option value="ripley">Ripley</option>
              </>
            )}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Desde
          </label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => updateFilter("startDate", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Hasta
          </label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => updateFilter("endDate", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Courier
          </label>
          <select
            value={filters.courierName}
            onChange={(e) => updateFilter("courierName", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          >
            <option value="">Todos</option>
            <option value="blue">Blue Express</option>
            <option value="chilexpress">Chilexpress</option>
            <option value="starken">Starken</option>
            <option value="home delivery">Home Delivery</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Tipo de envío
          </label>
          <select
            value={filters.shippingType}
            onChange={(e) => updateFilter("shippingType", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          >
            <option value="">Todos</option>
            <option value="Normal">Normal</option>
            <option value="Express">Express</option>
            <option value="Full">Full</option>
            <option value="delivery">Delivery</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Estado Logis
          </label>
          <select
            value={filters.wmsStatus}
            onChange={(e) => updateFilter("wmsStatus", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          >
            <option value="">Todos</option>
            <option value="ingreso">Ingreso</option>
            <option value="packed">Encajado</option>
            <option value="muelle">Muelle</option>
            <option value="enviado">Enviado</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Devolución
          </label>
          <select
            value={filters.hasReturn}
            onChange={(e) => updateFilter("hasReturn", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          >
            <option value="">Todos</option>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Búsqueda
          </label>
          <input
            type="text"
            placeholder="N° pedido, tracking o SKU..."
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* 3. LEYENDA DE ESTADOS */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-bold text-slate-700">
            Leyenda de estados del journey:
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />{" "}
            Completado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> En proceso
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Pendiente
            / En espera
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-300 bg-white" />{" "}
            No iniciado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Con
            incidencia
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Pasa el cursor por un hito para ver más detalles.
        </span>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* 4. TABLA PRINCIPAL + JOURNEY */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-3">Canal</th>
                <th className="px-3 py-3">N° pedido</th>
                <th className="px-3 py-3">Fecha Compra</th>
                <th className="px-3 py-3">Monto Venta</th>
                <th className="px-3 py-3">Despacho</th>
                <th className="px-3 py-3">Courier</th>
                <th className="px-3 py-3">Tipo</th>
                <th className="px-3 py-3">Tracking</th>
                <th className="px-3 py-3 text-center">Boleta</th>
                <th className="px-3 py-3 text-center">Devol.</th>
                <th className="px-3 py-3 text-center">Detalle</th>
                <th className="px-3 py-3 border-l border-slate-200">
                  <div className="text-center text-[11px] font-extrabold text-slate-700 mb-2 normal-case">
                    Journey del Pedido
                  </div>
                  <div className="grid grid-cols-11 gap-1 text-center text-[9px] font-semibold text-slate-500 normal-case min-w-[680px]">
                    {JOURNEY_HEADERS.map((h) => (
                      <span key={h} className="leading-tight">
                        {h}
                      </span>
                    ))}
                  </div>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="12" className="py-12 text-center">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-[#0074ff]" />
                    <p className="mt-2 text-xs font-semibold text-slate-500">
                      Cargando seguimiento de pedidos...
                    </p>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="12" className="py-12 text-center text-slate-400">
                    No se encontraron pedidos con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const badge =
                    CHANNEL_BADGES[order.channelKey] || CHANNEL_BADGES.other;
                  return (
                    <tr
                      key={order._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-3 py-3">
                        <span
                          title={order.channel}
                          className={`w-7 h-7 rounded-lg inline-flex items-center justify-center font-extrabold text-xs ${badge.bg}`}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td className="px-3 py-3 font-bold text-slate-800 whitespace-nowrap">
                        {order.orderNumber}
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap text-[11px]">
                        {formatDateTime(order.purchaseDate)}
                      </td>

                      <td className="px-3 py-3 font-semibold text-slate-800 whitespace-nowrap">
                        {formatCLP(order.saleAmount)}
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                        {formatCLP(order.shippingAmount)}
                      </td>

                      <td className="px-3 py-3 font-semibold text-slate-700 whitespace-nowrap">
                        {order.courier}
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          {order.shippingType}
                        </span>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        {order.trackingNumber ? (
                          order.trackingUrl ? (
                            <a
                              href={order.trackingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:underline font-mono text-[11px]"
                            >
                              {order.trackingNumber} ↗
                            </a>
                          ) : (
                            <span className="font-mono text-[11px] text-slate-600">
                              {order.trackingNumber}
                            </span>
                          )
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="px-3 py-3 text-center">
                        {order.invoiceUrl ? (
                          <a
                            href={order.invoiceUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Ver Boleta / DTE"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                          >
                            📄
                          </a>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="px-3 py-3 text-center">
                        {order.hasReturn ? (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[10px]">
                            Sí
                          </span>
                        ) : (
                          <span className="text-slate-400">No</span>
                        )}
                      </td>

                      <td className="px-3 py-3 text-center">
                        <button
                          onClick={() => onSelectOrder(order)}
                          title="Ver detalle del pedido"
                          className="inline-flex items-center justify-center w-7 h-7 rounded-lg hover:bg-slate-200 text-slate-600"
                        >
                          👁️
                        </button>
                      </td>

                      <td className="px-3 py-3 border-l border-slate-100">
                        <OrderJourneyStepper
                          steps={order.journey}
                          incidentDetail={order.incidentDetail}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5. PAGINADOR */}
        {!loading && orders.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50 text-xs">
            <span className="text-slate-500 font-medium">
              Mostrando página <b>{pagination.page}</b> de{" "}
              <b>{pagination.totalPages}</b> ({pagination.total} pedidos)
            </span>
            <div className="flex gap-2">
              <button
                disabled={pagination.page === 1}
                onClick={() =>
                  setPagination((p) => ({
                    ...p,
                    page: Math.max(1, p.page - 1),
                  }))
                }
                className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-600 disabled:opacity-40 hover:bg-slate-100"
              >
                Anterior
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setPagination((p) => ({
                    ...p,
                    page: Math.min(p.totalPages, p.page + 1),
                  }))
                }
                className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-600 disabled:opacity-40 hover:bg-slate-100"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

OrderTracking.propTypes = {
  token: PropTypes.string,
  selectedTenantId: PropTypes.string,
  selectedTenantName: PropTypes.string,
  onSelectOrder: PropTypes.func,
  availableMarketplaces: PropTypes.array,
};

export default OrderTracking;
