import {
  letUsBless,
  wePraise,
  cross,
  usualBeginning,
  comeLetUs,
  lesserDoxology,
  itIsTrulyRight,
  trisagionToPater,
  tripleAlleluia,
  glory,
  andNow,
  LHM,
  prayerOfTheHours,
  gloryAndNow,
  moreHonorable,
  inTheName,
  prayerBlessingMayGodBeGracious,
  amen,
  endingBlockMinor,
  StEphremPrayer,
  hirmosName,
} from "./text_generation.js";
import {
  replaceCapsWords,
  getDayInfo,
  getData,
  readPsalmsFromNumbers,
  isBetweenDates,
  specialSunday,
  cancelPostfeastHypapante,
  isImpotrantTriodionDay,
  dayTransfer,
  isTriodionFeastAfterPentecost,
  resolveHypapanteDepartedClash,
  resolveHypapanteForefeastDepartedClash,
} from "./script.js";
import { vespersEnding } from "./vespers.js";
import { EasterHour } from "./minor_hour.js";

var address = `Text\\English`;

export function renderComplineSkeleton() {
  return `
        <div id="beginning"></div>
        <br>
        <div id="ending"></div>
    `;
}

export async function enhanceCompline(priest, full, date) {
  let [year, mm, dd, season, seasonWeek, glas, dayOfWeek, dateAddress] =
    getDayInfo(date, true);
  if (season === "EasterWeek" && dayOfWeek > 0) {
    if (dayOfWeek === 1) dayOfWeek = 2; // for correct redirect to nocturn
    document.getElementById("beginning").innerHTML = await EasterHour(
      "compline",
      priest,
      full,
      date,
    );
    return;
  }

  const dd_mm = String(dd).padStart(2, "0") + String(mm).padStart(2, "0");

  var dayData;
  var vespersMenaionData;
  try {
    dayData = await getData(`${address}\\menaion\\${dateAddress}.json`);
  } catch (error) {
    dayData = { class: 0 };
    `No data for this day! ${`${address}\\menaion\\${dateAddress}.json`}`;
  }
  if (
    "postfeast" in dayData &&
    dayData["postfeast"] === "02//02" &&
    cancelPostfeastHypapante(dd, season, seasonWeek, dayOfWeek)
  ) {
    delete dayData["postfeast"];
  }
  [season, seasonWeek] = resolveHypapanteDepartedClash(
    dateAddress,
    season,
    seasonWeek,
    dayOfWeek,
  );
  dayData = await resolveHypapanteForefeastDepartedClash(
    dateAddress,
    season,
    seasonWeek,
    dayOfWeek,
    dayData,
  );

  let transfer = dayTransfer(season, seasonWeek, dayOfWeek, dd, mm);
  if (transfer) {
    [dd, mm] = transfer;
    dayData = await getData(`${address}\\menaion\\${mm}\\${dd}.json`);
  }

  const isIncarnationFeast =
    dd_mm === "2512" || dd_mm === "0601" || dd_mm === "2503";
  const isAlleluiaDay =
    isBetweenDates(mm, dd, 11, 15, 12, 19) &&
    dayData["class"] <= 4 &&
    !("forefeast" in dayData) &&
    !("postfeast" in dayData) &&
    (dayOfWeek === 3 || dayOfWeek === 5);

  const isStAndrewCanonMatins =
    // small compline on Thursday of the 5th week of Lent...
    season === "Lent" &&
    seasonWeek === 5 &&
    ((dayOfWeek === 4 && !(mm === 3 && (dd === 25 || dd === 26))) || // ... unless it's transferred to Tuesday, then small compline is on Tuesday
      (dayOfWeek === 2 && mm === 3 && (dd === 24 || dd === 23)));

  var specialDayData;
  if (dayOfWeek === 0 || (mm === 12 && dd === 26 && dayOfWeek === 1)) {
    const specialSundayName = await specialSunday(mm, dd);
    mm = String(mm).padStart(2, "0");
    if (specialSundayName != undefined)
      specialDayData = await getData(
        `${address}\\menaion\\${mm}\\${specialSundayName}.json`,
      );
    if (
      specialDayData &&
      "class" in specialDayData &&
      (specialDayData["class"] >= 11 ||
        (specialDayData["class"] >= 8 && dayData["class"] < 10))
    ) {
      Object.assign(dayData, specialDayData);
      specialDayData = undefined;
    } else if (
      specialDayData &&
      "class" in specialDayData &&
      specialDayData["class"] >= 8 &&
      dayData["class"] === 10
    ) {
      specialDayData["kontakia"] = dayData["kontakia"].concat(
        specialDayData["kontakia"],
      );
      specialDayData["class"] = Math.max(
        dayData["class"],
        specialDayData["class"],
      );
      Object.assign(dayData, specialDayData);
      specialDayData = undefined;
    }
  }
  var dayTriodionData;
  if (
    (season === "PostPentecost" &&
      (await isTriodionFeastAfterPentecost(seasonWeek, dayOfWeek))) ||
    season === "Pentecost" ||
    season === "EasterWeek" ||
    season === "HolyWeek" ||
    season === "Lent" ||
    season === "Forelent"
  ) {
    var weekToLookAt = seasonWeek - 1;
    if (dayOfWeek === 0 && season === "Lent") weekToLookAt = seasonWeek;
    try {
      dayTriodionData = await getData(
        `${address}\\triodion\\${season}\\${weekToLookAt}${dayOfWeek}.json`,
      );
    } catch {}
    if (season === "Pentecost" && seasonWeek === 4 && dayOfWeek === 0) {
      dayTriodionData["kontakia"] = [
        dayTriodionData["kontakia"],
        (await getData(`${address}\\triodion\\${season}\\23.json`))["kontakia"],
      ];
    } else if (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 0) {
      dayTriodionData["kontakia"] = [
        dayTriodionData["kontakia"],
        (await getData(`${address}\\triodion\\${season}\\44.json`))["kontakia"],
      ];
    }
    if (dayTriodionData && !("kontakia" in dayTriodionData))
      dayTriodionData = undefined;
    if (!dayTriodionData && season === "Pentecost") {
      try {
        if (
          (seasonWeek === 3 && dayOfWeek >= 3) ||
          (seasonWeek === 4 && dayOfWeek <= 3)
        ) {
          // mid-Pentecost
          dayTriodionData = await getData(
            `${address}\\triodion\\${season}\\23.json`,
          );
        } else if (
          (seasonWeek === 5 && dayOfWeek > 4) ||
          (seasonWeek === 6 && dayOfWeek < 6)
        ) {
          // Ascension
          dayTriodionData = {};
          dayTriodionData["kontakia"] = (
            await getData(`${address}\\triodion\\${season}\\44.json`)
          )["kontakia"];
        } else if (seasonWeek === 5 && dayOfWeek === 3) {
          // Leave-taking of Easter
          dayTriodionData = {};
          const paschalKontakion = (
            await getData(`${address}\\triodion\\EasterWeek\\00_hour.json`)
          )["kontakion"];
          dayTriodionData["kontakia"] = [
            `${(await getData(`${address}\\triodion\\${season}\\40.json`))["kontakia"]}<br><br>
                        <i><span class="redtext">According to Pentecostarion, one may add:</span></i>`,
            `<i>(${paschalKontakion[0]})</i> ${paschalKontakion[1]}`,
          ];
        } else {
          // generally take kontakion from the previous Sunday
          dayTriodionData = {};
          dayTriodionData["kontakia"] = (
            await getData(
              `${address}\\triodion\\${season}\\${weekToLookAt}0.json`,
            )
          )["kontakia"];
        }
        dayTriodionData["class"] = dayTriodionData["class"] ?? 4;
      } catch {}
    }
  }

  if (isIncarnationFeast) {
    vespersMenaionData = await getData(
      `${address}\\menaion\\${dateAddress}_compline.json`,
    );
    greatComplineBeginning(
      full,
      season,
      seasonWeek,
      priest,
      dayOfWeek,
      dayData,
      isIncarnationFeast,
    );
    const vespersData = await getData(
      `${address}\\horologion\\general_vespers.json`,
    );
    vespersEnding(
      vespersData,
      dayOfWeek,
      mm,
      dd,
      glas,
      dayData,
      vespersMenaionData,
      priest,
      "",
      0,
      false,
    );
  } else if (
    (season === "HolyWeek" && (dayOfWeek == 2 || dayOfWeek == 3)) ||
    (season === "Lent" &&
      dayOfWeek < 6 &&
      dayOfWeek > 1 &&
      !isStAndrewCanonMatins &&
      !("no_kathisma" in dayData)) ||
    (season === "Forelent" &&
      seasonWeek === 3 &&
      (dayOfWeek === 3 || dayOfWeek === 5) &&
      dayData["class"] < 11)
  ) {
    greatComplineBeginning(
      full,
      season,
      seasonWeek,
      priest,
      dayOfWeek,
      dayData,
      isIncarnationFeast,
    );
    complineEnding(
      full,
      season,
      seasonWeek,
      dayOfWeek,
      priest,
      glas,
      dayData,
      true,
      specialDayData,
      dayTriodionData,
      dateAddress,
    );
  } else {
    smallComplineBeginning(
      full,
      season,
      seasonWeek,
      dayOfWeek,
      priest,
      isAlleluiaDay,
      glas,
      dayData,
      dateAddress,
    );
    complineEnding(
      full,
      season,
      seasonWeek,
      dayOfWeek,
      priest,
      glas,
      dayData,
      season === "Lent" &&
        dayOfWeek > 0 &&
        dayOfWeek < 6 &&
        "no_kathisma" in dayData,
      specialDayData,
      dayTriodionData,
      dateAddress,
    );
  }
}

async function complineEnding(
  full,
  season,
  seasonWeek,
  dayOfWeek,
  priest,
  glas,
  dayData,
  isGreatCompline,
  specialDayData,
  dayTriodionData,
  dateAddress,
) {
  const smallComplineData = await getData(
    `${address}\\horologion\\small_compline.json`,
  );
  loadComplineEnding(
    smallComplineData,
    full,
    season,
    seasonWeek,
    dayOfWeek,
    priest,
    glas,
    dayData,
    isGreatCompline,
    specialDayData,
    dayTriodionData,
    dateAddress,
  );
  document.getElementById("ending").innerHTML = `<div id="canonSelector">
      <label><input type="radio" name="canonChoice" value="omit_canon"> Omit the canon</label><br>
      <label><input type="radio" name="canonChoice" value="shorten_canon" id="shorten_canon"> Shorten the canon</label><br>
      <label><input type="radio" name="canonChoice" value="full_canon" id="full_canon"> Full canon</label>
    </div><br>
    <div id="canon"></div>
    <div id="itIsTrulyRight"></div><br>
    ${trisagionToPater(priest)}
	<div class=subhead>Troparia</div><br>
    <div id="troparia"></div><br>
    ${LHM} <span class="redtext">(40)</span><br><br>
	${prayerOfTheHours}<br><br>
	${LHM} <span class="redtext">(3)</span><br><br>
	${gloryAndNow}<br><br>
	${moreHonorable}<br><br>
	${inTheName}<br><br>
	${prayerBlessingMayGodBeGracious(priest)}<br><br>
	${amen}<br><br>
    <div id="st_ephrem"></div>
	<div class=subhead>Compline Prayers</div><br>
    <div id="prayers"></div><br>
    <div id="penitential_troparia"></div>
	<div class=subhead>Dismissal</div><br>
    <div id="endingBlock"></div>
	<div class=subhead>Prayers after dismissal</div><br>
	<div id="after_prayers"></div><br>
	`;
}

async function loadComplineEnding(
  smallComplineData,
  full,
  season,
  seasonWeek,
  dayOfWeek,
  priest,
  glas,
  dayData,
  isGreatCompline,
  specialDayData,
  dayTriodionData,
  dateAddress,
) {
  const ekteniasData = await getData(
    `${address}\\horologion\\night_ektenias.json`,
  );
  const endingData = await getData(`${address}\\horologion\\night_ending.json`);

  if (full === "1") {
    document.getElementById("full_canon").checked = true;
    document.getElementById("penitential_troparia").innerHTML =
      penitentialTroparia(priest, endingData, ekteniasData);
  } else if (full === "0") {
    document.getElementById("shorten_canon").checked = true;
    document.getElementById("penitential_troparia").innerHTML = "";
  }

  var matinslike = await selectCanon(
    season,
    seasonWeek,
    dayOfWeek,
    glas,
    full,
    smallComplineData["canon_refrain"],
    dateAddress,
    dayData,
    dayTriodionData,
  );
  if (matinslike) document.getElementById("itIsTrulyRight").innerHTML = "";
  else if (
    season === "Pentecost" &&
    (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4))
  ) {
    document.getElementById("itIsTrulyRight").innerHTML = (
      await getData(`${address}\\triodion\\EasterWeek\\00_major.json`)
    )["shine"];
  } else document.getElementById("itIsTrulyRight").innerHTML = itIsTrulyRight;

  document.getElementById("prayers").innerHTML =
    smallComplineData["prayers"].join("<br><br>");
  var dayClass = dayData["class"];
  if (
    dayTriodionData &&
    "class" in dayTriodionData &&
    dayTriodionData["class"] > dayClass
  )
    dayClass = dayTriodionData["class"];
  document.getElementById("after_prayers").innerHTML = postComplinePrayers(
    true,
    priest,
    endingData,
    ekteniasData,
    dayOfWeek,
    isGreatCompline,
    dayClass,
  );

  if (
    isGreatCompline &&
    !(
      dayData["class"] >= 8 ||
      (("forefeast" in dayData || "postfeast" in dayData) &&
        season === "Forelent") ||
      (dayTriodionData != undefined &&
        "usual compline troparia" in dayTriodionData) ||
      "no_kathisma" in dayData
    )
  ) {
    const greatComplineData = await getData(
      `${address}\\horologion\\great_compline.json`,
    );
    makeThirdSectionTroparia(greatComplineData["troparia_3"], dayTriodionData);
    document.getElementById("st_ephrem").innerHTML = StEphremPrayer(priest);
  } else {
    var prostrations = "";
    // in forelent if pre/post feast, we make 3 prostrations with no words after kontakion: Dol p242 (case 4, paragraph 1)
    if (
      isGreatCompline &&
      season === "Forelent" &&
      ("forefeast" in dayData || "postfeast" in dayData)
    )
      prostrations = `<br><br> <div class="rubric">${cross} Three prostrations with no words are made here instead of the prayer of st. Ephrem later.</div>`;
    selectTropar(
      season,
      seasonWeek,
      dayOfWeek,
      smallComplineData,
      glas,
      dayData,
      specialDayData,
      dayTriodionData,
    ).then((tropar) => {
      document.getElementById("troparia").innerHTML = tropar + prostrations;
    });
    if (
      ((season === "Lent" || season === "HolyWeek") && dayOfWeek === 1) ||
      (isGreatCompline &&
        !(
          season === "Forelent" &&
          ("forefeast" in dayData || "postfeast" in dayData)
        ))
    ) {
      // if feast in Lent, we make 3 prostrations only, after "most honorable" (Dol p 268). i interpret it as 3 prostrations with this prayer,
      // because in case we said them with no prayer, it was after kontakion
      document.getElementById("st_ephrem").innerHTML = StEphremPrayer(
        priest,
        false,
        dayData["class"] >= 8,
      );
    } else document.getElementById("st_ephrem").innerHTML = "";
  }
  var beforeGlory = "";
  if (priest === "1") {
    beforeGlory =
      (await getData(`${address}\\horologion\\priestly_exclamations.json`))[
        "Christ"
      ] + "<br><br>";
  }
  document.getElementById("endingBlock").innerHTML =
    `${beforeGlory}${await endingBlockMinor(priest, dayOfWeek, "", season === "Pentecost" && (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4)))}<br>`;
}

async function smallComplineBeginning(
  full,
  season,
  seasonWeek,
  dayOfWeek,
  priest,
  isAlleluiaDay,
  glas,
  dayData,
  dateAddress,
) {
  const smallComplineData = await getData(
    `${address}\\horologion\\small_compline.json`,
  );

  loadSmallComplineBeginning(
    smallComplineData,
    full,
    season,
    seasonWeek,
    dayOfWeek,
    isAlleluiaDay,
    priest,
    glas,
    dayData,
    dateAddress,
  );
  document.getElementById("beginning").innerHTML = `<h2>Small Compline</h2>
	<div id="vigil_note"></div>
	<div id="switch"></div><br>
	<div id="usualBeginning"></div>
	${comeLetUs}<br><br>
	<div id="psalms"></div><br>
	<div class=subhead>The Symbol of Faith</div><br>
	<div id="creed"></div>
	`;
}

async function loadSmallComplineBeginning(
  smallComplineData,
  full,
  season,
  seasonWeek,
  dayOfWeek,
  isAlleluiaDay,
  priest,
  glas,
  dayData,
  dateAddress,
) {
  const psalmNums = smallComplineData["psalms"];
  const psalmPaths = psalmNums.map((n) => `${address}\\psalms\\${n}.txt`);

  usualBeginning(priest, season, seasonWeek, dayOfWeek).then((ub) => {
    document.getElementById("usualBeginning").innerHTML = `${ub}<br><br>`;
  });

  if (full === "1") {
    var formattedValues = (await readPsalmsFromNumbers(psalmNums)).join("");
    document.getElementById("psalms").innerHTML =
      `${formattedValues}<br><br><div id="lesserDoxology"></div>`;
    document.getElementById("lesserDoxology").innerHTML = await lesserDoxology(
      "compline",
      season === "Lent" &&
        dayOfWeek > 0 &&
        dayOfWeek < 6 &&
        "no_kathisma" in dayData,
    );
  } else if (full === "0") {
    if (dayOfWeek > 0) {
      var i = (dayOfWeek % 4) - (dayOfWeek < 4);
      const n = psalmNums[i];
      const resp = await fetch(psalmPaths[i]);
      const psalmData = await resp.text();

      document.getElementById("psalms").innerHTML =
        `<div class="subhead">Psalm ${n}</div>${psalmData}`;
    } else if (dayOfWeek === 0) {
      lesserDoxology("compline").then((dox) => {
        document.getElementById("psalms").innerHTML = dox;
      });
    }
  }
  getData(`${address}\\horologion\\creed.json`).then((creed) => {
    document.getElementById("creed").innerHTML = creed["0"];
  });

  if (isAlleluiaDay) {
    document.getElementById("switch").innerHTML = `
          <div class=rubric>The Typicon provides an option for this day to follow a penitential order.
           This means one may pray a much longer Great Compline
           (the other Hours are also to be modified, though this has not yet been implemented).
           If you wish to revert this later, simply reload the page.</div>
          <label><input type="checkbox" name="greatCompline"> Use Great Compline instead.</label><br>
            `;
    document.getElementById("switch").addEventListener("change", () => {
      greatComplineBeginning(
        full,
        season,
        seasonWeek,
        priest,
        dayOfWeek,
        dayData,
        false,
      );
      complineEnding(
        full,
        season,
        seasonWeek,
        dayOfWeek,
        priest,
        glas,
        dayData,
        true,
        {},
        undefined,
        dateAddress,
      );
    });
  }

  if (dayData["class"] >= 10 && dayData["class"] <= 12) {
    document.getElementById("vigil_note").innerHTML =
      `<div class=rubric>${smallComplineData["vigil_note"]}</div>`;
  }
}

async function greatComplineBeginning(
  full,
  season,
  seasonWeek,
  priest,
  dayOfWeek,
  dayData,
  isIncarnationFeast,
) {
  const smallComplineData = await getData(
    `${address}\\horologion\\small_compline.json`,
  );

  loadGreatComplineBeginning(
    priest,
    smallComplineData,
    full,
    season,
    seasonWeek,
    dayOfWeek,
    dayData,
    isIncarnationFeast,
  );
  var festal = "";
  if (isIncarnationFeast) festal = "Festive";
  document.getElementById("beginning").innerHTML =
    `<h2>${festal} Great Compline</h2>
	<div id="usualBeginning"></div>
	${comeLetUs}<br><br>
	<div id="1_week_of_Lent_intro"></div>
	<div id="psalms_1"></div><br>
	<div class=subhead>Canticle of Isaiah</div><br>
	<div id="god_is_with_us"></div><br>
	<div id="troparia_0"></div>
	<div class=subhead>The Symbol of Faith</div><br>
	<div id="creed"></div><br>
	<div id="petitions"></div><br>
	${trisagionToPater(priest)}
	<div class=subhead>Troparia</div><br>
	<div id="troparia_1"></div><br>
	${LHM} <span class="redtext">(40)</span><br><br>
	${gloryAndNow}<br><br>
	${moreHonorable}<br><br>
	${inTheName}<br><br>
	${prayerBlessingMayGodBeGracious(priest)}<br><br>
	${amen}<br><br>
	<div class=subhead>Prayer of Saint Basil</div><br>
	<div id="prayer_1"></div><br><br>
	<div class=subhead>Section 2</div><br>
	${comeLetUs}<br><br>
	<div id="psalms_2"></div>
	<div class=subhead>Prayer of King Manasses</div>
	<div id="prayer_manasses"></div><br>
	${trisagionToPater(priest)}
	<div class=subhead>Troparia</div><br>
	<div id="troparia_2"></div><br>
	${LHM} <span class="redtext">(40)</span><br><br>
	${gloryAndNow}<br><br>
	${moreHonorable}<br><br>
	${inTheName}<br><br>
	${prayerBlessingMayGodBeGracious(priest)}<br><br>
	${amen}<br><br>
	<div class=subhead>Prayer of Saint Basil</div><br>
	<div id="prayer_2"></div><br><br>
	<div class=subhead>Section 3</div><br>
	${comeLetUs}<br><br>
	<div id="psalms_3"></div><br>
	<div id="lesserDoxology"></div>
	`;
}

async function loadGreatComplineBeginning(
  priest,
  smallComplineData,
  full,
  season,
  seasonWeek,
  dayOfWeek,
  dayData,
  isIncarnationFeast,
) {
  const greatComplineData = await getData(
    `${address}\\horologion\\great_compline.json`,
  );

  document.getElementById("usualBeginning").innerHTML =
    `${await usualBeginning(priest, season, seasonWeek, dayOfWeek)}<br><br>`;

  const alleluiaUnit = `<br><br>${tripleAlleluia} ${LHM} <span class="redtext">(3)</span><br>${gloryAndNow}`;
  if (
    season === "Lent" &&
    seasonWeek === 1 &&
    dayOfWeek >= 2 &&
    dayOfWeek <= 5
  ) {
    const psalm_69 = await readPsalmsFromNumbers([69]);
    var weekToLookAt = seasonWeek - 1;
    if (dayOfWeek === 0 && season === "Lent") weekToLookAt = seasonWeek;
    const canonData = await getData(
      `${address}\\triodion\\${season}\\${weekToLookAt}${dayOfWeek}_compline.json`,
    );
    const [stAndrew, _] = constructMenaionCanon(canonData, "1", dayOfWeek);
    document.getElementById("1_week_of_Lent_intro").innerHTML =
      `${psalm_69.join("")}<br><br>
            <div class="subhead">Canon of st. Andrew</div><br>
            ${stAndrew}<br>`;
  } else {
    document.getElementById("1_week_of_Lent_intro").innerHTML = "";
  }
  if (full === "1") {
    const psalms_1 = await readPsalmsFromNumbers(greatComplineData["psalms_1"]);
    psalms_1.splice(6, 0, alleluiaUnit + "<br><br>");
    psalms_1.push(alleluiaUnit);
    document.getElementById("psalms_1").innerHTML = psalms_1.join("");
    document.getElementById("psalms_2").innerHTML = (
      await readPsalmsFromNumbers(greatComplineData["psalms_2"])
    ).join("");
    var psalms_3 = await readPsalmsFromNumbers(greatComplineData["psalms_3"]);
    if (
      season === "Lent" &&
      seasonWeek === 1 &&
      dayOfWeek >= 2 &&
      dayOfWeek <= 5
    )
      psalms_3 = psalms_3.slice(2, 4);
    document.getElementById("psalms_3").innerHTML = psalms_3.join("");
  } else if (full === "0") {
    // the days 6-1 are for festive Great Compline around weekend. There are no rubrics, I'm just selecting the most hopeful ones
    const dayToPsalm_1 = {
      2: [0, 3],
      3: [1, 4],
      4: [2, 5],
      5: [2, 5],
      6: [0, 5],
      0: [0, 5],
      1: [0, 5],
    }[dayOfWeek];
    const dayToPsalm_2_3 = (dayOfWeek + 1) % 2;

    const psalmNums_1 = dayToPsalm_1.map(
      (i) => greatComplineData["psalms_1"][i],
    );
    const psalms_1 = await readPsalmsFromNumbers(psalmNums_1);
    psalms_1.splice(2, 0, alleluiaUnit + "<br><br>");
    psalms_1.push(alleluiaUnit);
    document.getElementById("psalms_1").innerHTML = psalms_1.join("");
    document.getElementById("psalms_2").innerHTML = (
      await readPsalmsFromNumbers([
        greatComplineData["psalms_2"][dayToPsalm_2_3],
      ])
    ).join("");
    var psalms_3;
    // we have read Ps 69, so nothing to choose from here
    if (
      season === "Lent" &&
      seasonWeek === 1 &&
      dayOfWeek >= 2 &&
      dayOfWeek <= 5
    )
      psalms_3 = await readPsalmsFromNumbers([
        greatComplineData["psalms_3"][1],
      ]);
    else
      psalms_3 = await readPsalmsFromNumbers([
        greatComplineData["psalms_3"][dayToPsalm_2_3],
      ]);
    document.getElementById("psalms_3").innerHTML = psalms_3.join("");
  }

  makeNethimon(
    greatComplineData["god_is_with_us"],
    greatComplineData["troparia_0"],
  );
  makePetitions(greatComplineData["petitions"], full, isIncarnationFeast);
  if (dayData["class"] < 8)
    await makeFirstSectionTroparia(
      greatComplineData["troparia_1"],
      full,
      dayOfWeek,
      isIncarnationFeast,
      dayData,
    );
  else
    await makeFirstSectionTroparia(
      dayData["troparia"],
      full,
      dayOfWeek,
      isIncarnationFeast,
      dayData,
    );

  getData(`${address}\\horologion\\creed.json`).then((creed) => {
    document.getElementById("creed").innerHTML = creed["0"];
  });

  document.getElementById("prayer_1").innerHTML = greatComplineData["prayer_1"];

  // section 2
  document.getElementById("prayer_manasses").innerHTML =
    greatComplineData["manasses"];
  const endingData = await getData(`${address}\\horologion\\night_ending.json`);
  makeSecondSectionTroparia(
    endingData["penitential_troparia"],
    isIncarnationFeast,
    dayData,
  );

  getData(`${address}\\horologion\\3hour.json`).then((data) => {
    document.getElementById("prayer_2").innerHTML = data["prayer"];
  });

  // section 3
  lesserDoxology("compline", season === "Lent" && !isIncarnationFeast).then(
    (dox) => {
      document.getElementById("lesserDoxology").innerHTML = dox;
    },
  );
}

async function makeThirdSectionTroparia(troparia, dayTriodionData) {
  const verses = (await readPsalmsFromNumbers([150]))[1].split("•");
  var res;
  if (
    dayTriodionData &&
    "specialDismissal" in dayTriodionData &&
    "kontakia" in dayTriodionData
  ) {
    res = `
            <div class="rubric">
                Before usual lenten tropaia, a kontakion of the day of the Holy Week is inserted.
                If it is chanted, kontakion tone is used.
            </div>
            ${dayTriodionData["kontakia"]}<br><br>
            `;
  } else {
    res = "";
  }
  res += `<div class="rubric">Two choirs take turns in chanting<br>Tone 6</div>
        <span class="redtext">1.</span> ${troparia[0]}<br>
        <span class="redtext">2.</span> ${troparia[0]}<br>
        `;
  for (let [i, verse] of verses.slice(0, verses.length - 1).entries()) {
    res += `<span class="redtext">${(i % 2) + 1}.</span> ${verse}* ${troparia[0]}<br>`;
  }
  res += `<span class="redtext">1.+2.</span> ${verses[0]}* ${troparia[0]}<br><br>
        <i>${glory}</i><br><br>
        ${troparia[1]}<br><br>
        <i>${andNow}</i><br><br>
        ${troparia[2]}<br><br>
        ${troparia[3]}<br><br>
        ${troparia[4]}`;
  document.getElementById("troparia").innerHTML = res;
}

function makeSecondSectionTroparia(troparia, isIncarnationFeast, dayData) {
  if (isIncarnationFeast) {
    document.getElementById("troparia_2").innerHTML = `
            <div class="rubric">Penitential troparia are replaced by this festal kontakion:</div>
            ${dayData["kontakia"]}`;
    return;
  }
  var indices = [1, 2];
  if (troparia.length === 5) {
    indices = [2, 4];
  }
  document.getElementById("troparia_2").innerHTML = `
        ${troparia[0]}<br><br>
        <i>${glory}</i><br><br>
        ${troparia[indices[0]]}<br><br>
        <i>${andNow}</i><br><br>
        ${troparia[indices[1]]}
        `;
}

async function makeFirstSectionTroparia(
  tropariaDict,
  full,
  dayOfWeek,
  isIncarnationFeast,
  dayData,
) {
  if (isIncarnationFeast) {
    document.getElementById("troparia_1").innerHTML = dayData["troparia"];
    return;
  } else if (dayData["class"] >= 8) {
    let tropGlas = parseInt(dayData["troparia"][0].match(/\d+/)[0], 10);
    const theotokion = (
      await getData(
        `${address}\\octoechos\\${tropGlas}\\troparia_theotokia.json`,
      )
    )[0];
    document.getElementById("troparia_1").innerHTML =
      `${dayData["troparia"]}<br><br><i>${gloryAndNow}</i><br><br>${theotokion}`;
    return;
  }
  var troparia;
  if (dayOfWeek === 1 || dayOfWeek === 3) {
    troparia = tropariaDict["1, 3"];
    document.getElementById("troparia_1").innerHTML =
      `<div class="rubric">Tone 2</div>
        ${troparia[0]}<br><br>
        <i>${tropariaDict["verse"]}</i><br><br>
        ${troparia[1]}<br><br>
        <i>${glory}</i><br><br>
        ${troparia[2]}<br><br>
        <i>${andNow}</i><br><br>
        ${troparia[3]}
        `;
    return;
  }
  troparia = tropariaDict["2, 4"];
  var res = `<div class="rubric">Tone 2</div>
        ${troparia[0]}<br><br>
        <i>${tropariaDict["verse"]}</i><br><br>`;
  if (full == "1") {
    res += `
            ${troparia[0]}<br><br>
            <i>${glory}</i><br><br>
            ${troparia[1]}<br><br>
            <i>${andNow}</i><br><br>
            ${troparia[2]}
            `;
  } else {
    res += `
            ${troparia[1]}<br><br>
            <i>${gloryAndNow}</i><br><br>
            ${troparia[2]}
            `;
  }
  document.getElementById("troparia_1").innerHTML = res;
}

function makePetitions(petitions, full, isIncarnationFeast) {
  if (full === "0") {
    document.getElementById("petitions").innerHTML = petitions.join("<br>");
    return;
  }
  var res = ``;
  for (let [i, petition] of petitions
    .slice(0, petitions.length - 2)
    .entries()) {
    res += `${cross} ${petition} <span class="redtext">(2)</span><br>`;
  }
  if (!isIncarnationFeast) {
    res += `<div class="rubric">If there are two choirs, they chant together, and bow every time:</div>`;
  }
  res += `${cross} ${petitions[petitions.length - 1]} <span class="redtext">(3)</span> <br>`;
  if (!isIncarnationFeast) {
    res =
      `<div class="rubric">One choir chants a petition, while the other one bows.</div>` +
      res;
  } else {
    res =
      `<div class="rubric">If there are two choirs, they chant in turns:</div>` +
      res;
  }
  document.getElementById("petitions").innerHTML = res;
}

function makeNethimon(verses, troparia) {
  const refrain = verses[0];
  var res = `<div class="rubric">Two choirs take turns in chanting, or one reader reads:</div>
        <span class="redtext">1.</span> ${verses[1]} ${refrain}<br>`;
  for (let [i, verse] of verses.slice(1, verses.length).entries()) {
    res += `<span class="redtext">${((i + 1) % 2) + 1}.</span> ${verse} ${refrain}<br>`;
  }
  document.getElementById("god_is_with_us").innerHTML =
    res + `<span class="redtext">1.+2.</span> ${verses[1]} ${refrain}`;

  document.getElementById("troparia_0").innerHTML = `
        ${troparia[0]}<br><br>
        ${glory}<br><br>
        ${troparia[1]}<br><br>
        ${andNow}<br><br>
        ${troparia[2]}<br><br>
        ${troparia[3]}<br><br>
        ${troparia[4]}<br><br>`;
}

export function constructMenaionCanon(canonData, full, dayOfWeek) {
  // TODO
  // this should be the default function, but it requires re-formatting octoechos canons
  var refrains = canonData["refrain"];
  if (!Array.isArray(refrains)) refrains = [refrains];

  const intro = canonData["comment"] ?? "";
  const matinslike = canonData["matinslike"] ?? false;
  var allowedOdes = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
  let tropNumOde, hirmRep;
  if (full === "0") {
    tropNumOde = 0;
    hirmRep = 1;
    if ("nocturn" in canonData) {
      // in this case dayOfWeek actually means tone of the week and is responsible for what ode to keep
      if (dayOfWeek === 1) {
        var i = 1;
      } else {
        i = dayOfWeek + 1;
      }
      allowedOdes = new Set([i.toString()]);
    } else if (canonData["odes"].length >= 8 && !matinslike) {
      // only shorten if it's a full octoechos canon
      if (dayOfWeek === 1) {
        var i = 1;
      } else {
        i = dayOfWeek + 1;
      }
      allowedOdes = new Set([i.toString(), "9"]);
    }
  } else {
    tropNumOde = canonData["troparia_number"] ?? 0;
    hirmRep = canonData["repeat_hirmi"] ?? 1;
  }

  var canon = `<div class=rubric>${intro}</div>`;
  for (const ode of canonData["odes"]) {
    var ode_n = ode["ode"];
    if (
      (ode_n === "3a" && allowedOdes.has("3")) ||
      (ode_n === "6a" && allowedOdes.has("6"))
    ) {
      canon += `${LHM} <span class="redtext">(3)</span><br><br>${gloryAndNow}<br><br>`;
      if (ode["troparia"].length === 1) {
        canon += `${ode["troparia"][0]}<br><br>`;
      } else if (ode["troparia"].length === 2) {
        canon += `${ode["troparia"][0]}<br><br>
                    <i>${gloryAndNow}</i><br><br>
                    ${ode["troparia"][1]}<br><br>`;
      } else if (ode["troparia"].length === 3) {
        canon += `${ode["troparia"][0]}<br><br>
                    <i>${glory}</i><br><br>
                    ${ode["troparia"][1]}<br><br>
                    <i>${andNow}</i><br><br>
                    ${ode["troparia"][2]}<br><br>`;
      } else {
        canon += `${ode["troparia"].slice(0, ode["troparia"].length - 2).join("<br><br>")}<br><br>
                    <i>${glory}</i><br><br>
                    ${ode["troparia"][ode["troparia"].length - 2]}<br><br>
                    <i>${andNow}</i><br><br>
                    ${ode["troparia"][ode["troparia"].length - 1]}<br><br>`;
      }

      continue;
    }
    if (ode_n === "9a" && allowedOdes.has("9")) {
      canon += ode["troparia"].join("<br><br>");
      continue;
    }
    if (!allowedOdes.has(ode_n)) continue;

    canon += `<div class=rubric>Ode ${ode_n}</div>`;

    var n_trop_per_ode = ode["troparia"].map((element) => element.length);
    var n_trop = n_trop_per_ode.reduce((a, b) => a + b, 0);

    var repetitionScheme;
    if (tropNumOde === 0) {
      var repetitionScheme = Array(n_trop).fill(1);
    } else {
      var repetition_min = Math.trunc(tropNumOde / n_trop);
      repetitionScheme = Array(n_trop).fill(repetition_min);
      if (tropNumOde != 0) var trop_left = tropNumOde - repetition_min * n_trop;
      else var trop_left = n_trop;
      var i = 0;
      while (trop_left > 0) {
        for (let [canon_idx, n_trop_canon] of n_trop_per_ode.entries()) {
          let idx_to_augment =
            (i % n_trop_canon) +
            n_trop_per_ode.slice(0, canon_idx).reduce((a, b) => a + b, 0);
          repetitionScheme[idx_to_augment] += 1;
          trop_left -= 1;
          if (trop_left === 0) break;
        }
        i += 1;
      }
    }

    i = 0;
    while (i < hirmRep) {
      canon += `${hirmosName} ${ode["hirmos"]}<br><br>`;
      i += 1;
    }

    var i_in_ode = 0;
    var n_trop_added = 0;
    var nTropWithReps = repetitionScheme.reduce((a, b) => a + b, 0);
    var isNotShortOde = nTropWithReps > 2;
    var ode_len;
    for (let [canon_idx, canon_ode] of ode["troparia"].entries()) {
      if (canon_idx < refrains.length) var refrain = refrains[canon_idx];
      else refrain = refrains[0];
      ode_len = canon_ode.length;
      if (i_in_ode > 0 && ode_len > 0)
        canon += `<div class=rubric>Another canon:</div>`;
      for (let [tropar_idx, tropar] of canon_ode.entries()) {
        var n_rep = repetitionScheme[i_in_ode];
        while (n_rep > 0) {
          n_rep -= 1;
          if (
            matinslike &&
            ode_n === "8" &&
            isNotShortOde &&
            n_trop_added === nTropWithReps - 2
          ) {
            // penultimate: letUsBless
            canon += `<i>${letUsBless}</i><br><br>` + tropar + "<br><br>";
          } else if (isNotShortOde && n_trop_added === nTropWithReps - 2) {
            // penultimate: glory
            canon += `<i>${glory}</i><br><br>` + tropar + "<br><br>";
          } else if (isNotShortOde && n_trop_added === nTropWithReps - 1) {
            // ultimate: and now
            canon += `<i>${andNow}</i><br><br>` + tropar + "<br><br>";
          } else if (
            matinslike &&
            ode_n === "8" &&
            !isNotShortOde &&
            n_trop_added === 1
          ) {
            // ultimate in a short canon: and now
            canon +=
              `<i>${letUsBless} ${andNow}</i><br><br>` + tropar + "<br><br>";
          } else if (!isNotShortOde && n_trop_added === 1) {
            // ultimate in a short canon: and now
            canon += `<i>${gloryAndNow}</i><br><br>` + tropar + "<br><br>";
          } else if (
            "special_refrains" in ode &&
            Object.hasOwn(ode["special_refrains"][canon_idx], tropar_idx)
          ) {
            canon += `<i>${ode["special_refrains"][canon_idx][tropar_idx]}</i><br><br>${tropar}<br><br>`;
          } else {
            // in the middle: add refrain
            canon += `<i>${refrain}</i><br><br>${tropar}<br><br>`;
          }
          n_trop_added += 1;
        }
        i_in_ode += 1;
      }
    }
    if (matinslike && ode_n === "8") canon += `<i>${wePraise}</i><br><br>`;
    if (matinslike)
      canon += `${hirmosName} ${ode["katavasia"] ?? ode["hirmos"]}<br><br>`;
  }
  return [canon, matinslike];
}

async function constructCanon(dayOfWeek, glas, full, refrain, dateAddress) {
  // 1. try to find a canon in menaion
  // 2. if absent, try octoechos
  // 3. use the default one otherwise (it's from tuesday evening of the tone 8)

  var intro = "";
  var matinslike = false;
  var defaultCanon = false;
  var octoechosCanon = false;
  try {
    var canonData = await getData(
      `${address}\\menaion\\${dateAddress}_compline.json`,
    );
    var canon;
    [canon, matinslike] = constructMenaionCanon(canonData, full, dayOfWeek);
    document.getElementById("canon").innerHTML = canon;
    return matinslike;
  } catch (error) {
    try {
      canonData = await getData(
        `${address}\\octoechos\\${glas}\\${dayOfWeek}_compline.json`,
      );
      octoechosCanon = true;
    } catch (error) {
      intro = `The proper canon for today is not yet added, using the default canon from the horologion.<br>
             Besides, the Church grants full indulgence for reciting this canon in a group or in a church (under normal conditions).<br><br>`;
      canonData = await getData(`${address}\\octoechos\\8\\3_compline.json`);
      defaultCanon = true;
      octoechosCanon = true;
    }
  }
  var allowedOdes;
  if (full === "1") {
    // the three-odes can have a 2nd ode
    allowedOdes = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
  } else {
    // Lviv council shortenings
    if (dayOfWeek === 1) {
      var i = 1;
    } else {
      i = dayOfWeek + 1;
    }
    allowedOdes = new Set([i.toString(), "9"]);
  }
  var canon = `<div class=rubric>${intro}</div>`;
  // Assumptions about the text file:
  // 1) the first element of each ode is the number.
  // We need the number, as there will be three-odes here, so we want a way to know what ode we're at.
  // 2) the next one is the hirmos.
  // 3) the odes won't have less than 3 elements including hirmos
  // TODO (i'm not sure the last one holds for three-odes).
  // 4) Elements included after the 3rd and 6th odes are labeled as "3a" and "6a".

  // Here we just combine the canon, and add the refrain.
  // The penultimate and the last tropars will need "glory" and "now".
  for (const ode of canonData) {
    var ode_n = ode[0];
    if (
      (ode_n === "3a" && allowedOdes.has("3")) ||
      (ode_n === "6a" && allowedOdes.has("6"))
    ) {
      if (ode_n === "3a" && octoechosCanon && !defaultCanon) continue;
      if (ode_n === "6a" && octoechosCanon && defaultCanon) {
        canon += `${LHM} <span class="redtext">(3)</span><br><br>${gloryAndNow}<br><br>${ode.slice(2).join("")}<br><br>`;
      } else if (
        ode_n === "6a" &&
        octoechosCanon &&
        glas === 8 &&
        dayOfWeek === 3
      ) {
        canon += `${LHM} <span class="redtext">(3)</span><br><br>${gloryAndNow}<br><br>${ode[1]}<br><br>`;
      } else {
        canon += `${LHM} <span class="redtext">(3)</span><br><br>${gloryAndNow}<br><br>${ode.slice(1).join("")}<br><br>`;
      }
      continue;
    }
    if (!allowedOdes.has(ode_n)) continue;
    canon += `<div class=rubric>Ode ${ode_n}</div>`;
    var n_trop = ode.length - 1;
    for (const [index, tropar] of ode.slice(1).entries()) {
      if (index === 0) {
        // hirmos
        canon += `${hirmosName} ${tropar}<br><br>`;
      } else if (index === n_trop - 2) {
        // penultimate: glory
        canon += `<i>${glory}</i><br><br>` + tropar + "<br><br>";
      } else if (index === n_trop - 1) {
        // ultimate: and now
        canon += `<i>${andNow}</i><br><br>` + tropar + "<br><br>";
      } else {
        // in the middle: add refrain
        canon += `<i>${refrain}</i><br><br>` + tropar + "<br><br>";
      }
    }
  }
  document.getElementById("canon").innerHTML = canon;
  return matinslike;
}

async function selectCanon(
  season,
  seasonWeek,
  dayOfWeek,
  glas,
  full,
  refrain,
  dateAddress,
  dayData,
  dayTriodionData,
) {
  if (
    dayData["class"] >= 10 ||
    (dayTriodionData &&
      "class" in dayTriodionData &&
      dayTriodionData["class"] >= 10)
  ) {
    document.getElementById("canon").innerHTML =
      `<div class=rubric>Canon is not said at vigil-ranked feasts<br><br></div>`;
    document.getElementById("canonSelector").innerHTML = "";
    return false;
  }
  if (
    season === "Lent" &&
    seasonWeek === 1 &&
    dayOfWeek >= 2 &&
    dayOfWeek <= 5
  ) {
    document.getElementById("canon").innerHTML =
      `<div class=rubric>Canon was already said today<br><br></div>`;
    document.getElementById("canonSelector").innerHTML = "";
    return true;
  }
  if (
    (dayData != undefined && "omit compline canon" in dayData) ||
    (dayTriodionData != undefined &&
      "omit compline canon" in dayTriodionData) ||
    (season === "Pentecost" && seasonWeek === 7 && dayOfWeek > 1)
  ) {
    document.getElementById("canon").innerHTML =
      `<div class=rubric>No canon today<br><br></div>`;
    document.getElementById("canonSelector").innerHTML = "";
    return false;
  }
  var matinslike = await constructCanon(
    dayOfWeek,
    glas,
    full,
    refrain,
    dateAddress,
  );
  document
    .getElementById("canonSelector")
    .addEventListener("change", async function () {
      var canonInstruction = document.querySelector(
        'input[name="canonChoice"]:checked',
      )?.value;
      if (canonInstruction === "omit_canon") {
        document.getElementById("canon").innerHTML = "";
        matinslike = false;
      } else if (canonInstruction === "full_canon") {
        matinslike = await constructCanon(
          dayOfWeek,
          glas,
          "1",
          refrain,
          dateAddress,
        );
      } else {
        matinslike = await constructCanon(
          dayOfWeek,
          glas,
          "0",
          refrain,
          dateAddress,
        );
      }
      if (matinslike) document.getElementById("itIsTrulyRight").innerHTML = "";
      else if (
        season === "Pentecost" &&
        (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4))
      ) {
        document.getElementById("itIsTrulyRight").innerHTML = (
          await getData(`${address}\\triodion\\EasterWeek\\00_major.json`)
        )["shine"];
      } else
        document.getElementById("itIsTrulyRight").innerHTML = itIsTrulyRight;
    });
  return matinslike;
}

async function selectTropar(
  season,
  seasonWeek,
  dayOfWeek,
  hourData,
  glas,
  dayData,
  specialDayData,
  dayTriodionData,
) {
  /*
        - В п’ять перших днів тижня беруться наступних шість тропарів,
        >тобто спочатку храму, якщо він господній або богородичний,
        після цього тропар дня седмичного;
        >якщо храм не господній і не богородичний, а святого,
        то спочатку тропар дня, а після нього храму;
        та інші чотири тропарі, що подані в часослові, починаючи від „Боже Отців наших” з подальшими трьома;
        ченці перед „Боже Отців наших” відмовляють ще й тропар св. Василієві.
        *В четвер тому, що служба – подвійна і має два тропарі, буде сім тропарів,
        а в монастирях – вісім, з тропарем св.Василіяi.
        *На середу і п’ятницю тому, що тропар – господній, тобто „Чесного хреста”, він в будь-якому разі бере перше місце,
        після нього – тропар храму”.
        - На суботу, тобто в п’ятницю ввечері на суботу, тропарів – три:
        спочатку дня, а далі Слава: кондак померлим, І нині: кондак дня.
        Тому, що в суботу храмова служба має більше значення, ніж в інші дні тижня,
        що випливає з того, що вона має на утрені канон,
        >то задля цього попереджується тропар дня тропарем храму,
        якщо він господній або богородичний,
        >але не в випадку, коли храм святого, тому що його пам’ять вже згадується в тропарі дня,
        який присвячено всім святим”
        - На неділю, тобто з суботи ввечері на неділю наші часослови подають тільки іпакой голосу неділі”
        - В випадку святкової служби (перед- і посвяття господнього чи богородичного),
        а також й у випадку святого полієлейного, відмовляється тільки кондак названої служби
    */

  const dayClass = dayData["class"];
  var prePostFeast = "";
  var prePostFeastKontakion = "";
  var kontakion = "";

  if ("forefeast" in dayData) {
    prePostFeast = "forefeast";
    prePostFeastKontakion = dayData["kontakia"];
  } else if ("postfeast" in dayData) {
    prePostFeast = "postfeast";
    if (
      "TheotokosDismissal" in dayData &&
      dayData["postfeast"] === "12//25" &&
      "troparia" in dayData &&
      "kontakia" in dayData
    ) {
      // a case of Dec 26
      prePostFeastKontakion = dayData["kontakia"][0];
    } else if (
      (dayData["postfeast"] === "01//06" ||
        dayData["postfeast"] === "08//15") &&
      "troparia" in dayData &&
      "no_kathisma" in dayData
    ) {
      // 1) Jan 7.
      // Menaion requires only the day kont, but Dol wants both here. He cites "our and Russian typicons" as a
      // justification, so let's go with it.
      // Also, in "if it falls on Sunday" section, menaion does prescribe this order.
      // 2) Aug 16
      prePostFeastKontakion = (
        await getData(`${address}\\menaion\\${dayData["postfeast"]}.json`)
      )["kontakia"];
      kontakion = dayData["kontakia"][0];
    } else {
      prePostFeastKontakion = (
        await getData(`${address}\\menaion\\${dayData["postfeast"]}.json`)
      )["kontakia"];
    }
  } else if ("crossDismissal" in dayData && !dayTriodionData) {
    // for the days of the Cross kontakion of the Cross happens to be last in our lists
    kontakion = dayData["kontakia"][dayData["kontakia"].length - 1];
  }
  if (Array.isArray(prePostFeastKontakion)) {
    // we assume that in a list, the kontakion of a pre-feast is the last one
    // for the actual feast this handles the case if a kontakion is given in a 1-element list
    prePostFeastKontakion =
      prePostFeastKontakion[prePostFeastKontakion.length - 1];
  }

  if (
    (dayClass >= 8 &&
      !isImpotrantTriodionDay(season, seasonWeek, dayOfWeek, dayClass)) ||
    "use kontakion at compline" in dayData
  ) {
    if ("kontakia" in dayData) kontakion = dayData["kontakia"];
    else kontakion = await getCommonText("kontakia", dayData);
    if (Array.isArray(kontakion)) {
      if (kontakion.length === 1) kontakion = kontakion[0];
      else if ("invert kontakia at compline" in dayData)
        kontakion = `${kontakion[1]}<br><br><i>${gloryAndNow}</i><br><br>${kontakion[0]}`; // sep 1
      else
        kontakion = `${kontakion[0]}<br><br><i>${gloryAndNow}</i><br><br>${kontakion[1]}`;
    }
  }
  if (
    dayTriodionData != undefined &&
    "kontakia" in dayTriodionData &&
    // Sundays of ascetic saints treated like normal Sundays
    !(
      season === "Lent" &&
      (seasonWeek === 4 || seasonWeek === 5) &&
      dayOfWeek === 0
    )
  ) {
    if (kontakion != "") {
      return `<div class="rubric">Kontakia:</div>
                ${kontakion}<br><br><i>${gloryAndNow}</i><br><br>${dayTriodionData["kontakia"]}`;
    } else if (prePostFeastKontakion != "") {
      return `<div class="rubric">Kontakia:</div>
                ${prePostFeastKontakion}<br><br><i>${gloryAndNow}</i><br><br>${dayTriodionData["kontakia"]}`;
    } else if (
      !Array.isArray(dayTriodionData["kontakia"]) ||
      dayTriodionData["kontakia"].length === 1
    ) {
      return `<div class="rubric">Triodion kontakion:</div>
                ${dayTriodionData["kontakia"]}`;
    } else {
      return `<div class="rubric">Triodion kontakia:</div>
                ${dayTriodionData["kontakia"][0]}<br><br><i>${gloryAndNow}</i><br><br>${dayTriodionData["kontakia"][1]}`;
    }
  }

  // a polyeleos (and higher)
  if (kontakion != "" && prePostFeast === "" && specialDayData == undefined) {
    // even on Sun
    return `<div class="rubric">Festal kontakion:</div> ${kontakion}`;
  } else if (
    kontakion != "" &&
    prePostFeast === "postfeast" &&
    dayData[prePostFeast] === "08//15" &&
    "no_kathisma" in dayData
  ) {
    // aug 16
    return `<div class="rubric">Festal kontakia:</div>
            ${kontakion}<br><br><i>${gloryAndNow}</i><br><br>${prePostFeastKontakion}`;
  } else if (
    prePostFeast === "forefeast" &&
    dayData[prePostFeast] === "09//14"
  ) {
    // sep 13
    return `<div class="rubric">Festal kontakia:</div>
            ${dayData["kontakia"][0]}<br><br><i>${gloryAndNow}</i><br><br>${prePostFeastKontakion}`;
  } else if (kontakion != "" && prePostFeast != "" && dayOfWeek != 0) {
    return `<div class="rubric">Festal kontakion:</div> ${prePostFeastKontakion}`;
  } else if (
    kontakion != "" &&
    prePostFeast === "forefeast" &&
    dayOfWeek != 0
  ) {
    return `<div class="rubric">Festal kontakion:</div> ${prePostFeastKontakion}`;
  } else if (kontakion != "" && specialDayData != undefined) {
    return `<div class="rubric">Festal kontakia:</div>
            ${kontakion}<br><br><i>${gloryAndNow}</i><br><br>${specialDayData["kontakia"]}`;
  }

  // sundays before Christmas
  if (specialDayData != undefined && prePostFeast === "") {
    return `<div class="rubric">Festal kontakion:</div> ${specialDayData["kontakia"]}`;
  } else if (specialDayData != undefined && prePostFeast != "") {
    return `<div class="rubric">Festal kontakia:</div> ${specialDayData["kontakia"]}<br><br><i>${gloryAndNow}</i><br><br>${prePostFeastKontakion}`;
  }

  // Sunday
  if (dayOfWeek === 0 && prePostFeast === "") {
    const data = await getData(
      `${address}\\octoechos\\sunday_troparia_kontakia.json`,
    );
    return data["hypakoe"][glas];
  } else if (dayOfWeek === 0 && prePostFeast === "forefeast") {
    // The case with feast + pre-feast is not specified in Donlytsky,
    // but now it happens with Bl. Josaphata and st. Theodosius.
    // I inferred it should be just the post-feast kontakion by analogy with Sundays.
    return `<div class="rubric">Forefeast kontakion:</div> ${prePostFeastKontakion}`;
  } else if (
    dayOfWeek === 0 &&
    prePostFeast === "postfeast" &&
    kontakion === "" &&
    "troparia" in dayData &&
    dayData["troparia"].length === 0 &&
    !("no_kathisma" in dayData)
  ) {
    return `<div class="rubric">Festal kontakion:</div> ${prePostFeastKontakion}`;
  } else if (
    dayOfWeek === 0 &&
    prePostFeast === "postfeast" &&
    kontakion === ""
  ) {
    const data = await getData(
      `${address}\\octoechos\\sunday_troparia_kontakia.json`,
    );
    return `${data["hypakoe"][glas]}<br><br><div class="rubric">Festal kontakion:</div>${gloryAndNow}<br><br>${prePostFeastKontakion}`;
  } else if (
    dayOfWeek === 0 &&
    prePostFeast === "postfeast" &&
    kontakion != ""
  ) {
    // yeah, it is inconsistent, but that's what we have in the menaions and hence typicon
    return `<div class="rubric">Festal kontakia:</div>
            ${kontakion}<br><br>${gloryAndNow}<br><br>${prePostFeastKontakion}`;
  }

  // not Sunday, not polyeleos
  if (prePostFeast != "")
    return `<div class="rubric">Festal kontakion:</div> ${prePostFeastKontakion}`;

  const daily_troparia = await getData(
    `${address}\\horologion\\daily_troparia_kontakia.json`,
  );

  // Friday is special: using Saturday troparion and less of proper compline ones
  if (dayOfWeek === 6) {
    return `<div class=rubric>If compline is said in a church dedicated to Our Lord or Our Lady, the troparion of the titular feast is said here.</div><br>
        ${daily_troparia["troparia"]["6"][0]}<br><br>
        <i>${glory}</i><br><br>
        ${hourData["daily_troparia"][2]}<br><br>
        <i>${andNow}</i><br><br>
        ${hourData["saturday_theotokion"]}`;
  }

  // read the data
  const data = await getData(
    `${address}\\horologion\\daily_troparia_kontakia.json`,
  );
  if (dayOfWeek === 5) {
    // use Wed texts on Fri
    dayOfWeek = 3;
  }
  var thisDayTropars = data["troparia"][dayOfWeek];
  var complineTroparia = hourData["daily_troparia"];

  // combine it all, and add a rubric about church troparion
  if (dayOfWeek === 4) {
    thisDayTropars.splice(1, 0, "<br><br>");
  }
  if (dayOfWeek === 3) {
    // don't forget the church
    const temple = `<div class=rubric>If Compline is said in a church dedicated to Our Lord or to Our Lady, the troparion of the titular feast is said here.</div><br>`;
    const templeS = `<br><br><div class=rubric>If Compline is said in a church dedicated to a saint, the troparion of this saint is said here.</div><br>`;
    thisDayTropars.splice(1, 0, templeS);
    thisDayTropars.splice(0, 0, temple);
  } else {
    const temple = `<div class=rubric>If Compline is said in a church, the troparion of the titular feast is said here.</div><br>`;
    thisDayTropars.splice(0, 0, temple);
    thisDayTropars.push("<br><br>");
  }

  complineTroparia.splice(3, 0, `<i>${andNow}</i>`);
  complineTroparia.splice(2, 0, `<i>${glory}</i>`);
  return `${thisDayTropars.join("")}${complineTroparia.join("<br><br>")}`;
}

export function penitentialTroparia(withPriest, endingData, ekteniasData) {
  var tropList = endingData["penitential_troparia"];
  tropList.splice(2, 0, `<i>${andNow}</i>`);
  tropList.splice(1, 0, `<i>${glory}</i>`);
  const trop =
    `
        <div class=subhead>Penitential troparia</div><br>` +
    tropList.join("<br><br>");

  if (withPriest == 1) {
    return trop + "<br><br>" + ekteniasData["at_compline"].join("<br><br>");
  }
  return trop + "<br><br>";
}

export function postComplinePrayers(
  isCompline,
  withPriest,
  data,
  ekteniasData,
  dayOfWeek,
  isGreatCompline,
  dayClass,
) {
  // if there is a priest, doing the pomynannia (mentions)
  // if no, the penitential prayer from Typica is used (Dolnytsky prescribes it)
  // in some horologions, it is also followed by a private list of petitions
  if (withPriest == "1") {
    const rub = `<div class="rubric">The following is said everywhere:</div>`;
    var ektenia = ekteniasData["after_compline"].join("<br>");
    var departed;
    if (dayOfWeek > 0 && dayClass < 8) {
      ektenia +=
        `<br><div class="rubric">For the departed:</div>` +
        ekteniasData["after_compline_for_the_dead"].join("<br>");
      departed = "";
    } else {
      departed = data["after_prayers"]["without_priest"][5];
    }
    ektenia += `<br>${prayerBlessingMayGodBeGracious(withPriest, "compline")}<br>${amen}`;
    if (isGreatCompline) {
      ektenia += `
	            <br><br>
	            ${data["after_prayers"]["without_priest"][3]}<br>
	            ${replaceCapsWords(data["after_prayers"]["without_priest"][4], { DEPARTED: departed })}`;
    }
    var time;
    if (!isCompline) time = data["after_prayers"]["times"][1];
    else time = data["after_prayers"]["times"][0];
    return (
      replaceCapsWords(data["after_prayers"]["with_priest"].join(""), {
        TIME: time,
      }) +
      rub +
      ektenia
    );
  } else {
    var departed;
    if (dayOfWeek > 0 && dayClass < 8)
      departed = data["after_prayers"]["without_priest"][5];
    else departed = "";
    data["after_prayers"]["without_priest"].splice(5, 1);

    if (isGreatCompline) data["after_prayers"]["without_priest"].splice(2, 1);
    else data["after_prayers"]["without_priest"].splice(3, 1);

    return replaceCapsWords(
      data["after_prayers"]["without_priest"].join("<br>"),
      { DEPARTED: departed },
    );
  }
}
