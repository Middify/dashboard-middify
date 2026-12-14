import { useState, useEffect, useMemo } from "react";
import * as XLSX from "xlsx";
import {
  getStockSyncLists,
  updateStockSyncLists,
} from "../../api/products/stockSyncLists";

const parseSkusFromText = (text) =>
  Array.from(
    new Set(
      String(text || "")
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );

const StockSyncListsModal = ({
  isOpen,
  onClose,
  token,
  tenantId,
  tenantName,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [erps, setErps] = useState([]);
  const [selectedPlatform, setSelectedPlatform] = useState("");
  const [pendingFlagChange, setPendingFlagChange] = useState(null);
  // Estructura: { flagKey: "useWhitelist" | "useBlacklist", nextValue: boolean, label: string }

  const [listType, setListType] = useState("whitelist"); // "whitelist" | "blacklist"
  const [mode, setMode] = useState("append"); // "append" | "replace" | "remove"
  const [skusFromFile, setSkusFromFile] = useState([]);
  const [fileName, setFileName] = useState("");
  const [manualText, setManualText] = useState("");

  useEffect(() => {
    if (!isOpen || !token || (!tenantId && !tenantName)) return;

    const load = async () => {
      setLoading(true);
      setError("");
      setSuccessMsg("");
      setPendingFlagChange(null);
      try {
        const res = await getStockSyncLists({ token, tenantId, tenantName });
        const list = res.erps || [];
        setErps(list);
        if (list.length > 0) {
          setSelectedPlatform((prev) =>
            list.some((e) => e.platform === prev) ? prev : list[0].platform,
          );
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [isOpen, token, tenantId, tenantName]);

  const currentErp = useMemo(
    () => erps.find((e) => e.platform === selectedPlatform) || null,
    [erps, selectedPlatform],
  );

  const combinedSkus = useMemo(() => {
    const manual = parseSkusFromText(manualText);
    return Array.from(new Set([...skusFromFile, ...manual]));
  }, [skusFromFile, manualText]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError("");

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

        const extracted = [];
        rows.forEach((row, idx) => {
          const cell = row?.[0];
          if (cell === undefined || cell === null) return;
          const val = String(cell).trim();
          // Ignorar encabezado típico "sku" en la primera fila
          if (idx === 0 && val.toLowerCase() === "sku") return;
          if (val) extracted.push(val);
        });

        setSkusFromFile(Array.from(new Set(extracted)));
      } catch {
        setError("No se pudo leer el archivo. Usa formato .xlsx o .csv");
        setSkusFromFile([]);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ["sku"],
      ["SKU-EJEMPLO-1"],
      ["SKU-EJEMPLO-2"],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "SKUs");
    XLSX.writeFile(wb, "plantilla_lista_stock.xlsx");
  };

  const handleDownloadCurrentList = (type) => {
    if (!currentErp) return;
    const list = currentErp[type] || [];
    const ws = XLSX.utils.aoa_to_sheet([["sku"], ...list.map((s) => [s])]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, type);
    XLSX.writeFile(
      wb,
      `${tenantName || "tenant"}_${currentErp.platform}_${type}.xlsx`,
    );
  };

  const requestToggleFlag = (flagKey, nextValue, label) => {
    setError("");
    setSuccessMsg("");
    setPendingFlagChange({ flagKey, nextValue, label });
  };

  const confirmToggleFlag = async () => {
    if (!currentErp || !pendingFlagChange) return;
    const { flagKey, nextValue, label } = pendingFlagChange;

    setSaving(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await updateStockSyncLists({
        token,
        tenantId,
        tenantName,
        platform: currentErp.platform,
        [flagKey]: nextValue,
      });
      setErps(res.erps || []);
      const msg = `${label} ${nextValue ? "activada" : "desactivada"} correctamente (${currentErp.platform}).`;
      setSuccessMsg(msg);
      onSuccess?.(msg);
      setPendingFlagChange(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSkus = async () => {
    if (!currentErp) return;
    if (combinedSkus.length === 0 && mode !== "replace") {
      setError("Carga un archivo o ingresa al menos un SKU.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await updateStockSyncLists({
        token,
        tenantId,
        tenantName,
        platform: currentErp.platform,
        listType,
        mode,
        skus: combinedSkus,
      });
      setErps(res.erps || []);
      setSkusFromFile([]);
      setFileName("");
      setManualText("");
      const msg = `Lista ${listType === "whitelist" ? "Blanca" : "Negra"} actualizada (${currentErp.platform}).`;
      setSuccessMsg(msg);
      onSuccess?.(msg);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-8 py-5">
          <div>
            <h3 className="text-xl font-bold text-slate-800">
              Listas de Sincronización de Stock
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Gestiona la Lista Blanca y Lista Negra de SKUs por ERP
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none px-2"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-8 space-y-6 max-h-[85vh] overflow-y-auto">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700">
              {successMsg}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-sm text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              Cargando configuración de ERP...
            </div>
          ) : erps.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-10">
              Esta tienda no tiene ningún ERP con configuración{" "}
              <code className="font-mono text-xs">syncStock</code>.
            </p>
          ) : (
            <>
              {/* Selector de ERP */}
              {erps.length > 1 && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Plataforma ERP
                  </label>
                  <select
                    value={selectedPlatform}
                    onChange={(e) => {
                      setSelectedPlatform(e.target.value);
                      setPendingFlagChange(null);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm capitalize"
                  >
                    {erps.map((erp) => (
                      <option key={erp.platform} value={erp.platform}>
                        {erp.platform}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Estado actual y toggles */}
              {currentErp && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-800">
                        Lista Blanca
                      </span>
                      <input
                        type="checkbox"
                        checked={currentErp.useWhitelist}
                        disabled={saving}
                        onChange={(e) =>
                          requestToggleFlag(
                            "useWhitelist",
                            e.target.checked,
                            "Lista Blanca",
                          )
                        }
                        className="h-5 w-5 accent-indigo-600 cursor-pointer"
                      />
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      <strong>{currentErp.whitelistCount}</strong> SKUs
                      registrados
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDownloadCurrentList("whitelist")}
                      disabled={currentErp.whitelistCount === 0}
                      className="mt-2.5 text-xs font-semibold text-indigo-600 hover:underline disabled:text-slate-400"
                    >
                      Descargar actual (.xlsx)
                    </button>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-800">
                        Lista Negra
                      </span>
                      <input
                        type="checkbox"
                        checked={currentErp.useBlacklist}
                        disabled={saving}
                        onChange={(e) =>
                          requestToggleFlag(
                            "useBlacklist",
                            e.target.checked,
                            "Lista Negra",
                          )
                        }
                        className="h-5 w-5 accent-indigo-600 cursor-pointer"
                      />
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      <strong>{currentErp.blacklistCount}</strong> SKUs
                      registrados
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDownloadCurrentList("blacklist")}
                      disabled={currentErp.blacklistCount === 0}
                      className="mt-2.5 text-xs font-semibold text-indigo-600 hover:underline disabled:text-slate-400"
                    >
                      Descargar actual (.xlsx)
                    </button>
                  </div>
                </div>
              )}
              {pendingFlagChange && currentErp && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-amber-900">
                    ¿Seguro que deseas{" "}
                    <strong>
                      {pendingFlagChange.nextValue ? "activar" : "desactivar"}
                    </strong>{" "}
                    la <strong>{pendingFlagChange.label}</strong> en{" "}
                    <strong className="capitalize">
                      {currentErp.platform}
                    </strong>
                    ?
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setPendingFlagChange(null)}
                      className="rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={confirmToggleFlag}
                      className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      {saving ? "Guardando..." : "Confirmar"}
                    </button>
                  </div>
                </div>
              )}

              {/* Selector de destino y modo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Lista destino
                  </label>
                  <select
                    value={listType}
                    onChange={(e) => setListType(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  >
                    <option value="whitelist">Lista Blanca (Whitelist)</option>
                    <option value="blacklist">Lista Negra (Blacklist)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Acción
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  >
                    <option value="append">Agregar a la existente</option>
                    <option value="replace">Reemplazar lista completa</option>
                    <option value="remove">Quitar SKUs de la lista</option>
                  </select>
                </div>
              </div>

              {/* Carga de Excel */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-slate-700">
                    Subir archivo Excel / CSV
                  </label>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Descargar plantilla
                  </button>
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {fileName && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Archivo: <strong>{fileName}</strong> ({skusFromFile.length}{" "}
                    SKUs)
                  </p>
                )}
              </div>

              {/* Ingreso manual opcional */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  O pega los SKUs manualmente (separados por salto de línea o
                  coma)
                </label>
                <textarea
                  rows={5}
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder={"SKU123\nSKU456"}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {combinedSkus.length > 0 && (
                <p className="text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5">
                  Total SKUs válidos listos para aplicar:{" "}
                  <strong>{combinedSkus.length}</strong>
                </p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-8 py-4 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cerrar
          </button>
          {erps.length > 0 && (
            <button
              type="button"
              onClick={handleSaveSkus}
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Aplicar cambios"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockSyncListsModal;
