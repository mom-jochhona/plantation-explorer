function parseCsvRows(csv) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];

    if (quoted) {
      if (character === '"' && csv[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        value += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(value);
      value = "";
    } else if (character === "\n") {
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else if (character !== "\r") {
      value += character;
    }
  }

  if (quoted) {
    throw new Error("Invalid CSV: unterminated quoted field");
  }

  if (value.length || row.length) {
    row.push(value);
    rows.push(row);
  }

  if (!rows.length) {
    throw new Error("Invalid CSV: file is empty");
  }

  const [headers, ...records] = rows;

  return records
    .filter((record) => record.some((field) => field !== ""))
    .map((record, index) => {
      if (record.length !== headers.length) {
        throw new Error(
          `Invalid CSV row ${index + 2}: expected ${headers.length} fields, found ${record.length}`,
        );
      }

      return Object.fromEntries(
        headers.map((header, column) => [header, record[column]]),
      );
    });
}

function numberField(value, field, id) {
  const parsed = Number(value);

  if (value === "" || !Number.isFinite(parsed)) {
    throw new Error(`Pit "${id}": invalid number in "${field}"`);
  }

  return parsed;
}

function listField(value) {
  return value ? value.split(";") : [];
}

function normalizePitsRecords(records) {
  return records.map((record) => {
    const { id } = record;

    const pit = {
      id,
      coordinates: {
        x: numberField(record.x, "x", id),
        y: numberField(record.y, "y", id),
      },
      photos: listField(record.photos),
      status: record.status,
      location: {
        section: record.section,
        position: numberField(record.position, "position", id),
      },
      plantationDate: record.plantationDate,
      observation: JSON.parse(record.observation),
      type: record.type,
      purposes: listField(record.purposes),
    };

    if (record.status !== "empty") {
      pit.name = {
        common: record["name.common"],
        scientific: record["name.scientific"],
      };
    }

    if (
      record["remark.title"] ||
      record["remark.titleColor"] ||
      record["remark.text"]
    ) {
      pit.remark = {
        title: record["remark.title"],
        titleColor: record["remark.titleColor"],
        text: record["remark.text"],
      };
    }

    if (record["overrides.fill"] || record["overrides.stroke"]) {
      pit.overrides = {};

      if (record["overrides.fill"]) {
        pit.overrides.fill = record["overrides.fill"];
      }

      if (record["overrides.stroke"]) {
        pit.overrides.stroke = record["overrides.stroke"];
      }
    }

    return pit;
  });
}

export function parsePitsCsv(csv) {
  return normalizePitsRecords(parseCsvRows(csv));
}
