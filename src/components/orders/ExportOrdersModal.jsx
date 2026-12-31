import { useState, useEffect } from "react";

const ExportOrdersModal = ({
  isOpen,
  onClose,
  totalOrders = 0,
  userEmail = "",
  isExporting = false,
  exportStatus = "idle", // "idle" | "processing" | "completed_download" | "completed_email" | "error"
  downloadUrl = null,
  error = null,
  onConfirmExport,
}) => {
  const isSmall = totalOrders <= 50;
  const isMedium = totalOrders > 50 && totalOrders <= 100;
  const isLarge = totalOrders > 100;

  const [selectedMethod, setSelectedMethod] = useState("download");

  useEffect(() => {
    if (!isOpen) return;
    if (isLarge) setSelectedMethod("email");
    else setSelectedMethod("download");
  }, [isOpen, isLarge]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const method = isSmall ? "download" : isLarge ? "email" : selectedMethod;
    onConfirmExport(method);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Exportar Órdenes
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Total a exportar:{" "}
              <strong className="text-slate-700">
                {totalOrders.toLocaleString("es-CL")} órdenes
              </strong>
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
        <div className="p-6 space-y-4">
          {/* ESTADO 1: Procesando */}
          {exportStatus === "processing" && (
            <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-5 flex items-center gap-4">
              <span className="h-6 w-6 shrink-0 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              <div>
                <p className="text-sm font-bold text-indigo-900">
                  Generando archivo Excel...
                </p>
                <p className="text-xs text-indigo-700 mt-0.5">
                  La descarga comenzará automáticamente en unos segundos.
                </p>
              </div>
            </div>
          )}

          {/* ESTADO 2: Descarga completada */}
          {exportStatus === "completed_download" && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-2">
              <p className="text-sm font-bold text-emerald-900">
                ¡Archivo listo y descargado!
              </p>
              <p className="text-xs text-emerald-700">
                Se generó el Excel con tus órdenes correctamente.
              </p>
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-1 text-xs font-bold text-emerald-800 underline hover:text-emerald-950"
                >
                  ¿No comenzó la descarga? Haz clic aquí
                </a>
              )}
            </div>
          )}

          {/* ESTADO 3: Enviado por correo */}
          {exportStatus === "completed_email" && (
            <div className="rounded-2xl bg-blue-50 border border-blue-200 p-5 space-y-1.5">
              <p className="text-sm font-bold text-blue-900">
                Exportación enviada a tu correo
              </p>
              <p className="text-xs text-blue-800 leading-relaxed">
                Estamos procesando{" "}
                <strong>{totalOrders.toLocaleString("es-CL")} órdenes</strong>{" "}
                en segundo plano. Recibirás el enlace de descarga en{" "}
                <strong>{userEmail || "tu correo registrado"}</strong> en unos
                minutos. Ya puedes cerrar esta ventana.
              </p>
            </div>
          )}

          {/* ESTADO 4: Error */}
          {exportStatus === "error" && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
              <strong>Error:</strong>{" "}
              {error?.message || "No se pudo completar la exportación."}
            </div>
          )}

          {/* ESTADO INICIAL: Selección / Información según cantidad */}
          {exportStatus === "idle" && (
            <>
              {isSmall && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                  <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 uppercase tracking-wide">
                    Descarga directa
                  </span>
                  <p className="mt-2 text-sm text-emerald-900">
                    El archivo Excel se generará y{" "}
                    <strong>se descargará automáticamente</strong> en tu
                    navegador.
                  </p>
                </div>
              )}

              {isMedium && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-slate-700">
                    ¿Cómo prefieres recibir estas {totalOrders} órdenes?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedMethod("download")}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        selectedMethod === "download"
                          ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/20"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-800">
                        Descargar ahora
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Espera unos segundos y se descarga directo en tu equipo.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod("email")}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        selectedMethod === "email"
                          ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/20"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-800">
                        Enviar por correo
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Te enviamos el enlace a{" "}
                        <span className="font-medium text-slate-700">
                          {userEmail || "tu correo"}
                        </span>
                        .
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {isLarge && (
                <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4">
                  <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800 uppercase tracking-wide">
                    Envío por correo
                  </span>
                  <p className="mt-2 text-sm text-blue-900">
                    Al superar las 100 órdenes, la exportación se procesará en
                    segundo plano y{" "}
                    <strong>
                      te enviaremos el enlace a{" "}
                      {userEmail || "tu correo registrado"}
                    </strong>
                    .
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-3.5 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            {exportStatus === "idle" ? "Cancelar" : "Cerrar"}
          </button>

          {exportStatus === "idle" && (
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isExporting || totalOrders === 0}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isLarge || (isMedium && selectedMethod === "email")
                ? "Enviar a mi correo"
                : "Descargar Excel"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExportOrdersModal;
