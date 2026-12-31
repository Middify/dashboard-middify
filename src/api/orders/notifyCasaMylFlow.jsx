const CASAMYL_FLOW_API =
  import.meta.env.VITE_CASAMYL_FLOW_API_ENDPOINT ||
  "https://casamyl-flow.app.middify.com/api";

const STATUS_MAP = {
  procesada: "procesada",
  success: "procesada",
  deleted: "descartada",
  descartada: "descartada",
  discarded: "descartada",
};

export const mapToCasaMylStatus = (status) =>
  STATUS_MAP[String(status || "").toLowerCase()] || null;

export const notifyCasaMylFlow = async ({ orderIds, status, userEmail }) => {
  const nuevoEstado = mapToCasaMylStatus(status);
  if (!nuevoEstado || !Array.isArray(orderIds) || orderIds.length === 0) {
    return { skipped: true };
  }

  const payload = {
    pedidos: orderIds,
    nuevoEstado,
    mensaje: `Estado cambiado a ${nuevoEstado} desde Dashboard Multitenant por ${userEmail || "usuario"}`,
  };

  const response = await fetch(`${CASAMYL_FLOW_API}/pedidos`, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=UTF-8",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.error ||
        `Error al notificar cola CasaMYL (HTTP ${response.status})`,
    );
  }

  return response.json().catch(() => ({ ok: true }));
};
