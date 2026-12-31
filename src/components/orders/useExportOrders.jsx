import { useState, useRef, useCallback, useEffect } from "react";
import { postExportOrders } from "../../api/orders/postExportOrdes";
import { getExportJob } from "../../api/orders/getExportJob";

const POLLING_INTERVAL = 2000;

export const useExportOrders = ({ token, onSuccess }) => {
  const [isExporting, setIsExporting] = useState(false);
  // "idle" | "processing" | "completed_download" | "completed_email" | "error"
  const [exportStatus, setExportStatus] = useState("idle");
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [error, setError] = useState(null);
  const pollingRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearTimeout(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  const resetExportState = useCallback(() => {
    stopPolling();
    setIsExporting(false);
    setExportStatus("idle");
    setDownloadUrl(null);
    setError(null);
  }, [stopPolling]);

  const pollStatus = useCallback(
    async (jobId) => {
      try {
        const data = await getExportJob(token, jobId);
        if (!data?.ok || !data?.job) {
          throw new Error("Respuesta inválida al consultar la exportación");
        }

        const { status, downloadUrl: url } = data.job;

        if (status === "completed") {
          setIsExporting(false);
          setExportStatus("completed_download");
          setDownloadUrl(url || null);

          if (url) {
            window.open(url, "_blank");
          }
          onSuccess?.();
          return;
        }

        if (status === "failed") {
          setIsExporting(false);
          setExportStatus("error");
          setError(new Error(data.job.message || "Error al generar el Excel"));
          return;
        }

        pollingRef.current = setTimeout(
          () => pollStatus(jobId),
          POLLING_INTERVAL,
        );
      } catch (err) {
        setIsExporting(false);
        setExportStatus("error");
        setError(err);
      }
    },
    [token, onSuccess],
  );

  const startExport = useCallback(
    async (filters, deliveryMethod = "email") => {
      setIsExporting(true);
      setExportStatus("processing");
      setDownloadUrl(null);
      setError(null);

      try {
        const response = await postExportOrders(token, {
          ...filters,
          deliveryMethod,
        });

        if (!response?.ok || !response?.jobId) {
          throw new Error("No se pudo iniciar la exportación");
        }

        if (deliveryMethod === "email") {
          // Por correo: no necesitamos hacer polling, confirmamos de inmediato
          setIsExporting(false);
          setExportStatus("completed_email");
          onSuccess?.();
          return;
        }

        // Por descarga: mantenemos isExporting en true hasta que el Excel esté listo
        pollStatus(response.jobId);
      } catch (err) {
        setIsExporting(false);
        setExportStatus("error");
        setError(err);
      }
    },
    [token, pollStatus, onSuccess],
  );

  // Cleanup on unmount
  useEffect(() => stopPolling, [stopPolling]);

  return {
    isExporting,
    exportStatus,
    downloadUrl,
    error,
    startExport,
    resetExportState,
    stopPolling,
  };
};
