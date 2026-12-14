import { useState, useRef } from "react";
import PropTypes from "prop-types";

const UploadHomologationModal = ({
  isOpen,
  onClose,
  tenantId,
  tenantName,
  token,
  onSuccess,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    validateAndSetFile(droppedFile);
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    validateAndSetFile(selectedFile);
  };

  const validateAndSetFile = (selectedFile) => {
    setFeedback({ type: "", message: "" });
    if (!selectedFile) return;

    // Validar que sea un excel
    const validExtensions = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];

    if (!validExtensions.includes(selectedFile.type)) {
      setFeedback({
        type: "error",
        message: "Por favor, sube un archivo Excel válido (.xlsx o .xls)",
      });
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  // Convertir archivo a Base64
  const toBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = (error) => reject(error);
    });

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setFeedback({ type: "", message: "" });

    try {
      const fileBase64 = await toBase64(file);
      const API_URL =
        "https://957chi25kf.execute-api.us-east-2.amazonaws.com/dev/products/homologate";

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tenantId,
          tenantName,
          fileBase64,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Error al procesar el archivo");
      }

      setFeedback({
        type: "success",
        message: `¡Éxito! ${data.stats.nuevosMapeosInsertados} SKU(s) nuevos homologados. (${data.stats.mapeosIgnoradosPorYaExistir} omitidos por ya existir).`,
      });

      setTimeout(() => {
        if (onSuccess) onSuccess();
        handleClose();
      }, 3000);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setFeedback({ type: "", message: "" });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm transition-opacity">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800">
            Homologación de Productos
          </h3>
          <button
            onClick={handleClose}
            disabled={loading}
            className="text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Instrucciones del formato del Excel */}
          <div className="mb-6 rounded-2xl bg-fuchsia-50/50 border border-fuchsia-100 p-5">
            <h4 className="text-xs font-bold text-fuchsia-800 uppercase tracking-widest mb-3 flex items-center gap-2">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Formato Requerido
            </h4>
            <p className="text-xs text-slate-600 mb-3 font-medium">
              El archivo Excel debe contener una hoja con las siguientes
              columnas en la primera fila:
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-white px-3 py-2 rounded-xl border border-fuchsia-100 shadow-sm">
                <span className="font-mono font-bold text-fuchsia-600 block">
                  retailerId
                </span>
                <span className="text-slate-500">Ej: 7800110CL0001</span>
              </div>
              <div className="bg-white px-3 py-2 rounded-xl border border-fuchsia-100 shadow-sm">
                <span className="font-mono font-bold text-fuchsia-600 block">
                  retailerName
                </span>
                <span className="text-slate-500 truncate block">
                  Ej: ALVI SUPERMERCADOS...
                </span>
              </div>
              <div className="bg-white px-3 py-2 rounded-xl border border-fuchsia-100 shadow-sm">
                <span className="font-mono font-bold text-fuchsia-600 block">
                  sku
                </span>
                <span className="text-slate-500">SKU Middify (PV101...)</span>
              </div>
              <div className="bg-white px-3 py-2 rounded-xl border border-fuchsia-100 shadow-sm">
                <span className="font-mono font-bold text-fuchsia-600 block">
                  skuRetailerId
                </span>
                <span className="text-slate-500">SKU del Retailer</span>
              </div>
              <div className="bg-white px-3 py-2 rounded-xl border border-fuchsia-100 shadow-sm col-span-2 flex justify-between items-center">
                <div>
                  <span className="font-mono font-bold text-slate-600">
                    name
                  </span>{" "}
                  <span className="text-slate-400">y</span>{" "}
                  <span className="font-mono font-bold text-slate-600">
                    ean
                  </span>
                </div>
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px] bg-slate-100 px-2 py-1 rounded-md">
                  Opcionales
                </span>
              </div>
            </div>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !loading && fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
              isDragging
                ? "border-indigo-500 bg-indigo-50"
                : file
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-slate-300 bg-slate-50 hover:bg-slate-100"
            } ${loading ? "pointer-events-none opacity-50" : ""}`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".xlsx, .xls"
              className="hidden"
            />

            {file ? (
              <>
                <svg
                  className="w-10 h-10 text-emerald-500 mb-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-sm font-bold text-emerald-800 text-center truncate w-full">
                  {file.name}
                </p>
                <p className="text-xs font-medium text-emerald-600 mt-1">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </>
            ) : (
              <>
                <svg
                  className="w-10 h-10 text-slate-400 mb-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="text-sm font-semibold text-slate-700 text-center">
                  Haz clic para subir un Excel
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  o arrastra el archivo aquí
                </p>
              </>
            )}
          </div>

          {/* Feedback (Alertas) */}
          {feedback.message && (
            <div
              className={`mt-4 p-4 rounded-xl text-sm font-bold animate-in slide-in-from-bottom-2 flex items-start gap-3 ${
                feedback.type === "error"
                  ? "bg-red-50 text-red-700 border border-red-100"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-100"
              }`}
            >
              {feedback.type === "error" ? (
                <svg
                  className="w-5 h-5 shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5 shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              )}
              <span className="leading-tight">{feedback.message}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 bg-slate-50 border-t border-slate-100 gap-3">
          <button
            onClick={handleClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleUpload}
            disabled={!file || loading}
            className="px-4 py-2 text-sm font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Procesando...
              </>
            ) : (
              "Sincronizar SKUs"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

UploadHomologationModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  tenantId: PropTypes.string.isRequired,
  tenantName: PropTypes.string.isRequired,
  token: PropTypes.string.isRequired,
  onSuccess: PropTypes.func,
};

export default UploadHomologationModal;
