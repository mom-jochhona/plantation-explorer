export function parseCsvRows(csv, expectedHeaders) {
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

  if (
    headers.length !== expectedHeaders.length ||
    headers.some((header, index) => header !== expectedHeaders[index])
  ) {
    throw new Error(
      `Invalid CSV: expected headers ${expectedHeaders.join(",")}`,
    );
  }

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
