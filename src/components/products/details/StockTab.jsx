import React, { useState, useMemo } from "react";
import PropTypes from "prop-types";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  Box,
  Tooltip as MuiTooltip,
} from "@mui/material";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingFlatIcon from "@mui/icons-material/TrendingFlat";
import TableChartIcon from "@mui/icons-material/TableChart";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-4 border border-slate-200 shadow-xl rounded-xl ring-1 ring-slate-100">
        {/* Bloque de Tiempos (NUEVO) */}
        <div className="mb-3 pb-2 border-b border-slate-100">
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-slate-500 font-medium">Solicitud:</span>
            <span className="font-bold text-slate-700">
              {data.fechaIngreso
                ? new Date(data.fechaIngreso).toLocaleTimeString()
                : "—"}
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 font-medium">Actualización:</span>
            <span className="font-bold text-indigo-600">
              {new Date(data.fecha).toLocaleTimeString()}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider text-right">
            {new Date(data.fecha).toLocaleDateString()}
          </p>
        </div>

        <div className="space-y-3 mb-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-600 text-sm font-medium">
              Stock Anterior:
            </span>
            <span className="font-mono font-bold text-slate-500">
              {data.stockAnterior}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-600 text-sm font-medium">
              Stock Nuevo:
            </span>
            <span className="font-mono font-bold text-indigo-600 text-lg">
              {data.stockNuevo}
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-1">
          <div className="flex items-center gap-2">
            <Chip
              label={data.operacion}
              size="small"
              variant="outlined"
              className="h-5 text-[10px] font-bold uppercase tracking-wider border-slate-200"
            />
          </div>
          <div className="flex items-center gap-1.5 text-slate-500">
            <PersonOutlineIcon style={{ fontSize: 14 }} />
            <span className="text-xs font-medium">
              {data.usuario || "Sistema"}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

const StockTab = ({ history }) => {
  const [viewMode, setViewMode] = useState("table");

  const sortedHistory = useMemo(() => {
    if (!history) return [];
    return [...history].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  }, [history]);

  const chartData = useMemo(() => {
    return [...sortedHistory].reverse();
  }, [sortedHistory]);

  const handleViewChange = (event, nextView) => {
    if (nextView !== null) {
      setViewMode(nextView);
    }
  };

  if (!history || history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
        <TrendingFlatIcon className="text-[48px] mb-2 opacity-50" />
        <Typography>No hay movimientos de stock registrados.</Typography>
      </div>
    );
  }

  const getTrendIcon = (prev, current) => {
    const diff = current - prev;
    if (diff > 0)
      return <TrendingUpIcon fontSize="small" className="text-emerald-500" />;
    if (diff < 0)
      return <TrendingDownIcon fontSize="small" className="text-red-500" />;
    return <TrendingFlatIcon fontSize="small" className="text-slate-400" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={handleViewChange}
          aria-label="view mode"
          size="small"
          className="bg-white [&_.MuiToggleButton-root]:border [&_.MuiToggleButton-root]:border-slate-200 [&_.MuiToggleButton-root]:px-2 [&_.MuiToggleButton-root]:py-0.5 [&_.MuiToggleButton-root]:normal-case [&_.MuiToggleButton-root]:font-semibold [&_.MuiToggleButton-root]:text-slate-600 [&_.MuiToggleButton-root.Mui-selected]:bg-blue-50 [&_.MuiToggleButton-root.Mui-selected]:text-blue-600 [&_.MuiToggleButton-root.Mui-selected]:border-blue-200 [&_.MuiToggleButton-root.Mui-selected:hover]:bg-blue-100"
        >
          <ToggleButton value="table" aria-label="table view">
            <TableChartIcon fontSize="small" className="mr-2" />
            Tabla
          </ToggleButton>
          <ToggleButton value="chart" aria-label="chart view">
            <ShowChartIcon fontSize="small" className="mr-2" />
            Gráfico
          </ToggleButton>
        </ToggleButtonGroup>
      </div>

      {viewMode === "table" ? (
        <TableContainer
          component={Paper}
          elevation={0}
          className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm"
        >
          <Table className="min-w-[650px]" aria-label="historial stock table">
            <TableHead>
              <TableRow className="bg-slate-50">
                <TableCell className="font-bold text-slate-600 text-xs uppercase w-[120px]">
                  Solicitud
                </TableCell>
                <TableCell className="font-bold text-slate-600 text-xs uppercase w-[120px]">
                  Actualización
                </TableCell>
                <TableCell className="font-bold text-slate-600 text-xs uppercase">
                  Operación
                </TableCell>
                <TableCell
                  align="right"
                  className="font-bold text-slate-600 text-xs uppercase"
                >
                  Anterior
                </TableCell>
                <TableCell align="center" className="w-[50px]"></TableCell>
                <TableCell
                  align="left"
                  className="font-bold text-slate-600 text-xs uppercase"
                >
                  Nuevo
                </TableCell>
                <TableCell className="font-bold text-slate-600 text-xs uppercase">
                  Usuario
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sortedHistory.map((log, index) => {
                const stockDiff = log.stockNuevo - log.stockAnterior;
                const ingresoDate = log.fechaIngreso
                  ? new Date(log.fechaIngreso)
                  : null;
                const actualizacionDate = new Date(log.fecha);
                return (
                  <TableRow
                    key={index}
                    className="[&:last-child_td]:border-0 [&:last-child_th]:border-0 hover:bg-slate-50"
                  >
                    {/* Fecha de solicitud */}
                    <TableCell
                      component="th"
                      scope="row"
                      className="text-slate-500 font-medium text-xs"
                    >
                      {ingresoDate ? (
                        <>
                          <div className="text-slate-600 font-bold">
                            {ingresoDate.toLocaleDateString()}
                          </div>
                          <div>{ingresoDate.toLocaleTimeString()}</div>
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    {/* Fecha de actualización */}
                    <TableCell className="text-indigo-600 font-medium text-xs">
                      <div className="font-bold">
                        {actualizacionDate.toLocaleDateString()}
                      </div>
                      <div>{actualizacionDate.toLocaleTimeString()}</div>
                    </TableCell>
                    <TableCell className="max-w-[200px] sm:max-w-[250px]">
                      <MuiTooltip title={log.operacion} placement="top" arrow>
                        <Chip
                          label={log.operacion}
                          size="small"
                          variant="outlined"
                          className={`font-bold max-w-full [&_.MuiChip-label]:truncate ${
                            log.operacion?.toLowerCase().includes("error")
                              ? "bg-red-50 border-red-200 text-red-700 uppercase text-[10px]"
                              : "capitalize bg-slate-50 border-slate-200 text-slate-700"
                          }`}
                        />
                      </MuiTooltip>
                    </TableCell>
                    <TableCell
                      align="right"
                      className="text-slate-500 font-mono"
                    >
                      {log.stockAnterior}
                    </TableCell>
                    <TableCell align="center">
                      {getTrendIcon(log.stockAnterior, log.stockNuevo)}
                    </TableCell>
                    <TableCell align="left">
                      <span
                        className={`font-mono font-bold text-base ${stockDiff > 0 ? "text-emerald-600" : stockDiff < 0 ? "text-red-600" : "text-slate-700"}`}
                      >
                        {log.stockNuevo}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-600">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold ring-2 ring-white shadow-sm">
                          {log.usuario
                            ? log.usuario.charAt(0).toUpperCase()
                            : "?"}
                        </div>
                        <span className="text-sm font-medium">
                          {log.usuario || "Sistema"}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <div className="h-[500px] w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{
                top: 20,
                right: 30,
                left: 20,
                bottom: 10,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="fecha"
                tickFormatter={(date) => new Date(date).toLocaleDateString()}
                stroke="#94a3b8"
                tick={{ fontSize: 12 }}
                tickMargin={10}
              />
              <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: "20px" }} />

              <Line
                type="monotone"
                dataKey="stockAnterior"
                name="Stock Anterior"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ fill: "#94a3b8", r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="stockNuevo"
                name="Stock Nuevo"
                stroke="#4f46e5"
                strokeWidth={3}
                dot={{ fill: "#4f46e5", r: 6, strokeWidth: 2, stroke: "#fff" }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

StockTab.propTypes = {
  history: PropTypes.array,
};

export default StockTab;
