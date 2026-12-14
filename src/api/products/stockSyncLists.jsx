const API_BASE =
  import.meta.env.VITE_API_URL ||
  "https://957chi25kf.execute-api.us-east-2.amazonaws.com/dev";

export const getStockSyncLists = async ({ token, tenantId, tenantName }) => {
  const params = new URLSearchParams();
  if (tenantId) params.set("tenantId", tenantId);
  if (tenantName) params.set("tenantName", tenantName);

  const response = await fetch(
    `${API_BASE}/stockSyncLists?${params.toString()}`,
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
    throw new Error(
      data.message || "Error al obtener configuración de listas de stock",
    );
  }
  return data;
};

export const updateStockSyncLists = async ({
  token,
  tenantId,
  tenantName,
  platform,
  listType,
  mode,
  skus,
  useWhitelist,
  useBlacklist,
}) => {
  const payload = {
    tenantId,
    tenantName,
    platform,
  };

  if (listType) {
    payload.listType = listType;
    payload.mode = mode || "append";
    payload.skus = skus || [];
  }
  if (typeof useWhitelist === "boolean") payload.useWhitelist = useWhitelist;
  if (typeof useBlacklist === "boolean") payload.useBlacklist = useBlacklist;

  const response = await fetch(`${API_BASE}/stockSyncLists`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.message || "Error al actualizar listas de stock");
  }
  return data;
};
