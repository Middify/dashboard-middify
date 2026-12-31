import { useState, useCallback, useMemo, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DASHBOARD_COLUMNS_TEMPLATE,
  useOrdersData,
  useTenantColumns,
  fetchOrdersByState,
} from "../../api/orders/getOrdersByState";
import {
  formatCurrency,
  formatDateTime,
  getSelectedStateLabel,
} from "./helpers";
import { useExportOrders } from "./useExportOrders";
import { useTableState } from "../../hooks/useTableState";

const HeaderSelectFilter = ({ title, value, onChange, options = [] }) => (
  <div className="flex flex-col w-full gap-1.5 justify-center h-full">
    <span className="font-semibold text-[11px] text-slate-600 uppercase tracking-wider truncate leading-none">
      {title}
    </span>
    <select
      className="w-full rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none capitalize cursor-pointer font-normal shadow-sm"
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
    >
      <option value="">Todos</option>
      {(options || []).map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);

const HeaderInputFilter = ({
  title,
  value,
  onChange,
  placeholder = "Buscar...",
}) => {
  const [localVal, setLocalVal] = useState(value || "");

  // Sincroniza cuando el padre limpia el filtro desde los chips
  useEffect(() => {
    setLocalVal(value || "");
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localVal !== (value || "")) onChange(localVal);
    }, 600);
    return () => clearTimeout(timer);
  }, [localVal, value, onChange]);

  return (
    <div className="flex flex-col w-full gap-1.5 justify-center h-full">
      <span className="font-semibold text-[11px] text-slate-600 uppercase tracking-wider truncate leading-none">
        {title}
      </span>
      <input
        type="text"
        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none font-normal shadow-sm"
        placeholder={placeholder}
        value={localVal}
        onChange={(e) => setLocalVal(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      />
    </div>
  );
};

const marketplaceLogos = import.meta.glob(
  "../../assets/marketplace/*.{png,jpg,jpeg,webp}",
  { eager: true },
);

const getLogoUrl = (marketName) => {
  if (!marketName) return null;
  let normalized = String(marketName).toLowerCase().replace(/\s+/g, "");

  if (normalized.includes("meli")) normalized = "mercadolibre";

  for (const path in marketplaceLogos) {
    const fileName = path.split("/").pop().toLowerCase();
    if (
      fileName.includes(normalized) ||
      normalized.includes(fileName.split(".")[0])
    ) {
      return marketplaceLogos[path].default || marketplaceLogos[path];
    }
  }
  return null;
};

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const getColumnRawValue = (order, key) => {
  if (!order) return null;

  switch (key) {
    case "marketPlace":
    case "marketplace":
    case "logoTienda":
      return order.marketPlace?.name || order.tennantName || "Desconocida";
    case "_id":
    case "idOrden":
      return (
        order.extras?.idOrderMarket ||
        order.idOrderMarket ||
        order.marketPlace?.orderId ||
        order.market?.orderId ||
        "Sin ID"
      );
    case "creation":
    case "fechaOrigen":
      return order.marketPlace?.creation || "—";
    case "brand":
    case "fechaMiddify":
      return order.creation || "—";
    case "lastUpdate":
    case "fechaActualizacion":
      return order.lastUpdate || "—";
    case "stages":
    case "estadoMiddify":
      return order.status || order.state || "—";
    case "status":
    case "estadoOrigen":
      return order.marketPlace?.status || "—";
    case "subTotal":
    case "costoEnvio":
      return order.shipping?.cost?.amount ?? 0;
    case "total":
    case "totalPagado": {
      const totalVal = order.total ?? order.marketPlace?.total ?? 0;
      return typeof totalVal === "object" && totalVal !== null
        ? totalVal.amount || 0
        : totalVal;
    }
    case "salesOrder": {
      const stages = Array.isArray(order.stages) ? order.stages : [];
      const salesStage =
        stages.find(
          (s) =>
            s.name === "createSalesOrder" &&
            (s.extras?.salesOrderId || s.extras?.salesOrderNumber),
        ) ||
        stages.find(
          (s) => s.extras?.salesOrderId || s.extras?.salesOrderNumber,
        );

      return (
        salesStage?.extras?.salesOrderId ??
        salesStage?.extras?.salesOrderNumber ??
        "—"
      );
    }
    case "taxes":
    case "folioBoleta": {
      const doc = (order.documents || []).find((d) => {
        const t = String(d?.type || "").toLowerCase();
        return (
          t.includes("boleta") ||
          t.includes("invoice") ||
          t.includes("dte") ||
          t.includes("factura") ||
          t.includes("documento")
        );
      });

      const docFolio = doc?.folio || doc?.number || doc?.idDocNo || doc?.name;
      if (docFolio) return docFolio;

      // Fallback: buscar docNumber en stages cuando no se genera PDF
      const stages = Array.isArray(order.stages) ? order.stages : [];
      const invoiceStage =
        stages.find(
          (s) => s.name === "createInvoice" && s.extras?.docNumber != null,
        ) || stages.find((s) => s.extras?.docNumber != null);

      return invoiceStage?.extras?.docNumber ?? "—";
    }
    case "documents":
    case "boletaPdf": {
      const doc = (order.documents || []).find((d) => {
        const t = String(d?.type || "").toLowerCase();
        return (
          t.includes("boleta") ||
          t.includes("invoice") ||
          t.includes("dte") ||
          t.includes("factura") ||
          t.includes("documento")
        );
      });

      return doc?.url || doc?.URL || doc?.link || doc?.pdf || null;
    }
    case "message":
    case "mensaje":
      return order.message || "—";
    case "courierName":
      return order.extras?.courierName || "—";
    case "courierStatus": {
      const history =
        order.extras?.courierStatusHistory?.length > 0
          ? order.extras.courierStatusHistory
          : order.extras?.pinflagHistory || [];
      const last = history[history.length - 1];
      return last ? last.statusName || last.statusId || last.status : "—";
    }
    case "wmsName":
      return order.extras?.wmsName || "—";
    case "wmsStatus": {
      const history = order.extras?.wmsStatusHistory || [];
      const last = history[history.length - 1];
      return last ? last.statusName || last.statusId : "—";
    }
    default:
      return order[key];
  }
};

const formatColumnValue = (key, order) => {
  const value = getColumnRawValue(order, key);
  if (value === null || value === undefined || value === "—") return "—";

  if (
    [
      "creation",
      "fechaOrigen",
      "brand",
      "fechaMiddify",
      "lastUpdate",
      "fechaActualizacion",
    ].includes(key)
  ) {
    return formatDateTime(value);
  }
  if (["costoEnvio", "totalPagado", "subTotal", "total"].includes(key))
    return formatCurrency(value);
  return String(value);
};

const buildColumnDefinition = (
  column,
  headerFilters = {},
  availableOriginStatuses = [],
) => {
  const base = {
    field: column.value,
    headerName: column.title ?? column.value,
    sortable: true,
    flex: 1,
    minWidth: 160,
    renderCell: ({ row }) => (
      <span className="text-sm text-slate-700">{row[column.value] ?? "—"}</span>
    ),
  };

  switch (column.value) {
    case "marketPlace":
    case "marketplace":
    case "logoTienda":
      return {
        ...base,
        minWidth: 100,
        align: "center",
        headerAlign: "center",
        renderCell: ({ row }) => {
          const brandName = row.rawOrder?.marketPlace?.name || "";
          const logoUrl = getLogoUrl(brandName);
          return logoUrl ? (
            <img
              src={logoUrl}
              alt={brandName}
              className="h-8 w-auto object-contain"
              title={brandName}
            />
          ) : (
            <span className="text-xs font-bold text-slate-500 uppercase">
              {brandName.substring(0, 8)}
            </span>
          );
        },
      };

    case "subTotal":
    case "total":
    case "costoEnvio":
    case "totalPagado":
      return {
        ...base,
        align: "right",
        headerAlign: "right",
        minWidth: 120,
        sortComparator: (v1, v2) => {
          const num1 = Number(String(v1).replace(/[^0-9-]+/g, "")) || 0;
          const num2 = Number(String(v2).replace(/[^0-9-]+/g, "")) || 0;
          return num1 - num2;
        },
        renderCell: ({ row }) => (
          <span className="pr-3 text-sm font-medium text-slate-700 tabular-nums">
            {row[column.value]}
          </span>
        ),
      };

    case "stages":
    case "estadoMiddify":
      return {
        ...base,
        minWidth: 160,
        renderHeader: (params) => (
          <HeaderSelectFilter
            title={params.colDef.headerName}
            value={headerFilters?.processingStatus}
            onChange={headerFilters?.setProcessingStatus}
            options={[
              { label: "Ingresada", value: "ingresada" },
              { label: "Procesada", value: "procesada" },
              { label: "Error", value: "error" },
              { label: "Descartada", value: "descartada" },
            ]}
          />
        ),
        renderCell: ({ row }) => {
          const val = String(row[column.value] || "").toLowerCase();
          const isSuccess =
            val.includes("procesada") || val.includes("success");
          const isError = val.includes("error") || val.includes("descartada");

          let colors = "bg-slate-100 text-slate-700 border-slate-200";
          if (isSuccess)
            colors = "bg-emerald-50 text-emerald-700 border-emerald-200";
          if (isError) colors = "bg-rose-50 text-rose-700 border-rose-200";

          return (
            <span
              className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${colors} capitalize`}
            >
              {row[column.value] ?? "—"}
            </span>
          );
        },
      };

    case "status":
    case "estadoOrigen":
      return {
        ...base,
        minWidth: 170,
        renderHeader: (params) => (
          <HeaderSelectFilter
            title={params.colDef.headerName}
            value={headerFilters?.originStatus}
            onChange={headerFilters?.setOriginStatus}
            options={availableOriginStatuses}
          />
        ),
        renderCell: ({ row }) => {
          const rawStatus = String(row[column.value] || "");
          const val = rawStatus.toLowerCase().trim();
          const STATUS_TRANSLATIONS = {
            abandoned: "Abandonada",
            "pending payment": "Pago Pendiente",
            paid: "Pagada",
            shipped: "Enviada",
            delivered: "Entregada",
            canceled: "Cancelada",
            cancelled: "Cancelada",
            open: "Abierta",
            created: "Creada",
            unfulfilled: "No Procesada",
            fulfilled: "Procesada",
            closed: "Cerrada",
            confirmed: "Confirmado",
            "ready-for-handling": "Lista para Preparación",
            handling: "En Preparación",
            pending: "Pendiente",
            ready_to_ship: "Lista para Envío",
            acknowledged: "Recibida",
            close: "Cerrada",
          };
          const displayStatus =
            STATUS_TRANSLATIONS[val] ||
            rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);

          return (
            <span className="text-sm font-medium text-slate-700 capitalize">
              {displayStatus}
            </span>
          );
        },
      };

    case "salesOrder":
      return {
        ...base,
        minWidth: 150,
        align: "center",
        headerAlign: "center",
        renderHeader: (params) => (
          <HeaderInputFilter
            title={params.colDef.headerName}
            value={headerFilters?.salesOrder}
            onChange={(val) =>
              headerFilters.setDynamicFilter &&
              headerFilters.setDynamicFilter("salesOrder", val)
            }
            placeholder="Buscar..."
          />
        ),
        renderCell: ({ row }) => {
          const val = row[column.value];
          if (!val || val === "—") {
            return <span className="text-slate-300">—</span>;
          }
          return (
            <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
              {val}
            </span>
          );
        },
      };

    case "taxes":
    case "folioBoleta":
      return {
        ...base,
        minWidth: 160,
        align: "center",
        headerAlign: "center",
        renderHeader: (params) => (
          <HeaderInputFilter
            title={params.colDef.headerName}
            value={headerFilters?.folio}
            onChange={headerFilters?.setFolio}
            placeholder="Buscar..."
          />
        ),
        renderCell: ({ row }) => {
          const val = row[column.value];
          if (!val || val === "—") {
            return <span className="text-slate-300">—</span>;
          }
          return (
            <span className="font-mono text-xs text-slate-700">{val}</span>
          );
        },
      };

    case "documents":
    case "boletaPdf":
      return {
        ...base,
        minWidth: 90,
        align: "center",
        headerAlign: "center",
        renderCell: ({ row }) => {
          const pdfUrl = row[column.value];
          if (!pdfUrl || pdfUrl === "—") {
            return (
              <svg
                className="h-5 w-5 text-slate-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                />
              </svg>
            );
          }
          return (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="text-indigo-600 hover:text-indigo-800 transition-colors"
              title="Ver Boleta PDF"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </a>
          );
        },
      };

    case "_id":
    case "idOrden":
      return {
        ...base,
        minWidth: 160,
        renderCell: ({ row }) => (
          <span className="font-mono text-xs text-slate-600">
            {row.displayId}
          </span>
        ),
      };

    case "message":
    case "mensaje":
      return {
        ...base,
        minWidth: 200,
        renderCell: ({ row }) => (
          <span
            className="text-xs text-slate-500 truncate"
            title={row[column.value]}
          >
            {row[column.value]}
          </span>
        ),
      };

    case "courierName":
    case "wmsName":
      return {
        ...base,
        minWidth: 150,
        renderHeader: (params) => {
          const uniqueNames = Array.from(
            new Set(
              (headerFilters.allRows || [])
                .map((o) => getColumnRawValue(o, column.value))
                .filter((v) => v && v !== "—"),
            ),
          ).map((st) => ({ value: st, label: st }));

          return (
            <HeaderSelectFilter
              title={params.colDef.headerName}
              value={headerFilters[column.value]}
              onChange={(val) =>
                headerFilters.setDynamicFilter &&
                headerFilters.setDynamicFilter(column.value, val)
              }
              options={uniqueNames}
            />
          );
        },
        renderCell: ({ row }) => {
          const val = row[column.value];
          if (!val || val === "—")
            return <span className="text-slate-300">—</span>;
          return (
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              {val}
            </span>
          );
        },
      };

    case "courierStatus":
    case "wmsStatus":
      return {
        ...base,
        minWidth: 170,
        renderHeader: (params) => {
          const isWms = column.value === "wmsStatus";
          const wmsStatuses = [{ value: "PACKED", label: "PACKED" }];
          const courierStatuses = [
            { value: "processed", label: "Procesado" },
            { value: "in_transit", label: "En Tránsito" },
            { value: "on_delivery", label: "En Reparto" },
            { value: "delivered", label: "Entregado" },
          ];
          const currentOptions = isWms ? wmsStatuses : courierStatuses;

          return (
            <HeaderSelectFilter
              title={params.colDef.headerName}
              value={headerFilters[column.value]}
              onChange={(val) =>
                headerFilters.setDynamicFilter &&
                headerFilters.setDynamicFilter(column.value, val)
              }
              options={currentOptions}
            />
          );
        },
        renderCell: ({ row }) => {
          const val = row[column.value];
          if (!val || val === "—")
            return <span className="text-slate-300">—</span>;

          const isWms = column.value === "wmsStatus";
          return (
            <span
              className={`px-2.5 py-1 text-xs font-semibold rounded-md border capitalize whitespace-nowrap ${
                isWms
                  ? "text-blue-700 bg-blue-50 border-blue-200"
                  : "text-purple-700 bg-purple-50 border-purple-200"
              }`}
            >
              {val}
            </span>
          );
        },
      };

    default:
      return base;
  }
};

export const useOrdersTableLogic = ({
  token = null,
  selectedTenantId = null,
  selectedTenantName = null,
  selectedOrderState = null,
  onSelectOrder = () => {},
  onExportSuccess = () => {},
  orderIdFilter,
  startDateFilter,
  endDateFilter,
  sortModel,
  originStatusFilter,
  setOriginStatusFilter,
  processingStatusFilter,
  setProcessingStatusFilter,
  folioFilter,
  setFolioFilter,
}) => {
  const {
    paginationModel,
    setPaginationModel,
    rowSelectionModel,
    refreshTrigger,
    handleToggleRowSelection,
    handleToggleAllRows,
    handleSelectionModelChange,
    triggerRefresh,
    resetPagination,
  } = useTableState({ initialPageSize: 100 });

  const [selectedMarketplace, setSelectedMarketplace] = useState("");
  const [dynamicFilters, setDynamicFilters] = useState({});

  const handleDynamicFilterChange = useCallback(
    (key, value) => {
      setDynamicFilters((prev) => ({ ...prev, [key]: value }));
      resetPagination();
    },
    [resetPagination],
  );

  const clearDynamicFilters = useCallback(() => {
    setDynamicFilters({});
    resetPagination();
  }, [resetPagination]);

  const apiStatus = selectedOrderState
    ? selectedOrderState.replace(/_/g, " ")
    : undefined;
  const queryClient = useQueryClient();

  const queryParams = useMemo(
    () => ({
      tenantId: selectedTenantId || undefined,
      tenantName: selectedTenantName || undefined,
      state: apiStatus,
      page: paginationModel.page + 1,
      pageSize: paginationModel.pageSize,
      marketPlace: selectedMarketplace || undefined,
      orderId: orderIdFilter,
      startDate: startDateFilter,
      endDate: endDateFilter,
      sortField: sortModel?.[0]?.field,
      sortDirection: sortModel?.[0]?.sort,
      originStatus: originStatusFilter || undefined,
      processingStatus: processingStatusFilter || undefined,
      salesOrder: dynamicFilters.salesOrder || undefined,
      folio: folioFilter || undefined,
      courierName: dynamicFilters.courierName || undefined,
      courierStatus: dynamicFilters.courierStatus || undefined,
      wmsName: dynamicFilters.wmsName || undefined,
      wmsStatus: dynamicFilters.wmsStatus || undefined,
    }),
    [
      selectedTenantId,
      selectedTenantName,
      apiStatus,
      paginationModel.page,
      paginationModel.pageSize,
      selectedMarketplace,
      orderIdFilter,
      startDateFilter,
      endDateFilter,
      sortModel,
      originStatusFilter,
      processingStatusFilter,
      folioFilter,
      dynamicFilters,
    ],
  );

  const hasActiveFilters = Boolean(
    selectedMarketplace ||
    orderIdFilter ||
    startDateFilter ||
    endDateFilter ||
    originStatusFilter ||
    processingStatusFilter ||
    dynamicFilters.salesOrder ||
    folioFilter ||
    dynamicFilters.courierName ||
    dynamicFilters.courierStatus ||
    dynamicFilters.wmsName ||
    dynamicFilters.wmsStatus,
  );

  const {
    data: ordersData,
    isLoading: loadingOrders,
    isFetching: fetchingOrders,
    error,
  } = useOrdersData(token, queryParams, refreshTrigger);

  const orders = ordersData?.orders || [];
  const meta = ordersData?.meta || {};
  const isBusy = loadingOrders || fetchingOrders;

  const availableOriginStatuses = useMemo(() => {
    const STATUS_TRANSLATIONS = {
      abandoned: "Abandonada",
      "pending payment": "Pago Pendiente",
      paid: "Pagada",
      shipped: "Enviada",
      delivered: "Entregada",
      canceled: "Cancelada",
      cancelled: "Cancelada",
      open: "Abierta",
      created: "Creada",
      unfulfilled: "No Procesada",
      fulfilled: "Procesada",
      closed: "Cerrada",
      confirmed: "Confirmado",
      pending: "Pendiente",
    };

    const set = new Set();
    orders.forEach((o) => {
      const st = o.marketPlace?.status;
      if (st) set.add(st);
    });

    return Array.from(set).map((st) => ({
      value: st,
      label: STATUS_TRANSLATIONS[st.toLowerCase().trim()] || st,
    }));
  }, [orders]);

  // Prefetch controlado: solo precarga la página siguiente cuando no hay filtros activos
  useEffect(() => {
    if (!token || !selectedTenantId || hasActiveFilters) return;
    const nextPage = paginationModel.page + 2;
    if (meta?.totalPages && nextPage > meta.totalPages) return;

    const prefetchParams = { ...queryParams, page: nextPage };
    queryClient.prefetchQuery({
      queryKey: ["orders", token, prefetchParams, refreshTrigger],
      queryFn: ({ signal }) =>
        fetchOrdersByState({ token, params: prefetchParams, signal }),
      staleTime: 1000 * 120,
      cacheTime: 1000 * 600,
    });
  }, [
    token,
    selectedTenantId,
    hasActiveFilters,
    queryParams,
    refreshTrigger,
    paginationModel.page,
    meta?.totalPages,
    queryClient,
  ]);

  const { data: columnsData } = useTenantColumns(
    token,
    selectedTenantId,
    selectedTenantName,
  );

  const {
    isExporting,
    exportStatus,
    downloadUrl: exportDownloadUrl,
    error: exportError,
    startExport,
    resetExportState,
  } = useExportOrders({
    token,
    onSuccess: onExportSuccess,
  });

  useEffect(() => {
    resetPagination();
  }, [selectedTenantId, selectedOrderState, resetPagination]);

  const headerFilters = useMemo(
    () => ({
      originStatus: originStatusFilter,
      setOriginStatus: setOriginStatusFilter,
      processingStatus: processingStatusFilter,
      setProcessingStatus: setProcessingStatusFilter,
      folio: folioFilter,
      setFolio: setFolioFilter,
      setDynamicFilter: handleDynamicFilterChange,
      ...dynamicFilters,
      allRows: orders,
    }),
    [
      originStatusFilter,
      setOriginStatusFilter,
      processingStatusFilter,
      setProcessingStatusFilter,
      folioFilter,
      setFolioFilter,
      handleDynamicFilterChange,
      dynamicFilters,
      orders,
    ],
  );

  const activeColumns = useMemo(() => {
    let mergedColumns = [...DASHBOARD_COLUMNS_TEMPLATE];

    const hasLogistics = orders.some(
      (o) =>
        o.extras?.courierName ||
        o.extras?.courierStatusHistory?.length > 0 ||
        o.extras?.pinflagHistory?.length > 0 ||
        o.extras?.wmsName ||
        o.extras?.wmsStatusHistory?.length > 0,
    );

    if (hasLogistics) {
      mergedColumns.push({
        value: "courierName",
        title: "Courier",
        active: true,
      });
      mergedColumns.push({
        value: "courierStatus",
        title: "Estado Courier",
        active: true,
      });
      mergedColumns.push({
        value: "wmsName",
        title: "Bodega (WMS)",
        active: true,
      });
      mergedColumns.push({
        value: "wmsStatus",
        title: "Estado WMS",
        active: true,
      });
    }

    if (Array.isArray(columnsData) && columnsData.length > 0) {
      mergedColumns = mergedColumns.map((templateCol) => {
        const backendCol = columnsData.find(
          (bc) => bc.value === templateCol.value,
        );
        return {
          ...templateCol,
          active: backendCol ? backendCol.active : templateCol.active,
        };
      });
    }

    return mergedColumns
      .filter((c) => c?.active)
      .sort(
        (a, b) =>
          (a.sortOrder ?? a.originalIndex ?? 0) -
          (b.sortOrder ?? b.originalIndex ?? 0),
      );
  }, [columnsData, orders]);

  const rows = useMemo(() => {
    return orders.map((order, index) => {
      const orderId = order._id ?? order.id ?? `order-${index}`;
      const tenantId = order.tennantId ?? order.tenantId ?? "";

      const row = {
        id: orderId,
        _id: orderId,
        displayId:
          order.extras?.idOrderMarket ||
          order.idOrderMarket ||
          order.marketPlace?.orderId ||
          order.market?.orderId ||
          "Sin ID",
        internalId:
          order.internalId ||
          order.idOrderMarket ||
          order.marketPlace?.orderId ||
          orderId,
        customerName: order.customerName || "",
        total:
          typeof order.total === "object"
            ? order.total?.amount
            : order.total || order.marketPlace?.total || 0,
        status: order.status || order.state || order.marketPlace?.status || "—",
        creation: order.creation || order.marketPlace?.creation || "",
        tenantId,
        rawOrder: order,
      };
      activeColumns.forEach((col) => {
        if (col.value !== "_id") {
          row[col.value] = formatColumnValue(col.value, order);
        }
      });

      return row;
    });
  }, [orders, activeColumns]);

  const isStateChangeLocked = useMemo(() => {
    if (!rowSelectionModel || rowSelectionModel.length === 0) return false;

    const lockedStates = [
      "procesada",
      "success",
      "error",
      "failed",
      "descartada",
      "eliminada",
    ];

    return rowSelectionModel.some((id) => {
      const order = rows.find((r) => r.id === id);
      if (!order) return false;
      const state = String(order.status || order.state || "")
        .toLowerCase()
        .trim();
      return lockedStates.includes(state);
    });
  }, [rowSelectionModel, rows]);

  const columns = useMemo(() => {
    const baseColumns = activeColumns.map((col) =>
      buildColumnDefinition(col, headerFilters, availableOriginStatuses),
    );

    baseColumns.push({
      field: "detalles",
      headerName: "DETALLES",
      sortable: false,
      width: 100,
      align: "center",
      headerAlign: "center",
      renderCell: ({ row }) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelectOrder(row);
          }}
          className="flex h-full w-full items-center justify-center text-indigo-600 transition-colors hover:text-indigo-800"
          title="Ver Detalles"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
            />
          </svg>
        </button>
      ),
    });

    return baseColumns;
  }, [activeColumns, onSelectOrder, headerFilters, availableOriginStatuses]);

  const rowCount = useMemo(() => {
    if (meta?.totalPages && meta?.pageSize)
      return meta.totalPages * meta.pageSize;
    if (meta?.total) return meta.total;
    return orders.length;
  }, [meta, orders.length]);

  const getSelectedOrderIds = useCallback(
    () =>
      rows.filter((r) => rowSelectionModel.includes(r.id)).map((r) => r._id),
    [rows, rowSelectionModel],
  );

  const getSelectedOrders = useCallback(
    () =>
      rows
        .filter((r) => rowSelectionModel.includes(r.id))
        .map((r) => r.rawOrder),
    [rows, rowSelectionModel],
  );

  const formatOrdersForExportFunc = useCallback(
    (list) => {
      return list.map((order, i) => {
        const row = { id: i };
        activeColumns.forEach(
          (c) => (row[c.value] = formatColumnValue(c.value, order)),
        );
        return row;
      });
    },
    [activeColumns],
  );

  const handleExport = useCallback(
    (deliveryMethod = "email", onlySelected = false) => {
      const filters = {
        state: apiStatus,
        tenantId: selectedTenantId,
        tenantName: selectedTenantName,
        startDate: startDateFilter,
        endDate: endDateFilter,
        marketPlace: selectedMarketplace,
        originStatus: originStatusFilter,
        processingStatus: processingStatusFilter,
        folio: folioFilter,
        salesOrder: dynamicFilters.salesOrder,
      };

      if (onlySelected) {
        const selectedIds = getSelectedOrderIds();
        if (selectedIds && selectedIds.length > 0) {
          filters.orderIds = selectedIds;
        }
      }

      Object.keys(filters).forEach((k) => !filters[k] && delete filters[k]);

      startExport(filters, deliveryMethod);
    },
    [
      apiStatus,
      selectedTenantId,
      selectedTenantName,
      startDateFilter,
      endDateFilter,
      selectedMarketplace,
      originStatusFilter,
      processingStatusFilter,
      folioFilter,
      dynamicFilters.salesOrder,
      startExport,
      getSelectedOrderIds,
    ],
  );

  return {
    loading: isBusy,
    error,
    selectedStateLabel: getSelectedStateLabel(selectedOrderState),
    selectedRowIds: rowSelectionModel,
    getSelectedOrderIds,
    getSelectedOrders,
    isStateChangeLocked,
    selectedMarketplace,
    setSelectedMarketplace,
    availableOriginStatuses,
    dynamicFilters,
    handleDynamicFilterChange,
    clearDynamicFilters,
    clearSelection: () => handleSelectionModelChange([]),
    refreshData: triggerRefresh,
    formatOrdersForExport: formatOrdersForExportFunc,
    exporting: isExporting,
    exportStatus,
    exportDownloadUrl,
    exportError,
    resetExportState,
    onExport: handleExport,
    grid: {
      rows,
      columns,
      loading: isBusy,
      paginationModel,
      onPaginationModelChange: setPaginationModel,
      pageSizeOptions: PAGE_SIZE_OPTIONS,
      rowCount: Number(rowCount) || 0,
      onViewDetails: (row) => onSelectOrder(row),
      rowSelectionModel,
      onRowSelectionModelChange: handleSelectionModelChange,
      onToggleRowSelection: handleToggleRowSelection,
      onToggleAllRows: (ids) =>
        handleToggleAllRows(ids || rows.map((r) => r.id)),
      checkboxSelection: true,
    },
  };
};
