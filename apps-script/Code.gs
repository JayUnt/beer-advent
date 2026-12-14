/**
 * Beer Advent data endpoint. Paste this into the sheet's Apps Script editor
 * (Extensions > Apps Script), then deploy it as a web app. See the README.
 *
 * It returns only what the website needs. Phone numbers and notes in the
 * Person column are never sent: only the first line of the name is used.
 */

// The season's year. Next year, change this to 2027.
// It sets the tab to read (the tab must be named with the year, e.g. "2026")
// and the year used for dates written without one, e.g. "12/7".
const YEAR = 2026;
const TAB_NAME = String(YEAR);

// Labels in the dates block, matched anywhere on the sheet (case-insensitive).
// Every date is read from the Reality column: two columns right of the label.
const DATE_LABELS = {
  'drop off by': 'dropoffDeadline',
  'ready to pick up': 'pickupDate',
  'first beer': 'firstBeer',
  'last beer': 'lastBeer',
};

function doGet() {
  try {
    return json(buildPayload());
  } catch (err) {
    return json({ error: String(err) });
  }
}

function buildPayload() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB_NAME);
  if (!sheet) throw new Error('No tab named "' + TAB_NAME + '"');
  const values = sheet.getDataRange().getValues();
  const display = sheet.getDataRange().getDisplayValues();

  const headers = values[0].map((h) => String(h).trim().toLowerCase());
  const col = {
    person: headers.indexOf('person'),
    participating: headers.indexOf('participating'),
    number: headers.indexOf('number'),
    droppedOff: headers.indexOf('dropped off'),
    pickedUp: headers.indexOf('picked up'),
    beer: headers.indexOf('beer'),
    brewery: headers.indexOf('brewery'),
  };
  if (col.person < 0 || col.number < 0) {
    throw new Error('Row 1 needs "Person" and "Number" headers');
  }

  const participants = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const number = Number(row[col.number]);
    const name = String(row[col.person] || '').split('\n')[0].trim();
    if (!name || !Number.isInteger(number) || number < 1) continue;
    if (col.participating >= 0 && String(row[col.participating]).trim().toUpperCase() === 'N') {
      continue;
    }

    const participant = {
      number: number,
      name: name,
      droppedOff: col.droppedOff >= 0 && isYes(row[col.droppedOff]),
      pickedUp: col.pickedUp >= 0 && isYes(row[col.pickedUp]),
    };
    // Brewery and Beer are separate columns; show them together, e.g. "Zero Gravity · Cone Head Haze".
    const brewery = col.brewery >= 0 ? String(row[col.brewery] || '').trim() : '';
    const beer = col.beer >= 0 ? String(row[col.beer] || '').trim() : '';
    const label = [brewery, beer].filter(Boolean).join(' · ');
    if (label) participant.beer = label;
    participants.push(participant);
  }

  // Dates: find each label anywhere on the sheet and read the value beside it.
  const dates = {};
  for (let r = 0; r < display.length; r++) {
    for (let c = 0; c < display[r].length; c++) {
      const key = DATE_LABELS[String(display[r][c]).trim().toLowerCase()];
      if (!key || dates[key] !== undefined) continue;
      dates[key] = toIso(display[r][c + 2]);
    }
  }

  return { participants: participants, dates: dates };
}

function isYes(value) {
  return value === true || String(value).trim().toUpperCase() === 'Y';
}

// Turns "12/7" or "12/07/2026" into "2026-12-07". Returns null otherwise.
function toIso(text) {
  const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/.exec(String(text || '').trim());
  if (!m) return null;
  let year = YEAR;
  if (m[3]) year = Number(m[3].length === 2 ? '20' + m[3] : m[3]);
  const mm = String(Number(m[1])).padStart(2, '0');
  const dd = String(Number(m[2])).padStart(2, '0');
  return year + '-' + mm + '-' + dd;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
