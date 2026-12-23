const string = { type: "string" };
const number = { type: "number" };

export const schema = {
  fields: {
    id: { ...string, required: true },
    coordinates: {
      type: "object",
      required: true,
      additionalProperties: false,
      properties: {
        x: { ...number, required: true },
        y: { ...number, required: true },
      },
    },
    photos: { type: "array", required: true, items: string },
    status: { ...string, required: true },
    location: {
      type: "object",
      required: true,
      additionalProperties: false,
      properties: {
        section: { ...string, required: true },
        position: { ...number, required: true, integer: true },
      },
    },
    name: {
      type: "object",
      additionalProperties: false,
      properties: {
        common: { ...string, required: true },
        scientific: { ...string, required: true },
      },
    },
    plantationDate: { ...string, required: true, default: "" },
    type: { ...string, required: true },
    purposes: { type: "array", required: true, items: string },
  },
};
