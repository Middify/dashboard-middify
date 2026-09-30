import PropTypes from "prop-types";
import { safeArray, formatText, formatDateTime } from "./formatters";

const STAGES_DICTIONARY = {
  getOrderDetail: "Recepción de la Orden",
  createSalesOrder: "Registro en Sistema (ERP)",
  createInvoice: "Generación de Boleta/Factura",
  uploadDte: "Carga de Documento (DTE)",
  sendMailCreateInvoice: "Envío de Correo al Cliente",
  createDelivery: "Preparación de Envío",
  getLabel: "Etiqueta de Envío Creada",
};

const PanelSix = ({ data }) => {
  // 1. Etapas base de Middify / ERP
  const baseStages = safeArray(data?.stages).map((stage) => {
    const rawName = stage?.name || "";
    const isCompleted = Boolean(stage?.isCompleted);
    return {
      name:
        STAGES_DICTIONARY[rawName] ||
        formatText(rawName) ||
        "Etapa desconocida",
      isCompleted,
      badgeLabel: isCompleted ? "Completado" : "Pendiente",
      date: stage?.updatedAt || stage?.createdAt || null,
      type: "erp",
    };
  });

  // 2. Historial de Bodega (WMS)
  const extras = data?.extras || {};
  const wmsStages = safeArray(extras.wmsStatusHistory).map((s) => ({
    name: `WMS: ${formatText(s.statusName || s.statusId)}`,
    isCompleted: true,
    badgeLabel: "Completado", // Como solo es PACKED por ahora, significa que bodega terminó.
    date: s.date || s.statusChangeDate,
    type: "wms",
  }));

  // 3. Historial de Courier (Pinflag, BlueExpress, etc.)
  const rawCourier =
    safeArray(extras.courierStatusHistory).length > 0
      ? safeArray(extras.courierStatusHistory)
      : safeArray(extras.pinflagHistory);

  const courierStages = rawCourier.map((s) => {
    const rawStatus = String(
      s.statusName || s.statusId || s.status || "",
    ).toLowerCase();
    // Definimos qué palabras clave significan que el paquete ya llegó a destino
    const isFinal = [
      "delivered",
      "entregado",
      "entregada",
      "completed",
    ].includes(rawStatus);

    return {
      name: `Courier: ${formatText(s.statusName || s.statusId || s.status)}`,
      isCompleted: true,
      badgeLabel: isFinal ? "Completado" : "Actualizado",
      date: s.date || s.statusChangeDate,
      type: "courier",
    };
  });

  // Unificación de todas las etapas
  const allStages = [...baseStages, ...wmsStages, ...courierStages];

  if (allStages.length === 0) {
    return <p className="text-sm text-slate-600">Sin datos de etapas</p>;
  }

  const badgeStyles = {
    erp: {
      dot: "bg-emerald-500 border-emerald-200",
      text: "text-emerald-700 bg-emerald-50 border-emerald-200",
    },
    wms: {
      dot: "bg-blue-500 border-blue-200",
      text: "text-blue-700 bg-blue-50 border-blue-200",
    },
    courier: {
      dot: "bg-purple-500 border-purple-200",
      text: "text-purple-700 bg-purple-50 border-purple-200",
    },
    pending: {
      dot: "bg-amber-500 border-amber-200",
      text: "text-amber-700 bg-amber-50 border-amber-200",
    },
  };

  return (
    <div className="py-2">
      <ol className="relative border-l-2 border-slate-200 ml-3 space-y-6">
        {allStages.map((stage, index) => {
          const style = stage.isCompleted
            ? badgeStyles[stage.type] || badgeStyles.erp
            : badgeStyles.pending;

          return (
            <li key={`stage-${index}`} className="relative pl-6">
              {/* Indicador en la línea de tiempo */}
              <span
                className={`absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-2 ${style.dot} ring-4 ring-white shadow-sm`}
              />

              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-800 capitalize">
                    {stage.name}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border uppercase tracking-wider ${style.text}`}
                  >
                    {stage.badgeLabel}
                  </span>
                </div>

                {stage.date && (
                  <p className="text-xs text-slate-500">
                    {formatDateTime(stage.date)}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

PanelSix.propTypes = {
  data: PropTypes.shape({
    stages: PropTypes.array,
    extras: PropTypes.object,
  }),
};

PanelSix.defaultProps = {
  data: null,
};

export default PanelSix;
