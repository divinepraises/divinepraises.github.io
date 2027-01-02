import {
  getBeginning,
  cross,
  StEphremPrayer,
  gloryGospel,
  usualBeginning,
  tripleAlleluia,
  glory,
  andNow,
  trisagionToPater,
  prayerOfTheHours,
  LHM,
  comeLetUs,
  gloryAndNow,
  moreHonorable,
  inTheName,
  prayerBlessingMayGodBeGracious,
  endingBlockMinor,
  amen,
  getCommonTextArray,
  getTextIfArray,
  functionNames,
} from "./text_generation.js";
import {
  readFromAddress,
  kathismaToText,
  getDayInfo,
  getData,
  readPsalmsFromNumbers,
  replaceCapsWords,
  specialSunday,
  cancelPostfeastHypapante,
  isImpotrantTriodionDay,
  dayTransfer,
  isTriodionFeastAfterPentecost,
  resolveHypapanteDepartedClash,
  resolveHypapanteForefeastDepartedClash,
} from "./script.js";
import { arrangeProkimenon, frameReadings } from "./vespers.js";

const address = `Text\\English`;

const numeral = {
  1: "First",
  3: "Third",
  6: "Sixth",
  9: "Ninth",
};
const nextHour = {
  compline: "nocturn", // for the purposes of this script
  "1hour": "3hour",
  "3hour": "6hour",
  "6hour": "9hour",
  "9hour": "vespers",
};

export function renderHourSkeleton(hour, priest, full, date) {
  let [year, mm, dd, season, seasonWeek, glas, dayOfWeek, dateAddress] =
    getDayInfo(date, false);
  if (season === "EasterWeek" && !(dayOfWeek === 6 && hour === "9hour")) {
    if (dayOfWeek === 6 && hour === "6hour") hour = "9hour"; // to not put "next hour is same" rubric
    return `<div id="EasterHour"></div>`;
  }

  return `<div id="header"></div>
    <h2>The ${numeral[hour.charAt(0)]} hour</h2>
	<div id="note"></div>
	<div class=rubric>Should this hour be said immediately after the previous one, omit this beginning:</div>
	<hr>
	<div id="beginning"></div>
	<hr>
	<span id="come_let_us">${comeLetUs}<br><br></span>
	<div id="psalms"></div><br>
	${tripleAlleluia}<br>
	${LHM} <span class="redtext">(3)</span><br><br>
	<div class="subhead">Troparia</div><br>
	<div id="troparia"></div><br>
	${andNow}<br><br>
	<div id="theotokion"></div><br>
	<div id="additionalElementsSelector"></div>
	<div id="additional_elements"></div>
	<div id="chapter"></div><br>
	<div class="subhead">Trisagion</div><br>
	${trisagionToPater(priest)}
	<div id="kontakia_header"></div><br>
	<div id="kontakia"></div><br>
	${LHM} <span class="redtext">(40)</span><br><br>
	<div class="subhead">Prayer of the hours</div><br>
	${prayerOfTheHours}<br><br>
	${LHM} <span class="redtext">(3)</span><br><br>
	${gloryAndNow}<br><br>
	${moreHonorable}<br><br>
	${inTheName}<br><br>
	${prayerBlessingMayGodBeGracious(priest, hour)}<br><br>
	${amen}<br><br>
    <div id="st_ephrem"></div>
	<div class="subhead">Prayer of this hour</div><br>
	<div id="prayer"></div><br>
	<div id="rubric_next"></div><br>
	<hr>
	<div id="dismissal"></div>
	<div id="after_hour_elements"></div>
	`;
}

export async function enhanceMinorHour(hour, priest, full, date) {
  let [year, mm, dd, season, seasonWeek, glas, dayOfWeek, dateAddress] =
    getDayInfo(date, false);
  if (season === "EasterWeek" && !(dayOfWeek === 6 && hour === "9hour")) {
    if (dayOfWeek === 6 && hour === "6hour") hour = "9hour"; // to not put "next hour is same" rubric
    document.getElementById("EasterHour").innerHTML = await EasterHour(
      hour,
      priest,
      full,
      date,
    );
    return;
  }
  [season, seasonWeek] = resolveHypapanteDepartedClash(
    dateAddress,
    season,
    seasonWeek,
    dayOfWeek,
  );

  var numOhHour = hour.charAt(0);

  var specialDayData;
  var additionalElements;
  if (dayOfWeek === 0 || (mm === 12 && dd === 26 && dayOfWeek === 1)) {
    const specialSundayName = await specialSunday(mm, dd);
    if (specialSundayName != undefined) {
      mm = String(mm).padStart(2, "0");
      specialDayData = await getData(
        `${address}\\menaion\\${mm}\\${specialSundayName}.json`,
      );
      specialDayData["label"] = specialSundayName;
    }
  } else if (
    mm === 12 &&
    ((dd === 24 && dayOfWeek <= 5) || (dayOfWeek === 5 && dd >= 22 && dd < 24))
  ) {
    additionalElements = await getData(
      `${address}\\menaion\\12\\24_${numOhHour}hour.json`,
    );
    dateAddress = `12\\24`; // to select correct troparion
  } else if (
    mm === 1 &&
    ((dd === 5 && dayOfWeek <= 5) || (dayOfWeek === 5 && dd >= 3 && dd < 5))
  ) {
    additionalElements = await getData(
      `${address}\\menaion\\01\\05_${numOhHour}hour.json`,
    );
    dateAddress = `01\\05`;
  }

  var dayTriodionData;
  if (
    (season === "PostPentecost" &&
      (await isTriodionFeastAfterPentecost(seasonWeek, dayOfWeek))) ||
    season === "Pentecost" ||
    season === "Lent" ||
    season === "Forelent" ||
    season === "HolyWeek" ||
    season === "EasterWeek"
  ) {
    var weekToLookAt = seasonWeek - 1;
    if (dayOfWeek === 0 && season === "Lent") weekToLookAt = seasonWeek;
    try {
      dayTriodionData = await getData(
        `${address}\\triodion\\${season}\\${weekToLookAt}${dayOfWeek}.json`,
      );
    } catch {}
  }
  const isLenten =
    (season === "Lent" && dayOfWeek > 0 && dayOfWeek < 6) ||
    (season === "Forelent" &&
      seasonWeek === 3 &&
      (dayOfWeek === 3 || dayOfWeek === 5)) ||
    (season === "HolyWeek" && dayOfWeek > 0 && dayOfWeek <= 3);
  if (
    (isLenten && hour === "6hour") ||
    (season === "HolyWeek" && dayOfWeek === 4 && hour === "1hour") ||
    (season === "HolyWeek" && dayOfWeek === 5)
  ) {
    additionalElements = await getData(
      `${address}\\triodion\\${season}\\${seasonWeek - 1}${dayOfWeek}_${hour}.json`,
    );
  }
  const linkToNext = `https:\/\/divinepraises.github.io/main.html?hour=${nextHour[hour]}&priest=${priest}&full=${full}&date=${date}#come_let_us`;

  const hourData = await getData(`${address}\\horologion\\${hour}.json`);
  let psalmNums;
  if (additionalElements != undefined && "psalms" in additionalElements)
    psalmNums = additionalElements["psalms"];
  else psalmNums = hourData["psalms"];
  const psalmPaths = psalmNums.map((n) => `${address}\\psalms\\${n}.txt`);
  var dayData;
  try {
    dayData = await getData(`${address}\\menaion\\${dateAddress}.json`);
  } catch (error) {
    console.log("No data for the day! Using the weekday troparia.");
    dayData = { class: 0 };
  }

  if (
    specialDayData &&
    "class" in specialDayData &&
    (specialDayData["class"] >= 11 ||
      (specialDayData["class"] >= 8 && dayData["class"] < 10))
  ) {
    Object.assign(dayData, specialDayData);
    specialDayData = undefined;
  }

  let transfer = dayTransfer(season, seasonWeek, dayOfWeek, dd, mm);
  if (transfer) {
    [dd, mm] = transfer;
    dayData = await getData(`${address}\\menaion\\${mm}\\${dd}.json`);
  }

  if (
    "postfeast" in dayData &&
    dayData["postfeast"] === "02//02" &&
    cancelPostfeastHypapante(
      dateAddress.slice(4, 6),
      season,
      seasonWeek,
      dayOfWeek,
    )
  ) {
    delete dayData["postfeast"];
  } else if (
    "postfeast" in dayData &&
    dayData["postfeast"] === "02//02" &&
    cancelPostfeastHypapante(
      Number(dateAddress.slice(4, 6)) + 1,
      season,
      seasonWeek + (dayOfWeek === 6),
      (dayOfWeek + 1) % 7,
    )
  ) {
    // leave-taking is moved to today
    dayData["troparia"] = [];
    dayData["kontakia"] = (await getData(`${address}\\menaion\\02\\02.json`))[
      "kontakia"
    ];
  }
  dayData = await resolveHypapanteForefeastDepartedClash(
    dateAddress,
    season,
    seasonWeek,
    dayOfWeek,
    dayData,
  );

  if ("use kontakion at compline" in dayData) {
    // Sep 23, Dol. p 144
    dayData["class"] = 8;
  }

  if (
    additionalElements &&
    "troparion" in additionalElements &&
    dayTriodionData
  )
    dayTriodionData["troparia"] = additionalElements["troparion"];
  if (additionalElements && "note" in additionalElements)
    document.getElementById("note").innerHTML = additionalElements["note"];
  if (dayTriodionData && "hours note" in dayTriodionData && hour != "1hour")
    document.getElementById("note").innerHTML +=
      `<div class="rubric"> ${dayTriodionData["hours note"]}</div><br>`;

  document.getElementById("beginning").innerHTML = await usualBeginning(
    priest,
    season,
    seasonWeek,
    dayOfWeek,
  );

  if (full === "1") {
    var last_psalm_note = "";
    if (
      "last_psalm_note" in hourData &&
      (!additionalElements ||
        (additionalElements && !("psalms" in additionalElements)))
    )
      last_psalm_note = `
            <br><div class="rubric">${hourData["last_psalm_note"]}</div>`;
    document.getElementById("psalms").innerHTML =
      (await readPsalmsFromNumbers(psalmNums)).join("") + last_psalm_note;
  } else if (full === "0") {
    var i = (dayOfWeek % 4) - (dayOfWeek < 4);
    if (dayOfWeek === 0) {
      i = 2;
    }
    const n = psalmNums[i];
    const resp = await fetch(psalmPaths[i]);
    const psalmData = await resp.text();
    document.getElementById("psalms").innerHTML =
      `<div class="subhead">Psalm ${n}</div>${psalmData}`;
  }
  selectTropar(
    hour,
    season,
    seasonWeek,
    dayOfWeek,
    hourData,
    glas,
    dayData,
    specialDayData,
    dayTriodionData,
    isLenten &&
      dayData["class"] < 8 &&
      !(
        season === "Forelent" &&
        ("forefeast" in dayData || "postfeast" in dayData)
      ),
  ).then((tropar) => {
    document.getElementById("troparia").innerHTML = tropar;
  });

  if (
    isLenten &&
    dayData["class"] < 8 &&
    !(dayTriodionData != undefined && "kontakia" in dayTriodionData) &&
    !(
      season === "Forelent" &&
      ("forefeast" in dayData || "postfeast" in dayData)
    )
  )
    document.getElementById("kontakia_header").innerHTML =
      `<div class="subhead">Lenten troparia</div>`;
  else
    document.getElementById("kontakia_header").innerHTML =
      `<div class="subhead">Kontakion</div>`;

  selectKondak(
    hour,
    season,
    seasonWeek,
    dayOfWeek,
    hourData,
    glas,
    dayData,
    specialDayData,
    dayTriodionData,
    isLenten &&
      dayData["class"] < 8 &&
      !(
        season === "Forelent" &&
        ("forefeast" in dayData || "postfeast" in dayData)
      ),
  ).then((kondak) => {
    document.getElementById("kontakia").innerHTML = kondak;
  });

  var theotokionRubric = "";
  if (
    isLenten &&
    dayData["class"] < 8 &&
    !(
      season === "Forelent" &&
      ("forefeast" in dayData || "postfeast" in dayData)
    )
  )
    theotokionRubric = `<div class="rubric">${cross} During the theotokion, three bows are made.</div>`;
  document.getElementById("theotokion").innerHTML =
    theotokionRubric + hourData["theotokion"];
  await arrangeAdditionalElements(
    additionalElements,
    hour,
    priest,
    full,
    season,
    seasonWeek,
    dayOfWeek,
  );
  if (isLenten) {
    const isLessPenitential =
      (season === "Forelent" &&
        ("forefeast" in dayData || "postfeast" in dayData)) ||
      dayData["class"] >= 8;
    document.getElementById("st_ephrem").innerHTML = StEphremPrayer(
      priest,
      false,
      isLessPenitential,
    );
  } else {
    document.getElementById("st_ephrem").innerHTML = "";
  }

  let verseHead = `<div class="subhead">${hourData["chapter_header"]}</div><br>`;
  if (
    hour === "1hour" &&
    isLenten &&
    dayData["class"] < 8 &&
    !(
      season === "Forelent" &&
      ("forefeast" in dayData || "postfeast" in dayData)
    )
  ) {
    document.getElementById("chapter").innerHTML =
      verseHead +
      replaceCapsWords(hourData["chapter"], {
        TWICE: ` <span class="redtext">(2)</span> `,
        THRICE: ` <span class="redtext">(3)</span> `,
      });
  } else {
    document.getElementById("chapter").innerHTML =
      verseHead +
      replaceCapsWords(hourData["chapter"], { TWICE: "", THRICE: "" });
  }

  document.getElementById("prayer").innerHTML = hourData["prayer"];

  var specialDismissal = "";
  const isDeceased =
    ((season === "Pentecost" && seasonWeek === 6) ||
      (season === "Forelent" && seasonWeek === 2)) &&
    dayOfWeek === 6;
  if (dayTriodionData && "specialDismissal" in dayTriodionData && !isDeceased)
    specialDismissal = dayTriodionData["specialDismissal"];
  else if (dayData && "specialDismissal" in dayData)
    specialDismissal = dayData["specialDismissal"];
  else if (
    specialDismissal === "" &&
    dayOfWeek != 0 &&
    dayData &&
    "postfeast" in dayData &&
    dayTriodionData === undefined
  ) {
    specialDismissal = (
      await getData(`${address}\\menaion\\${dayData["postfeast"]}.json`)
    )["specialDismissal"];
  }

  const isPentecost =
    season === "Pentecost" &&
    (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4));
  if (specialDismissal === "" && isPentecost) {
    if (seasonWeek === 1) {
      specialDismissal = (
        await getData(`${address}\\triodion\\${season}\\00.json`)
      )["specialDismissal"];
    } else {
      specialDismissal = (
        await getData(`${address}\\triodion\\EasterWeek\\00.json`)
      )["specialDismissal"];
    }
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 5 && dayOfWeek > 4) || (seasonWeek === 6 && dayOfWeek < 6))
  ) {
    specialDismissal = (
      await getData(`${address}\\triodion\\${season}\\44.json`)
    )["specialDismissal"];
  } else if (season === "Pentecost" && seasonWeek === 7) {
    specialDismissal = (
      await getData(`${address}\\triodion\\${season}\\60.json`)
    )["specialDismissal"];
  }

  document.getElementById("rubric_next").innerHTML = `
        <div class=rubric>
            When this hour is followed by another one, switch to the <a href="${linkToNext}">next hour</a>.
            Otherwise, conclude with the dismissal:
        </div>`;

  document.getElementById("dismissal").innerHTML = await endingBlockMinor(
    priest,
    dayOfWeek,
    specialDismissal,
    isPentecost || season === "EasterWeek",
  );

  if (
    season === "Lent" &&
    seasonWeek === 4 &&
    dayOfWeek > 0 &&
    (dayOfWeek < 5 || (dayOfWeek === 5 && hour != "9hour"))
  ) {
    // Dolnytstly p 410
    const toYourCross = (
      await getData(`${address}\\triodion\\Lent\\32_6hour.json`)
    )["troparion"];
    var whoSings;
    if (priest === "1")
      whoSings =
        "by clergy, then by all, then started by clergy and finished by all";
    else whoSings = "thrice";
    var afterRubric = `
            <br><div class="rubric">
                The Cross is venerated as on the previous Sunday:
                 "To Your Cross" is sung ${whoSings}.
                 If more people are present, stichera from veneration at Sunday Matins are sung.`;
    if (dayOfWeek === 5 && hour === "6hour")
      afterRubric += " The Cross is carried to its usual place afterwards.";
    afterRubric += `</div>${toYourCross}<br><br>`;
    document.getElementById("after_hour_elements").innerHTML = afterRubric;
  } else if (isPentecost) {
    var roles;
    if (priest === "1")
      roles = [
        `<span class="redtext">${functionNames["priest"]}</span>`,
        `<span class="redtext">${functionNames["choir_present"]}</span>`,
      ];
    else
      roles = [
        `<span class="redtext">${functionNames["leader"]}</span>`,
        `<span class="redtext">${functionNames["choir_present"]}</span>`,
      ];
    const EasterData = await getData(
      `${address}\\triodion\\EasterWeek\\00_major.json`,
    );
    document.getElementById("after_hour_elements").innerHTML = `
            <br>${roles[1]} ${EasterData["troparion"].join(" ")} <span class="redtext">(3)</span><br>
            ${roles[0]} ${EasterData["final"][2]}<br>
            ${roles[1]} ${EasterData["final"][3]}<br><br>
        `;
  } else {
    document.getElementById("after_hour_elements").innerHTML = "";
  }
}

async function arrangeRoyalHours(additionalElements, hour, priest) {
  var full = document.querySelector(
    'input[name="selectStychera"]:checked',
  )?.value;
  var res = ``;
  const sticheras = additionalElements["stichera"];
  var verses = additionalElements["verses"];
  verses.push(glory);
  verses.push(andNow);
  for (let [i, stichera] of sticheras.entries()) {
    if (!isNaN(parseInt(stichera[0]))) {
      // this is tone indication
      res += `<div class="rubric">Tone ${stichera}</div>`;
      continue;
    }
    if (i === 1) {
      // first troparion
      res += stichera;
      if (full === "1") res += `<span class="redtext"> (twice)</span>`;
      res += `<br><br>`;
      continue;
    } else if (!(hour === "9hour" && i === 5 && full === "1")) {
      if (full === "1") {
        // 3 > 0, 1 // 5 > 2 3
        res += `
                <i>${verses[i - 3]}</i><br><br>
                ${stichera}<br><br>
                <i>${verses[i - 2]}</i><br><br>
                ${stichera}<br><br>`;
      } else if (hour === "1hour" || hour === "6hour") {
        // if shortened, select different verses at differet hrs
        res += `
                <i>${verses[i - 3]}</i><br><br>
                ${stichera}<br><br>`;
      } else {
        res += `
                <i>${verses[i - 2]}</i><br><br>
                ${stichera}<br><br>`;
      }
    } else if (stichera[stichera.length - 2] === "v") {
      // last stychera of 9th hour not on Epiphany
      res += `<div class="rubric">The first time this stichera is read by the lead cantor.</div>
                        ${stichera}<br>
                        <div class="rubric">Then, we sing it.</div>
                        <i>${verses[i - 3]}</i><br><br>
                        ${stichera}<br>
                        <i>${verses[i - 2]}</i><br><br>
                        ${stichera}<br>`;
    } else {
      // last stychera of 9th hour on Epiphany.
      // menaion has here "glory and now" and stychera once, so we do that
      res += `<i>${verses[i - 3]}* ${verses[i - 2]}</i><br><br>
                    ${stichera}<br>`;
    }
  }

  // prokimen
  res += `<div class="subhead">Prokimenon</div><br>`;

  var priestlyExclamationsData;
  if (priest === "1") {
    priestlyExclamationsData = await getData(
      `${address}\\horologion\\priestly_exclamations.json`,
    );
    res += `
                ${priestlyExclamationsData["deacon"]} ${priestlyExclamationsData["attentive"]}<br><br>
                ${priestlyExclamationsData["peace"]}<br><br>
                ${priestlyExclamationsData["wisdomAttentive"]}<br><br>`;
  }

  const prokData = additionalElements["prokimenon"];

  res += `
            <div class="rubric">Tone ${prokData[0]}</div>
            <span class="redtext">${functionNames["choir_present"]}</span> ${prokData[1]}* ${prokData[2]}<br>`;
  for (let verse of prokData.slice(3)) {
    res += `<span class="redtext">v.</span> ${verse}<br><span class="redtext">${functionNames["choir_present"]}</span> ${prokData[1]}* ${prokData[2]}<br>`;
  }
  res += `
            <span class="redtext">v.</span> ${prokData[1]} <br><span class="redtext">${functionNames["choir_present"]}</span> ${prokData[2]}<br><br>`;

  // readings
  res += `<div class="subhead">Readings</div><br>`;
  const readingsData = additionalElements["readings"];
  for (let i of [0, 2]) {
    if (priest === "1") {
      res += `
                ${priestlyExclamationsData["deacon"]} ${priestlyExclamationsData["wisdom"]}<br><br>
                 <span class="redtext">Reader:</span> ${readingsData[i]}<br><br>
                ${priestlyExclamationsData["deacon"]} ${priestlyExclamationsData["attentive"]}<br><br>`;
    } else {
      res += `<i>${readingsData[i]}</i><br><br>`;
    }
    res += readingsData[i + 1] + "<br><br>";
  }
  var gloryBefore, gloryAfter;
  if ("gloryGospel" in additionalElements) {
    gloryBefore = additionalElements["gloryGospel"][0];
    gloryAfter = additionalElements["gloryGospel"][1];
  } else {
    gloryBefore = gloryGospel;
    gloryAfter = gloryGospel;
  }
  if (priest === "1") {
    res += `
            ${priestlyExclamationsData["wisdomAttentive"]} ${priestlyExclamationsData["letUsGospel"]}<br><br>
            ${priestlyExclamationsData["peace"]}<br><br>
            ${priestlyExclamationsData["andWith"]}<br><br>
            ${priestlyExclamationsData["deacon"]} <b>${readingsData[4]}</b><br><br>
            ${gloryBefore}<br><br>
            ${priestlyExclamationsData["priest"]}
            <b>${readingsData[5]}</b><br><br>
            ${gloryAfter}<br><br>`;
  } else {
    res += `<i>${readingsData[4]}</i><br><br>
                ${gloryBefore}<br><br>
                <div class="rubric">If Gospel is read by a layman, it is done without any chanting.</div>
                ${readingsData[5]}<br><br>
                ${gloryAfter}<br><br>`;
  }

  return res;
}

async function makeKathisma(season, seasonWeek, dayOfWeek, hour) {
  var full = document.querySelector(
    'input[name="selectKathisma"]:checked',
  )?.value;
  if (full === "0") return " ";
  var k;
  const no_kath = `<div class="rubric">No kathisma prescribed at this hour.</div><br>`;
  if (season === "Lent" && seasonWeek != 5) {
    if (dayOfWeek === 1) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 7;
      else if (hour === "6hour") k = 8;
      else if (hour === "9hour") k = 9;
    } else if (dayOfWeek === 2) {
      if (hour === "1hour") k = 13;
      else if (hour === "3hour") k = 14;
      else if (hour === "6hour") k = 15;
      else if (hour === "9hour") k = 16;
    } else if (dayOfWeek === 3) {
      if (hour === "1hour") k = 2;
      else if (hour === "3hour") k = 3;
      else if (hour === "6hour") k = 4;
      else if (hour === "9hour") k = 5;
    } else if (dayOfWeek === 4) {
      if (hour === "1hour") k = 9;
      else if (hour === "3hour") k = 10;
      else if (hour === "6hour") k = 11;
      else if (hour === "9hour") k = 12;
    } else if (dayOfWeek === 5) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 19;
      else if (hour === "6hour") k = 20;
      else if (hour === "9hour") return no_kath;
    }
  } else if (season === "Lent" && seasonWeek === 5) {
    // 5th week.
    // TODO this schedule should be adapted for when Annunciation/forefeast move the Canon
    if (dayOfWeek === 1) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 7;
      else if (hour === "6hour") k = 8;
      else if (hour === "9hour") k = 9;
    } else if (dayOfWeek === 2) {
      if (hour === "1hour") k = 14;
      else if (hour === "3hour") k = 15;
      else if (hour === "6hour") k = 16;
      else if (hour === "9hour") k = 18;
    } else if (dayOfWeek === 3) {
      if (hour === "1hour") k = 3;
      else if (hour === "3hour") k = 4;
      else if (hour === "6hour") k = 5;
      else if (hour === "9hour") k = 6;
    } else if (dayOfWeek === 4) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 9;
      else if (hour === "6hour") k = 10;
      else if (hour === "9hour") k = 11;
    } else if (dayOfWeek === 5) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 19;
      else if (hour === "6hour") k = 20;
      else if (hour === "9hour") return no_kath;
    }
  } else if (season === "HolyWeek") {
    if (dayOfWeek === 1) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 7;
      else if (hour === "6hour") k = 8;
      else if (hour === "9hour") return no_kath;
    } else if (dayOfWeek === 2) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 12;
      else if (hour === "6hour") k = 13;
      else if (hour === "9hour") return no_kath;
    } else if (dayOfWeek === 3) {
      if (hour === "1hour") return no_kath;
      else if (hour === "3hour") k = 19;
      else if (hour === "6hour") k = 20;
      else if (hour === "9hour") return no_kath;
    } else return "";
  }

  var text = `<div class="subhead">Kathisma ${k}</div>`;
  text += (await kathismaToText(k, false, dayOfWeek, false)) + "<br>";
  return text;
}

async function arrangeLentenReading(additionalElements, full) {
  if (additionalElements === undefined) return "";
  var troparia = additionalElements["troparion"];
  if (troparia[0] === "@") {
    troparia = (await readFromAddress(troparia))["troparion"];
  }
  const prokimenon = additionalElements["prokimenon"];
  const readings = additionalElements["readings"];
  const prokimenon2 = additionalElements["second_prokimenon"];
  var text = `
        <div class="subhead">Troparion of the prophecy</div><br>
        ${troparia}<br><br>`;
  if (full === "1")
    text += `<i>${gloryAndNow}</i><br><br>
        ${troparia}<br><br>`;

  text += `
        <div class="subhead">Prokimenon of the prophecy</div><br>
        ${arrangeProkimenon(prokimenon)}<br>
        ${frameReadings(readings)}<br><br>
        <div class="subhead">Prokimenon of the prophecy</div><br>
        ${arrangeProkimenon(prokimenon2)}<br>
    `;
  return text;
}

async function arrangeLentenElements(
  additionalElements,
  full,
  season,
  seasonWeek,
  dayOfWeek,
  hour,
  addKathisma,
) {
  var text = "";
  if (addKathisma)
    text = await makeKathisma(season, seasonWeek, dayOfWeek, hour);
  text += await arrangeLentenReading(additionalElements, full);
  if (season === "HolyWeek" && hour != "1hour") {
    var author, n0, n1;
    if (dayOfWeek === 1 && hour === "3hour")
      [author, n0, n1] = ["Matthew", 1, 14];
    else if (dayOfWeek === 1 && hour === "6hour")
      [author, n0, n1] = ["Matthew", 15, 28];
    else if (dayOfWeek === 1 && hour === "9hour")
      [author, n0, n1] = ["Mark", 1, 8];
    else if (dayOfWeek === 2 && hour === "3hour")
      [author, n0, n1] = ["Mark", 9, 16];
    else if (dayOfWeek === 2 && hour === "6hour")
      [author, n0, n1] = ["Luke", 1, 8];
    else if (dayOfWeek === 2 && hour === "9hour")
      [author, n0, n1] = ["Luke", 9, 16];
    else if (dayOfWeek === 3 && hour === "3hour")
      [author, n0, n1] = ["Luke", 17, 24];
    else if (dayOfWeek === 3 && hour === "6hour")
      [author, n0, n1] = ["John", 1, 6];
    else if (dayOfWeek === 3 && hour === "9hour")
      [author, n0, n1] = ["John", 7, 13];
    text += `
            <div class="rubric">
                In monastic churches and where it is a tradition, chapters ${n0} through ${n1} of the Gospel of ${author} are read with usual ceremonies.
            </div><br>`;
  }
  document.getElementById("additional_elements").innerHTML = text;
}

async function arrangeAdditionalElements(
  additionalElements,
  hour,
  priest,
  full,
  season,
  seasonWeek,
  dayOfWeek,
) {
  const addKathisma =
    (season === "Lent" && dayOfWeek != 0 && dayOfWeek != 6) ||
    (season === "HolyWeek" && dayOfWeek > 0 && dayOfWeek <= 3);
  if (additionalElements === undefined && !addKathisma) {
    document.getElementById("additionalElementsSelector").innerHTML = "";
    document.getElementById("additional_elements").innerHTML = "";
    return;
  }
  // Royal hours
  if (additionalElements != undefined && "psalms" in additionalElements) {
    document.getElementById("additionalElementsSelector").innerHTML =
      `<div class="subhead">Stichera</div><br>
          <label><input type="radio" name="selectStychera" value="1" checked> Repeat stichera as prescribed.</label><br>
          <label><input type="radio" name="selectStychera" value="0"> No repetitions.</label>
          <br><br>`;
    document.getElementById("additional_elements").innerHTML =
      await arrangeRoyalHours(additionalElements, hour, priest);
    document
      .getElementById("additionalElementsSelector")
      .addEventListener("change", async function () {
        document.getElementById("additional_elements").innerHTML =
          await arrangeRoyalHours(additionalElements, hour, priest);
      });
    return;
  }
  // Lent and forelent
  if (addKathisma) {
    document.getElementById("additionalElementsSelector").innerHTML = `
          <label><input type="radio" name="selectKathisma" value="1"> Show kathisma indications </label><br>
          <label><input type="radio" name="selectKathisma" value="0" checked> Hide kathisma indications </label>
          <br><br>`;
    await arrangeLentenElements(
      additionalElements,
      full,
      season,
      seasonWeek,
      dayOfWeek,
      hour,
      addKathisma,
    );
    document
      .getElementById("additionalElementsSelector")
      .addEventListener("change", async function () {
        await arrangeLentenElements(
          additionalElements,
          full,
          season,
          seasonWeek,
          dayOfWeek,
          hour,
          addKathisma,
        );
      });
  } else {
    document.getElementById("additionalElementsSelector").innerHTML = "";
    await arrangeLentenElements(
      additionalElements,
      full,
      season,
      seasonWeek,
      dayOfWeek,
      hour,
      addKathisma,
    );
  }
}

async function selectTropar(
  hour,
  season,
  seasonWeek,
  dayOfWeek,
  hourData,
  glas,
  dayData,
  specialDayData,
  dayTriodionData,
  isLenten,
) {
  // fallback for now
  if (!dayData) {
    dayData = { class: 0 };
    hour = "1hour";
  }
  var dayTrop;

  var prePostFeast = "";
  var prePostFeastTroparion = "";
  if ("forefeast" in dayData) {
    prePostFeast = "forefeast";
    prePostFeastTroparion = dayData["troparia"];
  } else if ("postfeast" in dayData) {
    prePostFeast = "postfeast";
    prePostFeastTroparion = (
      await getData(`${address}\\menaion\\${dayData["postfeast"]}.json`)
    )["troparia"];
  } else if (
    season === "PostPentecost" &&
    "crossDismissal" in dayData &&
    "class" in dayData &&
    dayData["class"] < 12
  ) {
    // July 31, Aug 1
    if (dayData["class"] === 7) {
      prePostFeast = "postfeast";
      prePostFeastTroparion = dayData["troparia"][1];
      dayData["troparia"].pop();
    } else {
      prePostFeast = "forefeast";
      prePostFeastTroparion = dayData["troparia"][1];
    }
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 3 && dayOfWeek === 3) ||
      (dayTriodionData &&
        "class" in dayTriodionData &&
        dayTriodionData["class"] >= 8 &&
        !(seasonWeek === 8 && dayOfWeek === 0)))
  ) {
    // mid-Pentecost, Ascension
    return glory + "<br><br>" + dayTriodionData["troparia"];
  } else if (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 6) {
    // all souls
    return glory + "<br><br>" + dayTriodionData["troparia"][0];
  } else if (season === "Pentecost" && seasonWeek === 5 && dayOfWeek === 3) {
    // leave-taking of Easter
    const sundayTrop = (
      await getData(`${address}\\octoechos\\sunday_troparia_kontakia.json`)
    )["troparia"][5];
    return glory + "<br><br>" + sundayTrop;
  } else if (
    season === "Pentecost" &&
    seasonWeek === 7 &&
    (dayOfWeek === 1 || dayOfWeek === 6)
  ) {
    // Pentecost mon / sat
    return (
      glory +
      "<br><br>" +
      (await getData(`${address}\\triodion\\${season}\\60.json`))["troparia"]
    );
  } else if (season === "Pentecost" && dayOfWeek != 0) {
    prePostFeast = "postfeast";
    dayTriodionData = undefined;
    if (
      (seasonWeek === 3 && dayOfWeek > 3) ||
      (seasonWeek === 4 && dayOfWeek <= 3)
    ) {
      prePostFeastTroparion = (
        await getData(`${address}\\triodion\\${season}\\23.json`)
      )["troparia"];
      if (dayOfWeek === 3) return glory + "<br><br>" + prePostFeastTroparion;
    } else if (
      (seasonWeek === 5 && dayOfWeek > 4) ||
      (seasonWeek === 6 && dayOfWeek < 6)
    ) {
      prePostFeastTroparion = (
        await getData(`${address}\\triodion\\${season}\\44.json`)
      )["troparia"];
      if (seasonWeek === 6 && dayOfWeek === 5)
        return glory + "<br><br>" + prePostFeastTroparion;
    } else if (
      (seasonWeek === 2 && !(hour === "3hour" || hour === "9hour")) ||
      seasonWeek === 1 ||
      seasonWeek === 7
    ) {
      prePostFeastTroparion = (
        await getData(
          `${address}\\triodion\\${season}\\${seasonWeek - 1}0.json`,
        )
      )["troparia"];
      if (Array.isArray(prePostFeastTroparion))
        prePostFeastTroparion = prePostFeastTroparion[0];
    } else if (
      (seasonWeek === 2 && (hour === "3hour" || hour === "9hour")) ||
      seasonWeek > 2
    ) {
      // Dol 484 for week 2
      prePostFeastTroparion = (
        await getData(`${address}\\octoechos\\sunday_troparia_kontakia.json`)
      )["troparia"][glas];
    }
  }
  if (Array.isArray(prePostFeastTroparion)) {
    // we assume that in a list, the kontakion of a pre-feast is the last one
    // for the actual feast this handles the case if a kontakion is given in a 1-element list
    prePostFeastTroparion =
      prePostFeastTroparion[prePostFeastTroparion.length - 1];
  }

  if (
    season === "PostPentecost" &&
    dayTriodionData != undefined &&
    "class" in dayTriodionData &&
    "troparia" in dayTriodionData &&
    dayTriodionData["class"] >= 8
  ) {
    if (dayOfWeek === 0) {
      dayData["troparia"] = dayTriodionData["troparia"];
      dayData["class"] = dayTriodionData["class"];
    } else return glory + "<br><br>" + dayTriodionData["troparia"];
  } else if (
    dayTriodionData != undefined &&
    "troparia" in dayTriodionData &&
    dayOfWeek === 6
  ) {
    var dayTrop = dayTriodionData["troparia"];
    if (
      (Array.isArray(dayTrop) && dayTrop.length === 1) ||
      (season === "Forelent" && seasonWeek === 2 && dayOfWeek === 6)
    )
      dayTrop = dayTrop[0];
    if (dayData["class"] < 8 || seasonWeek === 2) {
      // for the deceased or fathers
      if (Array.isArray(dayTrop) && dayTrop.length === 2)
        return `${dayTrop[0]}<br><br>${glory}<br><br>${dayTrop[1]}`;
      if (prePostFeast != "" && dayData[prePostFeast] === "02//02") {
        return `${prePostFeastTroparion}<br><br>${glory}<br><br>${dayTrop}`;
      }
      return glory + "<br><br>" + dayTrop;
    } else {
      // fatehrs + polyeleios
      return `${dayData["troparia"]}<br><br>${glory}<br><br>${dayTrop}`;
    }
  } else if (season === "HolyWeek" && dayOfWeek >= 4) {
    return glory + "<br><br>" + dayTriodionData["troparia"];
  }
  if (isLenten) {
    dayTrop = hourData["lenten_troparia"];
    return `<div class="rubric">Tone ${dayTrop[0]}</div>
        ${dayTrop[1]} <div class="rubric">${cross} Prostration.</div>
         <span class="redtext">v.</span> ${dayTrop[2]}<br><br>
        ${dayTrop[1]} <div class="rubric">${cross} Prostration.</div>
         <span class="redtext">v.</span> ${dayTrop[3]}<br><br>
        ${dayTrop[1]} <div class="rubric">${cross} Prostration.</div><br>
        ${glory}
        `;
  }
  if (dayData["class"] === 12) return glory + "<br><br>" + dayData["troparia"];
  if (
    prePostFeast === "postfeast" &&
    "troparia" in dayData &&
    dayData["troparia"].length === 0 &&
    dayOfWeek > 0
  ) {
    // leave-taking
    return glory + "<br><br>" + prePostFeastTroparion;
  }

  // Sunday
  if (dayOfWeek === 0) {
    const sundayTrop = await getData(
      `${address}\\octoechos\\sunday_troparia_kontakia.json`,
    );

    if (specialDayData != undefined) {
      if (specialDayData["label"] === "after_nativity") {
        if (hour === "1hour" || hour === "6hour") {
          return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${prePostFeastTroparion}`;
        } else {
          return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${specialDayData["troparia"]}`;
        }
      } else if (dayData["class"] === 10 && specialDayData["class"] === 8) {
        // fathers of 6 councils + Volodymyr
        if (hour === "1hour" || hour === "6hour")
          return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${specialDayData["troparia"]}`;
        else
          return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayData["troparia"]}`;
      } else if (
        hour === "1hour" ||
        hour === "6hour" ||
        specialDayData["label"] === "fathers"
      ) {
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${specialDayData["troparia"]}`;
      }
    }
    if (season === "HolyWeek") {
      // sunday of the branches
      return `${dayTriodionData["troparia"][0]}<br><br>${glory}<br><br>${dayTriodionData["troparia"][1]}`;
    }

    dayTrop = await getCommonTextArray("troparia", dayData);

    if (prePostFeast != "") {
      if (
        (prePostFeast === "postfeast" &&
          dayData[prePostFeast] === "08//15" &&
          "no_kathisma" in dayData) ||
        (prePostFeast === "forefeast" && dayData[prePostFeast] === "09//14")
      ) {
        // aug 16 or Sep 13
        if (hour === "1hour" || hour === "6hour") {
          return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[0]}`;
        }
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${prePostFeastTroparion}`;
      }
      if (
        hour === "1hour" ||
        hour === "6hour" ||
        dayTriodionData != undefined ||
        dayTrop.length === 0
      ) {
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${prePostFeastTroparion}`;
      }
      if (
        hour === "3hour" &&
        !(
          // Dol forefeast on Sun rubric
          (
            prePostFeast === "forefeast" &&
            "special_rubric" in dayData &&
            dayData["special_rubric"] ===
              "two saints on forefeast, remove troparion"
          )
        )
      )
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[0]}`;
      // 9th
      if (
        (dayTrop.length === 1 && prePostFeast === "postfeast") ||
        (dayTrop.length === 2 &&
          prePostFeast === "forefeast" &&
          !(
            // Dol forefeast on Sun rubric
            (
              "special_rubric" in dayData &&
              dayData["special_rubric"] ===
                "two saints on forefeast, remove troparion"
            )
          ))
      ) {
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[0]}`;
      } else if (dayTrop.length === 2) {
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[1]}`;
      } else {
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[0]}`;
      }
    }

    if (
      season === "Pentecost" &&
      seasonWeek >= 3 &&
      seasonWeek < 6 &&
      dayData["class"] >= 8
    ) {
      return `
            ${sundayTrop["troparia"][glas]}<br><br>
            ${glory}<br><br>
            ${dayTrop[0]}
            `;
    }
    if (season === "Pentecost" && seasonWeek === 1)
      return `${glory}<br><br>${dayTriodionData["troparia"]}`;
    else if (season === "Pentecost" && seasonWeek === 2)
      return `${glory}<br><br>${dayTriodionData["troparia"][0]}`;
    else if (season === "Pentecost" && seasonWeek === 4)
      return `
            ${sundayTrop["troparia"][glas]}<br><br>
            ${glory}<br><br>
            ${(await getData(`${address}\\triodion\\${season}\\23.json`))["troparia"]}
            `;
    else if (
      season === "Pentecost" &&
      seasonWeek === 6 &&
      (hour === "1hour" || hour === "6hour")
    )
      return `
            ${sundayTrop["troparia"][glas]}<br><br>
            ${glory}<br><br>
            ${(await getData(`${address}\\triodion\\${season}\\44.json`))["troparia"]}
            `;
    else if (
      season === "Pentecost" &&
      seasonWeek === 6 &&
      (hour === "3hour" || hour === "9hour")
    )
      return `
            ${sundayTrop["troparia"][glas]}<br><br>
            ${glory}<br><br>
            ${dayTriodionData["troparia"]}
            `;
    else if (season === "Pentecost" && seasonWeek === 8)
      return `
            ${sundayTrop["troparia"][glas]}<br><br>
            ${glory}<br><br>
            ${dayTriodionData["troparia"]}
            `;
    else if (season === "Pentecost")
      return `${glory}<br><br>${sundayTrop["troparia"][glas]}`;

    if (
      (hour === "1hour" &&
        dayData["class"] < 8 &&
        dayTriodionData === undefined) ||
      (dayTriodionData != undefined &&
        season === "Forelent" &&
        dayData["class"] < 8) ||
      (hour === "1hour" &&
        dayData["class"] < 8 &&
        season === "Lent" &&
        seasonWeek === 2)
    ) {
      // 1st hour on a Sunday outside Triodion or unclaimed lenten Sunday
      // or any hour in pre-Lent
      return `${glory}<br><br>${sundayTrop["troparia"][glas]}`;
    } else if (season === "Lent" && seasonWeek != 2) {
      // named Sunday in Lent
      if (dayData["class"] >= 8 && (hour === "3hour" || hour === "9hour")) {
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${getTextIfArray(dayData["troparia"])}`;
      }
      return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTriodionData["troparia"]}`;
    }

    dayTrop = await getCommonTextArray("troparia", dayData);

    if ("invert kontakia at compline" in dayData)
      dayTrop = [dayTrop[1], dayTrop[0]]; // sep 1

    if (dayData["class"] >= 8) {
      // Sunday and polyeleos
      if (dayTrop.length === 1 || hour === "3hour" || hour === "9hour") {
        // 2 troparia for st Basil
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[0]}`;
      } else {
        // 2 troparia for st Basil
        return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[1]}`;
      }
    }

    if (hour === "6hour") {
      // There is no rubric outside the church in Dol.
      // In footnotes he quotes Greek practice, but I disagree with him that it matters.
      // In "Око Церковное" the order is different, but in its spirit,
      // the day's saint seems like the best choice.
      return `${sundayTrop["troparia"][glas]}<br><br>${glory}<div class="rubric">In a church: the troparion of the titular feast. Otherwise:</div>${dayTrop[0]}`;
    }
    if (hour === "3hour") {
      return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[0]}`;
    }
    // 9th hour: check if two saints
    if (dayTrop.length === 2) {
      return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[1]}`;
    }
    return `${sundayTrop["troparia"][glas]}<br><br>${glory}<br><br>${dayTrop[0]}`;
  }

  // polyeleos or higher: at any hour return day troparion
  // in pre/post: feast-Glory-saint
  dayTrop = await getCommonTextArray("troparia", dayData);
  if (dayData["class"] >= 8) {
    if (prePostFeast === "") {
      if (dayTrop.length === 1) return `${glory}<br><br>${dayTrop[0]}`;
      else if ("invert kontakia at compline" in dayData)
        return `${dayTrop[0]}<br><br>${glory}<br><br>${dayTrop[1]}`; // sep 1
      else return `${dayTrop[1]}<br><br>${glory}<br><br>${dayTrop[0]}`;
    } else {
      // pre post feast
      return `${prePostFeastTroparion}<br><br>${glory}<br><br>${dayTrop[0]}`;
    }
  }
  if (
    specialDayData != undefined &&
    specialDayData["label"] === "after_nativity"
  ) {
    // dec 26 is Monday, Sunday is transfered here
    return `${prePostFeastTroparion}<br><br>${glory}<br><br>${specialDayData["troparia"]}`;
  }

  if (prePostFeast != "") {
    if (
      prePostFeast === "postfeast" &&
      dayData[prePostFeast] === "08//15" &&
      "no_kathisma" in dayData
    ) {
      return `${dayTrop[0]}<br><br>${glory}<br><br>${prePostFeastTroparion}`;
    }

    if (prePostFeast === "forefeast" && dayData[prePostFeast] === "09//14") {
      if (hour === "1hour" || hour === "6hour")
        return `${dayTrop[0]}<br><br>${glory}<br><br>${dayTrop[2]}`;
      else return `${dayTrop[0]}<br><br>${glory}<br><br>${dayTrop[1]}`;
    }

    if (hour === "1hour" || hour === "6hour") {
      return `${glory}<br><br>${prePostFeastTroparion}`;
    }
    if (hour === "3hour") {
      if (dayTrop.length > 1 || prePostFeast === "postfeast")
        return `${prePostFeastTroparion}<br><br>${glory}<br><br>${dayTrop[0]}`;
      else return `${glory}<br><br>${prePostFeastTroparion}`;
    }
    // 9th
    if (
      (dayTrop.length === 1 && prePostFeast === "postfeast") ||
      (dayTrop.length === 2 && prePostFeast === "forefeast")
    ) {
      return `${prePostFeastTroparion}<br><br>${glory}<br><br>${dayTrop[0]}`;
    } else if (dayTrop.length > 1) {
      return `${prePostFeastTroparion}<br><br>${glory}<br><br>${dayTrop[1]}`;
    } else {
      return `${glory}<br><br>${prePostFeastTroparion}`;
    }
  }

  // Friday is the same as Wednesday
  if (dayOfWeek === 5) {
    dayOfWeek = 3;
  }

  // 1st hour: troparion of the weekday
  // this also functions as a fallback if there is no calendar day troparion
  if (hour == "1hour") {
    const data = await getData(
      `${address}\\horologion\\daily_troparia_kontakia.json`,
    );
    var thisWeekayTropars = data["troparia"][dayOfWeek];
    const numWeekayTropars = thisWeekayTropars.length;
    if (numWeekayTropars === 1) {
      return `${glory}<br><br>${thisWeekayTropars[0]}`;
    } else {
      return `${thisWeekayTropars[0]}<br><br>${glory}<br><br>${thisWeekayTropars[1]}`;
    }
  }

  // weekday
  if (hour === "6hour") {
    // see Sun for comment
    return `${glory}<div class="rubric">In a church: the troparion of the titular feast. Otherwise:</div>${dayTrop[0]}`;
  }
  if (hour === "3hour") {
    return `${glory}<br><br>${dayTrop[0]}`;
  }
  // 9th hour: check if two saints
  if (dayTrop.length === 2) {
    return `${glory}<br><br>${dayTrop[1]}`;
  }
  return `${glory}<br><br>${dayTrop[0]}`;
}

async function selectKondak(
  hour,
  season,
  seasonWeek,
  dayOfWeek,
  hourData,
  glas,
  dayData,
  specialDayData,
  dayTriodionData,
  isLenten,
) {
  var dayKond;

  var prePostFeast = "";
  var prePostFeastKontakion = "";
  if ("forefeast" in dayData) {
    prePostFeast = "forefeast";
    prePostFeastKontakion = dayData["kontakia"];
  } else if ("postfeast" in dayData) {
    prePostFeast = "postfeast";
    prePostFeastKontakion = (
      await getData(`${address}\\menaion\\${dayData["postfeast"]}.json`)
    )["kontakia"];
  } else if (
    season === "PostPentecost" &&
    "crossDismissal" in dayData &&
    "class" in dayData &&
    dayData["class"] < 12
  ) {
    // July 31, Aug 1
    if (dayData["class"] === 7) {
      prePostFeast = "postfeast";
      prePostFeastKontakion = dayData["kontakia"][0];
    } else {
      prePostFeast = "forefeast";
      prePostFeastKontakion = dayData["kontakia"][1];
      dayData["kontakia"].pop();
    }
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 3 && dayOfWeek === 3) ||
      (dayTriodionData &&
        "class" in dayTriodionData &&
        dayTriodionData["class"] >= 8) ||
      (seasonWeek === 6 && dayOfWeek === 6) ||
      isImpotrantTriodionDay(season, seasonWeek, dayOfWeek, dayData["class"]))
  ) {
    // mid-Pentecost, Ascension, All souls, Pentecost Sun and Mon
    return dayTriodionData["kontakia"];
  } else if (season === "Pentecost" && seasonWeek === 5 && dayOfWeek === 3) {
    // leave-taking of Easter
    prePostFeastKontakion = (
      await getData(`${address}\\triodion\\${season}\\${seasonWeek - 1}0.json`)
    )["kontakia"];
    return prePostFeastKontakion;
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 5 && dayOfWeek > 4) || (seasonWeek === 6 && dayOfWeek < 6))
  ) {
    // Ascension postfeast
    prePostFeast = "postfeast";
    prePostFeastKontakion = (
      await getData(`${address}\\triodion\\${season}\\44.json`)
    )["kontakia"];
    if (seasonWeek === 6 && dayOfWeek === 5) return prePostFeastKontakion;
  } else if (
    season === "Pentecost" &&
    dayData["class"] < 8 &&
    ((seasonWeek === 3 && dayOfWeek > 3) ||
      (seasonWeek === 4 && dayOfWeek <= 3))
  ) {
    prePostFeast = "postfeast";
    prePostFeastKontakion = (
      await getData(`${address}\\triodion\\${season}\\23.json`)
    )["kontakia"];
    if (dayOfWeek === 3) return prePostFeastKontakion;
  } else if (season === "Pentecost" && dayOfWeek != 0) {
    prePostFeast = "postfeast";
    prePostFeastKontakion = (
      await getData(`${address}\\triodion\\${season}\\${seasonWeek - 1}0.json`)
    )["kontakia"];
    dayTriodionData = undefined;
    if (seasonWeek === 7 && dayOfWeek === 6) return prePostFeastKontakion;
  } else if (
    season === "PostPentecost" &&
    dayTriodionData != undefined &&
    "class" in dayTriodionData &&
    "troparia" in dayTriodionData &&
    dayTriodionData["class"] >= 8 &&
    dayOfWeek === 0
  ) {
    // all saints of Rus' - treat as a menaion feast on Sunday
    dayData["kontakia"] = dayTriodionData["kontakia"];
    dayData["class"] = dayTriodionData["class"];
    dayTriodionData = undefined;
  }
  if (Array.isArray(prePostFeastKontakion)) {
    // we assume that in a list, the kontakion of a pre-feast is the last one
    // for the actual feast this handles the case if a kontakion is given in a 1-element list
    prePostFeastKontakion =
      prePostFeastKontakion[prePostFeastKontakion.length - 1];
  }

  if (specialDayData != undefined && prePostFeast === "") {
    if (dayData["class"] < 8 || hour === "1hour" || hour === "6hour")
      return specialDayData["kontakia"];
    return getTextIfArray(dayData["kontakia"]);
  } else if (
    specialDayData != undefined &&
    specialDayData["label"] === "after_nativity"
  ) {
    // different order
    if ((hour === "1hour" || hour === "6hour") && dayOfWeek === 0)
      return prePostFeastKontakion;
    else if ((hour === "1hour" || hour === "6hour") && dayOfWeek === 1)
      return getTextIfArray(dayData["kontakia"]);
    return specialDayData["kontakia"];
  } else if (specialDayData != undefined) {
    if (hour === "1hour" || hour === "6hour") return specialDayData["kontakia"];
    return prePostFeastKontakion;
  }

  if (season === "Pentecost" && dayOfWeek === 0 && dayData["class"] >= 8) {
    if (hour === "1hour" || hour === "6hour") {
      return dayTriodionData["kontakia"];
    } else {
      return getTextIfArray(dayData["kontakia"]);
    }
  } else if (
    dayTriodionData != undefined &&
    dayData["class"] >= 8 &&
    dayOfWeek === 0 &&
    "kontakia" in dayTriodionData
  ) {
    // Sun of Triod + feast
    if (dayData["class"] === 11 && season === "Forelent") {
      // Feb 2 on a pre-Lent Sunday
      if (hour === "1hour" || hour === "6hour")
        return getTextIfArray(dayData["kontakia"]);
      else return getTextIfArray(dayTriodionData["kontakia"]);
    }
    if (
      (season === "Forelent" || (season === "Lent" && seasonWeek != 2)) &&
      "special_rubric" in dayData &&
      dayData["special_rubric"] === "1&2 finding"
    ) {
      // p 258, Feb 24 on Sun of forelent
      if (hour === "1hour" || hour === "6hour")
        return getTextIfArray(dayTriodionData["kontakia"]);
      else return getTextIfArray(dayData["kontakia"]);
    }
    if (hour === "1hour" || hour === "9hour") {
      const sundayKond = await getData(
        `${address}\\octoechos\\sunday_troparia_kontakia.json`,
      );
      return sundayKond["kontakia"][glas];
    }
    if (hour === "3hour") return dayTriodionData["kontakia"];
    if (hour === "6hour") return getTextIfArray(dayData["kontakia"]);
  } else if (
    dayTriodionData != undefined &&
    dayOfWeek === 0 &&
    prePostFeast != "" &&
    "kontakia" in dayTriodionData
  ) {
    // Sun of Triod + pre/post-feast
    if (hour === "1hour" || hour === "6hour") return prePostFeastKontakion;
    return dayTriodionData["kontakia"];
  } else if (
    dayTriodionData != undefined &&
    season === "Forelent" &&
    seasonWeek === 3 &&
    (dayData["class"] >= 8 ||
      (prePostFeast != "" && dayData[prePostFeast] === "02//02")) &&
    "kontakia" in dayTriodionData
  ) {
    // sat of fathers + (pre/post)feast
    if ((hour === "1hour" || hour === "6hour") && prePostFeast != "")
      return prePostFeastKontakion;
    if (hour === "1hour" || hour === "6hour")
      return getTextIfArray(dayData["kontakia"]);
    return dayTriodionData["kontakia"];
  } else if (dayTriodionData != undefined && "kontakia" in dayTriodionData) {
    // other Triod
    return dayTriodionData["kontakia"];
  }

  if (isLenten) {
    dayKond = hourData["lenten_kontakion"];
    var i = 0;
    if (hour === "6hour" && (dayOfWeek === 3 || dayOfWeek === 5)) i = 1;
    return `<div class="rubric">Tone ${dayKond[0]}</div>
        ${dayKond[1]}<br><br>
        <i>${glory}</i><br><br>
        ${dayKond[2]}<br><br>
        <i>${andNow}</i><br><br>
        ${dayKond[3 + i]}
        `;
  }

  if (dayData["class"] === 12) {
    if (Array.isArray(dayData["kontakia"])) return dayData["kontakia"][0];
    else return dayData["kontakia"];
  }

  if (
    dayData["class"] === 10 &&
    dayData["kontakia"].length === 2 &&
    prePostFeast === ""
  ) {
    // st Basil
    if (hour === "1hour" || hour === "6hour") return dayData["kontakia"][1];
    else return dayData["kontakia"][0];
  }

  // Sunday
  if (dayOfWeek === 0) {
    const sundayKond = await getData(
      `${address}\\octoechos\\sunday_troparia_kontakia.json`,
    );

    if (
      (prePostFeast === "postfeast" &&
        dayData[prePostFeast] === "08//15" &&
        "no_kathisma" in dayData) ||
      (prePostFeast === "forefeast" && dayData[prePostFeast] === "09//14")
    ) {
      // aug 16 or Sep 13
      if (hour === "1hour" || hour === "9hour")
        return sundayKond["kontakia"][glas];
      if (hour === "3hour") return dayData["kontakia"][0];
      return prePostFeastKontakion;
    }

    if ("invert kontakia at compline" in dayData) {
      // Sep 1
      if (hour === "1hour" || hour === "9hour")
        return sundayKond["kontakia"][glas];
      if (hour === "3hour") return dayData["kontakia"][0];
      if (hour === "6hour") return dayData["kontakia"][1];
    }

    if (
      (prePostFeast === "" && hour === "1hour") ||
      (prePostFeast != "" &&
        dayData["class"] >= 8 &&
        (hour === "1hour" || hour === "9hour")) ||
      // leave-takings
      (prePostFeast === "postfeast" &&
        dayData["class"] < 8 &&
        "troparia" in dayData &&
        dayData["troparia"].length === 0 &&
        (hour === "1hour" || hour === "6hour")) ||
      // pre/post-feast but not leave-taking
      (prePostFeast != "" &&
        dayData["class"] < 8 &&
        !("troparia" in dayData && dayData["troparia"].length === 0) &&
        (hour === "3hour" || hour === "9hour")) ||
      (prePostFeast === "" && hour === "6hour" && dayData["class"] >= 8)
    ) {
      return sundayKond["kontakia"][glas];
    }

    if (
      (prePostFeast != "" && dayData["class"] >= 8 && hour === "3hour") ||
      (prePostFeast != "" &&
        dayData["class"] < 8 &&
        (hour === "1hour" || hour === "6hour")) ||
      // leave-taking
      (prePostFeast === "postfeast" &&
        dayData["class"] < 8 &&
        "troparia" in dayData &&
        dayData["troparia"].length === 0 &&
        (hour === "3hour" || hour === "9hour"))
    ) {
      return prePostFeastKontakion;
    }

    if (prePostFeast === "" && hour === "6hour") {
      // There is no rubric outside the church in Dol.
      // In footnotes he quotes Greek practice, but I disagree with him that it matters.
      // In "Око Церковное" the order is completely different.
      // So I am just balancing it out: as much Sunday as saints.
      // For weekdays, taking the first saint, inspiring a bit from Oko.
      // For polyeleos and higher that is actually the rubric.
      return `<div class="rubric">In a church: the kontakion of the titular feast. Otherwise:</div>${sundayKond["kontakia"][glas]}`;
    }

    dayKond = await getCommonTextArray("kontakia", dayData);

    if (prePostFeast != "" && dayData["class"] >= 8 && hour === "6hour") {
      return dayKond[0];
    }

    // 9th hour: check if two saints
    if (hour === "9hour" && dayKond.length === 2) {
      return `${dayKond[1]}`;
    }
    // 3rd or 9th with 1 saint
    return `${dayKond[0]}`;
  }

  dayKond = await getCommonTextArray("kontakia", dayData);

  if (
    prePostFeast === "postfeast" &&
    dayData[prePostFeast] === "08//15" &&
    "no_kathisma" in dayData
  ) {
    if (hour === "3hour" || hour === "9hour") return prePostFeastKontakion;
    return dayKond[0];
  }
  if (prePostFeast === "forefeast" && dayData[prePostFeast] === "09//14") {
    if (hour === "1hour" || hour === "9hour") return dayKond[0];
    else if (hour === "3hour") return dayKond[1];
    return dayKond[2];
  }
  if (
    prePostFeast === "postfeast" &&
    dayData[prePostFeast] === "12//25" &&
    "no_kathisma" in dayData
  ) {
    // Dec 26 - special kontakion (unless on Sun)
    return getTextIfArray(dayData["kontakia"]);
  }

  if (prePostFeast != "") {
    if (hour === "1hour" || hour === "6hour") {
      return prePostFeastKontakion;
    }
  }

  if (hour === "1hour" && dayData["class"] < 8) {
    const data = await getData(
      `${address}\\horologion\\daily_troparia_kontakia.json`,
    );
    return `${data["kontakia"][dayOfWeek][0]}`;
  }

  if (dayData["class"] >= 8) {
    if (dayKond.length === 1 || hour === "1hour" || hour === "6hour")
      return `${dayKond[0]}`;
    else return `${dayKond[1]}`;
  }

  if (hour === "6hour") {
    return `<div class="rubric">In a church: the kontakion of the titular feast. Otherwise:</div>${dayKond[0]}`;
  }

  // 9th hour: check if two saints
  if (hour === "9hour" && dayKond.length === 2) {
    return `${dayKond[1]}`;
  }
  // 3rd or 9th with 1 saint
  return `${dayKond[0]}`;
}

export async function EasterHour(hour, priest, full, date) {
  const properTexts = await getData(
    `${address}\\triodion\\EasterWeek\\00_hour.json`,
  );
  const specialDismissal = (
    await getData(`${address}\\triodion\\EasterWeek\\00.json`)
  )["specialDismissal"];
  var n = "";
  if (full === "1") n = `<span class="redtext">(3)</span>`;

  const linkToNext = `https:\/\/divinepraises.github.io/main.html?hour=${nextHour[hour]}&priest=${priest}&full=${full}&date=${date}#come_let_us`;
  var next = "";
  if (hour != "9hour" && hour != "nocturn") {
    next = `
            As all the hours except Matins and Vespers are same,
            if you want to say the next hour, recite this Paschal hour <a href="${linkToNext}">again</a>,
            starting from the Easter troparion (Christ is risen) above.<br><br>
        `;
  }

  return `
        <span class="redtext"><h2>The Paschal hour</h2></span>
        <div class="rubric">${properTexts["chant note"]}</div><br>
        ${getBeginning(priest)}<br><br>
		<span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>
	    <span id="come_let_us"><div class="subhead">Easter troparion</div></span><br>
		${properTexts["troparion"]} <span class="redtext">(3)</span><br><br>
	    <div class="subhead">Stichera of resurrection</div><br>
	    <div class="rubric">Tone ${properTexts["having_beheld"][0]}</div>
		${properTexts["having_beheld"][1]} ${n}<br><br>
	    <div class="subhead">Hypakoe</div><br>
	    <div class="rubric">Tone ${properTexts["hypakoe"][0]}</div>
		${properTexts["hypakoe"][1]}<br><br>
	    <div class="subhead">Easter kontakion</div><br>
	    <div class="rubric">${properTexts["kontakion"][0]}</div>
		${properTexts["kontakion"][1]}<br><br>
	    <div class="subhead">Troparia</div><br>
	    <div class="rubric">Tone ${properTexts["troparia"][0]}</div>
		${properTexts["troparia"][1]}<br><br>
		<i>${glory}</i><br><br>
		${properTexts["troparia"][2]}<br><br>
		<i>${andNow}</i><br><br>
		${properTexts["troparia"][3]}<br><br>
	    <div class="subhead">Ending</div><br>
        ${LHM} <span class="redtext">(40)</span><br><br>
        ${gloryAndNow}<br><br>
        ${moreHonorable}<br><br>
        ${inTheName}<br><br>
        ${prayerBlessingMayGodBeGracious(priest, "3hour")}<br><br>
		<span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>
        <div class="rubric">${next}</div>
        <div class="rubric">${properTexts["ending_note"]}</div>
		${properTexts["troparion"]} <span class="redtext">(3)</span><br><br>
        ${await endingBlockMinor(priest, 1, specialDismissal, false)}<br><br>
		`;
}
