import PropTypes from "prop-types";
import { formatText } from "./formatters";

const getNoteAttribute = (attributes, possibleKeys) => {
  if (!Array.isArray(attributes)) return null;

  const lowerKeys = possibleKeys.map((k) => k.toLowerCase());

  const attr = attributes.find(
    (a) => a.name && lowerKeys.includes(String(a.name).toLowerCase().trim()),
  );

  return attr ? attr.value : null;
};
const PanelFour = ({ data, isEditing, onChange }) => {
  if (!data || Object.keys(data).length === 0) {
    return <p className="text-sm text-slate-600">Sin datos</p>;
  }
  const noteAttributes = data?.extras?.note_attributes || [];

  const RUT_ALIAS = [
    "RUTEmpresa",
    "billing_vat_number",
    "RUT",
    "vat_number",
    "rut_empresa",
  ];
  const RAZON_SOCIAL_ALIAS = [
    "RazonSocial",
    "Razon social",
    "billing_company",
    "company",
  ];
  const GIRO_ALIAS = ["Giro", "billing_business_activity", "activity"];
  const CORREO_ALIAS = [
    "Correo Electrónico",
    "email_empresa",
    "billing_email",
    "email",
  ];

  // Intentamos extraer los valores usando las variantes
  const extractedRut = getNoteAttribute(noteAttributes, RUT_ALIAS);
  const extractedRazonSocial = getNoteAttribute(
    noteAttributes,
    RAZON_SOCIAL_ALIAS,
  );
  const extractedCorreo = getNoteAttribute(noteAttributes, CORREO_ALIAS);
  const mergedData = {
    idDocNo: extractedRut || data.idDocNo,
    idDocType: extractedRut ? "RUT" : data.idDocType || null,
    personType: extractedRazonSocial ? "Jurídica" : data.personType || null,
    businessName: extractedRazonSocial || data.businessName,
    name: data.name,
    lastName: data.lastName,
    mail: extractedCorreo || data.mail,
    phone: data.phone,
  };

  const fields = [
    {
      label: "Documento / RUT",
      key: "idDocNo",
      placeholder: "Ej. 123456789",
      hint: "Sin puntos ni guión",
    },
    { label: "Tipo documento", key: "idDocType", placeholder: "Ej. RUT o DNI" },
    {
      label: "Tipo persona",
      key: "personType",
      placeholder: "Ej. natural o juridica",
    },
    {
      label: "Razón social",
      key: "businessName",
      placeholder: "Ej. Empresa SpA",
    },
    { label: "Nombre", key: "name", placeholder: "Ej. Juan" },
    { label: "Apellido", key: "lastName", placeholder: "Ej. Pérez" },
    {
      label: "Correo electrónico",
      key: "mail",
      placeholder: "Ej. cliente@correo.com",
    },
    { label: "Teléfono", key: "phone", placeholder: "Ej. +56912345678" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => (
        <div
          key={field.key}
          className={`rounded-xl border ${
            isEditing
              ? "border-indigo-200 bg-white shadow-sm ring-1 ring-indigo-50"
              : "border-slate-200 bg-slate-50"
          } p-4 transition-all`}
        >
          <p className="text-xs font-semibold uppercase text-slate-500">
            {field.label}
          </p>
          {isEditing ? (
            <div className="mt-1">
              <input
                type="text"
                value={mergedData[field.key] || ""}
                onChange={(e) => onChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className="w-full text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2 py-1 mt-1 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
              {field.hint && (
                <p className="text-[10px] text-slate-400 mt-1">{field.hint}</p>
              )}
            </div>
          ) : (
            <p className="mt-1 text-sm text-slate-700">
              {formatText(mergedData[field.key])}
            </p>
          )}
        </div>
      ))}
    </div>
  );
};

PanelFour.propTypes = {
  data: PropTypes.object,
  isEditing: PropTypes.bool,
  onChange: PropTypes.func,
};

export default PanelFour;
