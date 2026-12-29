import {
  forefeast,
  postfeast,
  st,
  tripleAlleluia,
  LHM,
  gloryAndNow,
  getTextIfArray,
} from "./text_generation.js";
var address = `Text\\English`;

export async function readFromAddress(addressText) {
  return await getData(
    `${address}\\${addressText.slice(1, addressText.length)}.json`,
  );
}

export function dateToStr(currentDate) {
  const yyyy = currentDate.getFullYear();
  const mm = String(currentDate.getMonth() + 1).padStart(2, "0");
  const dd = String(currentDate.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export async function setDefaultHour(currentDate) {
  var currentTime = currentDate.getHours();
  var DefaultHour;
  if (currentTime < 5) {
    DefaultHour = document.getElementById("nocturn");
    //	} else if (currentTime < 6) {
    //		DefaultHour = document.getElementById('matins');
  } else if (currentTime < 8) {
    DefaultHour = document.getElementById("1hour");
  } else if (currentTime < 11) {
    DefaultHour = document.getElementById("3hour");
  } else if (currentTime < 14) {
    DefaultHour = document.getElementById("6hour");
  } else if (currentTime < 17) {
    DefaultHour = document.getElementById("9hour");
  } else if (currentTime < 21) {
    DefaultHour = document.getElementById("vespers");
  } else {
    DefaultHour = document.getElementById("compline");
  }
  DefaultHour.checked = true;
  displayCurrentDay(dateToStr(currentDate));

  loadUpcomingEvents(currentDate);
}

async function loadUpcomingEvents(today, rangeDays = 14) {
  try {
    const [menaionEvents, triodionEvents] = await Promise.all([
      fetch(`${address}/special_features_meanion.json`).then((r) => r.json()),
      fetch(`${address}/special_features_triodion.json`).then((r) => r.json()),
    ]);

    const results = [];

    const baseDate = new Date(today);
    baseDate.setHours(0, 0, 0, 0);

    for (let i = 0; i <= rangeDays; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);

      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const day = d.getDate();

      const dayOfWeek = d.getDay();
      const [season, seasonWeek, _, __] = parseDate(year, month, day);

      // Menaion check
      for (const event of menaionEvents) {
        const [em, ed] = event.date.split("-").map(Number);

        if (em === month && ed === day) {
          results.push({
            dateObj: d,
            displayDate: `${String(ed).padStart(2, "0")}/${String(em).padStart(2, "0")}`,
            description: event.description,
          });
        }
      }

      // Triodion check
      for (const event of triodionEvents) {
        if (
          event.season === season &&
          event.seasonWeek === seasonWeek &&
          event.dayOfWeek === dayOfWeek
        ) {
          results.push({
            dateObj: d,
            displayDate: `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`,
            description: event.description,
          });
        }
      }
    }

    // Sort by date
    results.sort((a, b) => a.dateObj - b.dateObj);

    // Group events by description
    const groupedEvents = {};

    results.forEach((event) => {
      const key = event.description.trim();

      if (!groupedEvents[key]) {
        groupedEvents[key] = {
          description: event.description,
          dates: [],
          firstDate: event.dateObj,
        };
      }

      groupedEvents[key].dates.push(event.displayDate);
    });

    // Convert to array, preserving chronological order
    const events = Object.values(groupedEvents).sort(
      (a, b) => a.firstDate - b.firstDate,
    );

    const container = document.getElementById("events-list");

    if (events.length === 0) {
      container.innerHTML = "<p>No special features.</p>";
      return;
    }

    // Carousel state
    let currentIndex = 0;

    function renderEvent() {
      const event = events[currentIndex];

      container.innerHTML = `
        <div class="events-carousel">

          <div class="events-carousel-header">
            <span>${currentIndex + 1}/${events.length}</span>

            <div class="events-carousel-controls">
              <button
                class="events-prev"
                aria-label="Previous event"
                ${currentIndex === 0 ? "disabled" : ""}
              >&#8249;</button>

              <button
                class="events-next"
                aria-label="Next event"
                ${currentIndex === events.length - 1 ? "disabled" : ""}
              >&#8250;</button>
            </div>
          </div>

          <div class="event-card">
            <p><strong>Date(s):</strong> ${event.dates.join(", ")}</p>
            <p>${event.description}</p>
          </div>

        </div>
      `;

      container.querySelector(".events-prev").addEventListener("click", () => {
        showEvent(currentIndex - 1);
      });

      container.querySelector(".events-next").addEventListener("click", () => {
        showEvent(currentIndex + 1);
      });
    }

    function showEvent(index) {
      if (index < 0 || index >= events.length) return;

      currentIndex = index;
      renderEvent();
    }

    // Swipe support
    let touchStartX = 0;

    container.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].screenX;
      },
      { passive: true },
    );

    container.addEventListener(
      "touchend",
      (e) => {
        const touchEndX = e.changedTouches[0].screenX;
        const difference = touchStartX - touchEndX;

        if (Math.abs(difference) < 50) return;

        if (difference > 0) {
          showEvent(currentIndex + 1); // Swipe left: next
        } else {
          showEvent(currentIndex - 1); // Swipe right: previous
        }
      },
      { passive: true },
    );

    renderEvent();
  } catch (error) {
    console.error("Error loading special features:", error);
    document.getElementById("events-list").textContent =
      "Failed to load special features.";
  }
}

export async function displayCurrentDay(currentDate) {
  var season, seasonWeek, seasonToShow, glas, dayOfWeek;
  let [year, month, day] = currentDate.split("-").map(Number);
  [season, seasonWeek, seasonToShow, glas] = parseDate(year, month, day);
  let thisDate = new Date(Date.UTC(year, month - 1, day));
  dayOfWeek = thisDate.getUTCDay();
  document.getElementById("date-container").innerHTML = seasonToShow;
  document.getElementById("date-name").innerHTML = await showMenaionDate(
    year,
    month,
    day,
    season,
    seasonWeek,
    dayOfWeek,
  );

  thisDate.setUTCDate(thisDate.getUTCDate() + 1);
  let [next_year, next_mm, next_dd] = thisDate
    .toISOString()
    .slice(0, 10)
    .split("-")
    .map(Number);
  let [next_season, next_seasonWeek, next_seasonToShow, next_glas] = parseDate(
    next_year,
    next_mm,
    next_dd,
  );
  let next_dayOfWeek = thisDate.getUTCDay();
  document.getElementById("next-date-name").innerHTML = await showMenaionDate(
    next_year,
    next_mm,
    next_dd,
    next_season,
    next_seasonWeek,
    next_dayOfWeek,
  );
}

export async function specialSunday(month, day) {
  const specialSundays = await getData(
    `${address}\\menaion\\special_sundays.json`,
  );
  month = String(month).padStart(2, "0");
  if (!(month in specialSundays)) return;
  for (let [specialName, [first, last]] of Object.entries(
    specialSundays[month],
  )) {
    if (isBetweenDates(month, day, month, first, month, last)) {
      return specialName;
    }
  }
}

export async function resolveHypapanteForefeastDepartedClash(
  dateAddress,
  season,
  seasonWeek,
  dayOfWeek,
  dayData,
  vespersMenaionData = undefined,
) {
  if (
    dateAddress === "01\\31" &&
    season === "Forelent" &&
    seasonWeek === 2 &&
    dayOfWeek === 5
  ) {
    // if forefeast of Hypapante is Sat for the Dead, it is moved into jan 31
    let specialDayData = await getData(`${address}\\menaion\\02\\01.json`);
    dayData["troparia"] = [getTextIfArray(dayData["troparia"])];
    dayData["kontakia"] = [getTextIfArray(dayData["kontakia"])];
    dayData["troparia"].push(
      specialDayData["troparia"][specialDayData["troparia"].length - 1],
    );
    dayData["kontakia"].push(
      specialDayData["kontakia"][specialDayData["kontakia"].length - 1],
    );
    dayData["forefeast"] = "02/02";

    if (vespersMenaionData) {
      let specialVespersData = await getData(
        `${address}\\menaion\\02\\01_vespers.json`,
      );
      let specialPs140 = specialVespersData["ps140"];
      vespersMenaionData["ps140"] = specialPs140
        .slice(0, 4)
        .concat(vespersMenaionData["ps140"].slice(0, 4))
        .concat(vespersMenaionData["ps140"].slice(6, 9))
        .concat(["n", specialPs140[9], specialPs140[specialPs140.length - 1]]);
      vespersMenaionData["aposticha"] = specialVespersData["aposticha"]
        .slice(0, 4)
        .concat(vespersMenaionData["aposticha"])
        .concat([specialVespersData["aposticha"][4], "n"])
        .concat(specialVespersData["aposticha"][6]);
    }
  }
  return dayData;
}

export function resolveHypapanteDepartedClash(
  dateAddress,
  season,
  seasonWeek,
  dayOfWeek,
) {
  // Hypapante on the Saturday of the dead cancels triodion, and the Sat is moved (p246)
  if (
    dateAddress === "02\\02" &&
    season === "Forelent" &&
    seasonWeek === 2 &&
    dayOfWeek === 6
  ) {
    season = "PostPentecost";
    seasonWeek = 50;
  }
  // ... the Sat is moved to a previous Saturday (p246) or it can be next Thursday
  if (
    dateAddress === "01\\26" &&
    season === "Forelent" &&
    seasonWeek === 1 &&
    dayOfWeek === 6
  ) {
    seasonWeek = 2;
  }
  return [season, seasonWeek];
}

export async function showMenaionDate(
  yyyy,
  mm,
  dd,
  season,
  seasonWeek,
  dayOfWeek,
  include_date = true,
) {
  yyyy = String(yyyy);
  mm = String(mm).padStart(2, "0");
  dd = String(dd).padStart(2, "0");
  const dateAddress = `${mm}\\${dd}`;

  const symbolData = await getData(`${address}\\menaion\\feasts_symbols.json`);
  var ddmm = "";
  if (include_date) ddmm = `${dd}/${mm}:`;

  var specialName = "";
  var note = "";
  var specialClass = 4;
  [season, seasonWeek] = resolveHypapanteDepartedClash(
    dateAddress,
    season,
    seasonWeek,
    dayOfWeek,
  );

  if (new Date(`${yyyy}-${mm}-${dd}`).getUTCDay() === 0) {
    const specialSundayName = await specialSunday(mm, dd);
    if (specialSundayName != undefined) {
      const sundayData = await getData(
        `${address}\\menaion\\${mm}\\${specialSundayName}.json`,
      );
      if ("day name" in sundayData) specialName = sundayData["day name"];
      else specialName = sundayData["name"];
      if ("class" in sundayData) specialClass = sundayData["class"];
    }
  }
  if (season === "HolyWeek" || season === "EasterWeek") {
    try {
      let dayTriodionData = await getData(
        `${address}\\triodion\\${season}\\${seasonWeek - 1}${dayOfWeek}.json`,
      );
      return `${symbolData[dayTriodionData["class"]]} ${ddmm} ${dayTriodionData["day name"]}`;
    } catch {}
  }
  if (
    season === "Pentecost" ||
    season === "Forelent" ||
    (season === "Lent" && dayOfWeek != 0) ||
    (season === "PostPentecost" &&
      isTriodionFeastAfterPentecost(seasonWeek, dayOfWeek))
  ) {
    try {
      let dayTriodionData = await getData(
        `${address}\\triodion\\${season}\\${seasonWeek - 1}${dayOfWeek}.json`,
      );
      if (dayTriodionData["day name"] != "")
        specialName = dayTriodionData["day name"] + ". ";
      if ("note" in dayTriodionData)
        note += `<br><div class="rubric">${dayTriodionData["note"]}</div>`;
      if ("class" in dayTriodionData && dayTriodionData["class"] === 12) {
        return `${symbolData[dayTriodionData["class"]]} ${ddmm} ${specialName} ${note}`;
      }
    } catch {}
  } else if (season === "Lent" && dayOfWeek === 0) {
    try {
      let dayTriodionData = await getData(
        `${address}\\triodion\\${season}\\${seasonWeek}${dayOfWeek}.json`,
      );
      specialName = dayTriodionData["day name"] + ". ";
    } catch {}
  }
  try {
    var dayData;
    var feastName = "";
    var dayName;

    let transfer = dayTransfer(season, seasonWeek, dayOfWeek, dd, mm);
    if (transfer) {
      let [dd_t, mm_t] = transfer;
      dayData = await getData(`${address}\\menaion\\${mm_t}\\${dd_t}.json`);
      const tr = " (transferred)";
      if ("day name" in dayData) dayData["day name"] += tr;
      else if ("title" in dayData && Array.isArray(dayData["title"]))
        dayData["title"][dayData["title"].length - 1] += tr;
      else if ("title" in dayData) dayData["title"] += tr;
      else if ("name" in dayData && Array.isArray(dayData["name"]))
        dayData["name"][dayData["name"].length - 1] += tr;
      else if ("name" in dayData) dayData["name"] += tr;
    } else {
      dayData = await getData(`${address}\\menaion\\${dateAddress}.json`);
    }
    var dayClass = dayData["class"];
    dayData = await resolveHypapanteForefeastDepartedClash(
      dateAddress,
      season,
      seasonWeek,
      dayOfWeek,
      dayData,
    );

    if (
      "forefeast" in dayData &&
      !(season === "Forelent" && seasonWeek === 2 && dayOfWeek === 6)
    ) {
      let feast = await getData(
        `${address}\\menaion\\${dayData["forefeast"]}.json`,
      );
      if ("day name" in feast)
        feastName = `, <i>${forefeast} ${feast["day name"]}</i>`;
      else feastName = `, <i>${forefeast} ${feast["name"]}</i>`;
    }
    if ("postfeast" in dayData) {
      if (
        !(
          mm === "02" &&
          cancelPostfeastHypapante(dd, season, seasonWeek, dayOfWeek)
        )
      ) {
        let feast = await getData(
          `${address}\\menaion\\${dayData["postfeast"]}.json`,
        );
        if ("day name" in feast)
          feastName = `, <i>${postfeast} ${feast["day name"]}</i>`;
        else feastName = `, <i>${postfeast} ${feast["name"]}</i>`;
      }
    }
    if ("note" in dayData) {
      note = `<br><div class="rubric">${dayData["note"]}</div>`;
    }
    if (
      (dayData["class"] <= 6 &&
        ((season === "Forelent" && dayOfWeek === 0) ||
          (season === "Lent" &&
            ((dayOfWeek === 0 && seasonWeek != 2) ||
              (dayOfWeek === 6 && seasonWeek === 1) ||
              (dayOfWeek === 6 && seasonWeek === 5) ||
              (dayOfWeek === 6 && seasonWeek === 6))) ||
          (season === "Pentecost" &&
            (dayOfWeek === 0 ||
              (seasonWeek === 3 && dayOfWeek === 3) || // mid-pentecost
              (seasonWeek === 5 && dayOfWeek === 3) || // leave-taking of Easter
              (seasonWeek === 7 && dayOfWeek === 6))))) || // leave-taking of Easter
      // saint does not matter
      (season === "Forelent" && seasonWeek === 2 && dayOfWeek === 6) || // all souls in forelent
      (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 6) || // all souls in Pentecost
      (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 1) || // Pent. Monday
      specialClass === 11 || // OL of Perpetual help
      (specialClass >= 8 && dayClass < 10) || // Saints of 6 or 7th council
      (specialName != "" && mm === "12" && dayClass < 8 && dayOfWeek === 0) // Sundays before and after Christmas
    ) {
      dayName = "";
      dayClass = 4;
    } else dayName = constructDayName(dayData, false);

    dayClass = Math.max(dayClass, specialClass);
    return `${symbolData[dayClass]} ${ddmm} ${specialName} ${dayName}${feastName}${note}`;
  } catch (error) {
    console.info(error);
    return `No data for this day at ${address}\\menaion\\${dateAddress}.json`;
  }
}

export function constructDayName(dayData, forDismissal = true) {
  var saint = dayData["saint"] ?? st;
  var title = dayData["title"] ?? "";

  if (!forDismissal && "day name" in dayData) {
    var dayNames = dayData["day name"];
    if (!Array.isArray(dayNames)) {
      return dayNames;
    } else {
      var dateInfo = ``;
      if (!Array.isArray(saint)) {
        saint = Array(dayNames.length).fill(saint);
      }
      for (let [i, name] of dayNames.entries()) {
        if (name != "") {
          dateInfo += `${name}`;
          continue;
        }
        dateInfo += `${saint[i]} ${dayData["type"][i]} ${dayData["name"][i]}${title[i]}`;
        if (i != dayNames.length - 1) dateInfo += `, `;
      }
      return dateInfo;
    }
  }
  if (!Array.isArray(dayData["type"])) {
    // no saints
    if (dayData["type"] === "" && dayData["name"] === "") return "";
    // one saint
    return `${saint} ${dayData["type"]} ${dayData["name"]}${title}`;
  } else {
    // list of saints
    var dateInfo = [];
    if (!Array.isArray(saint)) {
      saint = Array(dayData["name"].length).fill(saint);
    }
    if (!Array.isArray(title)) {
      title = Array(dayData["name"].length).fill(title);
    }
    for (let [i, name] of dayData["name"].entries()) {
      if (name === "") continue;
      dateInfo.push(` ${saint[i]} ${dayData["type"][i]} ${name}${title[i]}`);
    }
    return dateInfo;
  }
}

function calculateEaster(year) {
  // from 1876 Nature from wiki
  var a = year % 19;
  var b = Math.floor(year / 100);
  var c = year % 100;
  var d = Math.floor(b / 4);
  var e = b % 4;
  var g = Math.floor((8 * b + 13) / 25);
  var h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4);
  var k = c % 4;
  var l = (32 + 2 * e + 2 * i - h - k) % 7;
  var m = Math.floor((a + 11 * h + 19 * l) / 433);
  var month = Math.floor((h + l - 7 * m + 90) / 25);
  var date = (h + l - 7 * m + 33 * month + 19) % 32;
  return [month, date];
}

function dateDiffInDays(a, b) {
  const _MS_PER_DAY = 1000 * 60 * 60 * 24;
  // Discard the time and time-zone information.
  const utcA = Date.UTC(a[0], a[1] - 1, a[2]);
  const utcB = Date.UTC(b[0], b[1] - 1, b[2]);

  return Math.floor((utcA - utcB) / _MS_PER_DAY);
}

export function getDayInfo(date, evening) {
  let [year, mm, dd] = date.split("-").map(Number);
  let thisDay = new Date(Date.UTC(year, mm - 1, dd));
  // shift the day in the evening
  if (evening) thisDay.setUTCDate(thisDay.getUTCDate() + 1);
  [year, mm, dd] = thisDay.toISOString().slice(0, 10).split("-").map(Number);

  let [season, seasonWeek, seasonToShow, glas] = parseDate(year, mm, dd);
  var dayOfWeek = thisDay.getUTCDay();

  const dateAddress = `${String(mm).padStart(2, "0")}\\${String(dd).padStart(2, "0")}`;
  return [year, mm, dd, season, seasonWeek, glas, dayOfWeek, dateAddress];
}

export function parseDate(currentYear, currentMonth, currentDay) {
  var thisEasterMonth, thisEasterDay, lastEasterMonth, lastEasterDay;
  [thisEasterMonth, thisEasterDay] = calculateEaster(currentYear);
  const diffFromEaster = dateDiffInDays(
    [currentYear, currentMonth, currentDay],
    [currentYear, thisEasterMonth, thisEasterDay],
  );
  var glas, season, seasonToShow, seasonWeek;
  glas = Math.floor(diffFromEaster / 7) % 8;
  if (glas === 0) glas = 8;

  if ((diffFromEaster >= 0) & (diffFromEaster < 7)) {
    glas = diffFromEaster + 1;
    if (diffFromEaster > 5) glas += 1; // no tone 7
    season = "EasterWeek";
    seasonWeek = 1;
    seasonToShow = '<FONT COLOR="gold">Easter Week</FONT>';
    if (diffFromEaster === 0)
      seasonToShow = '<FONT COLOR="gold">Easter Day</FONT>';
  } else if ((diffFromEaster >= 7) & (diffFromEaster <= 56)) {
    seasonToShow = `${glas} week after Easter`;
    seasonWeek = glas;
    season = "Pentecost";
  } else if ((diffFromEaster > 56) & (diffFromEaster < 365 + 34)) {
    seasonToShow = `Week of tone ${glas}`;
    seasonWeek = Math.floor((diffFromEaster - 56) / 7) + 1;
    season = "PostPentecost";
  } else {
    [lastEasterMonth, lastEasterDay] = calculateEaster(currentYear - 1);
    const diffFromLastEaster = dateDiffInDays(
      [currentYear, currentMonth, currentDay],
      [currentYear - 1, lastEasterMonth, lastEasterDay],
    );
    var dd;
    if (diffFromLastEaster % 7 === 0) dd = "Sunday";
    else dd = "week";
    if (diffFromEaster >= -7) {
      glas = Math.floor(diffFromLastEaster / 7) % 8;
      if (glas === 0) glas = 8;
      seasonToShow = `<FONT COLOR="DarkRed">Holy Week</FONT>`;
      season = "HolyWeek";
      seasonWeek = 1;
    } else if (diffFromEaster > -49) {
      glas = Math.floor(diffFromLastEaster / 7) % 8;
      if (glas === 0) glas = 8;
      seasonWeek = 7 + Math.floor(diffFromEaster / 7);
      if (dd === "week") seasonWeek += 1;
      seasonToShow = `<FONT COLOR="DarkViolet">${seasonWeek} ${dd} of Lent</FONT>`;
      if (diffFromEaster === -8)
        seasonToShow = `<FONT COLOR="Gold">Holy Week</FONT>`;
      season = "Lent";
    } else if (diffFromEaster >= -70) {
      glas = Math.floor(diffFromLastEaster / 7) % 8;
      if (glas === 0) glas = 8;
      seasonWeek = 10 + Math.floor(diffFromEaster / 7) + 1;
      seasonToShow = `${seasonWeek} ${dd} of Forelent`;
      season = `Forelent`;
    } else {
      glas = Math.floor(diffFromLastEaster / 7) % 8;
      if (glas === 0) glas = 8;
      seasonToShow = `Week of tone ${glas}`;
      season = "PostPentecost";
      seasonWeek = Math.floor((diffFromLastEaster - 56) / 7) + 1;
    }
  }
  return [season, seasonWeek, seasonToShow, glas];
}

export function isBetweenDates(
  month,
  day,
  startMonth,
  startDay,
  endMonth,
  endDay,
) {
  // make it a 4-digit number and compare
  const md = Number(month) * 100 + Number(day);
  const start = Number(startMonth) * 100 + Number(startDay);
  const end = Number(endMonth) * 100 + Number(endDay);

  if (start <= end) {
    // normal case (e.g., March 1 → June 1)
    return md >= start && md <= end;
  } else {
    // wrap-around case (e.g., Dec 10 → Jan 15)
    return md >= start || md <= end;
  }
}

export async function getData(filename) {
  // Async function to fetch JSON
  const res = await fetch(filename);
  return res.json();
}

export function replaceCapsWords(text, replacementsDict) {
  // Match ALLCAPS words and replace if found in replacements
  return text.replace(/\b[A-Z_]+\b/g, (match) => {
    return match in replacementsDict ? replacementsDict[match] : match;
  });
}

export async function readPsalmsFromNumbers(psalmNums, psalmHeaders) {
  const psalmPaths = psalmNums.map((n) => `${address}\\psalms\\${n}.txt`);
  const psalmData = await Promise.all(
    psalmPaths.map(async (path) => {
      const resp = await fetch(path);
      return resp.text();
    }),
  );

  var formattedValues = [];
  var header;
  for (const [i, psalm] of psalmData.entries()) {
    if (psalmHeaders) {
      header = psalmHeaders[i];
    } else {
      header = `Psalm ${psalmNums[i]}`;
    }
    formattedValues.push(`<div class="subhead">${header}</div>`);
    formattedValues.push(psalm); // TODO add 2 <br>
  }
  return formattedValues;
}

export function cancelPostfeastHypapante(
  dd_str,
  season,
  seasonWeek,
  dayOfWeek,
) {
  const dd = Number(dd_str);
  /// explore all options and return a bool that tells whether the postfeast of hypapante should be cancelled
  if (season === "PostPentecost") return false;
  if (season === "Lent") return true;
  if (
    (seasonWeek === 2 && dayOfWeek === 6) || // meatfare sat no matter what calendar date
    (dd === 6 &&
      (seasonWeek === 4 ||
        (seasonWeek === 3 && (dayOfWeek === 5 || dayOfWeek === 3)))) ||
    (dd === 7 &&
      (seasonWeek === 4 ||
        (seasonWeek === 3 && dayOfWeek != 1 && dayOfWeek != 2))) ||
    (dd === 8 && (seasonWeek === 4 || (seasonWeek === 3 && dayOfWeek != 1))) ||
    (dd === 9 && seasonWeek >= 3)
  )
    return true;
  return false;
}

export function isImpotrantTriodionDay(
  season,
  seasonWeek,
  dayOfWeek,
  dayClass,
) {
  // when polyeleoses are transferred
  if (
    (season === "Forelent" && seasonWeek === 2 && dayOfWeek === 6) ||
    (season === "HolyWeek" && dayClass < 11) || // Annunciation on HW is ok
    season === "EasterWeek" || // this will not happen here
    (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 6) ||
    (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 0) ||
    (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 1) ||
    (season === "Pentecost" && seasonWeek === 8 && dayOfWeek === 0)
  )
    return true;
  return false;
}

export async function isTriodionFeastAfterPentecost(seasonWeek, dayOfWeek) {
  if (seasonWeek > 2) return false;
  let daysToCheck = await getData(
    `${address}\\triodion\\PostPentecost\\existing_days.json`,
  );
  return !!daysToCheck?.[seasonWeek - 1]?.includes(dayOfWeek);
}

export function dayTransfer(season, seasonWeek, dayOfWeek, dd, mm) {
  // TODO: refactor: if (today a possible transfer day in triodion) { look if menaion day to transfer from has class>=8 }
  if (
    dd == 12 &&
    mm == 1 &&
    season === "Forelent" &&
    seasonWeek === 1 &&
    dayOfWeek === 1
  ) {
    // st Theodosius on Publican Sun -> Mon
    return ["11", "01"];
  }
  if (
    dd == 11 &&
    mm == 1 &&
    season === "Forelent" &&
    seasonWeek === 1 &&
    dayOfWeek === 0
  ) {
    // st Theodosius on Publican Sun -> Mon: reverse (to get stichera of the post-feast)
    return ["12", "01"];
  }
  if (
    dd == 26 &&
    mm == 1 &&
    season === "Forelent" &&
    seasonWeek === 2 &&
    dayOfWeek === 5
  ) {
    // Chrysostom on Sat for Dead -> Fri before
    return ["27", "01"];
  }
  if (
    dd == 29 &&
    mm == 1 &&
    season === "Forelent" &&
    ((seasonWeek === 2 && dayOfWeek === 5) ||
      (seasonWeek === 3 && dayOfWeek === 2) ||
      (seasonWeek === 3 && dayOfWeek === 4))
  ) {
    // 3 hierarchs on Sat for Dead/wed or fri of meatfare -> day before
    return ["30", "01"];
  }
  if (
    dd == 30 &&
    mm == 1 &&
    season === "Forelent" &&
    ((seasonWeek === 3 && dayOfWeek === 3) ||
      (seasonWeek === 3 && dayOfWeek === 5))
  ) {
    // 3 hierarchs on wed or fri of meatfare -> day before (reverse)
    return ["29", "01"];
  }
  if (
    dd == 13 &&
    mm == 2 &&
    season === "Forelent" &&
    ((seasonWeek === 2 && dayOfWeek === 5) ||
      (seasonWeek === 3 && dayOfWeek === 2) ||
      (seasonWeek === 3 && dayOfWeek === 4))
  ) {
    // st Cyrill and Methodius on Sat for Dead/wed or fri of meatfare -> day before (reverse)
    return ["14", "02"];
  }
  if (
    dd == 14 &&
    mm == 2 &&
    season === "Forelent" &&
    ((seasonWeek === 3 && dayOfWeek === 3) ||
      (seasonWeek === 3 && dayOfWeek === 5))
  ) {
    // st Cyrill and Methodius on wed or fri of meatfare -> day before (reverse)
    return ["13", "02"];
  }
  if (
    dd == 23 &&
    mm == 2 &&
    season === "Forelent" &&
    ((seasonWeek === 2 && dayOfWeek === 5) ||
      (seasonWeek === 3 && dayOfWeek === 2) ||
      (seasonWeek === 3 && dayOfWeek === 4))
  ) {
    // 1 and 2 finding on Sat for Dead/wed or fri of meatfare -> day before (reverse)
    return ["24", "02"];
  }
  if (
    dd == 24 &&
    mm == 2 &&
    season === "Forelent" &&
    ((seasonWeek === 3 && dayOfWeek === 3) ||
      (seasonWeek === 3 && dayOfWeek === 5))
  ) {
    //  1 and 2 finding on wed or fri of meatfare -> day before (reverse)
    return ["23", "02"];
  }
  if (
    dd == 26 &&
    mm == 5 &&
    season === "Pentecost" &&
    seasonWeek === 7 &&
    dayOfWeek === 2
  ) {
    // Finding of the Head on Pentecost Mon -> Tue
    return ["25", "05"];
  }
  if (
    (dd == 23 || dd == 22) &&
    mm === 5 &&
    season === "Pentecost" &&
    seasonWeek === 6 &&
    dayOfWeek === 4
  ) {
    // Finding of the Head on Pentecost Sun or Sat before -> Thu before
    return ["25", "05"];
  }
  if (
    dd == 22 &&
    mm == 5 &&
    season === "Pentecost" &&
    seasonWeek === 7 &&
    dayOfWeek === 2
  ) {
    // Constantine&Helen on Pentecost Mon -> Tue
    return ["21", "05"];
  }
  if (
    (dd == 19 || dd == 18) &&
    mm === 5 &&
    season === "Pentecost" &&
    seasonWeek === 6 &&
    dayOfWeek === 4
  ) {
    // Constantine&Helen on Pentecost Sun or Sat before -> Thu before
    return ["21", "05"];
  }
  if (
    dd == 12 &&
    mm == 6 &&
    season === "Pentecost" &&
    seasonWeek === 7 &&
    dayOfWeek === 2
  ) {
    // Bartholomew&Barnabas on Pentecost Mon -> Tue
    return ["11", "06"];
  }
  if (
    (dd == 9 || dd == 8) &&
    mm === 6 &&
    season === "Pentecost" &&
    seasonWeek === 6 &&
    dayOfWeek === 4
  ) {
    // Bartholomew&Barnabas on Pentecost Sun or Sat before -> Thu before
    return ["11", "06"];
  }
  if (
    dd == 9 &&
    mm == 6 &&
    season === "Pentecost" &&
    seasonWeek === 7 &&
    dayOfWeek === 5
  ) {
    // Bartholomew&Barnabas on All saints -> Fri before
    return ["11", "06"];
  }
  if ((dd == 6 || dd == 3) && mm == 7 && dayOfWeek == 1) {
    // Transfer polyeleos feasts that can happen on 1st Sun of July to Monday.
    // There is no rubric what to do, this is my hunch
    return [String(Number(dd) - 1).padStart(2, "0"), "07"];
  }
  if (dd == 10 && mm == 10 && dayOfWeek == 1) {
    // Transfer polyeleos feasts that can happen on the Sun of the 7th council to Mon
    return ["09", "10"];
  }
  return false;
}

export async function kathismaToText(k, isGreatVespers, dayOfWeek) {
  // TODO: replace with the version from nocturn
  var kathPsalms = await getData(`${address}\\psalms\\kathismas.json`);
  var fistStasisOnly = isGreatVespers && dayOfWeek != 0;
  var kathPsalmsToText = `
        <div class="rubric">
            You can read the appointed kathisma
            <a href="https://www.liturgy.io/orthodox-psalter?kathisma=${k}" target="_blank" rel="noopener noreferrer">at this web site</a>`;
  if (fistStasisOnly)
    kathPsalmsToText += ` (today only the first stasis is said)`;
  kathPsalmsToText += ` or take psalms as given below from your psalter.</div><br>`;
  for (const [i, stasis] of kathPsalms[k].entries()) {
    kathPsalmsToText += `<div class="rubric">Psalms ${stasis} (in traditional/LXX numeration)</div>`;
    if (i < 2) kathPsalmsToText += tripleAlleluia;
    else kathPsalmsToText += tripleAlleluia.split("<br>")[0];
    if (fistStasisOnly) break;
    if (i < 2)
      kathPsalmsToText += `${LHM} <span class="redtext">(3)</span><br>${gloryAndNow}`;
  }
  return kathPsalmsToText;
}
