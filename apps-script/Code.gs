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
// Ratings and comments live in their own tab. It's created automatically.
const RATINGS_TAB = 'Ratings ' + YEAR;
const RATINGS_HEADERS = ['Timestamp', 'Day', 'Name', 'Rating', 'Comment'];

// Limits for ratings. Ratings are 0.25 to 5 in quarter steps.
const MIN_RATING = 0.25;
const MAX_RATING = 5;
const MAX_NAME_LENGTH = 30;
const MAX_COMMENT_LENGTH = 500;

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

// Saves one rating. A person can rate each beer once; a second submission
// with the same name and day replaces their earlier rating and comment.
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const input = parseRatingInput(e && e.postData ? e.postData.contents : '');
    lock.waitLock(10000);
    saveRating(input);
    return json({ ok: true });
  } catch (err) {
    return json({ error: String(err.message || err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignored) {
      // Not locked, so nothing to release.
    }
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

  return { participants: participants, dates: dates, ratings: readRatings() };
}

// Reads every saved rating. Returns [] if the ratings tab doesn't exist yet.
function readRatings() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(RATINGS_TAB);
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  const ratings = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const day = Number(row[1]);
    const name = String(row[2] || '').trim();
    const rating = Number(row[3]);
    if (!Number.isInteger(day) || !name || !isValidRating(rating)) continue;
    ratings.push({
      day: day,
      name: name,
      rating: rating,
      comment: String(row[4] || '').trim(),
    });
  }
  return ratings;
}

// Checks a submitted rating and returns the cleaned-up values.
function parseRatingInput(text) {
  let body;
  try {
    body = JSON.parse(text);
  } catch (err) {
    throw new Error('Expected JSON');
  }
  const day = Number(body.day);
  const rating = Number(body.rating);
  const name = String(body.name || '').trim().replace(/\s+/g, ' ');
  const comment = String(body.comment || '').trim();

  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('Invalid day');
  if (!isValidRating(rating)) throw new Error('Rating must be 0.25 to 5 in quarter steps');
  if (!name || name.length > MAX_NAME_LENGTH) {
    throw new Error('Name must be 1 to ' + MAX_NAME_LENGTH + ' characters');
  }
  if (comment.length > MAX_COMMENT_LENGTH) {
    throw new Error('Comment must be ' + MAX_COMMENT_LENGTH + ' characters or fewer');
  }
  return { day: day, name: name, rating: rating, comment: comment };
}

function isValidRating(value) {
  return (
    typeof value === 'number' &&
    value >= MIN_RATING &&
    value <= MAX_RATING &&
    Math.round(value * 4) === value * 4
  );
}

// Writes the rating, replacing this person's earlier rating for the same day.
function saveRating(input) {
  const sheet = ratingsSheet();
  const values = sheet.getDataRange().getValues();
  const key = input.name.toLowerCase();
  const stamp = new Date();
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (Number(row[1]) === input.day && String(row[2]).trim().toLowerCase() === key) {
      sheet.getRange(r + 1, 1, 1, RATINGS_HEADERS.length).setValues([
        [stamp, input.day, input.name, input.rating, input.comment],
      ]);
      return;
    }
  }
  sheet.appendRow([stamp, input.day, input.name, input.rating, input.comment]);
}

// Returns the ratings tab, creating it with headers the first time.
function ratingsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(RATINGS_TAB);
  if (!sheet) {
    sheet = ss.insertSheet(RATINGS_TAB);
    sheet.getRange(1, 1, 1, RATINGS_HEADERS.length).setValues([RATINGS_HEADERS]);
    sheet.setFrozenRows(1);
  }
  return sheet;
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
