import { useState, useEffect, useCallback } from "react";
import ProductsTableHeader from "./ProductsTableHeader";

const formatDate = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};
const SkuMappingsTable = ({ tenantId, tenantName, token, user }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRetailer, setSelectedRetailer] = useState("");
  const [retailersList, setRetailersList] = useState([]);
  const [pagination, setPagination] = useState({
    totalItems: 0,
    totalPages: 1,
    limit: 50,
  });

  const fetchMappings = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const API_URL = `https://957chi25kf.execute-api.us-east-2.amazonaws.com/dev/products/mappings?tenantId=${tenantId}&page=${page}&limit=50&search=${search}&retailer=${encodeURIComponent(selectedRetailer)}`;

      const response = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        setPagination(result.pagination);
        if (!selectedRetailer && result.retailers) {
          setRetailersList(result.retailers);
        }
      }
    } catch (error) {
      console.error("Error cargando homologaciones:", error);
    } finally {
      setLoading(false);
    }
  }, [tenantId, token, page, search, selectedRetailer]);

  // Recargar cuando cambie la página, búsqueda o tenant
  useEffect(() => {
    // Pequeño delay (debounce) para no saturar la API al escribir rápido en el buscador
    const delayDebounce = setTimeout(() => {
      fetchMappings();
    }, 400);
    return () => clearTimeout(delayDebounce);
  }, [fetchMappings]);

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300">
      <ProductsTableHeader
        title="Catálogo Homologado"
        subtitle={`Gestionando SKUs para ${tenantName}`}
        token={token}
        user={user}
        tenantId={tenantId}
        tenantName={tenantName}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onDeleteSuccess={fetchMappings}
        infoChips={[
          { id: 1, label: "Total SKUs", value: pagination.totalItems },
        ]}
        extraFilters={
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500 hidden md:block">
              Filtrar por Retailer:
            </label>
            <select
              value={selectedRetailer}
              onChange={(e) => {
                setSelectedRetailer(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-auto border border-slate-200 bg-white rounded-xl text-sm px-4 py-2 text-slate-600 font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 shadow-sm transition-all"
            >
              <option value="">Todos los Retailers</option>
              {retailersList.map((ret, index) => (
                <option key={index} value={ret}>
                  {ret}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Tabla de Datos */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Retailer</th>
                <th className="px-6 py-4">SKU Middify</th>
                <th className="px-6 py-4">SKU Retailer</th>
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4">EAN</th>
                <th className="px-6 py-4">Actualizado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600"></div>
                    <p className="mt-2 text-sm font-semibold text-slate-500">
                      Cargando catálogo...
                    </p>
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <svg
                      className="mx-auto h-12 w-12 text-slate-300"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                      />
                    </svg>
                    <p className="mt-2 text-sm font-semibold text-slate-500">
                      Sin resultados
                    </p>
                    <p className="text-xs text-slate-400">
                      No encontramos homologaciones con los filtros
                      seleccionados.
                    </p>
                  </td>
                </tr>
              ) : (
                data.map((row) => (
                  <tr
                    key={row._id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <span className="font-bold text-slate-700">
                        {row.retailerName}
                      </span>
                      <span className="block text-[10px] text-slate-400">
                        ID: {row.retailerId}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-mono text-xs font-bold border border-slate-200">
                        {row.sku}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md font-mono text-xs font-bold border border-indigo-100">
                        {row.skuRetailerId}
                      </span>
                    </td>
                    <td
                      className="px-6 py-4 font-medium text-slate-800 max-w-xs truncate"
                      title={row.name}
                    >
                      {row.name}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-500">
                      {row.ean || "-"}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">
                      {formatDate(row.updatedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginador Simple */}
        {!loading && data.length > 0 && (
          <div className="flex items-center justify-between px-6 py-3 border-t border-slate-100 bg-slate-50">
            <span className="text-xs font-semibold text-slate-500">
              Página {page} de {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 disabled:opacity-50 hover:bg-slate-100 transition-colors"
              >
                Anterior
              </button>
              <button
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                disabled={page === pagination.totalPages}
                className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 disabled:opacity-50 hover:bg-slate-100 transition-colors"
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

export default SkuMappingsTable;
