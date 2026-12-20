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
    observation: {
      type: "object",
      required: true,
      default: {},
      values: string,
    },
    type: { ...string, required: true },
    purposes: { type: "array", required: true, items: string },
    remark: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { ...string, required: true },
        titleColor: { ...string, required: true },
        text: { ...string, required: true },
      },
    },
    overrides: {
      type: "object",
      additionalProperties: false,
      properties: { fill: string, stroke: string },
      allowEmpty: false,
    },
  },
};
