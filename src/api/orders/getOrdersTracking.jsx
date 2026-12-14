const API_BASE =
  import.meta.env.VITE_API_URL ||
  "https://957chi25kf.execute-api.us-east-2.amazonaws.com/dev";

export const getOrdersTracking = async ({
  token,
  tenantId = null,
  tab = "resumen",
  page = 1,
  pageSize = 20,
  filters = {},
}) => {
  const params = new URLSearchParams({
    tab,
    page: String(page),
    pageSize: String(pageSize),
  });

  if (tenantId) {
    params.append("tenantId", tenantId);
  }

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.append(key, String(value).trim());
    }
  });

  const response = await fetch(
    `${API_BASE}/getOrdersTracking?${params.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(data.message || "Error al obtener seguimiento de pedidos");
  }

  return data;
};
