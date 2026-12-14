import React from "react";

const formatStepDate = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  return { date: `${day}-${month}`, time: `${hours}:${mins}` };
};

const getDotStyle = (status) => {
  switch (status) {
    case "completed":
      return "bg-emerald-500 border-emerald-500 text-white";
    case "in_progress":
      return "bg-blue-500 border-blue-500 text-white ring-4 ring-blue-100";
    case "pending":
      return "bg-amber-400 border-amber-400 text-white ring-4 ring-amber-100";
    case "incident":
      return "bg-red-500 border-red-500 text-white ring-4 ring-red-100";
    default:
      return "bg-white border-slate-300 text-transparent";
  }
};

const getLineStyle = (currentStatus, nextStatus) => {
  if (currentStatus === "completed" && nextStatus !== "not_started") {
    return nextStatus === "incident" ? "bg-red-400" : "bg-emerald-400";
  }
  return "bg-slate-200";
};

const OrderJourneyStepper = ({ steps = [], incidentDetail = null }) => {
  return (
    <div className="flex flex-col min-w-[680px]">
      <div className="flex items-start justify-between relative px-2">
        {steps.map((step, idx) => {
          const formatted = formatStepDate(step.date);
          const isLast = idx === steps.length - 1;
          const nextStep = !isLast ? steps[idx + 1] : null;

          return (
            <div
              key={step.key}
              className="flex-1 flex flex-col items-center relative group"
            >
              {/* Línea conectora hacia el siguiente hito */}
              {!isLast && (
                <div
                  className={`absolute top-2.5 left-1/2 w-full h-[2px] z-0 ${getLineStyle(
                    step.status,
                    nextStep?.status,
                  )}`}
                />
              )}

              {/* Punto del hito */}
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center z-10 transition-transform group-hover:scale-110 cursor-pointer ${getDotStyle(
                  step.status,
                )}`}
              >
                {step.status === "incident" && (
                  <span className="text-[11px] font-black leading-none">!</span>
                )}
                {step.status === "completed" && (
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>

              {/* Tooltip al hacer hover */}
              <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-11 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] rounded-md px-2 py-1 whitespace-nowrap z-30 shadow-lg">
                <p className="font-bold">{step.label}</p>
                {step.detail && <p className="text-slate-300">{step.detail}</p>}
              </div>

              {/* Fecha y hora */}
              <div className="mt-1.5 text-center leading-tight min-h-[24px]">
                {formatted ? (
                  <>
                    <div className="text-[10px] font-semibold text-slate-600">
                      {formatted.date}
                    </div>
                    <div className="text-[9px] text-slate-400">
                      {formatted.time}
                    </div>
                  </>
                ) : (
                  <span className="text-[9px] text-transparent">-</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Banner rojo si existe incidencia */}
      {incidentDetail && (
        <div className="mt-1.5 mx-2 flex items-center gap-1.5 bg-red-50 border border-red-200 text-red-700 text-[11px] font-medium px-2.5 py-1 rounded-lg">
          <svg
            className="w-3.5 h-3.5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z"
            />
          </svg>
          <span className="truncate">
            {incidentDetail.message ||
              `Incidencia en ${incidentDetail.stepLabel}`}
          </span>
        </div>
      )}
    </div>
  );
};

export default OrderJourneyStepper;
