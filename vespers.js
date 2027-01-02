import {
  StEphremPrayer,
  itIsTrulyRight,
  prayerBlessingMayGodBeGracious,
  inTheName,
  HeWhoIs,
  getBeginning,
  usualBeginning,
  comeLetUs,
  tripleAlleluia,
  lesserDoxology,
  trisagionToPater,
  glory,
  andNow,
  LHM,
  GTL,
  TYL,
  gloryAndNow,
  getCommonText,
  getCommonTextArray,
  moreHonorable,
  amen,
  giveTheBlessing,
  dismissalMajor,
  cross,
  functionNames,
} from "./text_generation.js";
import {
  kathismaToText,
  cancelPostfeastHypapante,
  getDayInfo,
  getData,
  isBetweenDates,
  readPsalmsFromNumbers,
  constructDayName,
  replaceCapsWords,
  specialSunday,
  dayTransfer,
  isTriodionFeastAfterPentecost,
  resolveHypapanteDepartedClash,
  resolveHypapanteForefeastDepartedClash,
} from "./script.js";
var address = `Text\\English`;

// TODO readings
// TODO refactor vespers in the same way as compline so that there are two parts (vespers + presanctified/Basil or compline + ending of vespers)

const gloriaDict = {
  g: `<i>${glory}</i>`,
  gn: `<i>${gloryAndNow}</i>`,
  n: `<i>${andNow}</i>`,
};

export function renderVespersSkeleton() {
  return `
        <div id="common_part"></div>
        <br>
        <div id="ending"></div>
    `;
}

export async function enhanceVespers(priest, full, date) {
  let [year, mm, dd, season, seasonWeek, glas, dayOfWeek, dateAddress] =
    getDayInfo(date, true);

  var dayData = await getData(`${address}\\menaion\\${dateAddress}.json`);
  const vespersData = await getData(
    `${address}\\horologion\\general_vespers.json`,
  );
  var vespersMenaionData = await getData(
    `${address}\\menaion\\${dateAddress}_vespers.json`,
  );
  // Hypapante postfeast of movable length
  if (
    "postfeast" in dayData &&
    dayData["postfeast"] === "02//02" &&
    cancelPostfeastHypapante(dd, season, seasonWeek, dayOfWeek)
  ) {
    delete dayData["postfeast"];
  } else if (
    ("postfeast" in dayData &&
      dayData["postfeast"] === "02//02" &&
      cancelPostfeastHypapante(
        dd + 1,
        season,
        seasonWeek + (dayOfWeek === 6),
        (dayOfWeek + 1) % 7,
      )) ||
    ("postfeast" in dayData && dayData["postfeast"] === "02//02" && dd === 9)
  ) {
    // leave-taking is moved to today
    dayData["class"] = 6;
    dayData["troparia"] = [];
    dayData["type"] = [""];
    dayData["saint"] = [""];
    dayData["name"] = [""];
    dayData["day name"] = [
      `Leave-taking of the ${(await getData(`${address}\\menaion\\02\\02.json`))["day name"]}`,
    ];
    const vespersMenaionDataFeast = await getData(
      `${address}\\menaion\\02\\02_vespers.json`,
    );
    vespersMenaionData["ps140"] = vespersMenaionDataFeast["ps140"];
    vespersMenaionData["aposticha"] = vespersMenaionDataFeast["aposticha"];
    vespersMenaionData["aposticha_verses"] =
      vespersMenaionDataFeast["aposticha_verses"];
  }
  [season, seasonWeek] = resolveHypapanteDepartedClash(
    dateAddress,
    season,
    seasonWeek,
    dayOfWeek,
  );
  // this also modifies vespersMenaionData inplace
  dayData = await resolveHypapanteForefeastDepartedClash(
    dateAddress,
    season,
    seasonWeek,
    dayOfWeek,
    dayData,
    vespersMenaionData,
  );

  const isStBasil =
    dateAddress === "12\\25" ||
    dateAddress === "01\\06" ||
    (season === "EasterWeek" && dayOfWeek === 0 && priest === "1");
  const isLenten =
    (season === "Lent" && dayOfWeek > 0) ||
    (season === "Forelent" &&
      seasonWeek === 3 &&
      (dayOfWeek === 3 || dayOfWeek === 5)) ||
    (season === "HolyWeek" && dayOfWeek > 0 && dayOfWeek < 5);

  let transfer = dayTransfer(season, seasonWeek, dayOfWeek, dd, mm);
  if (transfer) {
    [dd, mm] = transfer;
    dayData = await getData(`${address}\\menaion\\${mm}\\${dd}.json`);
    if ("day name" in dayData) dayData["day name"] += " (transferred)";
    vespersMenaionData = await getData(
      `${address}\\menaion\\${mm}\\${dd}_vespers.json`,
    );
  }

  if (
    dayOfWeek === 0 &&
    "forefeast" in dayData &&
    "special_rubric" in dayData &&
    (dayData["special_rubric"] === "two saints on forefeast" ||
      dayData["special_rubric"] === "two saints on forefeast, remove troparion")
  ) {
    // Dol forefeast on Sun rubric
    vespersMenaionData["ps140"] = vespersMenaionData["aposticha"]
      .slice(0, 4)
      .concat(vespersMenaionData["ps140"].slice(0, 4))
      .concat(
        vespersMenaionData["ps140"].slice(
          8,
          vespersMenaionData["ps140"].length,
        ),
      );
    if (
      dayData["special_rubric"] === "two saints on forefeast, remove troparion"
    )
      dayData["troparia"] = [dayData["troparia"][1]];
  }

  await vespersBeginning(
    vespersData,
    vespersMenaionData,
    full,
    dayOfWeek,
    mm,
    dd,
    glas,
    dayData,
    dateAddress,
    priest,
    season,
    seasonWeek,
    isStBasil,
    isLenten,
  );

  if (isStBasil) {
    // this also includes a priestless case, ending like when the 24th is on weekend day
    await liturgyEnding(
      season,
      seasonWeek,
      dayOfWeek,
      dayData,
      priest,
      vespersData,
    );
  } else if (
    priest === "1" &&
    season === "Lent" &&
    (dayOfWeek === 4 || dayOfWeek === 6)
  ) {
    //presanctifiedEnding(full, dayOfWeek, mm, dd, glas, dayData, dateAddress, priest, season);
    await vespersEnding(
      vespersData,
      dayOfWeek,
      mm,
      dd,
      glas,
      dayData,
      vespersMenaionData,
      priest,
      season,
      seasonWeek,
      isLenten,
    );
  } else {
    await vespersEnding(
      vespersData,
      dayOfWeek,
      mm,
      dd,
      glas,
      dayData,
      vespersMenaionData,
      priest,
      season,
      seasonWeek,
      isLenten,
    );
  }
}

async function loadTextBasil(
  season,
  seasonWeek,
  dayOfWeek,
  dayData,
  priest,
  vespersData,
  priestlyExclamationsData,
) {
  const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5 && season != "EasterWeek";
  if (priest === "1" && isWeekday) {
    return `<div class="rubric">The Liturgy of st. Basil is celebrated as usual.<br>
                The hymn to Our Lady is taken from a usual st. Basil Liturgy
                or from the 9th ode of the Compline canon that was sung the previous night (as per Dolnytsky). <br>
                 The communion hymn is of Sunday.</div><br>`;
  }
  if (priest === "1") {
    return `<div class="rubric">The Liturgy of st. Basil is celebrated with Holy Saturday parts.<br><br>`;
  }
  return await makeEndingBlockMajor(
    priest,
    "",
    season,
    seasonWeek,
    dayOfWeek,
    dayData["class"] >= 8,
    true,
    vespersData,
    dayData,
    priestlyExclamationsData,
    false,
    false,
  );
}

async function liturgyEnding(
  season,
  seasonWeek,
  dayOfWeek,
  dayData,
  priest,
  vespersData,
) {
  var priestlyExclamationsData;
  if (priest === "1")
    priestlyExclamationsData = await getData(
      `${address}\\horologion\\priestly_exclamations.json`,
    );
  document.getElementById("ending").innerHTML = await loadTextBasil(
    season,
    seasonWeek,
    dayOfWeek,
    dayData,
    priest,
    vespersData,
    priestlyExclamationsData,
  );
}

async function vespersBeginning(
  vespersData,
  vespersMenaionData,
  full,
  dayOfWeek,
  mm,
  dd,
  glas,
  dayData,
  dateAddress,
  priest,
  season,
  seasonWeek,
  isStBasil,
  isLenten,
) {
  const text = `
  <h2>Vespers</h2>
  <h4><div id="day_name"></div></h4>
  <div id="beginning"></div>
  <div id="psalm103Selector"></div>
  <div id="psalm103"></div><br>
  <div id="psalm103add"></div>
  <div id="priestly_prayers_selector"></div>
  <div id="priestly_prayers"></div>
  <div id="ektenia_peace"></div><br>
  <div id="kathismaSelector"></div><br>
  <div id="kathisma"></div>
  <div id="ektenia_small"></div>
  <div id="psalms"></div><br>
  <div id="hymn_of_light"></div><br>
  <div id="prokimenon"></div><br>
  <div id="readings_selector"></div>
  <div id="readings"></div>
  <div id="ektenia_augmented_great"></div>
  <div id="lesserDoxology"></div><br>
  <div id="ektenia_supplication"></div>
  `;
  setTimeout(
    () =>
      loadTextBeginning(
        vespersData,
        vespersMenaionData,
        full,
        dayOfWeek,
        mm,
        dd,
        season,
        seasonWeek,
        glas,
        dateAddress,
        dayData,
        priest,
        isStBasil,
        isLenten,
      ),
    0,
  );
  document.getElementById("common_part").innerHTML = text;
}

export async function vespersEnding(
  vespersData,
  dayOfWeek,
  mm,
  dd,
  glas,
  dayData,
  vespersMenaionData,
  priest,
  season,
  seasonWeek,
  isLenten,
) {
  const text = `
  <div id="lytia_stychera"></div>
  <div id="lytia_selector"></div>
  <div id="lytia_prayers"></div>
  <div id="aposticha"></div>
  <div id="simeon"></div>
  <div id="trisagion"></div>
  <div id="troparia"></div><br>
  <div id="ektenia_augmented_or_ps33"></div>
  <div id="ending_block"></div><br>
  <div id="after_hour_elements"></div>
  `;
  setTimeout(
    () =>
      loadTextEnding(
        vespersData,
        dayOfWeek,
        mm,
        dd,
        season,
        seasonWeek,
        glas,
        dayData,
        vespersMenaionData,
        priest,
        isLenten,
      ),
    0,
  );

  document.getElementById("ending").innerHTML = text;
}

async function arrangeSpecialSunday(
  specialSundayName,
  mm,
  dd,
  vespersMenaionData,
  dayData,
  dayName,
  dayOfWeek,
) {
  mm = String(mm).padStart(2, "0");
  const specialVespersData = await getData(
    `${address}\\menaion\\${mm}\\${specialSundayName}_vespers.json`,
  );
  const specialDayData = await getData(
    `${address}\\menaion\\${mm}\\${specialSundayName}.json`,
  );
  if (specialSundayName === "forefathers") {
    if (dayData["class"] >= 8) {
      // 3 sun, 4 forefathers, 3 saints, g forefathers
      const forefathers = specialVespersData["ps140"];
      vespersMenaionData["ps140"] = forefathers
        .slice(0, 5)
        .concat(vespersMenaionData["ps140"].slice(0, 4))
        .concat(forefathers.slice(5, forefathers.length));
      vespersMenaionData["aposticha"] = specialVespersData["aposticha"];
      dayData["troparia"] = await getCommonText("troparia", dayData);
      dayData["troparia"].push(specialDayData["troparia"]);
      dayName = specialDayData["day name"] + " " + dayName;
      if (
        dayData["name"][dayData["name"].length - 1] != specialDayData["name"][0]
      ) {
        dayData["name"] = dayData["name"].concat(specialDayData["name"]);
        dayData["type"] = dayData["type"].concat(specialDayData["type"]);
      }
    } else if (dd === 17) {
      // special case: Daniel and youths
      // 3 sun, 3 forefathers, 2 Daniel, 2 youths, g forefathers
      const forefathers = specialVespersData["ps140"];
      vespersMenaionData["ps140"] = forefathers
        .slice(0, 4)
        .concat(vespersMenaionData["ps140"].slice(0, 3))
        .concat(vespersMenaionData["ps140"].slice(4, 7))
        .concat(forefathers.slice(5, forefathers.length));
      vespersMenaionData["aposticha"] = specialVespersData["aposticha"];
      dayData["troparia"].push(specialDayData["troparia"]);
      dayName = specialDayData["day name"] + " " + dayName;
      dayData["name"] = specialDayData["name"].concat(dayData["name"]);
      dayData["type"] = specialDayData["type"].concat(dayData["type"]);
    } else {
      Object.assign(vespersMenaionData, specialVespersData);
      dayData["troparia"] = [specialDayData["troparia"]];
      dayName = specialDayData["day name"];
      dayData["name"] = specialDayData["name"];
      dayData["type"] = specialDayData["type"];
    }
  } else if (specialSundayName === "fathers") {
    dayName = specialDayData["day name"];
    dayData["name"] = specialDayData["name"];
    dayData["type"] = specialDayData["type"];
    vespersMenaionData["readings"] = specialVespersData["readings"];
    if (dd < 20) {
      vespersMenaionData["ps140"] = specialVespersData["ps140"].slice(4, 11);
      vespersMenaionData["aposticha"] = specialVespersData["aposticha"].slice(
        4,
        7,
      );
      dayData["troparia"] = specialDayData["troparia"];
    } else if (dd < 24) {
      vespersMenaionData["ps140"] = specialVespersData["ps140"].slice(0, 13);
      vespersMenaionData["aposticha"] = specialVespersData["aposticha"];
      dayData["troparia"][0] = specialDayData["troparia"];
    } else if (dd === 24) {
      vespersMenaionData["ps140"] = specialVespersData["ps140"]
        .slice(4, 8)
        .concat(specialVespersData["ps140"].slice(0, 4))
        .concat(specialVespersData["ps140"].slice(8, 13));
      vespersMenaionData["aposticha"] = specialVespersData["aposticha"];
      vespersMenaionData["aposticha_verses"] =
        specialVespersData["aposticha_verses"];
      dayData["troparia"].splice(0, 0, specialDayData["troparia"]);
      dayData["label"] = "24";
    }
  } else if (specialSundayName === "after_nativity") {
    if (dayOfWeek === 1) {
      // transferred to Monday
      const theotokion =
        vespersMenaionData["ps140"][vespersMenaionData["ps140"].length - 1];
      specialVespersData["ps140"].splice(4, 1); // we don't need the last festal one
      vespersMenaionData["ps140"] = specialVespersData["ps140"];
      vespersMenaionData["ps140"].push("n");
      vespersMenaionData["ps140"].push(theotokion);

      vespersMenaionData["aposticha"] = vespersMenaionData["aposticha"]
        .slice(0, 4)
        .concat(specialVespersData["aposticha"]);
      dayData["troparia"] = [specialDayData["troparia"]];
    } else if (dd != 31) {
      dayName = specialDayData["day name"];
      dayData["name"] = specialDayData["name"];
      dayData["type"] = specialDayData["type"];
      Object.assign(vespersMenaionData, specialVespersData);
      dayData["troparia"] = [specialDayData["troparia"]];
    } else {
      dayName = specialDayData["day name"];
      dayData["name"] = specialDayData["name"];
      dayData["type"] = specialDayData["type"];
      vespersMenaionData["ps140"] = specialVespersData["ps140"].concat([
        "n",
        "2",
        vespersMenaionData["ps140"][vespersMenaionData["ps140"].length - 1],
      ]);
      vespersMenaionData["aposticha"] = specialVespersData["aposticha"]
        .slice(0, 3)
        .concat(["4", "n", vespersMenaionData["aposticha"][8]]);
      dayData["troparia"] = [specialDayData["troparia"]];
      dayData["label"] = "31";
    }
  } else if (
    specialDayData["class"] >= 11 ||
    (specialDayData["class"] >= 8 && dayData["class"] < 10)
  ) {
    // not Christmas-related Sundays
    dayName = specialDayData["day name"];
    Object.assign(dayData, specialDayData);
    Object.assign(vespersMenaionData, specialVespersData);
  } else if (specialDayData["class"] >= 8 && dayData["class"] === 10) {
    // St Volodymyr + Six Councils
    // (according to rubric that is in Dol in the calendar, apostle John + 1st council rules apply)
    // 3 sun, 4 fathers, 3 saint, g fathers
    const fathers = specialVespersData["ps140"];
    vespersMenaionData["ps140"] = fathers
      .slice(0, 4)
      .concat(vespersMenaionData["ps140"].slice(0, 4))
      .concat(fathers.slice(4, fathers.length));
    // repeat the 1st stichera
    vespersMenaionData["ps140"].splice(1, 0, vespersMenaionData["ps140"][1]);

    vespersMenaionData["readings"] = specialVespersData["readings"].concat(
      vespersMenaionData["readings"],
    );
    dayData["name"] = dayData["name"].concat(specialDayData["name"]);
    dayData["type"] = dayData["type"].concat(specialDayData["type"]);
    dayData["title"] = dayData["title"].concat(specialDayData["title"]);
    dayName = specialDayData["day name"] + " " + dayName;
    vespersMenaionData["aposticha"] = specialVespersData["aposticha"];
  }
  return [dayName, vespersMenaionData];
}

async function loadTextBeginning(
  vespersData,
  vespersMenaionData,
  full,
  dayOfWeek,
  mm,
  dd,
  season,
  seasonWeek,
  glas,
  dateAddress,
  dayData,
  priest,
  isStBasil,
  isLenten,
) {
  var priestlyExclamationsData,
    vespersTriodionData,
    dayTriodionData,
    vespersOctoechosData;
  if (priest === "1")
    priestlyExclamationsData = await getData(
      `${address}\\horologion\\priestly_exclamations.json`,
    );

  if (
    (season === "PostPentecost" &&
      (await isTriodionFeastAfterPentecost(seasonWeek, dayOfWeek))) ||
    season === "Pentecost" ||
    season === "EasterWeek" ||
    season === "HolyWeek" ||
    season === "Lent" ||
    season === "Forelent"
  ) {
    const isStAndrewCanonMatins =
      (season === "Lent" &&
        seasonWeek === 5 &&
        dayOfWeek === 4 &&
        !(mm === 3 && (dd === 25 || dd === 26))) || // ... unless it's transferred to Tuesday
      (dayOfWeek === 2 && mm === 3 && (dd === 24 || dd === 23));
    var weekToLookAt = seasonWeek - 1;
    if (dayOfWeek === 0 && season === "Lent") weekToLookAt = seasonWeek;
    try {
      dayTriodionData = await getData(
        `${address}\\triodion\\${season}\\${weekToLookAt}${dayOfWeek}.json`,
      );
      if ("day name" in dayTriodionData) {
        if (
          (dayOfWeek === 0 &&
            dayData["class"] <= 6 &&
            !(season === "Lent" && seasonWeek === 2)) ||
          (dayOfWeek === 6 && seasonWeek === 2 && season === "Forelent") ||
          (dayOfWeek === 6 && seasonWeek === 1 && season === "Lent") ||
          (dayOfWeek === 6 && seasonWeek === 5 && season === "Lent") ||
          (dayOfWeek === 6 && seasonWeek === 6 && season === "Lent") ||
          isStAndrewCanonMatins ||
          (season === "EasterWeek" && (dayOfWeek === 0 || dayData["class"] < 8))
        ) {
          dayData["day name"] = dayTriodionData["day name"];
        } else if (
          "day name" in dayData &&
          dayData["day name"] != dayTriodionData["day name"] &&
          dayTriodionData["day name"] != ""
        ) {
          dayData["day name"] =
            dayTriodionData["day name"] + ", " + dayData["day name"];
        } else if (dayTriodionData["day name"] != "") {
          dayData["day name"] =
            dayTriodionData["day name"] +
            ", " +
            constructDayName(dayData, false);
        }
      }
      if (
        "name" in dayTriodionData &&
        season === "Lent" &&
        dayTriodionData["name"] != ""
      ) {
        if (dayData["class"] < 8) {
          dayData["name"] = dayTriodionData["name"];
          dayData["type"] = dayTriodionData["type"];
          dayData["saint"] = dayTriodionData["saint"];
        } else {
          dayData["name"].push(dayTriodionData["name"]);
          dayData["type"].push(dayTriodionData["type"]);
          dayData["saint"].push(dayTriodionData["saint"]);
        }
      }
      if (season === "EasterWeek" && (dayOfWeek === 0 || dayData["class"] < 8))
        Object.assign(dayData, dayTriodionData);
    } catch {}
    try {
      vespersTriodionData = await getData(
        `${address}\\triodion\\${season}\\${weekToLookAt}${dayOfWeek}_vespers.json`,
      );
      if (season === "Forelent" && seasonWeek === 2 && dayOfWeek === 6) {
        // only Triodion
        Object.assign(vespersMenaionData, vespersTriodionData);
        // override Friday order
        vespersMenaionData["ps140"] = vespersMenaionData["ps140"]
          .slice(0, 4)
          .concat(vespersOctoechosData["ps140"])
          .concat(vespersMenaionData["ps140"].slice(4, 7));
      } else if (
        season === "Forelent" &&
        seasonWeek === 3 &&
        dayOfWeek === 6 &&
        dayData["class"] < 8
      ) {
        if ("forefeast" in dayData || "postfeast" in dayData) {
          dayData["class"] = 6;
          vespersMenaionData["ps140"] = vespersMenaionData["ps140"]
            .slice(0, 4)
            .concat(vespersTriodionData["ps140"])
            .concat(vespersMenaionData["ps140"].slice(5, 7));
          vespersMenaionData["ps140"][9] = "g";
          vespersMenaionData["ps140"][11] = "n";
        } else {
          dayData["class"] = 6;
          vespersMenaionData["ps140"] = vespersTriodionData["ps140"];
        }
      } else if (
        season === "HolyWeek" ||
        (season === "EasterWeek" &&
          (dayOfWeek === 0 || dayData["class"] < 8)) ||
        (season === "Pentecost" && seasonWeek === 1 && dayOfWeek === 0) ||
        (season === "Pentecost" && seasonWeek === 3 && dayOfWeek === 3) ||
        (season === "Pentecost" && seasonWeek === 5 && dayOfWeek === 4) ||
        (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 6) ||
        (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 0) ||
        (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 1) ||
        (season === "PostPentecost" && dayTriodionData?.class >= 8)
      ) {
        Object.assign(vespersMenaionData, vespersTriodionData);
        Object.assign(dayData, dayTriodionData);
        delete vespersMenaionData["prokimenon"];
        delete vespersMenaionData["readings"];
        delete vespersMenaionData["second_prokimenon"];
        delete vespersMenaionData["second_reading"];
        delete vespersMenaionData["epistle"];
        delete vespersMenaionData["gospel"];
        delete dayData["title"];
        if ("day name vespers" in dayData)
          dayData["day name"] = dayData["day name vespers"];
      } else if (
        season === "EasterWeek" &&
        dayOfWeek != 0 &&
        dayData["class"] >= 8
      ) {
        vespersTriodionData["readings"] = vespersMenaionData["readings"];
        delete vespersMenaionData["readings"];
      }
    } catch {}
  }

  var dayName = constructDayName(dayData, false);

  var specialSundayName;
  if (dayOfWeek === 0 || (mm === 12 && dd === 26 && dayOfWeek === 1))
    specialSundayName = await specialSunday(mm, dd);
  if (specialSundayName != undefined) {
    // rewrite day data
    [dayName, vespersMenaionData] = await arrangeSpecialSunday(
      specialSundayName,
      mm,
      dd,
      vespersMenaionData,
      dayData,
      dayName,
      dayOfWeek,
    );
  }

  const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
  const isEasterWeek = season === "EasterWeek" && dayOfWeek > 0;
  const isPentecostMonday =
    vespersTriodionData && "kneeling_prayers" in vespersTriodionData;
  var isGreatVespers = dayData["class"] >= 8 || dayOfWeek === 0;
  if (isEasterWeek) {
    vespersOctoechosData = await getData(
      `${address}\\octoechos\\${glas}\\0_vespers.json`,
    );
  } else if ((dayOfWeek === 0 && dayData["class"] != 12) || !isGreatVespers) {
    vespersOctoechosData = await getData(
      `${address}\\octoechos\\${glas}\\${dayOfWeek}_vespers.json`,
    );
  }
  const isEntrance =
    isGreatVespers ||
    (vespersTriodionData != undefined &&
      "special_prokimenon_index" in vespersTriodionData) ||
    "special_prokimenon_index" in vespersMenaionData;
  var priestOrDeacon = "";
  if (priest === "1") {
    // no deacon at vespers if no entrance
    if (isEntrance) priestOrDeacon = priestlyExclamationsData["deacon"];
    else priestOrDeacon = priestlyExclamationsData["priest"];
  }

  var vigilVespersData, haire;
  if (season === "EasterWeek" && dayOfWeek > 0) {
    document.getElementById("beginning").innerHTML =
      `${getBeginning(priest)}<br><br>`;
  } else if (dayData["class"] >= 10) {
    vigilVespersData = await getData(
      `${address}\\horologion\\vigil_vespers.json`,
    );
    haire = vigilVespersData["haire"];
    var text = "";
    if (priest == "1") {
      text += `${vigilVespersData["beginning"]}<br><br>${amen}<br><br>`;
    } else {
      text += `${getBeginning(0)}<br><br>${amen}<br><br>`;
    }
    if (
      season === "Pentecost" &&
      (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4))
    ) {
      const paschalTroparion =
        (await getData(`${address}\\triodion\\EasterWeek\\00_hour.json`))[
          "troparion"
        ] + ` <span class="redtext">(3)</span>`;
      text += `<span id="come_let_us">${paschalTroparion}<br><br></span>`;
    } else if (
      "after_hour_elements" in vespersMenaionData &&
      "crossDismissal" in dayData
    ) {
      // mini-procession with the Cross
      const troparia = `<br>${dayData["troparia"][0]}<br><br><i>${gloryAndNow}</i><br><br>${dayData["kontakia"][0]}<br>`;
      text =
        replaceCapsWords(vespersMenaionData["after_hour_elements"], {
          TROPARIA: troparia,
        }) + text;
      text += `<span id="come_let_us">${comeLetUs}<br><br></span>`;
    } else {
      text += `<span id="come_let_us">${comeLetUs}<br><br></span>`;
    }
    document.getElementById("beginning").innerHTML = text;
  } else {
    let alternative = "";
    if (season === "Pentecost" && seasonWeek === 5 && dayOfWeek === 3) {
      alternative = `. Newer Pentecostarions suggest to replace this beginning by the Paschal Troparion with <a href=\"https://divinepraises.github.io/main.html?hour=vespers&priest=${priest}&full=${full}&date=2026-04-05\"> its verses</a>`;
    }

    document.getElementById("beginning").innerHTML = `
          <div class=rubric>Should vespers be said immediately after the ninth hour, omit this beginning${alternative}:</div>
          <hr>
          ${await usualBeginning(priest, season, seasonWeek, dayOfWeek, true)}
          <hr>
          <span id="come_let_us">${comeLetUs}<br><br></span>`;
  }
  if (
    priest === "1" &&
    season === "Lent" &&
    (dayOfWeek === 4 || dayOfWeek === 6)
  ) {
    dayName += `
            <br><br>
            <div class="rubric">
                This is NOT the Liturgy of Presanctified Gifts, but usual vespers.
                Here is how to arrange stichera for Presanctified.
                <p>There will be 10 of them, so you need to start inserting them into the verses from "Lead my soul forth from prison".
                <p> Use fist the three stichera of Aposticha (first one and its repetition counting as different).
                    Then three first stichera from ps 140. Then 4th stichera at ps140 (at "3. For with the Lord...") twice.
                    Then continiue with the stichera at ps140.
                </div>`;
  }
  document.getElementById("day_name").innerHTML = dayName;

  if (isGreatVespers && !isEasterWeek) {
    document.getElementById("psalm103Selector").innerHTML = `
      <label><input type="radio" name="psalm103Choice" value="verses"> Verses of psalm 103</label><br>
      <label><input type="radio" name="psalm103Choice" value="full" checked> Full psalm 103</label><br><br>`;
    document
      .getElementById("psalm103Selector")
      .addEventListener("change", () =>
        makePs103(isGreatVespers, isEasterWeek, priest),
      );
  } else {
    document.getElementById("psalm103Selector").innerHTML = "";
  }
  makePs103(isGreatVespers, isEasterWeek, priest);

  var ekteniaData;
  var priestPrayers;
  if (priest == "1") {
    ekteniaData = await getData(`${address}\\horologion\\ektenias.json`);
    priestPrayers = await getData(
      `${address}\\horologion\\vespers_priestly.json`,
    );
    if (!isEasterWeek) {
      document.getElementById("priestly_prayers_selector").innerHTML = `
          <label><input type="radio" name="prayersChoice" value="show"> Show the evening prayers.</label><br>
          <label><input type="radio" name="prayersChoice" value="hide" checked> Hide the evening prayers.</label>
          <br><br>`;
      if (isPentecostMonday) {
        priestPrayers["light"].splice(7, 1);
      }
      document
        .getElementById("priestly_prayers_selector")
        .addEventListener("change", () =>
          makePrayers(priestPrayers["light"], full, glas),
        );
      document.getElementById("priestly_prayers").innerHTML = makePrayers(
        priestPrayers["light"],
        full,
        glas,
      );
    } else {
      document.getElementById("priestly_prayers_selector").innerHTML = "";
      document.getElementById("priestly_prayers").innerHTML = "";
    }
    if (
      "special_prokimenon_index" in vespersMenaionData &&
      vespersMenaionData["special_prokimenon_index"] === "deceased"
    ) {
      document.getElementById("ektenia_peace").innerHTML = makeEktenia(
        ekteniaData["deceased"],
        priestOrDeacon,
      );
    } else if (isPentecostMonday) {
      var ektenia_peace = ekteniaData["peace"];
      ektenia_peace = ektenia_peace
        .slice(0, ektenia_peace.length - 4)
        .concat(vespersTriodionData["ektenia_peace"])
        .concat(
          ektenia_peace.slice(ektenia_peace.length - 4, ektenia_peace.length),
        );
      document.getElementById("ektenia_peace").innerHTML = makeEktenia(
        ektenia_peace,
        priestOrDeacon,
      );
    } else {
      document.getElementById("ektenia_peace").innerHTML = makeEktenia(
        ekteniaData["peace"],
        priestOrDeacon,
      );
    }
  } else {
    document.getElementById("priestly_prayers_selector").innerHTML = "";
    document.getElementById("priestly_prayers").innerHTML = "";
    document.getElementById("ektenia_peace").innerHTML =
      `${LHM} <span class="redtext">(12)</span><br>${gloryAndNow}`;
  }

  var omit_kathisma = false;
  if (
    dayOfWeek > 0 &&
    ("no_kathisma" in dayData ||
      (vespersTriodionData && "no_kathisma" in vespersTriodionData))
  )
    omit_kathisma = true;
  if (
    (dayData["class"] === 12 && dayOfWeek >= 2) ||
    omit_kathisma ||
    (dayOfWeek === 1 && dayData["class"] < 8)
  ) {
    document.getElementById("kathismaSelector").innerHTML = "";
  } else if (
    isGreatVespers &&
    (!isLenten || (isLenten && dayOfWeek === 1)) &&
    !(
      season === "EasterWeek" ||
      (season === "Forelent" &&
        seasonWeek === 3 &&
        dayOfWeek > 1 &&
        dayOfWeek < 6 &&
        dayData["class"] === 8)
    )
  ) {
    document.getElementById("kathismaSelector").innerHTML = `
          <label><input type="radio" name="kathismaChoice" value="verses" checked> Only verses</label><br>
          <label><input type="radio" name="kathismaChoice" value="full"> Full psalms</label>
        `;
  } else {
    document.getElementById("kathismaSelector").innerHTML = `
          <label><input type="radio" name="kathismaChoice" value="omit_kathisma" checked> Omit kathisma</label><br>
          <label><input type="radio" name="kathismaChoice" value="full_kathisma"> Full kathisma</label>
        `;
  }

  makeKathisma(
    dayOfWeek,
    dayData["class"],
    mm,
    dd,
    season,
    seasonWeek,
    priest,
    priestOrDeacon,
    ekteniaData,
    omit_kathisma,
  );
  document
    .getElementById("kathismaSelector")
    .addEventListener("change", () =>
      makeKathisma(
        dayOfWeek,
        dayData["class"],
        mm,
        dd,
        season,
        seasonWeek,
        priest,
        priestOrDeacon,
        ekteniaData,
        omit_kathisma,
      ),
    );

  await makePsalm140(
    dayOfWeek,
    season,
    seasonWeek,
    glas,
    isGreatVespers,
    vespersData,
    vespersMenaionData,
    vespersOctoechosData,
    vespersTriodionData,
    dayData,
    specialSundayName,
  );

  if (priest === "1") {
    var wisdom = `${priestOrDeacon} ${priestlyExclamationsData["wisdom"]}`;
  } else {
    wisdom = "";
  }
  makeHymnOfLight(priest, isEntrance, priestPrayers, wisdom, vespersData);

  var prokimenon = await makeProkimenon(
    dayOfWeek,
    vespersData,
    priest,
    priestOrDeacon,
    dayData,
    vespersMenaionData,
    priestlyExclamationsData,
    vespersTriodionData,
    isEasterWeek,
  );
  if (priest === "1" && isPentecostMonday) {
    var ektenia_small = ekteniaData["small"];
    ektenia_small[3] = vespersTriodionData["kneeling_prayers"][4];
    prokimenon += `
            <br>${vespersTriodionData["kneeling_prayers"][0]}<br><br>
            <span class="redtext">${functionNames["choir_present"]}</span> ${LHM} <span class="redtext">(3)</span><br><br>
            ${vespersTriodionData["kneeling_prayers"][1]}<br><br>
            ${makeEktenia(ektenia_small, priestOrDeacon)}
            `;
  }
  document.getElementById("prokimenon").innerHTML = prokimenon;

  if (
    "readings" in vespersMenaionData ||
    (vespersTriodionData != undefined &&
      ("readings" in vespersTriodionData || "gospel" in vespersTriodionData))
  ) {
    if (
      dayData["class"] === 11 &&
      season === "Forelent" &&
      dayOfWeek > 0 &&
      vespersTriodionData != undefined
    ) {
      // the triodion readings not said at Great vespersm but for Fri they are moved to the small vespers (dol 247)
      delete vespersTriodionData["readings"];
      delete vespersTriodionData["second_prokimenon"];
    }

    document.getElementById("readings_selector").innerHTML = `
          <label><input type="radio" name="readingsChoice" value="show"> Show the insert with full readings.</label><br>
          <label><input type="radio" name="readingsChoice" value="hide" checked> Hide the insert with full readings.</label>
          <br><br>`;
    document
      .getElementById("readings_selector")
      .addEventListener(
        "change",
        () =>
          (document.getElementById("readings").innerHTML =
            makeReadings(
              vespersTriodionData,
              priest,
              dayOfWeek,
              ekteniaData,
              priestOrDeacon,
            ) +
            makeReadings(
              vespersMenaionData,
              priest,
              dayOfWeek,
              ekteniaData,
              priestOrDeacon,
            )),
      );

    document.getElementById("readings").innerHTML =
      makeReadings(
        vespersTriodionData,
        priest,
        dayOfWeek,
        ekteniaData,
        priestOrDeacon,
      ) +
      makeReadings(
        vespersMenaionData,
        priest,
        dayOfWeek,
        ekteniaData,
        priestOrDeacon,
      );
  }

  if (isStBasil && priest === "1" && (isWeekday || season === "EasterWeek")) {
    document.getElementById("lesserDoxology").innerHTML = "";
  } else {
    var doxology = await lesserDoxology(
      "vespers",
      season === "Lent" &&
        dayOfWeek != 0 &&
        dayOfWeek < 6 &&
        dayData["class"] < 8,
    );
    if (priest === "1" && isPentecostMonday) {
      var ektenia_small = ekteniaData["small"];
      ektenia_small[3] = vespersTriodionData["kneeling_prayers"][6];
      doxology += `
                <br><br>${vespersTriodionData["kneeling_prayers"][0]}<br><br>
                <span class="redtext">${functionNames["choir_present"]}</span> ${LHM} <span class="redtext">(3)</span><br><br>
                ${vespersTriodionData["kneeling_prayers"][3]}<br><br>
                ${makeEktenia(ektenia_small, priestOrDeacon)}
                `;
    }
    document.getElementById("lesserDoxology").innerHTML = doxology;
  }

  if (isGreatVespers || isPentecostMonday) {
    if (
      (isStBasil && priest === "1" && (isWeekday || season === "EasterWeek")) ||
      isLenten ||
      (season === "Forelent" &&
        seasonWeek === 3 &&
        dayOfWeek > 0 &&
        dayData["class"] <= 8)
    ) {
      document.getElementById("ektenia_augmented_great").innerHTML = "";
    } else if (priest === "1") {
      var augmented = `
                ${makeEktenia(ekteniaData["pre_augmented"], priestOrDeacon, "short") + makeEktenia(ekteniaData["augmented"], priestOrDeacon, "augmented")}
                <br><br>`;
      if (isPentecostMonday) {
        var ektenia_small = ekteniaData["small"];
        ektenia_small[3] = vespersTriodionData["kneeling_prayers"][5];
        augmented += `
                    ${vespersTriodionData["kneeling_prayers"][0]}<br><br>
                    <span class="redtext">${functionNames["choir_present"]}</span> ${LHM} <span class="redtext">(3)</span><br><br>
                    ${vespersTriodionData["kneeling_prayers"][2]}<br><br>
                    ${makeEktenia(ektenia_small, priestOrDeacon)}<br><br>
                `;
      }
      document.getElementById("ektenia_augmented_great").innerHTML = augmented;
    } else {
      document.getElementById("ektenia_augmented_great").innerHTML =
        `${LHM} <span class="redtext">(40)</span><br>${gloryAndNow}<br><br>`;
    }
  }

  if (isStBasil && priest === "1" && (isWeekday || season === "EasterWeek")) {
    document.getElementById("ektenia_augmented_great").innerHTML = "";
  } else if (priest === "1") {
    var ektSupp = makeEktenia(
      ekteniaData["supplication"],
      priestOrDeacon,
      "supplication",
    );
    document.getElementById("ektenia_supplication").innerHTML =
      ektSupp +
      `
         <br><br>${priestlyExclamationsData["peace"]}<br>
         ${priestlyExclamationsData["andWith"]}<br><br>
         ${priestOrDeacon} ${priestlyExclamationsData["bow"]}<br>
         ${TYL}<br><br>
         ${priestPrayers["supplication"]}<br>
         ${amen}<br>`;
  } else {
    document.getElementById("ektenia_supplication").innerHTML =
      `${LHM} <span class="redtext">(12)</span><br>${gloryAndNow}<br>`;
  }
}

async function loadTextEnding(
  vespersData,
  dayOfWeek,
  mm,
  dd,
  season,
  seasonWeek,
  glas,
  dayData,
  vespersMenaionData,
  priest,
  isLenten,
) {
  var priestlyExclamationsData;
  if (priest === "1")
    priestlyExclamationsData = await getData(
      `${address}\\horologion\\priestly_exclamations.json`,
    );

  var vespersOctoechosData = await getData(
    `${address}\\octoechos\\${glas}\\${dayOfWeek}_vespers.json`,
  );
  var vespersTriodionData, dayTriodionData;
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
      if (season === "EasterWeek" && (dayOfWeek === 0 || dayData["class"] < 8))
        Object.assign(dayData, dayTriodionData);
    } catch {}
    try {
      vespersTriodionData = await getData(
        `${address}\\triodion\\${season}\\${weekToLookAt}${dayOfWeek}_vespers.json`,
      );
      if (season === "Forelent" && seasonWeek === 2 && dayOfWeek === 6) {
        for (let key in dayData) {
          if (!(key in dayTriodionData)) delete dayData[key];
        }
        for (let key in vespersMenaionData) {
          if (!(key in vespersTriodionData)) delete vespersMenaionData[key];
        }
        Object.assign(vespersMenaionData, vespersTriodionData);
        Object.assign(dayData, dayTriodionData);
      } else if (season === "Forelent" && seasonWeek === 3 && dayOfWeek === 6) {
        if (dayData["class"] >= 8) {
          dayData["troparia"] = dayData["troparia"].concat(
            dayTriodionData["troparia"],
          );
        } else {
          dayData["troparia"] = dayTriodionData["troparia"];
        }
      } else if (
        season === "Forelent" &&
        dayOfWeek === 0 &&
        dayData["class"] <= 6 &&
        !("forefeast" in dayData)
      ) {
        dayData["troparia"] = [];
      } else if (
        season === "Forelent" &&
        dayOfWeek === 0 &&
        "forefeast" in dayData
      ) {
        dayData["troparia"] =
          dayData["troparia"][dayData["troparia"].length - 1];
      } else if (
        season === "Lent" &&
        (seasonWeek === 1 || seasonWeek === 5 || seasonWeek === 6) &&
        dayOfWeek === 6
      ) {
        Object.assign(dayData, dayTriodionData);
      } else if (season === "Lent" && seasonWeek != 2 && dayOfWeek === 0) {
        if (dayData["class"] < 8)
          dayData["troparia"] = dayTriodionData["troparia"];
        else
          dayData["troparia"] = dayData["troparia"].concat(
            dayTriodionData["troparia"],
          );
        if (seasonWeek === 3) {
          if (dayData["class"] < 8) dayData["name"] = [];
          dayData["crossDismissal"] = dayTriodionData["crossDismissal"];
        }
      } else if (
        season === "HolyWeek" ||
        (season === "EasterWeek" &&
          (dayOfWeek === 0 || dayData["class"] < 8)) ||
        (season === "Pentecost" && dayOfWeek === 0 && dayData["class"] < 8) ||
        (season === "Pentecost" && seasonWeek === 3 && dayOfWeek === 3) ||
        (season === "Pentecost" && seasonWeek === 5 && dayOfWeek === 4) ||
        (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 6) ||
        (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 0) ||
        (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 1) ||
        (season === "PostPentecost" && dayTriodionData?.class >= 8)
      ) {
        Object.assign(vespersMenaionData, vespersTriodionData);
        Object.assign(dayData, dayTriodionData);
        delete vespersMenaionData["prokimenon"];
        delete vespersMenaionData["readings"];
        delete vespersMenaionData["second_prokimenon"];
        delete vespersMenaionData["second_reading"];
        delete vespersMenaionData["epistle"];
        delete vespersMenaionData["gospel"];
        delete dayData["title"];
        if ("day name vespers" in dayData)
          dayData["day name"] = dayData["day name vespers"];
      }
    } catch {}
  }
  var dayName = constructDayName(dayData, false);

  var specialSundayName;
  if (dayOfWeek === 0 || (mm === 12 && dd === 26 && dayOfWeek === 1))
    specialSundayName = await specialSunday(mm, dd);
  if (specialSundayName != undefined) {
    // rewrite day data
    [dayName, vespersMenaionData] = await arrangeSpecialSunday(
      specialSundayName,
      mm,
      dd,
      structuredClone(vespersMenaionData),
      dayData,
      dayName,
      dayOfWeek,
    );
  }

  var isGreatVespers = dayData["class"] >= 8 || dayOfWeek === 0;
  const isLytia = "lytia" in vespersMenaionData && dayData["class"] >= 10;
  const isEasterWeek = season === "EasterWeek" && dayOfWeek > 0;

  var vigilVespersData, haire;
  if (dayData["class"] >= 10) {
    vigilVespersData = await getData(
      `${address}\\horologion\\vigil_vespers.json`,
    );
    haire = vigilVespersData["haire"];
  }

  const isEntrance =
    isGreatVespers ||
    (vespersTriodionData != undefined &&
      "special_prokimenon_index" in vespersTriodionData) ||
    "special_prokimenon_index" in vespersMenaionData;

  var ekteniaData, priestPrayers;
  var priestOrDeacon = "";
  if (priest == "1") {
    ekteniaData = await getData(`${address}\\horologion\\ektenias.json`);
    priestPrayers = await getData(
      `${address}\\horologion\\vespers_priestly.json`,
    );
    // no deacon at vespers if no entrance
    if (isEntrance) priestOrDeacon = priestlyExclamationsData["deacon"];
    else priestOrDeacon = priestlyExclamationsData["priest"];

    var wisdom = `${priestOrDeacon} ${priestlyExclamationsData["wisdom"]}`;
  } else {
    wisdom = "";
  }

  if (isLytia) {
    if (
      mm === 3 &&
      dd === 25 &&
      dayOfWeek != 0 &&
      dayOfWeek != 6 &&
      (season === "Lent" || season === "HolyWeek")
    ) {
      // Glory is not said unless it's Sat or Sun
      vespersMenaionData["lytia"].splice(4, 3);
      vespersMenaionData["lytia"][5] = "gn";
    }
    var lytiaData = vespersMenaionData["lytia"];
    if (
      season === "Pentecost" &&
      !(seasonWeek === 1 && dayOfWeek === 0) &&
      dayData["class"] >= 10 &&
      dayData["class"] < 12
    ) {
      // st George: add a stichera to Lytia
      var prevSundayData = await getData(
        `${address}\\triodion\\Pentecost\\${seasonWeek - 1}0_vespers.json`,
      );
      if (seasonWeek === 1) {
        // tone in an unusual place
        lytiaData = lytiaData.concat([
          prevSundayData["lytia"][2],
          "n",
          prevSundayData["lytia"][5],
        ]);
      } else {
        lytiaData = lytiaData.concat([
          prevSundayData["lytia"][0],
          "n",
          prevSundayData["lytia"][2],
        ]);
      }
    }
    makeLytia(
      lytiaData,
      priest,
      vespersData,
      vigilVespersData,
      dayData,
      priestlyExclamationsData,
    );
    makePs33(priest, vigilVespersData);
  } else {
    document.getElementById("lytia_stychera").innerHTML = "";
    document.getElementById("lytia_selector").innerHTML = "";
    document.getElementById("lytia_prayers").innerHTML = "";
  }

  document.getElementById("aposticha").innerHTML = await makeAposticha(
    glas,
    season,
    seasonWeek,
    dayOfWeek,
    isGreatVespers,
    dayData,
    vespersData,
    vespersMenaionData,
    vespersOctoechosData,
    vespersTriodionData,
  );

  if (isEasterWeek) {
    document.getElementById("simeon").innerHTML = "";
    document.getElementById("trisagion").innerHTML = "";
    if (dayData["class"] < 8)
      document.getElementById("troparia").innerHTML = "";
    else
      document.getElementById("troparia").innerHTML = `
            <br><div class="subhead">Troparia</div><br>
            ${await makeTroparia(glas, "0", 0, dayOfWeek, true, dayData, haire, "", false)}
            `;
  } else {
    document.getElementById("simeon").innerHTML =
      `<div class="subhead">Song of Simeon</div><br>${vespersData["simeon"]}<br><br>`;
    document.getElementById("trisagion").innerHTML =
      `${trisagionToPater(priest)}<div class="subhead">Troparia</div><br>`;
    document.getElementById("troparia").innerHTML = await makeTroparia(
      glas,
      season,
      seasonWeek,
      dayOfWeek,
      isGreatVespers,
      dayData,
      haire,
      specialSundayName,
      isLenten && dayData["class"] < 8,
    );
  }

  const isSemiLenten =
    season === "Forelent" && seasonWeek === 3 && dayOfWeek > 3;
  const isPentecostMonday =
    vespersTriodionData && "kneeling_prayers" in vespersTriodionData;
  if ((isLenten || isSemiLenten) && !isLytia) {
    document.getElementById("ektenia_augmented_or_ps33").innerHTML =
      await makeLentenEnding(
        priest,
        priestOrDeacon,
        season,
        seasonWeek,
        dayOfWeek,
        dayData,
        ekteniaData,
      );
  } else if (isEasterWeek) {
    document.getElementById("ektenia_augmented_or_ps33").innerHTML = "";
  } else if (
    (!isGreatVespers && !isLenten && !isPentecostMonday) ||
    (season === "Forelent" &&
      seasonWeek === 3 &&
      dayOfWeek > 0 &&
      dayOfWeek < 3 &&
      dayData["class"] === 8)
  ) {
    if (priest == "1") {
      document.getElementById("ektenia_augmented_or_ps33").innerHTML =
        makeEktenia(ekteniaData["augmented"], priestOrDeacon, "augmented") +
        "<br><br>";
    } else {
      document.getElementById("ektenia_augmented_or_ps33").innerHTML =
        `${LHM} <span class="redtext">(40)</span><br>${gloryAndNow}<br><br>`;
    }
  }

  document.getElementById("ending_block").innerHTML =
    await makeEndingBlockMajor(
      priest,
      priestOrDeacon,
      season,
      seasonWeek,
      dayOfWeek,
      dayData["class"] >= 8 || isPentecostMonday,
      isEntrance,
      vespersData,
      dayData,
      priestlyExclamationsData,
      isLenten || isSemiLenten,
      isEasterWeek,
    );

  // after ending
  if (
    season === "Lent" &&
    seasonWeek === 4 &&
    dayOfWeek > 0 &&
    dayOfWeek <= 5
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
            <div class="rubric">
                The Cross is venerated as on the previous Sunday:
                 "To Your Cross" is sung ${whoSings}.
                 If more people are present, stichera from veneration at Sunday Matins are sung.
                 </div>${toYourCross}<br><br>`;
    document.getElementById("after_hour_elements").innerHTML = afterRubric;
  } else if (season === "Lent" && seasonWeek === 3 && dayOfWeek === 0) {
    document.getElementById("after_hour_elements").innerHTML = `
            <div class="rubric">
                The Cross is now transferred from the sacristy to the altar.
            </div><br>`;
  } else if (isEasterWeek) {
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
            ${roles[0]} ${EasterData["final"][0]}<br>
            ${roles[1]} ${EasterData["final"][1]}<br><br>
            ${roles[0]} ${EasterData["final"][0]}<br>
            ${roles[1]} ${EasterData["final"][1]}<br><br>
            ${roles[0]} ${EasterData["final"][0]}<br>
            ${roles[1]} ${EasterData["final"][1]}<br><br>
            ${roles[1]} ${EasterData["troparion"].join(" ")} <span class="redtext">(3)</span><br><br>
            ${roles[0]} ${EasterData["final"][2]}<br>
            ${roles[1]} ${EasterData["final"][3]}<br><br>
        `;
  } else if (
    season === "Pentecost" &&
    (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4))
  ) {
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
            ${roles[1]} ${EasterData["troparion"].join(" ")} <span class="redtext">(3)</span><br>
            ${roles[0]} ${EasterData["final"][2]}<br>
            ${roles[1]} ${EasterData["final"][3]}<br><br>
        `;
  } else {
    document.getElementById("after_hour_elements").innerHTML = "";
  }
}

export async function makePs33(priest, vigilVespersData) {
  var text = `<div class="subhead">Blessing of the Loaves, Wine, and Oil</div><br>`;
  if (priest === "1") {
    text += vigilVespersData["blessing_of_food"].join("<br><br>") + "<br><br>";
  }
  text += `${cross} ${vigilVespersData["blessed_be"]} <span class="redtext"> (3)</span><br><br>`;
  var ps33 = (await readPsalmsFromNumbers(["33vespers"], ["Psalm 33"])).join(
    "",
  );

  text += ps33;
  text += "<br><br>";
  if (priest === "1") {
    text += `<span class="redtext">${functionNames["priest"]}</span> ${vigilVespersData["blessing"]}<br><br><span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>`;
  }
  text += `<div class="rubric">${vigilVespersData["vigil_note"]}</div><br>`;
  document.getElementById("ektenia_augmented_or_ps33").innerHTML = text;
}

export async function makeLytia(
  lytiaData,
  priest,
  vespersData,
  vigilVespersData,
  dayData,
  priestlyExclamationsData,
) {
  var lytia = `<div class="subhead">Lytia</div><br>`;
  if (dayData["class"] < 11)
    lytia += `<div class="rubric">The first stichera is supposed to be from the lytia of the parish feast.
    Then the following sticheras are sung:</div><br>`;

  var tone;
  for (let stychera of lytiaData) {
    if (!isNaN(parseInt(stychera[0]))) {
      // this is tone indication
      tone = stychera[0];
      lytia += `<div class="rubric">Tone ${stychera}</div>`;
      continue;
    }

    if (stychera in gloriaDict) {
      lytia += gloriaDict[stychera] + "<br><br>";
      continue;
    }

    lytia += stychera + "<br><br>";
  }
  document.getElementById("lytia_stychera").innerHTML = lytia;

  if (priest === "0") {
    document.getElementById("lytia_selector").innerHTML = "";
    document.getElementById("lytia_prayers").innerHTML =
      `${LHM} <span class="redtext">(12)</span><br>${gloryAndNow}<br><br>
        ${vigilVespersData["greek_kyrie"]} <span class="redtext">(12)</span><br>${gloryAndNow}<br><br>`;
  } else {
    const lytiaPrayers = vigilVespersData["lytia_prayers"];

    document.getElementById("lytia_selector").innerHTML =
      `<div class="rubric">${vigilVespersData["lytia_rubric"]}</div><br>
          <label><input type="radio" name="countryChoice" value="canada" checked>${vigilVespersData["lytia_locations"][0]}</label><br>
          <label><input type="radio" name="countryChoice" value="other">${vigilVespersData["lytia_locations"][1]}</label>
          <br><br>`;
    document
      .getElementById("lytia_selector")
      .addEventListener("change", () =>
        makeLytiaPrayers(
          lytiaPrayers,
          vigilVespersData,
          vespersData,
          dayData,
          priestlyExclamationsData,
        ),
      );
    makeLytiaPrayers(
      lytiaPrayers,
      vigilVespersData,
      vespersData,
      dayData,
      priestlyExclamationsData,
    );
  }
}

async function makeLytiaPrayers(
  lytiaPrayers,
  vigilVespersData,
  vespersData,
  dayData,
  priestlyExclamationsData,
) {
  var country = document.querySelector(
    'input[name="countryChoice"]:checked',
  )?.value;
  var saintNames;
  if ("TheotokosDismissal" in dayData || "specialDismissal" in dayData)
    saintNames = "";
  else saintNames = constructDayName(dayData, false);
  var lytia = `
        ${lytiaPrayers[0]}<br><br>
        <span class="redtext">${functionNames["choir_present"]}</span> ${LHM} <span class="redtext">(12)</span><br><br>
        ${lytiaPrayers[1]}<br><br>
        <span class="redtext">${functionNames["choir_present"]}</span> ${vigilVespersData["greek_kyrie"]} <span class="redtext">(12)</span><br><br>
        ${lytiaPrayers[2]}<br><br>
        <span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>
        ${priestlyExclamationsData["peace"]}<br><br>
        <span class="redtext">${functionNames["choir_present"]}</span> ${priestlyExclamationsData["andWith"]}<br><br>
        ${priestlyExclamationsData["deacon"]} ${priestlyExclamationsData["bow"]}<br><br>
        <span class="redtext">${functionNames["choir_present"]}</span> ${TYL}<br><br>
        ${lytiaPrayers[3]}<br><br>
        <span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>
        `;
  if (saintNames === "") lytia = replaceCapsWords(lytia, { SAINT: "" });
  else {
    lytia = replaceCapsWords(lytia, { SAINT: vigilVespersData["saint"] });
    lytia = replaceCapsWords(lytia, { NAME: saintNames });
  }
  if (country === "other") {
    lytia = replaceCapsWords(lytia, { LOCALVENERABLES: "" });
    lytia = replaceCapsWords(lytia, { LOCALVENERABLEWOMEN: "" });
    lytia = replaceCapsWords(lytia, { LOCALMARTYRS: "" });
  } else {
    let countryData = await getData(`${address}\\horologion\\${country}.json`);
    lytia = replaceCapsWords(lytia, {
      LOCALVENERABLES: countryData["local_venerables"] + "<br>",
    });
    lytia = replaceCapsWords(lytia, {
      LOCALVENERABLEWOMEN: countryData["local_venerable_women"] + "<br>",
    });
    lytia = replaceCapsWords(lytia, {
      LOCALMARTYRS: countryData["local_martyrs"] + "<br>",
    });
  }
  document.getElementById("lytia_prayers").innerHTML = lytia;
}

export async function makeEndingBlockMajor(
  priest,
  priestOrDeacon,
  season,
  seasonWeek,
  dayOfWeek,
  isGreatVespers,
  isEntrance,
  vespersData,
  dayData,
  priestlyExclamationsData,
  isLenten,
  isEasterWeek,
) {
  var res = `<div class="subhead">Dismissal</div><br>`;
  var saintNames = constructDayName(dayData);

  var TheotokosDismissal = "";
  if ("TheotokosDismissal" in dayData)
    TheotokosDismissal = dayData["TheotokosDismissal"];

  var specialDismissal = "";
  if ("specialDismissalVespers" in dayData)
    specialDismissal = dayData["specialDismissalVespers"];
  else if ("specialDismissal" in dayData)
    specialDismissal = dayData["specialDismissal"];

  var crossDismissal = dayData["crossDismissal"] ?? "";

  var prePostFeastData, prePostFeast;
  if (dayOfWeek != 0 && "postfeast" in dayData) {
    prePostFeast = "postfeast";
    prePostFeastData = await getData(
      `${address}\\menaion\\${dayData["postfeast"]}.json`,
    );
  }
  if (season === "Pentecost" && seasonWeek === 1) {
    prePostFeast = "postfeast";
    prePostFeastData = await getData(
      `${address}\\triodion\\Pentecost\\${seasonWeek - 1}0.json`,
    );
  } else if (
    season === "Pentecost" &&
    seasonWeek > 1 &&
    (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4))
  ) {
    prePostFeastData = await getData(
      `${address}\\triodion\\EasterWeek\\00.json`,
    );
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 5 && dayOfWeek > 4) || (seasonWeek === 6 && dayOfWeek < 6))
  ) {
    prePostFeastData = await getData(
      `${address}\\triodion\\${season}\\44.json`,
    );
  } else if (season === "Pentecost" && seasonWeek === 7) {
    prePostFeastData = await getData(
      `${address}\\triodion\\${season}\\60.json`,
    );
  }
  if (
    specialDismissal === "" &&
    prePostFeastData &&
    "TheotokosDismissal" in prePostFeastData
  )
    TheotokosDismissal = prePostFeastData["TheotokosDismissal"];
  if (
    specialDismissal === "" &&
    prePostFeastData &&
    "specialDismissal" in prePostFeastData
  )
    specialDismissal = prePostFeastData["specialDismissal"];
  if (
    crossDismissal === "" &&
    prePostFeastData &&
    "crossDismissal" in prePostFeastData
  )
    crossDismissal = prePostFeastData["crossDismissal"];

  var gloryOrAnesti = `${glory}* ${andNow}`;
  var finalTheotokion = moreHonorable;
  if (
    isEasterWeek ||
    (season === "Pentecost" &&
      (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4)))
  ) {
    // for pentecost - Dol 478
    const EasterData = await getData(
      `${address}\\triodion\\EasterWeek\\00_major.json`,
    );
    finalTheotokion = EasterData["shine"];
    gloryOrAnesti = EasterData["troparion"].join("* ");
  }
  const is3rdPrelent =
    season === "Forelent" &&
    seasonWeek === 3 &&
    dayOfWeek > 3 &&
    dayData["class"] <= 8;
  const greatDismissal =
    (dayOfWeek === 0 ||
      dayOfWeek === 6 ||
      isEntrance ||
      isGreatVespers ||
      dayData["class"] > 6 ||
      (isEasterWeek &&
        (!isLenten || dayOfWeek === 1 || dayData["class"] >= 11))) &&
    !is3rdPrelent;
  const addFinalTheotokion =
    ((!isLenten ||
      (dayOfWeek === 1 && isGreatVespers) ||
      dayOfWeek === 6 ||
      dayData["class"] >= 11 ||
      "no_kathisma" in dayData) &&
      !is3rdPrelent) ||
    (is3rdPrelent && prePostFeast != undefined);
  if (priest === "1") {
    if (greatDismissal)
      res += `
            ${priestOrDeacon} ${priestlyExclamationsData["wisdom"]}<br><br>
            ${giveTheBlessing(priest)}<br><br>
            ${priestlyExclamationsData["blessing"]}<br><br>
            ${amen} ${vespersData["strengthen"]}<br><br>
            ${priestlyExclamationsData["theotokos"]}<br><br>
            `;
    if (addFinalTheotokion) res += `${finalTheotokion}<br><br>`;
    res += `${priestlyExclamationsData["Christ"]}<br><br>
            ${gloryOrAnesti}* ${LHM} ${LHM} ${LHM}* ${giveTheBlessing(priest)}<br><br>
            ${dismissalMajor(dayOfWeek, seasonWeek, season, priest, isGreatVespers, prePostFeast, saintNames, TheotokosDismissal, specialDismissal, crossDismissal)}
            `;
  } else {
    if (greatDismissal) {
      res += `${vespersData["strengthen"]}<br><br>`;
    }
    if (addFinalTheotokion) res += `${finalTheotokion}<br><br>`;
    res += `${gloryOrAnesti}* ${LHM} ${LHM} ${LHM}* ${giveTheBlessing(priest)}<br><br>
        ${dismissalMajor(dayOfWeek, seasonWeek, season, priest, isGreatVespers, prePostFeast, saintNames, TheotokosDismissal, specialDismissal, crossDismissal)}
        `;
  }

  return res;
}

async function makeLentenEnding(
  priest,
  priestOrDeacon,
  season,
  seasonWeek,
  dayOfWeek,
  dayData,
  ekteniaData,
) {
  const lentenTexts = await getData(
    `${address}\\horologion\\lenten_vespers.json`,
  );
  const lentenPrayer = lentenTexts["O heavenly King"];
  const vesperalPrayer = lentenTexts["prayer"];

  const blessedBe = `${cross} ${(await getData(`${address}\\horologion\\vigil_vespers.json`))["blessed_be"]}`;
  const ps33 = (await readPsalmsFromNumbers(["33vespers"], ["Psalm 33"])).join(
    "",
  );

  var dayClass = dayData["class"];
  if ("no_kathisma" in dayData) dayClass = 11;
  // possible cases:
  // 1) full Ephrem and full conclusion (all cases except following)
  // 2) 3-prostration Ephrem and half conclusion (Sun evenings - Dol p381)
  // 3) 3-prostration Ephrem and full conclusion (feasts - p267)
  // 4) no Ephrem nor conclusion (Fri Lent evenings Triodion p149 of pdf/Dol 398, feast on Mon 266, Annunciation p 284, fore/postfeast on Wed/Fri of forelent 242)
  // 5) no Ephrem and full conclusion (forelent Thu and Sat p377)
  // 6) no Ephrem, nor prostrations and full conclusion (forelent Thu and Sat & vigil p247)
  const noEphrem =
    (season === "Forelent" &&
      seasonWeek === 3 &&
      (dayOfWeek === 4 ||
        dayOfWeek === 6 ||
        "forefeast" in dayData ||
        "postfeast" in dayData)) ||
    (season === "Lent" && dayOfWeek === 6) ||
    dayClass >= 8;
  const smallEphrem =
    (season === "Lent" || season === "HolyWeek") && dayOfWeek === 1;
  const noConclusion =
    (season === "Lent" && dayOfWeek === 6) ||
    dayOfWeek === 1 ||
    dayClass >= 11 ||
    (season === "Forelent" &&
      ("forefeast" in dayData || "postfeast" in dayData));

  var text = "";
  if ((!noEphrem && !smallEphrem) || (dayOfWeek === 1 && dayClass < 8)) {
    text += `
            <div class="subhead">Lenten conclusion</div><br>
            ${LHM} <span class="redtext">(40)</span> ${giveTheBlessing(false)}<br><br>
            ${HeWhoIs(priest)}<br><br>
            <span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>
            ${lentenPrayer}<br><br>
            <span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>
            ${LHM} <span class="redtext">(3)</span><br><br>
            ${gloryAndNow}<br><br>
            ${moreHonorable}<br><br>
            ${inTheName}<br><br>
            ${prayerBlessingMayGodBeGracious(priest, "vespers")}<br><br>
            <span class="redtext">${functionNames["choir_present"]}</span> ${amen}<br><br>`;
  } else {
    if (priest == "1") {
      text =
        makeEktenia(ekteniaData["augmented"], priestOrDeacon, "augmented") +
        "<br><br>" +
        text;
    } else {
      text = `${LHM} <span class="redtext">(40)</span><br>${gloryAndNow}<br><br>${text}`;
    }
  }
  if (
    !(
      noEphrem &&
      season === "Forelent" &&
      (dayOfWeek === 4 || dayOfWeek === 6) &&
      dayData["class"] >= 10
    )
  )
    text += StEphremPrayer(priest, smallEphrem, noEphrem);
  if (noConclusion) return text;
  return (
    text +
    `${vesperalPrayer}<br><br>
            ${blessedBe} <span class="redtext">(3)</span><br><br>
            ${ps33}<br><br>
            ${itIsTrulyRight}<br><br>`
  );
}

export async function makeTroparia(
  glas,
  season,
  seasonWeek,
  dayOfWeek,
  isGreatVespers,
  dayData,
  haire,
  specialSundayName,
  isLenten,
) {
  if (
    isLenten &&
    dayOfWeek < 6 &&
    !("no_kathisma" in dayData) &&
    !(
      season === "Forelent" &&
      ("forefeast" in dayData || "postfeast" in dayData)
    )
  ) {
    const lentenTrop = (
      await getData(`${address}\\horologion\\lenten_vespers.json`)
    )["troparia"];
    return replaceCapsWords(
      `${lentenTrop[0]}<br>
            <i>${glory}</i><br><br>
            ${lentenTrop[1]}<br>
            <i>${andNow}</i><br><br>
            ${lentenTrop[2]}<br>
            ${lentenTrop[3]}`,
      { CROSS: cross },
    );
  }
  var dayTrop = await getCommonTextArray("troparia", dayData);

  var prePostFeast = "";
  if ("forefeast" in dayData) prePostFeast = "forefeast";
  else if ("postfeast" in dayData) prePostFeast = "postfeast";

  if (dayData["class"] === 14) {
    return `${dayTrop[0]}<br><br>
                <i>${glory}</i><br><br>
                ${dayTrop[1]}<br><br>
                <i>${andNow}</i><br><br>
                ${dayTrop[2]}`;
  } else if (dayData["class"] === 12 && dayTrop.length === 2) {
    // sunday of the branches
    return `${dayTrop[0]} <span class="redtext"> (2)</span><br><br> ${dayTrop[1]}`;
  } else if (season === "HolyWeek" && dayOfWeek >= 5) {
    return dayTrop[0];
  } else if (dayData["class"] > 10) {
    return dayTrop[0] + `<span class="redtext"> (3)</span>`;
  } else if (dayOfWeek === 0) {
    if ("invert kontakia at compline" in dayData) {
      // Sep 1 on Sun
      dayTrop = [dayTrop[1], dayTrop[0]];
      dayTrop.splice(
        0,
        0,
        (await getData(`${address}\\octoechos\\sunday_troparia_kontakia.json`))[
          "troparia"
        ][glas],
      );
    } else if (
      prePostFeast === "forefeast" &&
      dayData[prePostFeast] === "09//14"
    ) {
      // sep 13
      dayTrop.splice(1, 1); // remove the saint
      dayTrop.splice(
        0,
        0,
        (await getData(`${address}\\octoechos\\sunday_troparia_kontakia.json`))[
          "troparia"
        ][glas],
      );
    } else if (dayData["class"] < 10) {
      // non vigil on Sunday
      dayTrop.splice(
        0,
        0,
        (await getData(`${address}\\octoechos\\sunday_troparia_kontakia.json`))[
          "troparia"
        ][glas],
      );
    } else if (
      dayData["class"] < 12 &&
      !("specialDismissal" in dayData) &&
      !(
        "special_rubric" in dayData &&
        dayData["special_rubric"] === "earthquake"
      )
    ) {
      // vigil on Sunday that does not replace it
      dayTrop.splice(
        0,
        0,
        `${haire}<span class="redtext"> (${3 - dayTrop.length})</span>`,
      );
      return dayTrop.join("<br><br>");
    } else {
      // st Basil. Dol. prescribes replacing festal troparion with Haire here because that's what menaion says
      return dayTrop[0] + `<span class="redtext"> (2)</span><br><br>${haire}`;
    }
  } else if (dayData["class"] === 10) {
    // vigil of a saint not on Sunday
    if (
      dayTrop.length === 1 ||
      ("special_rubric" in dayData &&
        dayData["special_rubric"] === "earthquake")
    ) {
      // if one troparion or a rubric says to use only the first one
      return dayTrop[0] + `<span class="redtext"> (2)</span><br><br>${haire}`;
    } else if ("specialDismissal" in dayData)
      return (
        dayTrop[0] + `<span class="redtext"> (2)</span><br><br>${dayTrop[1]}`
      );
    dayTrop.push(haire);
    return dayTrop.join("<br><br>");
  } else if (dayData["class"] > 10) {
    // higher vigil
    return dayTrop[0] + `<span class="redtext"> (3)</span><br><br>`;
  }

  var theotokion;
  if (
    specialSundayName === "forefathers" ||
    prePostFeast === "forefeast" ||
    specialSundayName === "fathers" ||
    ("specialDismissal" in dayData && !isGreatVespers && dayOfWeek === 6) || // Sat for dead/Lazarus
    "as theotokion" in dayData || // july 25
    (season === "Pentecost" && seasonWeek === 2 && dayOfWeek === 0) ||
    "TheotokosDismissal" in dayData || // a feast of the Mother of God that is not a vigil
    (season === "Lent" &&
      dayOfWeek === 0 &&
      (seasonWeek === 1 || seasonWeek === 3) &&
      dayData["class"] >= 8) // poly on 1 or 3 Sun of Lent
  ) {
    theotokion = dayTrop[dayTrop.length - 1];
    dayTrop.pop();
  } else if (prePostFeast === "postfeast") {
    theotokion = (
      await getData(`${address}\\menaion\\${dayData[prePostFeast]}.json`)
    )["troparia"];
    if (Array.isArray(theotokion)) theotokion = theotokion[0];
  } else if (season === "Pentecost" && seasonWeek === 1 && dayOfWeek > 0) {
    theotokion = (
      await getData(`${address}\\triodion\\${season}\\${seasonWeek - 1}0.json`)
    )["troparia"];
  } else if (season === "Pentecost" && seasonWeek === 2 && dayOfWeek > 0) {
    const troparia = (
      await getData(`${address}\\triodion\\${season}\\${seasonWeek - 1}0.json`)
    )["troparia"];
    // Dol p 483: we change the first troparion every day
    if (dayOfWeek % 2 === 0) {
      dayTrop.splice(
        0,
        0,
        (await getData(`${address}\\octoechos\\sunday_troparia_kontakia.json`))[
          "troparia"
        ][glas],
      );
    } else {
      dayTrop.splice(0, 0, troparia[0]);
    }
    theotokion = troparia[1];
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 3 && dayOfWeek > 0 && dayOfWeek <= 2) ||
      (seasonWeek === 4 && dayOfWeek > 3) ||
      (seasonWeek === 5 && dayOfWeek <= 3 && dayOfWeek > 0))
  ) {
    // outside of mid-pentecost
    // leave-taking: remove the saint
    if (seasonWeek === 5 && dayOfWeek === 3 && dayData["class"] < 8)
      dayTrop = [];
    dayTrop.splice(
      0,
      0,
      (await getData(`${address}\\octoechos\\sunday_troparia_kontakia.json`))[
        "troparia"
      ][glas],
    );
    let tropGlas = parseInt(dayTrop[dayTrop.length - 1].match(/\d+/)[0], 10);
    theotokion = (
      await getData(
        `${address}\\octoechos\\${tropGlas}\\troparia_theotokia.json`,
      )
    )[0];
  } else if (season === "Pentecost" && seasonWeek === 3 && dayOfWeek === 3) {
    // mid-pentecost
    theotokion = dayTrop[0];
    dayTrop = [];
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 3 && dayOfWeek > 3) ||
      (seasonWeek === 4 && dayOfWeek <= 3)) &&
    !(dayOfWeek === 0 && dayData["class"] >= 8)
  ) {
    // mid-pentecost post-feast
    theotokion = (await getData(`${address}\\triodion\\${season}\\23.json`))[
      "troparia"
    ];
    if (dayOfWeek === 3) dayTrop = [];
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 5 && dayOfWeek > 4) ||
      (seasonWeek === 6 && dayOfWeek <= 5))
  ) {
    // Ascension post-feast
    theotokion = (await getData(`${address}\\triodion\\${season}\\44.json`))[
      "troparia"
    ];
    if (dayOfWeek === 5) dayTrop = [];
    if (dayOfWeek === 1)
      dayTrop.splice(
        0,
        0,
        (await getData(`${address}\\triodion\\${season}\\50.json`))["troparia"],
      );
  } else if (season === "Pentecost" && seasonWeek === 7) {
    // Pentecost post-feast
    theotokion = (await getData(`${address}\\triodion\\${season}\\60.json`))[
      "troparia"
    ];
    if (dayOfWeek === 6) dayTrop = [];
  } else {
    // we end up here if it is not a vigil
    let tropGlas = parseInt(dayTrop[dayTrop.length - 1].match(/\d+/)[0], 10);
    const theotokiaData = await getData(
      `${address}\\octoechos\\${tropGlas}\\troparia_theotokia.json`,
    );
    if (dayOfWeek === 6 || isGreatVespers) {
      theotokion = theotokiaData[0];
    } else {
      theotokion = theotokiaData[dayOfWeek];
    }
  }

  if (dayTrop.length === 1) {
    return `${dayTrop}<br><br><i>${gloryAndNow}</i><br><br>${theotokion}`;
  } else if (dayTrop.length === 0) {
    return `${theotokion}`;
  } else {
    var trops = "";
    for (let [i, trop] of dayTrop.entries()) {
      if (i === dayTrop.length - 1) trops += `<i>${glory}</i><br><br>`;
      trops += trop + "<br><br>";
    }
    return `${trops}<i>${andNow}</i><br><br>${theotokion}`;
  }
}

async function makeGloryAposticha(
  aposticha,
  vespersMenaionData,
  dayOfWeek,
  dayClass,
) {
  var apostMen, apostVerses;
  var additionalVerses = false;
  if ("aposticha" in vespersMenaionData)
    apostMen = vespersMenaionData["aposticha"];
  else {
    apostMen = vespersMenaionData["additional_aposticha"];
    apostVerses = vespersMenaionData["aposticha_verses"];
    additionalVerses = true;
  }
  var foundNow = false;
  var foundGloria = false;
  var tone;
  var i = 0;
  for (let [j, stychera] of apostMen.entries()) {
    if (!isNaN(parseInt(stychera[0]))) {
      // this is tone indication
      tone = stychera;
      continue;
    }

    if (stychera in gloriaDict) {
      if (stychera === "gn" || stychera === "g") {
        foundGloria = true;
        aposticha += `<div class="rubric">Tone ${tone}</div>`;
      }
      aposticha += gloriaDict[stychera] + "<br><br>";
      if (stychera === "gn" || stychera === "n") foundNow = true;
      continue;
    }
    if (!foundGloria && additionalVerses && i < apostVerses.length) {
      aposticha += `<div class="rubric">Tone ${tone}</div><i>${apostVerses[i]}</i><br><br>${stychera}<br><br>`;
      i += 1;
    } else if (foundGloria) aposticha += stychera + "<br><br>";
  }
  if (!foundNow) {
    if (
      (dayOfWeek === 3 || dayOfWeek === 5) &&
      "stavrotheotokion_aposticha" in vespersMenaionData
    ) {
      aposticha += `<i>${andNow}</i><br><br>${vespersMenaionData["stavrotheotokion_aposticha"]}<br><br>`;
    } else if ("theotokion_aposticha" in vespersMenaionData) {
      aposticha += `<i>${andNow}</i><br><br>${vespersMenaionData["theotokion_aposticha"]}<br><br>`;
    } else {
      var theotokion;
      if (dayClass < 8) {
        theotokion = (
          await getData(
            `${address}\\octoechos\\${tone[0]}\\${dayOfWeek}_vespers.json`,
          )
        )["aposticha"][5];
      } else {
        theotokion = (
          await getData(`${address}\\octoechos\\${tone[0]}\\0_vespers.json`)
        )["aposticha"][6];
      }

      aposticha += `<i>${andNow}</i><br><br>${theotokion}<br><br>`;
    }
  }
  return aposticha;
}

export async function makeAposticha(
  glas,
  season,
  seasonWeek,
  dayOfWeek,
  isGreatVespers,
  dayData,
  vespersData,
  vespersMenaionData,
  vespersOctoechosData,
  vespersTriodionData,
) {
  var apostMain;
  var apostVerses, aposticha;

  var prePostFeast = "";

  if ("forefeast" in dayData) prePostFeast = "forefeast";
  else if ("postfeast" in dayData) prePostFeast = "postfeast";

  var useSunday =
    dayOfWeek === 0 &&
    dayData["class"] != 12 &&
    !("label" in dayData && dayData["label"] === "24") &&
    season != "Pentecost";
  if (useSunday) {
    const versesMaterial = vespersData["prokimenon"][0];
    apostVerses = [
      `${versesMaterial[1]} ${versesMaterial[2]} ${versesMaterial[3]}`,
      versesMaterial[4],
      versesMaterial[5],
    ];
  } else if (
    season === "Pentecost" &&
    seasonWeek >= 2 &&
    seasonWeek < 6 &&
    dayOfWeek === 0
  ) {
    apostMain = await getData(
      `${address}\\triodion\\EasterWeek\\00_major.json`,
    );
    const apostOcto = (
      await getData(`${address}\\octoechos\\${glas}\\0_vespers.json`)
    )["aposticha"][1];
    const apostTriod = vespersTriodionData["aposticha"];

    if (dayData["class"] < 8) {
      apostVerses = apostMain["aposticha_verses"].concat([
        `<div class="rubric">Tone ${apostTriod[0]}</div>${glory}`,
        `<div class="rubric">Tone ${apostMain["aposticha"][0]}</div>${andNow}`,
      ]);
      apostVerses[0] = `<div class="rubric">Tone ${apostMain["aposticha"][0]}</div>${apostVerses[0]}`;
      apostMain = [glas, apostOcto]
        .concat(apostMain["aposticha"].slice(1, 5))
        .concat(apostTriod[2])
        .concat(apostMain["aposticha"][5]);
      apostMain[apostMain.length - 1] += `<span class="redtext"> (1)</span>`;
    } else {
      const apostMen = vespersMenaionData["aposticha"];
      apostVerses = apostMain["aposticha_verses"].concat([
        `<div class="rubric">Tone ${apostTriod[0]}</div>${glory}`,
        `<div class="rubric">Tone ${apostMen[4]}</div>${andNow}`,
      ]);
      apostVerses[0] = `<div class="rubric">Tone ${apostMain["aposticha"][0]}</div>${apostVerses[0]}`;
      apostMain = [glas, apostOcto]
        .concat(apostMain["aposticha"].slice(1, 5))
        .concat(apostMen[6])
        .concat(apostTriod[2]);
    }
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 5 && dayOfWeek === 4) ||
      (seasonWeek === 7 && dayOfWeek === 0))
  ) {
    // Ascension/Pentecost
    apostMain = vespersTriodionData["aposticha"];
    apostVerses = vespersTriodionData["aposticha_verses"].concat(
      `<div class="rubric">Tone ${apostMain[4]}</div>${gloryAndNow}`,
    );
    apostMain.splice(4, 2); // rm glory and tone
  } else if (season === "Pentecost" && seasonWeek >= 6 && dayOfWeek === 0) {
    const apostOcto = (
      await getData(`${address}\\octoechos\\${glas}\\0_vespers.json`)
    )["aposticha"];
    apostMain = apostOcto.slice(0, 5);
    if (seasonWeek === 6)
      apostMain = apostMain.concat([
        vespersTriodionData["aposticha"][2],
        vespersTriodionData["aposticha"][4],
      ]);
    if (seasonWeek === 8) {
      const theotokion = (
        await getData(
          `${address}\\octoechos\\${vespersTriodionData["aposticha"][0]}\\0_vespers.json`,
        )
      )["aposticha"][6];
      apostMain = apostMain.concat([
        vespersTriodionData["aposticha"][2],
        theotokion,
      ]);
    }
    const versesMaterial = vespersData["prokimenon"][0];
    apostVerses = [
      `${versesMaterial[1]} ${versesMaterial[2]} ${versesMaterial[3]}`,
      versesMaterial[4],
      versesMaterial[5],
      `<div class="rubric">Tone ${vespersTriodionData["aposticha"][0]}</div>${glory}`,
      andNow,
    ];
  } else if (
    season === "Pentecost" &&
    (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4)) &&
    dayOfWeek > 0 &&
    dayData["class"] >= 8
  ) {
    // feast on weekday of Pentecost
    if (dayOfWeek === 6) {
      vespersTriodionData = await getData(
        `${address}\\triodion\\Pentecost\\${seasonWeek - 1}0_vespers.json`,
      );
    }
    apostMain = vespersMenaionData["aposticha"].concat(
      vespersTriodionData["aposticha"][2],
    );
    apostVerses = vespersMenaionData["aposticha_verses"].concat([
      `<div class="rubric">Tone ${apostMain[4]}</div>${glory}`,
      `<div class="rubric">Tone ${vespersTriodionData["aposticha"][0]}</div>${andNow}`,
    ]);
    apostMain.splice(4, 2); // rm glory and tone
  } else if (
    season === "Pentecost" &&
    dayOfWeek > 0 &&
    !(seasonWeek === 6 && dayOfWeek > 4) &&
    dayData["class"] >= 8
  ) {
    // feast on Ascensiontide
    apostMain = vespersMenaionData["aposticha"].concat(
      vespersTriodionData["aposticha"][6],
    );
    apostVerses = vespersMenaionData["aposticha_verses"].concat([
      `<div class="rubric">Tone ${apostMain[4]}</div>${glory}`,
      `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${andNow}`,
    ]);
    apostMain.splice(4, 2); // rm glory and tone
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 3 && dayOfWeek === 3) ||
      (seasonWeek === 4 && dayOfWeek === 3))
  ) {
    // mi-pentecost or Leave-taking
    if (seasonWeek === 4)
      vespersTriodionData = await getData(
        `${address}\\triodion\\Pentecost\\23_vespers.json`,
      );
    apostMain = vespersTriodionData["aposticha"];
    apostVerses = vespersTriodionData["aposticha_verses"].concat(
      `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${gloryAndNow}`,
    );
    apostMain.splice(4, 2); // rm glory and tone
  } else if (season === "Pentecost" && seasonWeek === 5 && dayOfWeek === 3) {
    // leave-taking of the Easter
    apostMain = await getData(
      `${address}\\triodion\\EasterWeek\\00_major.json`,
    );
    const apostOcto = (
      await getData(`${address}\\octoechos\\${glas}\\0_vespers.json`)
    )["aposticha"][1];
    apostVerses = apostMain["aposticha_verses"].concat(gloryAndNow);
    apostVerses[0] = `<div class="rubric">Tone ${apostMain["aposticha"][0]}</div>${apostVerses[0]}`;
    apostMain = [glas, apostOcto].concat(apostMain["aposticha"].slice(1, 6));
    apostMain[apostMain.length - 1] += `<span class="redtext"> (1)</span>`;
  } else if (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 5) {
    // Leave-taking of Ascension
    vespersTriodionData = await getData(
      `${address}\\triodion\\Pentecost\\44_vespers.json`,
    );
    apostMain = vespersTriodionData["aposticha"];
    apostVerses = vespersTriodionData["aposticha_verses"].concat(
      `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${gloryAndNow}`,
    );
    apostMain.splice(4, 2); // rm glory and tone
  } else if (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 6) {
    // Leave-taking of 50
    vespersTriodionData = await getData(
      `${address}\\triodion\\Pentecost\\60_vespers.json`,
    );
    apostMain = vespersTriodionData["aposticha"];
    apostVerses = vespersTriodionData["aposticha_verses"].concat(
      `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${gloryAndNow}`,
    );
    apostMain.splice(4, 2); // rm glory and tone
  } else if (
    season === "Pentecost" &&
    !(seasonWeek === 1 && dayOfWeek === 0) &&
    (seasonWeek < 5 || (seasonWeek === 5 && dayOfWeek < 4))
  ) {
    apostVerses = vespersData["aposticha"];
    apostMain = vespersOctoechosData["aposticha"];
    const apostSun = await getData(
      `${address}\\octoechos\\${glas}\\0_vespers.json`,
    );
    if (dayOfWeek === 1 || dayOfWeek === 2) {
      apostMain = [
        apostMain[0],
        apostSun["ps140"][dayOfWeek],
        apostMain[dayOfWeek],
        apostMain[3],
      ].concat(vespersTriodionData["aposticha"][2]);
      apostVerses = apostVerses.concat(
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][0]}</div>${gloryAndNow}`,
      );
    } else if (dayOfWeek === 3) {
      apostMain = [
        apostMain[0],
        apostMain[1],
        apostSun["ps140"][dayOfWeek],
        apostMain[3],
      ].concat(vespersTriodionData["aposticha"][2]);
      apostVerses = apostVerses.concat(
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][0]}</div>${gloryAndNow}`,
      );
    } else if (dayOfWeek === 4) {
      if (seasonWeek != 4)
        apostMain = [
          apostMain[0],
          apostSun["aposticha"][1],
          apostMain[1],
          apostMain[3],
        ].concat(vespersTriodionData["aposticha"][2]);
      if (seasonWeek === 4) {
        // mid-pentecost week shifts things from Wed
        apostMain = [
          apostMain[0],
          apostSun["ps140"][3],
          apostMain[1],
          (await getData(`${address}\\octoechos\\${glas}\\3_vespers.json`))[
            "aposticha"
          ][3],
        ].concat(vespersTriodionData["aposticha"][2]);
      }
      apostVerses = apostVerses.concat(
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][0]}</div>${gloryAndNow}`,
      );
    } else if (dayOfWeek === 5) {
      if (seasonWeek === 3) {
        const apostAdd = (
          await getData(`${address}\\octoechos\\${glas}\\3_vespers.json`)
        )["aposticha"];
        apostMain = [
          apostMain[0],
          apostAdd[2],
          apostSun["ps140"][1],
          apostMain[3],
        ].concat(vespersTriodionData["aposticha"][2]);
      } else if (seasonWeek === 4) {
        apostMain = [
          apostMain[0],
          apostMain[2],
          apostSun["aposticha"][1],
          (await getData(`${address}\\octoechos\\${glas}\\4_vespers.json`))[
            "aposticha"
          ][3],
        ].concat(vespersTriodionData["aposticha"][2]);
      }
      apostVerses = apostVerses.concat(
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][0]}</div>${gloryAndNow}`,
      );
    } else if (dayOfWeek === 6) {
      const versesMaterial = vespersData["prokimenon"][0];
      var vespersTriodionGN;
      if (vespersTriodionData)
        vespersTriodionGN = vespersTriodionData["aposticha"];
      else
        vespersTriodionGN = (
          await getData(
            `${address}\\triodion\\Pentecost\\${seasonWeek - 1}0_vespers.json`,
          )
        )["aposticha"];
      apostVerses = [
        `${versesMaterial[1]} ${versesMaterial[2]} ${versesMaterial[3]}`,
        versesMaterial[4],
        versesMaterial[5],
        `<div class="rubric">Tone ${vespersTriodionGN[vespersTriodionGN.length - 3]}</div>${gloryAndNow}`,
        "",
      ];
      apostMain = apostSun["ps140"]
        .slice(0, 4)
        .concat(apostSun["aposticha"][1])
        .concat(vespersTriodionGN[vespersTriodionGN.length - 1]);
    }
  } else if (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 6) {
    // all souls
    apostMain = vespersTriodionData["aposticha"];
    apostVerses = vespersData["aposticha_dead"].concat([
      `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${glory}`,
      andNow,
    ]);
    apostMain.splice(7, 1);
    apostMain.splice(4, 2);
  } else if (
    season === "Pentecost" &&
    seasonWeek >= 5 &&
    !(seasonWeek === 5 && dayOfWeek < 4) &&
    dayData["class"] < 8
  ) {
    // postfeasts of Ascension and Pentecost
    apostMain = vespersTriodionData["aposticha"].slice(0, 4);
    apostVerses = vespersTriodionData["aposticha_verses"];
    if (
      "aposticha" in vespersMenaionData &&
      !(seasonWeek === 7 && dayOfWeek === 1)
    ) {
      apostMain = apostMain.concat([
        vespersMenaionData["aposticha"][2],
        vespersTriodionData["aposticha"][6],
      ]);
      apostVerses = apostVerses.concat([
        `<div class="rubric">Tone ${vespersMenaionData["aposticha"][0]}</div>${glory}`,
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${andNow}`,
      ]);
    } else if (seasonWeek === 6 && dayOfWeek === 1) {
      // Sun of Fathers evening
      apostMain = apostMain.concat([
        vespersTriodionData["aposticha"][6],
        vespersTriodionData["aposticha"][9],
      ]);
      apostVerses = apostVerses.concat([
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${glory}`,
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][7]}</div>${andNow}`,
      ]);
    } else {
      apostMain = apostMain.concat(vespersTriodionData["aposticha"][6]);
      apostVerses = apostVerses.concat(
        `<div class="rubric">Tone ${vespersTriodionData["aposticha"][4]}</div>${gloryAndNow}`,
      );
    }
  } else if (
    season === "Forelent" &&
    (dayData["class"] >= 10 || (seasonWeek < 3 && dayData["class"] >= 8)) &&
    "aposticha_verses" in vespersMenaionData
  ) {
    apostVerses = vespersMenaionData["aposticha_verses"];
  } else if (vespersTriodionData != undefined) {
    // use weekday if triodion day
    if (dayOfWeek === 6 && season === "Forelent" && seasonWeek < 3)
      apostVerses = vespersData["aposticha_dead"];
    else if ("aposticha_verses" in vespersTriodionData)
      apostVerses = vespersTriodionData["aposticha_verses"];
    else apostVerses = vespersData["aposticha"];
  } else if (
    "aposticha_verses" in vespersMenaionData &&
    !("additional_aposticha" in vespersMenaionData)
  ) {
    apostVerses = vespersMenaionData["aposticha_verses"];
    if ("special_aposticha" in vespersMenaionData) isGreatVespers = true;
  } else if (prePostFeast != "") {
    apostVerses = (
      await getData(
        `${address}\\menaion\\${dayData[prePostFeast]}_vespers.json`,
      )
    )["aposticha_verses"];
  } else if (dayOfWeek === 6) apostVerses = vespersData["aposticha_dead"];
  else apostVerses = vespersData["aposticha"];

  aposticha = `<div class="subhead">Aposticha</div><br>`;
  if (season === "EasterWeek" && dayOfWeek > 0) {
    apostMain = await getData(
      `${address}\\triodion\\EasterWeek\\00_major.json`,
    );
    const apostOcto = (
      await getData(`${address}\\octoechos\\${glas}\\0_vespers.json`)
    )["aposticha"][1];
    if (dayData["class"] >= 8) {
      const apostMen = vespersMenaionData["aposticha"];
      apostVerses = apostMain["aposticha_verses"].concat([
        `<div class="rubric">Tone ${apostMen[apostMen.length - 3]}</div>${glory}`,
        `<div class="rubric">Tone ${apostMain["aposticha"][0]}</div>${andNow}`,
      ]);
      apostMain = apostMain["aposticha"]
        .slice(0, 5)
        .concat(apostMen[apostMen.length - 1])
        .concat(apostMain["aposticha"][5]);
    } else {
      apostVerses = apostMain["aposticha_verses"].concat([gloryAndNow]);
      apostMain = apostMain["aposticha"];
    }

    aposticha += `
            <div class="rubric">Tone ${glas}</div>
            ${apostOcto}<br><br>
            <div class="rubric">Tone ${apostMain[0]}</div>
            `;
    for (let [i, stychera] of apostMain.slice(1, 10).entries()) {
      aposticha += `<i>${apostVerses[i]}</i> <br><br>${stychera}`;
      if (i < apostMain.length - 2) aposticha += "<br><br>";
    }
    aposticha += ` <span class="redtext">(3)</span><br><br>`;
    if (vespersTriodionData && "aposticha_rubric" in vespersTriodionData)
      aposticha += `<div class="rubric">${vespersTriodionData["aposticha_rubric"]}</div>`;
  } else if (season === "Pentecost" && !(seasonWeek === 1 && dayOfWeek === 0)) {
    aposticha += `
            <div class="rubric">Tone ${apostMain[0]}</div>
            `;
    for (let [i, stychera] of apostMain.slice(1, apostMain.length).entries()) {
      aposticha += `${stychera}<br><br>`;
      if (i < apostMain.length - 2)
        aposticha += `<i>${apostVerses[i]}</i><br><br>`;
    }
  } else if (
    !isGreatVespers &&
    prePostFeast === "" &&
    (vespersTriodionData === undefined ||
      (season === "Forelent" && seasonWeek === 2 && dayOfWeek === 6))
  ) {
    // weekday or Saturday for the dead
    apostMain = vespersOctoechosData["aposticha"];
    aposticha += `
            <div class="rubric">Tone ${glas}</div>
            ${apostMain[1]}<br><br>
            <i>${apostVerses[0]}</i><br><br>
            ${apostMain[2]}<br><br>
            <i>${apostVerses[1]}</i><br><br>
            ${apostMain[3]}<br><br>
            `;

    if (
      "aposticha" in vespersMenaionData ||
      "additional_aposticha" in vespersMenaionData
    ) {
      aposticha = await makeGloryAposticha(
        aposticha,
        vespersMenaionData,
        dayOfWeek,
      );
    } else {
      aposticha += `<i>${gloryAndNow}</i><br><br>${apostMain[5]}<br><br>`;
    }
  } else if (useSunday) {
    // Sunday
    apostMain = vespersOctoechosData["aposticha"];
    aposticha += `
            <div class="rubric">Tone ${glas}</div>
            ${apostMain[1]}<br><br>
            <i>${apostVerses[0]}</i><br><br>
            ${apostMain[2]}<br><br>
            <i>${apostVerses[1]}</i><br><br>
            ${apostMain[3]}<br><br>
            <i>${apostVerses[2]}</i><br><br>
            ${apostMain[4]}<br><br>
            `;

    if (
      "aposticha" in vespersMenaionData &&
      (vespersTriodionData === undefined || dayData["class"] >= 8)
    ) {
      // day with non-zero aposticha
      const apostMen = vespersMenaionData["aposticha"];
      var foundGloria = false;
      var foundNow = false;
      var tone;
      for (let stychera of apostMen) {
        if (!isNaN(parseInt(stychera[0]))) {
          // this is tone indication
          tone = stychera;
          continue;
        }

        if (stychera in gloriaDict) {
          foundGloria = true;
          if (stychera === "gn" || stychera === "n") {
            if (
              "special_rubric" in dayData &&
              dayData["special_rubric"] === "3 hierarchs"
            )
              break;
            foundNow = true;
          }
          aposticha += `<div class="rubric">Tone ${tone}</div>`;
          aposticha += gloriaDict[stychera] + "<br><br>";
          continue;
        }
        if (foundGloria) aposticha += stychera + "<br><br>";
      }
      if (
        !foundNow &&
        (vespersTriodionData === undefined ||
          vespersMenaionData["aposticha"][2] ===
            vespersTriodionData["aposticha"][2])
      ) {
        const theotokion = (
          await getData(`${address}\\octoechos\\${tone}\\0_vespers.json`)
        )["aposticha"][6];
        aposticha += `<i>${andNow}</i><br><br>${theotokion}<br><br>`;
      } else if (!foundNow && vespersTriodionData != undefined) {
        aposticha += `<div class="rubric">Tone ${vespersTriodionData["aposticha"][0]}</div>`;
        const theotokion = vespersTriodionData["aposticha"][2];
        aposticha += `<i>${andNow}</i><br><br>${theotokion}<br><br>`;
      }
    } else if (
      vespersTriodionData != undefined &&
      "aposticha" in vespersTriodionData
    ) {
      // Sunday of Triodion
      const tone = vespersTriodionData["aposticha"][0];
      aposticha += `<div class="rubric">Tone ${tone}</div>`;
      if (vespersTriodionData["aposticha"][1] === "gn") {
        aposticha += `<i>${gloryAndNow}</i><br><br>${vespersTriodionData["aposticha"][2]}<br><br>`;
      } else {
        aposticha += `<i>${glory}</i><br><br>${vespersTriodionData["aposticha"][2]}<br><br>`;
        if (prePostFeast === "") {
          const theotokion = (
            await getData(`${address}\\octoechos\\${tone[0]}\\0_vespers.json`)
          )["aposticha"][6];
          aposticha += `<i>${andNow}</i><br><br>${theotokion}<br><br>`;
        } else {
          const apostMen = vespersMenaionData["aposticha"];
          aposticha += `<div class="rubric">Tone ${apostMen[apostMen.length - 3]}</div>`;
          aposticha += `<i>${andNow}</i><br><br>${apostMen[apostMen.length - 1]}<br><br>`;
        }
      }
    } else if ("additional_aposticha" in vespersMenaionData) {
      // assume that additional aposticha is extension of Glory rather than contraction of aposticha =>
      // say them also on Sunday
      aposticha = await makeGloryAposticha(
        aposticha,
        vespersMenaionData,
        dayOfWeek,
      );
    } else {
      aposticha += `<i>${gloryAndNow}</i><br><br>${apostMain[6]}<br><br>`;
    }
  } else if (season === "HolyWeek" && dayOfWeek > 0) {
    // weekdays of Holy Week, all their own way
    apostMain = vespersTriodionData["aposticha"];
    if (dayOfWeek === 1) {
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <div class="rubric">Tone ${apostMain[2]}</div>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[3]}<br><br>
                <div class="rubric">Tone ${apostMain[4]}</div>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[5]}<br><br>
                <div class="rubric">Tone ${apostMain[0]}</div>
                <i>${glory}</i><br><br>
                ${apostMain[1]}<br><br>
                <div class="rubric">Tone ${apostMain[2]}</div>
                <i>${andNow}</i><br><br>
                ${apostMain[3]}<br><br>
                `;
    } else if (dayOfWeek === 2) {
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[1]}<br><br>
                <div class="rubric">Tone ${apostMain[2]}</div>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[3]}<br><br>
                <i>${gloryAndNow}</i><br><br>
                ${apostMain[5]}<br><br>
                `;
    } else if (dayOfWeek === 3) {
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[2]}<br><br>
                <div class="rubric">Tone ${apostMain[3]}</div>
                <i>${gloryAndNow}</i><br><br>
                ${apostMain[5]}<br><br>
                `;
    } else if (dayOfWeek === 4) {
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[2]}<br><br>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[3]}<br><br>
                <div class="rubric">Tone ${apostMain[4]}</div>
                <i>${gloryAndNow}</i><br><br>
                ${apostMain[6]}<br><br>
                `;
    } else if (dayOfWeek === 5) {
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[2]}<br><br>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[3]}<br><br>
                <i>${apostVerses[2]}</i><br><br>
                ${apostMain[4]}<br><br>
                <i>${glory}</i><br><br>
                ${apostMain[3]}<br><br>
                <div class="rubric">Tone ${apostMain[5]}</div>
                <i>${andNow}</i><br><br>
                ${apostMain[7]}<br><br>
                `;
    } else if (dayOfWeek === 6) {
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[2]}<br><br>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[3]}<br><br>
                <i>${apostVerses[2]}</i><br><br>
                ${apostMain[4]}<br><br>
                <div class="rubric">Tone ${apostMain[5]}</div>
                <i>${gloryAndNow}</i><br><br>
                ${apostMain[7]}<br><br>
                `;
    }
  } else if (
    vespersTriodionData != undefined &&
    season != "PostPentecost" &&
    !(
      season === "Forelent" &&
      ((dayData["class"] >= 8 && seasonWeek < 3) || dayData["class"] >= 10)
    )
  ) {
    // triodion weekday
    apostMain = vespersTriodionData["aposticha"];
    if (
      apostMain.length >= 4 &&
      season === "Lent" &&
      !isNaN(parseInt(apostMain[2][0]))
    ) {
      // fist sticheron is not repeated
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <div class="rubric">Tone ${apostMain[2]}</div>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[3]}<br><br>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[4]}<br><br>
                `;
    } else if (apostMain.length > 2) {
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[1]}</i><br><br>
                ${apostMain[2]}<br><br>
                `;
    } else {
      // Sat
      const apostOcto = (
        await getData(
          `${address}\\octoechos\\${glas}\\${dayOfWeek}_vespers.json`,
        )
      )["aposticha"];
      aposticha += `
                <div class="rubric">Tone ${apostMain[0]}</div>
                ${apostMain[1]}<br><br>
                <i>${apostVerses[0]}</i><br><br>
                ${apostMain[1]}<br><br>
                <div class="rubric">Tone ${apostOcto[0]}</div>
                <i>${apostVerses[1]}</i><br><br>
                ${apostOcto[2]}<br><br>
                `;
      if (
        !(
          "aposticha" in vespersMenaionData ||
          "additional_aposticha" in vespersMenaionData
        )
      ) {
        // see triodion p 205 of pdf (ca of the book) on what to get for presanctified on Fri
        // (muchenychen - because other 3 are used at ps140, and, at glory, mertven)
        // Dol p404 agrees.
        aposticha += `
                        <i>${glory}</i><br><br>
                        ${apostOcto[3]}<br><br>
                        <i>${andNow}</i><br><br>
                        ${apostOcto[5]}<br><br>`;
        return aposticha;
      }
    }
    if (
      season === "Forelent" &&
      seasonWeek === 3 &&
      dayOfWeek === 6 &&
      prePostFeast != "" &&
      dayData[prePostFeast] === "02//02"
    ) {
      // pre/post-feast of Hypapante
      const apostMen = vespersMenaionData["aposticha"];
      aposticha += `
        <div class="rubric">Tone ${apostMain[3]}</div>
        <i>${glory}</i><br><br>${apostMain[5]}<br><br>
        <div class="rubric">Tone ${apostMen[apostMen.length - 3]}</div>
        <i>${andNow}</i><br><br>${apostMen[apostMen.length - 1]}<br><br>`;
    } else if (prePostFeast != "") {
      const apostMen = vespersMenaionData["aposticha"];
      aposticha += `<div class="rubric">Tone ${apostMen[apostMen.length - 3]}</div>`;
      aposticha += `<i>${gloryAndNow}</i><br><br>${apostMen[apostMen.length - 1]}<br><br>`;
    } else if (
      dayData["class"] >= 8 &&
      season === "Forelent" &&
      seasonWeek === 3 &&
      dayOfWeek === 6
    ) {
      // poly on Sat of cheesfare
      aposticha += `
                    <div class="rubric">Tone ${vespersMenaionData["aposticha"][0]}</div>
                    <i>${vespersMenaionData["aposticha_verses"][0]}</i><br><br>
                    ${vespersMenaionData["aposticha"][1]}<br><br>
                    <div class="rubric">Tone ${apostMain[3]}</div>
                    <i>${glory}</i><br><br>
                    ${apostMain[5]}<br><br>
                    <i>${andNow}</i><br><br>
                    ${apostMain[7]}<br><br>`;
    } else if (
      "aposticha" in vespersMenaionData ||
      "additional_aposticha" in vespersMenaionData
    ) {
      aposticha = await makeGloryAposticha(
        aposticha,
        vespersMenaionData,
        dayOfWeek,
        dayData["class"],
      );
    } else {
      let i = apostMain.length - 1;
      if (i === 2 && apostMain[1] != "g") {
        // wed of Lent, only 2 stichera provided, so we need to find a theotokion
        const theotokion = (
          await getData(
            `${address}\\octoechos\\${apostMain[0][0]}\\${dayOfWeek}_vespers.json`,
          )
        )["aposticha"][5];
        aposticha += `<i>${gloryAndNow}</i><br><br>${theotokion}<br><br>`;
      } else if (i === 2 && apostMain[1] === "g") {
        const theotokion = (
          await getData(
            `${address}\\octoechos\\${apostMain[0][0]}\\${dayOfWeek}_vespers.json`,
          )
        )["aposticha"][5];
        aposticha += `<i>${andNow}</i><br><br>${theotokion}<br><br>`;
      } else if (season === "Lent" && seasonWeek === 4 && dayOfWeek === 4) {
        // wed of Cross-veneration week, more apost than usual
        const theotokion = (
          await getData(
            `${address}\\octoechos\\${apostMain[2][0]}\\${dayOfWeek}_vespers.json`,
          )
        )["aposticha"][5];
        aposticha += `<i>${gloryAndNow}</i><br><br>${theotokion}<br><br>`;
      } else {
        let separateGlory = false;
        while (i > 0) {
          if (!isNaN(parseInt(apostMain[i][0]))) break;
          if (apostMain[i] === "n") separateGlory = true;
          i -= 1;
        }
        if (i != 0) {
          if (apostMain[i] != apostMain[0])
            aposticha += `<div class="rubric">Tone ${apostMain[i]}</div>`;
        }
        i = apostMain.length - 1;
        if (separateGlory) {
          aposticha += `<i>${glory}</i><br><br>
                         ${apostMain[i - 2]}<br><br>
                        <i>${andNow}</i><br><br>
                        ${apostMain[i]}<br><br>`;
        } else {
          aposticha += `<i>${gloryAndNow}</i><br><br>
                         ${apostMain[i]}<br><br>`;
        }
      }
    }
  } else {
    // great vespers outside Sunday
    const apostMen = vespersMenaionData["aposticha"];
    var verse_i = 0;
    var foundNow = false;
    var tone;
    for (let stychera of apostMen) {
      if (!isNaN(parseInt(stychera[0]))) {
        // this is tone indication
        tone = stychera[0];
        aposticha += `<div class="rubric">Tone ${stychera}</div>`;
        continue;
      }

      if (stychera in gloriaDict) {
        if (stychera === "gn" || stychera === "n") foundNow = true;
        aposticha += gloriaDict[stychera] + "<br><br>";
        continue;
      }

      aposticha += stychera + "<br><br>";
      if (verse_i < apostVerses.length) {
        aposticha += `<i>${apostVerses[verse_i]}</i><br><br>`;
        verse_i += 1;
      }
    }
    if (!foundNow) {
      // assumption: can be only after Glory
      const theotokion = (
        await getData(`${address}\\octoechos\\${tone}\\0_vespers.json`)
      )["aposticha"][6];
      aposticha += `<i>${andNow}</i><br><br>${theotokion}<br><br>`;
    }
  }

  return aposticha;
}

export function frameReadings(readings) {
  var instruction = document.querySelector(
    'input[name="readingsChoice"]:checked',
  )?.value;
  if (instruction != "hide" && Array.isArray(readings)) {
    var text = `<div class="subhead">Readings</div><br>
                <div class="rubric">
                    The text from Bible Gateway given below might not fully correspond to the liturgical readings,
                    as the beginnings and ends in those are usually adapted to the context.<br>
                    Note also that if a single reading consists of several passages, below it will be represented as several readings.<br>
                    We omit the dialogue with a priest and the titles of readings for the moment.<br><br>
                </div>`;
    for (let reading of readings) {
      text += `
                <div class="rubric">
                    <b>${reading}</b>
                </div>
                <iframe
              src="https://www.biblegateway.com/passage/?search=${reading}&version=NRSVCE&interface=mobile"
              width="100%"
              height="500"
              style="border: none;">
            </iframe>
            <br><br>
            `;
    }
  } else if (instruction === "hide" && Array.isArray(readings)) {
    var text = `
            <div class="subhead">Readings</div><br>
            <i>${Array.from(readings.entries().map((i) => `(${1 + i[0]}) ${i[1]}`)).join(", ")}</i>
            <br><br>`;
  } else {
    // just a str
    var text = `
            <div class="subhead">Readings</div><br>
            <i>${readings}</i>
            <br><br>`;
  }
  return text;
}

function makeReadings(
  vespersMenaionData,
  priest,
  dayOfWeek,
  ekteniaData,
  priestOrDeacon,
) {
  var text = "";
  if (!vespersMenaionData) return text;
  if (vespersMenaionData && "readings" in vespersMenaionData)
    text += frameReadings(vespersMenaionData["readings"]);

  if ("second_prokimenon" in vespersMenaionData) {
    text += `<div class="subhead">Prokimenon</div><br>
            ${arrangeProkimenon(vespersMenaionData["second_prokimenon"])}<br>`;
  }
  if ("second_reading" in vespersMenaionData) {
    text += frameReadings(vespersMenaionData["second_reading"]);
  }
  if ("epistle" in vespersMenaionData) {
    const epistleData = vespersMenaionData["epistle"];
    if (epistleData.length === 2) {
      text += `<div class="subhead">Prokimenon</div><br>
                ${arrangeProkimenon(epistleData[0])}<br>`;
    }
    text += frameReadings(epistleData[epistleData.length - 1]);
  }
  if ("gospel" in vespersMenaionData) {
    const gospelData = vespersMenaionData["gospel"];
    if (gospelData.length === 2) {
      text += `<div class="subhead">Alleluia</div><br>`;
      const alleluia = `Alleluia <span class="redtext">(3 or more, according to the chosen melody)</span>`;
      text += `<div class="rubric">Tone ${gospelData[0][0]}</div>`;
      text += `${alleluia}<br>`;
      for (let verse of gospelData[0].slice(1, gospelData[0].length)) {
        text += `<span class="redtext">v.</span> ${verse} <br>
                    <span class="redtext">${functionNames["choir_present"]}</span> ${alleluia}<br>`;
      }
      text += "<br>";
    }
    text += frameReadings(gospelData[gospelData.length - 1]);
  }
  if ("troparia_and_readings" in vespersMenaionData) {
    const moreReadings = vespersMenaionData["troparia_and_readings"];
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const isHolySaturday =
      "prokimenon" in vespersMenaionData &&
      vespersMenaionData["prokimenon"].length === 0;
    var i = 0;
    var iMax = 4;
    if (isHolySaturday) iMax -= 1;
    for (let trops of moreReadings.slice(0, iMax)) {
      i += 1;
      if (isNaN(parseInt(trops[0]))) {
        // not a tone indication-> readings
        text += frameReadings(trops);
        continue;
      }
      text += `<div class="rubric">Tone ${trops[0]}</div>`;
      text += `<div class="rubric">The troparion and verses are proclaimed by a reader or a priest.</div>`;
      text += `${trops[1]} ${trops[2]}<br><br>`;
      text += `<span class="redtext">${functionNames["choir_present"]}</span> ${trops[2]}<br><br>`;
      for (let verse of trops.slice(3, trops.length)) {
        text += `<span class="redtext">v.</span> ${verse} <br><br><span class="redtext">${functionNames["choir_present"]}</span> ${trops[2]}<br><br>`;
      }
      if (trops[1] != "") {
        text += `<span class="redtext">v.</span> ${gloryAndNow} <br><br><span class="redtext">${functionNames["choir_present"]}</span> ${trops[2]}<br><br>`;
        text += `<span class="redtext">v.</span> ${trops[1]} <br><br><span class="redtext">${functionNames["choir_present"]}</span> ${trops[2]}<br><br>`;
      }
    }
    if (priest === "1") {
      text += `${makeEktenia(ekteniaData["small"], priestOrDeacon)}<br><br>`;
      if (isWeekday)
        text += `<br><div class="rubric">Trisagion is sung here.</div><br>`;
    } else {
      text += `${LHM} <span class="redtext">(3)</span><br>${gloryAndNow}<br><br>`;
    }
    if (isHolySaturday) {
      text += `${moreReadings[i]} <span class="redtext">(3)</span><br><br>`;
      i += 1;
    }

    text += `<div class="subhead">Epistle prokimenon</div><br>`;
    var trops = moreReadings[i];
    text += `<div class="rubric">Tone ${trops[0]}</div>`;
    text += `${trops[1]}* ${trops[2]}<br><br>`;
    for (let verse of trops.slice(3, trops.length)) {
      text += `<span class="redtext">v.</span> ${verse} <br><br><span class="redtext">${functionNames["choir_present"]}</span> ${trops[1]}* ${trops[2]}<br><br>`;
    }
    text += `<span class="redtext">v.</span> ${trops[1]} <br><br><span class="redtext">${functionNames["choir_present"]}</span> ${trops[2]}<br><br>`;

    text += `<div class="subhead">Epistle</div><br>`;
    i += 1;
    if (isWeekday) {
      text += frameReadings(moreReadings[i][0]);
    } else {
      text += frameReadings(moreReadings[i][1]);
    }

    i += 1;
    trops = moreReadings[i];
    var alleluia = `Alleluia <span class="redtext">(3 or more, according to the chosen melody)</span>`;

    if (isHolySaturday) {
      text += `<div class="subhead">Gospel Prokimenon</div><br>`;
      alleluia = trops[1];
      trops.splice(1, 1);
    } else {
      text += `<div class="subhead">Alleluia</div><br>`;
    }

    text += `<div class="rubric">Tone ${trops[0]}</div>`;
    text += `${alleluia}<br><br>`;
    for (let verse of trops.slice(1, trops.length)) {
      text += `<span class="redtext">v.</span> ${verse} <br><br><span class="redtext">${functionNames["choir_present"]}</span> ${alleluia}<br><br>`;
    }

    text += `<div class="subhead">Gospel</div><br>`;
    i += 1;
    if (isWeekday) {
      text += frameReadings(moreReadings[i][0]);
    } else {
      text += frameReadings(moreReadings[i][1]);
    }
  }
  return text;
}

export function arrangeProkimenon(prokData) {
  var asterisk = "*";
  if (prokData[2] === "") asterisk = "";
  var prokimenon = `
        <div class="rubric">Tone ${prokData[0]}</div>
        <span class="redtext">${functionNames["choir_present"]}</span> ${prokData[1]}${asterisk} ${prokData[2]}<br>`;
  for (let verse of prokData.slice(3)) {
    prokimenon += `<span class="redtext">v.</span> ${verse}<br><span class="redtext">${functionNames["choir_present"]}</span> ${prokData[1]}${asterisk} ${prokData[2]}<br>`;
  }
  if (prokData[2] != "") {
    prokimenon += `
            <span class="redtext">v.</span> ${prokData[1]} <br><span class="redtext">${functionNames["choir_present"]}</span> ${prokData[2]}<br>`;
  }
  return prokimenon;
}

async function makeProkimenon(
  dayOfWeek,
  vespersData,
  priest,
  priestOrDeacon,
  dayData,
  vespersMenaionData,
  priestlyExclamationsData,
  vespersTriodionData,
  isEasterWeek,
) {
  if (dayData["class"] === 14) return ""; // Holy Sat
  var prokimenon = `<div class="subhead">Prokimenon</div><br>`;
  if (priest === "1") {
    prokimenon += `
        ${priestOrDeacon} ${priestlyExclamationsData["attentive"]}<br>
        ${priestlyExclamationsData["peace"]}<br>
        ${priestOrDeacon} ${priestlyExclamationsData["wisdom"]} ${priestlyExclamationsData["stand"]}<br><br>`;
  }
  var prokData;
  // Great prokimenon is used on days after great feasts, unless it's a Saturday evening when a Sunday prok is used.
  // It should be added into menaion vespers files.
  // If the feast falls on a Saturday, the great prokimenon is moved to the feast. It should be duplicated
  // in the files for now.
  if (
    "special_prokimenon_index" in vespersMenaionData &&
    ((dayOfWeek != 0 && dayData["class"] < 12) ||
      (dayData["class"] === 12 && dayOfWeek === 6))
  ) {
    prokData = (
      await getData(`${address}\\horologion\\special_prokimena.json`)
    )[vespersMenaionData["special_prokimenon_index"]];
  } else if (isEasterWeek) {
    prokData = (
      await getData(`${address}\\horologion\\special_prokimena.json`)
    )[dayOfWeek - 1];
  } else if (
    vespersTriodionData != undefined &&
    "special_prokimenon_index" in vespersTriodionData
  ) {
    prokData = (
      await getData(`${address}\\horologion\\special_prokimena.json`)
    )[vespersTriodionData["special_prokimenon_index"]];
  } else if (
    vespersTriodionData != undefined &&
    "prokimenon" in vespersTriodionData
  ) {
    prokData = vespersTriodionData["prokimenon"];
  } else {
    prokData = vespersData["prokimenon"][dayOfWeek];
  }
  prokimenon += arrangeProkimenon(prokData);
  return prokimenon;
}

function makeHymnOfLight(
  priest,
  isEntrance,
  priestPrayers,
  wisdom,
  vespersData,
) {
  if (!isEntrance || priest === "0") {
    document.getElementById("hymn_of_light").innerHTML = `
        <div class="subhead">Hymn of light</div><br>
        ${vespersData["hymn_of_light"]}`;
  } else {
    document.getElementById("hymn_of_light").innerHTML = `
         <div class="subhead">Entrance</div><br>
         ${priestPrayers["entry"]}<br>
         ${wisdom}<br><br>
         <div class="subhead">Hymn of light</div><br>
         ${vespersData["hymn_of_light"]}`;
  }
}

function countStichera(sticheras) {
  if (sticheras === undefined || !("ps140" in sticheras)) return [0, 0];
  sticheras = sticheras["ps140"];

  var numStycheras = 0;
  var numSetsStycheras = 0;

  var last_i = -1;
  for (let [i, element] of sticheras.entries()) {
    if (element in gloriaDict) {
      if (last_i === i - 1) {
        // prev element was the tone for glory/ glory and now
        numSetsStycheras -= 1;
      }
      break;
    }
    if (typeof element === "string" && isNaN(parseInt(element[0])))
      numStycheras += 1;
    if (!isNaN(parseInt(element[0]))) {
      numSetsStycheras += 1;
      last_i = i;
    }
  }
  return [numStycheras, numSetsStycheras];
}

async function makePsalm140(
  dayOfWeek,
  season,
  seasonWeek,
  glas,
  isGreatVespers,
  vespersData,
  vespersMenaionData,
  vespersOctoechosData,
  vespersTriodionData,
  dayData,
  specialSundayName,
) {
  var prePostFeast = "";
  if ("forefeast" in dayData) prePostFeast = "forefeast";
  else if ("postfeast" in dayData) prePostFeast = "postfeast";

  const psalm140refrain = vespersData["psalm140refrain"];
  var psalm140etc = await readPsalmsFromNumbers([140, 141, 129, 116]);

  // split by lines - to make verses or insert stichera
  var psalm140split = psalm140etc[1].split("•");
  var psalm141split = psalm140etc[3].split("•");
  var psalm129split = psalm140etc[5].split("•");
  var psalm116split = psalm140etc[7].split("•");

  // format first verses
  psalm140split[2] =
    "<b>" +
    psalm140split[0].split("*")[0] +
    psalm140refrain +
    "* " +
    psalm140split[0] +
    psalm140refrain +
    "</b><br><b>" +
    psalm140split[1] +
    psalm140refrain +
    "</b><br>" +
    psalm140split[2];
  psalm140etc[1] = psalm140split.splice(2).join("•");

  const psalm140menaionStycheras = vespersMenaionData["ps140"];

  // decide how to arrange stychera
  var [numStycheras, numSetsMenaionStycheras] =
    countStichera(vespersMenaionData);
  var [numTriodionStycheras, numSetsTriodionStycheras] =
    countStichera(vespersTriodionData);

  var stycheraScheme;
  var stycheras;
  var psalm140OctoechosStycheras;

  var forceNumSticheras;
  if (season === "EasterWeek" && seasonWeek === 1 && dayOfWeek === 0) {
    // holy Sat
    forceNumSticheras = 8;

    stycheras = vespersOctoechosData["ps140"]
      .slice(0, 4)
      .concat([vespersOctoechosData["aposticha"][1]])
      .concat(vespersTriodionData["ps140"]);
    numStycheras = 7;
    stycheraScheme = Array(numStycheras).fill(1);
    stycheraScheme[4] = 2;
  } else if (season === "EasterWeek" && dayData["class"] === 8) {
    // polyeleos in EW, rubrics from Pochaiv Menaion st George
    forceNumSticheras = 6;
    theotokiaData = (
      await getData(`${address}\\octoechos\\${glas}\\stychera_theotokia.json`)
    )[0];
    stycheras = vespersOctoechosData["ps140"]
      .slice(0, 4)
      .concat(vespersMenaionData["ps140"])
      .concat(["n", vespersOctoechosData["ps140"][0], theotokiaData]);
    numStycheras = 6;
    stycheraScheme = Array(numStycheras).fill(1);
  } else if (season === "EasterWeek") {
    forceNumSticheras = 6;

    stycheras = vespersOctoechosData["ps140"];
    stycheras.splice(7, 0, "g");
    numStycheras = 6;
    stycheraScheme = Array(numStycheras).fill(1);
  } else if (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 0) {
    // Pentecost Sunday
    stycheras = psalm140menaionStycheras;
    forceNumSticheras = 10;
    stycheraScheme = [2, 1, 1, 2, 1, 1, 1, 1];
  } else if (dayData["class"] === 12) {
    stycheras = psalm140menaionStycheras;
    if (
      vespersTriodionData != undefined &&
      "lytia" in vespersTriodionData &&
      season != "PostPentecost"
    )
      forceNumSticheras = 10;
    else forceNumSticheras = 8;
    stycheraScheme = Array(numStycheras).fill(
      Math.floor(forceNumSticheras / numStycheras),
    );
    for (let i = 0; i < forceNumSticheras % numStycheras; i++)
      stycheraScheme[i] += 1;
  } else if (
    season === "PostPentecost" &&
    dayData["class"] === 11 &&
    dayOfWeek != 0 &&
    vespersTriodionData != undefined
  ) {
    // compassion
    stycheras = psalm140menaionStycheras;
    if (
      vespersTriodionData != undefined &&
      "six stichera" in vespersTriodionData
    )
      forceNumSticheras = 6;
    else forceNumSticheras = 8;
    stycheraScheme = Array(numStycheras).fill(
      Math.floor(forceNumSticheras / numStycheras),
    );
    for (let i = 0; i < forceNumSticheras % numStycheras; i++)
      stycheraScheme[i] += 1;
  } else if (season === "Pentecost" && seasonWeek === 2 && dayOfWeek === 0) {
    // myrrh bearers kinda unique
    stycheras = vespersOctoechosData["ps140"]
      .slice(0, 5)
      .concat(vespersTriodionData["ps140"]);
    numStycheras = 10;
    stycheraScheme = Array(numStycheras).fill(1);
  } else if (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 0) {
    // Fathers of Nicaea
    if (dayData["class"] < 8) {
      const prePostFeastData = await getData(
        `${address}\\triodion\\${season}\\44_vespers.json`,
      );
      stycheras = vespersOctoechosData["ps140"]
        .slice(0, 4)
        .concat(prePostFeastData["ps140"].slice(0, 4))
        .concat(vespersTriodionData["ps140"]);
    }
    numStycheras = 10;
    stycheraScheme = Array(10).fill(1);
  } else if (season === "Pentecost" && seasonWeek === 8 && dayOfWeek === 0) {
    // all saints
    stycheras = vespersOctoechosData["ps140"]
      .slice(0, 5)
      .concat(vespersTriodionData["ps140"]);
    numStycheras = 8;
    stycheraScheme = Array(4).fill(1).concat([2, 2, 1, 1]);
  } else if (season === "Pentecost" && seasonWeek === 4 && dayOfWeek === 0) {
    // samaritan is within mid-Pentecost
    if (dayData["class"] < 8) {
      const prePostFeastData = await getData(
        `${address}\\triodion\\${season}\\23_vespers.json`,
      );
      stycheras = vespersOctoechosData["ps140"]
        .slice(0, 5)
        .concat(prePostFeastData["ps140"].slice(0, 4))
        .concat(vespersTriodionData["ps140"]);
    } else {
      // Dol prescribes to double Triodion stichera instaead of using Sunday.
      // Menaion (May 8) says to use Sunday + triodion. This is the way here.
      stycheras = vespersOctoechosData["ps140"]
        .slice(0, 4)
        .concat(vespersTriodionData["ps140"].slice(0, 5)) // 5 because there is extra tone
        .concat(vespersMenaionData["ps140"].slice(0, 4))
        .concat(vespersTriodionData["ps140"].slice(5, 8));
    }
    numStycheras = 3 + 3 + 3;
    stycheraScheme = Array(6).fill(1).concat([2, 1, 1]);
  } else if (
    season === "Pentecost" &&
    dayOfWeek === 0 &&
    dayData["class"] >= 8
  ) {
    // Dol prescribes to double Triodion stichera instaead of using Sunday.
    // Menaion (May 8) says to use Sunday + triodion. This is the way here.
    stycheras = vespersOctoechosData["ps140"]
      .slice(0, 4)
      .concat(vespersTriodionData["ps140"].slice(0, 4))
      .concat(vespersMenaionData["ps140"].slice(0, 4))
      .concat(vespersTriodionData["ps140"].slice(4, 7));
    numStycheras = 3 + 3 + 3;
    stycheraScheme = Array(6).fill(1).concat([2, 1, 1]);
  } else if (
    season === "Pentecost" &&
    dayOfWeek != 0 &&
    dayData["class"] >= 8
  ) {
    const isLeaveTaking =
      (seasonWeek != 3 && dayOfWeek === 6) ||
      (seasonWeek === 3 && dayOfWeek === 2);
    var lastidx = 4; // how many triodion elements to take in
    if (isLeaveTaking) {
      vespersTriodionData = await getData(
        `${address}\\triodion\\${season}\\${seasonWeek - 1}0_vespers.json`,
      );
    }
    if (isLeaveTaking && seasonWeek === 4) lastidx += 1; // 2 tones
    stycheras = vespersTriodionData["ps140"]
      .slice(0, lastidx)
      .concat(psalm140menaionStycheras);
    if (!isLeaveTaking) {
      stycheras = stycheras.concat(vespersTriodionData["ps140"].slice(4, 7));
      stycheras.splice(stycheras.length - 3, 1, "n"); // replace gn by g
    }
    if (numStycheras === 6 && numSetsMenaionStycheras === 2)
      forceNumSticheras = 7;
    else forceNumSticheras = 5; // for meanaion only
    stycheraScheme = Array(numStycheras).fill(
      Math.floor(forceNumSticheras / numStycheras),
    );
    for (let i = 0; i < forceNumSticheras % numStycheras; i++)
      stycheraScheme[i] += 1;
    numStycheras += 3;
    forceNumSticheras += 3;
    stycheraScheme = Array(3).fill(1).concat(stycheraScheme);
  } else if (
    season === "Pentecost" &&
    ((seasonWeek === 3 && dayOfWeek === 3) ||
      (seasonWeek === 4 && dayOfWeek === 3))
  ) {
    // mid-Pentecost or leave-taking
    if (seasonWeek === 3) stycheras = vespersTriodionData["ps140"];
    else {
      stycheras = (
        await getData(`${address}\\triodion\\${season}\\23_vespers.json`)
      )["ps140"];
    }
    numStycheras = 3;
    stycheraScheme = Array(3).fill(2);
  } else if (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 5) {
    stycheras = (
      await getData(`${address}\\triodion\\${season}\\44_vespers.json`)
    )["ps140"];
    numStycheras = 5;
    stycheraScheme = [2, 1, 1, 1, 1];
  } else if (season === "Pentecost" && seasonWeek === 5 && dayOfWeek === 3) {
    // leave-taking of Easter
    stycheras = vespersTriodionData["ps140"];
    numStycheras = 6;
    stycheraScheme = Array(numStycheras).fill(1);
  } else if (season === "Pentecost" && seasonWeek === 6 && dayOfWeek === 6) {
    // all souls
    stycheras = vespersTriodionData["ps140"];
    stycheraScheme = Array(numStycheras).fill(1);
  } else if (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 1) {
    // Pentecost Monday
    stycheras = vespersTriodionData["ps140"];
    stycheraScheme = Array(numStycheras).fill(2);
  } else if (season === "Pentecost" && seasonWeek === 7 && dayOfWeek === 6) {
    // Pentecost Saturday
    stycheras = (
      await getData(
        `${address}\\triodion\\${season}\\${seasonWeek - 1}0_vespers.json`,
      )
    )["ps140"];
    stycheras.splice(8, 2);
    numStycheras = 6;
    stycheraScheme = Array(6).fill(1);
  } else if (season === "Pentecost" && dayOfWeek != 0) {
    const isLeaveTaking =
      seasonWeek != 5 &&
      ((seasonWeek != 3 && dayOfWeek === 6) ||
        (seasonWeek === 3 && dayOfWeek === 2));
    if (isLeaveTaking) {
      vespersTriodionData = (
        await getData(
          `${address}\\triodion\\${season}\\${seasonWeek - 1}0_vespers.json`,
        )
      )["ps140"];
      var lastidx = 4;
      if (seasonWeek === 4) lastidx += 1; // 2 tones
      if (numStycheras === 3) {
        stycheras = vespersTriodionData
          .slice(0, lastidx)
          .concat(psalm140menaionStycheras.slice(0, 4));
      } else if (numStycheras === 6) {
        stycheras = psalm140menaionStycheras.slice(0, 8);
      }
      if (dayOfWeek === 6) stycheras = stycheras.concat("g");
      else stycheras = stycheras.concat("gn");
      stycheras = stycheras.concat(
        vespersTriodionData.slice(
          vespersTriodionData.length - 2,
          vespersTriodionData.length,
        ),
      );
    } else {
      if (numStycheras === 3) {
        stycheras = vespersTriodionData["ps140"]
          .slice(0, 4)
          .concat(psalm140menaionStycheras);
      } else if (numStycheras === 6) {
        stycheras = psalm140menaionStycheras.slice(0, 8);
      }
      if (
        stycheras[stycheras.length - 3] === "g" ||
        stycheras[stycheras.length - 4] === "g"
      )
        stycheras = stycheras.concat("n");
      else if (vespersTriodionData["ps140"][4] === "g")
        stycheras = stycheras.concat("g"); // Fri after mid
      else stycheras = stycheras.concat("gn");
      stycheras = stycheras.concat(vespersTriodionData["ps140"].slice(5, 7));
      if (seasonWeek === 6 && dayOfWeek === 1) {
        // on fathers of Nicaea day, there is an additional one
        stycheras = stycheras.concat([
          "n",
          vespersTriodionData["ps140"][vespersTriodionData["ps140"].length - 1],
        ]);
      }
    }
    numStycheras = 6;
    stycheraScheme = Array(numStycheras).fill(1);
  } else if (season === "HolyWeek") {
    // this excludes Lazarus (below) and Palms (above)
    // all day have 6 sticheras, all from one book
    stycheras = vespersTriodionData["ps140"];
    stycheraScheme = Array(numStycheras).fill(Math.floor(6 / numStycheras));
    for (let i = 0; i < 6 % numStycheras; i++) stycheraScheme[i] += 1;
  } else if (season === "Lent" && seasonWeek === 5 && dayOfWeek === 4) {
    // Thu of Great canon. More stichera than ever
    stycheras = vespersTriodionData["ps140"];
    stycheraScheme = Array(numTriodionStycheras).fill(1);
    psalm116split = psalm116split
      .slice(0, 2)
      .concat(Array(7).fill(vespersTriodionData["additional_verse"]))
      .concat("");
    forceNumSticheras = 19;
    numStycheras = numTriodionStycheras;
  } else if (season === "Lent" && seasonWeek === 5 && dayOfWeek === 6) {
    // Sat of Akathist
    stycheras = vespersTriodionData["ps140"];
    stycheraScheme = [3, 3, 2];
    forceNumSticheras = 8;
    numStycheras = 3;
  } else if (
    season === "Lent" &&
    "no_kathisma" in dayData &&
    dayOfWeek > 0 &&
    dayOfWeek < 6
  ) {
    // March 26 on weekday of Lent
    stycheras = vespersTriodionData["ps140"].concat(psalm140menaionStycheras);
    // 3 tiod + 4 feast + 3 achrangel
    stycheraScheme = Array(3).fill(1).concat([2]).concat(Array(5).fill(1));
    forceNumSticheras = 10;
    numStycheras = numTriodionStycheras + numStycheras;
  } else if (season === "Lent" && seasonWeek === 6 && dayOfWeek === 6) {
    // Sat of Lazarus
    stycheras = vespersTriodionData["ps140"];
    stycheraScheme = [2, 1, 1, 1, 1];
    forceNumSticheras = 6;
    numStycheras = 5;
  } else if (dayOfWeek === 1 && season === "Lent" && dayData["class"] < 8) {
    // Monday in Lent
    var matinsStichera = (
      await getData(`${address}\\octoechos\\${glas}\\1_matins.json`)
    )["aposticha"].slice(1, 3);
    stycheras = vespersOctoechosData["aposticha"]
      .slice(0, 3)
      .concat(matinsStichera)
      .concat(vespersTriodionData["ps140"])
      .concat(psalm140menaionStycheras.slice(0, 4));
    if (psalm140menaionStycheras[4] === "gn") {
      // pre/post-feast
      stycheras = stycheras.concat(psalm140menaionStycheras.slice(4, 7));
    }
    stycheraScheme = Array(10).fill(1);
    numStycheras = 10;
    forceNumSticheras = 10;
  } else if (dayOfWeek === 1 && season === "Lent" && dayData["class"] === 8) {
    // Monday and polyeleos in Lent
    stycheras = vespersTriodionData["ps140"].concat(psalm140menaionStycheras);
    // 4 triodion, 6 feast
    stycheraScheme = [2, 1, 1, 2, 2, 2];
    numStycheras = 3 + 3;
    forceNumSticheras = 10;
  } else if (
    season === "Lent" &&
    seasonWeek === 1 &&
    dayOfWeek === 6 &&
    dayData["class"] < 8
  ) {
    // 1st Saturday of Lent
    stycheras = vespersOctoechosData["ps140"].concat(
      vespersTriodionData["ps140"],
    );
    if (stycheras.length === 11) {
      stycheraScheme = Array(6).fill(1);
      numStycheras = 6;
    } else if (stycheras.length === 10) {
      stycheraScheme = [2].concat(Array(4).fill(1));
      numStycheras = 5;
    }
  } else if (
    dayOfWeek > 1 &&
    dayOfWeek < 6 &&
    season === "Lent" &&
    dayData["class"] <= 8
  ) {
    // weekday of Lent (Tue-Fri)
    stycheras = vespersTriodionData["ps140"];
    // the requirement for triodion number comes from cross-veneration week where we don't use menaion stichera here
    if (numTriodionStycheras < 6) {
      // 2 saints: one is moved to matins
      // 6-saint: limit to 3 stichera
      // one 4-saint: not Glory on weekdays
      stycheras = stycheras.concat(psalm140menaionStycheras.slice(0, 4));
    }
    if (psalm140menaionStycheras[4] === "gn") {
      // pre/post-feast
      stycheras = stycheras.concat(psalm140menaionStycheras.slice(4, 7));
    } else if ("theotokion" in vespersTriodionData) {
      if (stycheras[stycheras.length - 1] === "g") {
        stycheras = stycheras
          .concat(["n"])
          .concat(vespersTriodionData["theotokion"]);
      } else if (stycheras[stycheras.length - 1] === "gn") {
        stycheras[stycheras.length - 1] = "g";
        stycheras = stycheras
          .concat(["n"])
          .concat(vespersTriodionData["theotokion"]);
      } else {
        stycheras = stycheras
          .concat(["gn"])
          .concat(vespersTriodionData["theotokion"]);
      }
    }

    stycheraScheme = Array(6).fill(1);
    numStycheras = 6;
    forceNumSticheras = 6;
  } else if (
    dayOfWeek > 0 &&
    dayOfWeek < 6 &&
    season === "Lent" &&
    dayData["class"] >= 11
  ) {
    // Annunciation on weekay of Lent
    stycheras = vespersTriodionData["ps140"].concat(psalm140menaionStycheras);
    // 3 triodion, 5 feast
    stycheraScheme = Array(3).fill(1).concat([2, 1, 1, 1]);
    numStycheras += numTriodionStycheras;
    forceNumSticheras = 8;
  } else if (
    season === "PostPentecost" &&
    dayOfWeek === 0 &&
    vespersTriodionData != undefined
  ) {
    // all saints of Rus
    stycheras = vespersOctoechosData["ps140"]
      .slice(0, 5)
      .concat(psalm140menaionStycheras);
    stycheraScheme = Array(4).fill(1).concat([2, 2, 2]);
    numStycheras = 4 + 3;
  } else if (dayOfWeek === 0 && vespersTriodionData != undefined) {
    // Sun in Triodion
    psalm140OctoechosStycheras = vespersOctoechosData["ps140"];

    if (dayData["class"] >= 8) {
      // with Poly
      if (numTriodionStycheras === 4) {
        let offset = 0;
        if (numSetsTriodionStycheras === 2) offset += 1;
        stycheras = psalm140OctoechosStycheras
          .slice(0, 4)
          .concat(vespersTriodionData["ps140"].slice(0, 5 + offset))
          .concat(psalm140menaionStycheras.slice(0, 4))
          .concat(vespersTriodionData["ps140"].slice(5 + offset, 8 + offset));
        stycheraScheme = Array(10).fill(1);
        numStycheras = 10;
      } else {
        // Sun triod, poly, !4 sticheras
        stycheraScheme = Array(3).fill(1).concat([2, 1]);
        numStycheras = 3 + numTriodionStycheras + 3;
        const fourth_element = psalm140menaionStycheras[5][0];
        if (
          fourth_element != "g" &&
          fourth_element != "gn" &&
          isNaN(parseInt(fourth_element))
        ) {
          // there are 4 stycheras in the first set of the saint
          stycheras = psalm140OctoechosStycheras
            .slice(0, 4)
            .concat(vespersTriodionData["ps140"].slice(0, 3))
            .concat(psalm140menaionStycheras.slice(0, 5))
            .concat(vespersTriodionData["ps140"].slice(3, 6));
          stycheraScheme = stycheraScheme.concat(Array(4).fill(1));
          numStycheras += 1;
        } else {
          stycheras = psalm140OctoechosStycheras
            .slice(0, 4)
            .concat(vespersTriodionData["ps140"].slice(0, 3))
            .concat(psalm140menaionStycheras.slice(0, 4))
            .concat(vespersTriodionData["ps140"].slice(3, 6));
          stycheraScheme = stycheraScheme.concat([2, 1, 1]);
        }
      }
    } else if (prePostFeast != "") {
      // Feb 1/post-feast of Theophany on Sun of Triodion
      if (
        numTriodionStycheras === 2 &&
        dayData["troparia"].length === 0 &&
        "postfeast" in dayData &&
        dayData["postfeast"] === "01//06" &&
        dayData["name"] === "" &&
        "day name" in dayData
      ) {
        stycheraScheme = Array(10).fill(1);
        stycheras = psalm140OctoechosStycheras
          .slice(0, 4)
          .concat(vespersTriodionData["ps140"].slice(0, 4))
          .concat(vespersTriodionData["ps140"].slice(5, 6))
          .concat(psalm140menaionStycheras);
        numStycheras = 10;
      } else if (numTriodionStycheras === 2) {
        stycheraScheme = Array(4)
          .fill(1)
          .concat([2, 1])
          .concat(Array(3).fill(1));
        numStycheras = 4 + numTriodionStycheras + 3;
        stycheras = psalm140OctoechosStycheras
          .slice(0, 5)
          .concat(vespersTriodionData["ps140"].slice(0, 3))
          .concat(psalm140menaionStycheras.slice(0, 4))
          .concat(vespersTriodionData["ps140"].slice(3, 6));
        stycheraScheme = stycheraScheme.concat([2, 1]);
      } else if (numTriodionStycheras === 4) {
        stycheraScheme = Array(10).fill(1);
        numStycheras = 3 + numTriodionStycheras + 3;
        stycheras = psalm140OctoechosStycheras
          .slice(0, 4)
          .concat(vespersTriodionData["ps140"].slice(0, 5))
          .concat(psalm140menaionStycheras.slice(0, 4))
          .concat(vespersTriodionData["ps140"].slice(5, 8));
        stycheraScheme = stycheraScheme.concat([2, 1]);
      }
    } else {
      // Sun of triod, no poly, no pre/post feast
      var repAtPs140 =
        vespersTriodionData["repeat at ps140"] ?? numTriodionStycheras;
      stycheras = psalm140OctoechosStycheras
        .slice(0, 11 - repAtPs140)
        .concat(vespersTriodionData["ps140"]);
      if (repAtPs140 === 3 && numTriodionStycheras === 2) {
        stycheraScheme = Array(7).fill(1).concat([2, 1]);
      } else if (repAtPs140 === 3 && numTriodionStycheras === 3) {
        stycheraScheme = Array(10).fill(1);
      } else if (repAtPs140 === 4 && numTriodionStycheras === 2) {
        stycheraScheme = Array(6).fill(1).concat([2, 2]);
      } else if (repAtPs140 === 4 && numTriodionStycheras === 3) {
        stycheraScheme = Array(6).fill(1).concat([2, 1, 1]);
      } else if (repAtPs140 === 4 && numTriodionStycheras === 4) {
        stycheraScheme = Array(10).fill(1);
      }
      numStycheras = 10 - repAtPs140 + numTriodionStycheras;
    }
    // triodion + polyeleos below
  } else if (dayOfWeek === 0 && dayData["class"] <= 11) {
    // Sunday without Lord's feast
    psalm140OctoechosStycheras = vespersOctoechosData["ps140"];
    if (prePostFeast != "" && dayData["class"] >= 8) {
      if (numStycheras === 6) {
        // 3 + 3 + 4
        // in the current data format, 0th stychera is tone
        stycheras = psalm140OctoechosStycheras
          .slice(0, 4)
          .concat(psalm140menaionStycheras);
        stycheraScheme = Array(6).fill(1).concat([2, 1, 1]);
        numStycheras = 9;
      } else if (numStycheras === 3) {
        // 4 + 3*2 - case of Jan 11 that has no postfeast stychera
        stycheras = psalm140OctoechosStycheras
          .slice(0, 5)
          .concat(psalm140menaionStycheras);
        stycheraScheme = Array(4).fill(1).concat([2, 2, 2]);
        numStycheras += 4;
      } else {
        stycheras = psalm140OctoechosStycheras
          .slice(0, 4)
          .concat(psalm140menaionStycheras);
        stycheraScheme = Array(10).fill(1);
        numStycheras = 10;
      }
    } else if (
      prePostFeast === "postfeast" &&
      dayData["postfeast"] == "01//06" &&
      "no_kathisma" in dayData
    ) {
      // Jan 7
      stycheras = psalm140OctoechosStycheras
        .slice(0, 4)
        .concat(psalm140menaionStycheras);
      // 3 + 4 + 3
      stycheraScheme = Array(3).fill(1).concat([2]).concat(Array(6).fill(1));
      numStycheras = 9;
    } else if (
      prePostFeast === "postfeast" &&
      dayData["postfeast"] == "08//15" &&
      "no_kathisma" in dayData
    ) {
      // Aug 16
      stycheras = psalm140OctoechosStycheras
        .slice(0, 4)
        .concat(psalm140menaionStycheras);
      // 3 + 3 + 4
      stycheraScheme = Array(6).fill(1).concat([2]).concat(Array(2).fill(1));
      numStycheras = 9;
    } else if (
      prePostFeast === "postfeast" &&
      "troparia" in dayData &&
      dayData["troparia"].length === 0 &&
      !("no_kathisma" in dayData)
    ) {
      // leave-taking on Sun
      stycheras = psalm140OctoechosStycheras
        .slice(0, 5)
        .concat(psalm140menaionStycheras);
      // 4 + 6
      stycheraScheme = Array(numStycheras).fill(Math.floor(6 / numStycheras));
      for (let i = 0; i < 6 % numStycheras; i++) stycheraScheme[i] += 1;
      numStycheras += 4;
      stycheraScheme = Array(4).fill(1).concat(stycheraScheme);
    } else if (
      prePostFeast === "forefeast" &&
      dayData[prePostFeast] === "09//14"
    ) {
      // Sep 13
      stycheras = psalm140OctoechosStycheras
        .slice(0, 5)
        .concat(psalm140menaionStycheras.slice(0, 4))
        .concat(vespersMenaionData["aposticha"].slice(0, 4))
        .concat(psalm140menaionStycheras.slice(8, 11));
      numStycheras = 10;
      stycheraScheme = Array(10).fill(1);
    } else if (
      "special_rubric" in dayData &&
      dayData["special_rubric"] === "earthquake"
    ) {
      // st Demetrius
      stycheras = psalm140OctoechosStycheras
        .slice(0, 4)
        .concat(vespersMenaionData["aposticha"].slice(0, 5))
        .concat(psalm140menaionStycheras.slice(0, 4))
        .concat(psalm140menaionStycheras.slice(8, 11));
      numStycheras = 9;
      stycheraScheme = Array(6).fill(1).concat([2, 1, 1]);
    } else if (dayData["class"] >= 8) {
      // polyeleos/vigil on Sunday
      // in the current data format, 0th stychera is tone
      if (
        specialSundayName === "forefathers" ||
        (specialSundayName === "six_councils" && dayData["class"] > 8)
      ) {
        psalm140OctoechosStycheras = psalm140OctoechosStycheras.slice(0, 4);
      } else {
        psalm140OctoechosStycheras = psalm140OctoechosStycheras.slice(0, 5);
      }
      // adding all the stycheas
      stycheras = psalm140OctoechosStycheras.concat(psalm140menaionStycheras);
      if (
        stycheras[stycheras.length - 3] === "gn" &&
        "TheotokosDismissal" in dayData &&
        dayData["class"] < 11
      ) {
        // small feasts of Mother of God (Dol. 346)
        stycheras[stycheras.length - 3] = "g";
      }
      if (numStycheras === 3) {
        stycheraScheme = Array(4).fill(1).concat([2, 2, 2]);
      } else if (numStycheras === 4) {
        stycheraScheme = Array(4).fill(1).concat([2, 2, 1, 1]);
      } else if (numStycheras === 5) {
        if ("specialDismissal" in dayData && numSetsMenaionStycheras === 2) {
          // Jan 1
          psalm140OctoechosStycheras.pop(); // to calculate total number
          stycheras.splice(4, 1); // remove last Sunday st.
          stycheraScheme = Array(3).fill(1).concat([2, 1, 2, 1, 1]);
        } else stycheraScheme = Array(4).fill(1).concat([2, 1, 1, 1, 1]);
      } else if (numStycheras === 10) {
        // Sep 1
        stycheras.splice(13, 5);
        numStycheras = 6;
        stycheraScheme = Array(10).fill(1);
      } else if (dayData["class"] === 11 && numStycheras === 8) {
        // Nativity of the BVM
        stycheras.splice(4 + 5, 2);
        numStycheras = 6;
        stycheraScheme = Array(10).fill(1);
      } else if (numStycheras === 7 && !specialSundayName) {
        // Dec 6 has 7 stichera. let's omit one from the first set
        stycheras.splice(4 + 5, 1);
        numStycheras = 6;
        stycheraScheme = Array(10).fill(1);
      } else if (numStycheras === 8) {
        // jan 30 has 8 stichera. let's omit one from each set
        stycheras.splice(9 + 5, 1);
        stycheras.splice(4 + 5, 1);
        numStycheras = 6;
        stycheraScheme = Array(10).fill(1);
      } else if (numStycheras >= 6) {
        stycheraScheme = Array(10).fill(1);
      }
      numStycheras += psalm140OctoechosStycheras.length - 1;
    } else if (specialSundayName === "forefathers") {
      if (numSetsMenaionStycheras === 3) {
        stycheras = psalm140OctoechosStycheras.slice(0, 4);
      } else {
        stycheras = psalm140OctoechosStycheras.slice(0, 7);
      }
      stycheras = stycheras.concat(psalm140menaionStycheras);
      stycheraScheme = Array(10).fill(1);
      numStycheras = 10;
    } else if (specialSundayName === "fathers") {
      if (numSetsMenaionStycheras === 1) {
        stycheras = psalm140OctoechosStycheras.slice(0, 7);
        stycheraScheme = Array(6).fill(1).concat([2, 1, 1]);
        numStycheras = 9;
      } else if ("label" in dayData && dayData["label"] === "24") {
        stycheras = [];
        stycheraScheme = [2, 2, 2, 2, 1, 1];
        numStycheras = 6;
      } else {
        stycheras = psalm140OctoechosStycheras.slice(0, 5);
        stycheraScheme = Array(10).fill(1);
        numStycheras = 10;
      }
      stycheras = stycheras.concat(psalm140menaionStycheras);
    } else if (specialSundayName === "after_nativity") {
      stycheras = psalm140OctoechosStycheras
        .slice(0, 4)
        .concat(psalm140menaionStycheras);
      stycheraScheme = Array(10).fill(1);
      numStycheras = 10;
    } else if (dayData["class"] === 6 || dayData["class"] === 7) {
      if (numStycheras === 3) {
        // in the current data format, 0th stychera is tone
        stycheras = psalm140OctoechosStycheras.slice(0, 7);
        // adding all the stycheas
        stycheras = stycheras.concat(psalm140menaionStycheras);
        stycheraScheme = Array(6).fill(1).concat([2, 1, 1]);
        numStycheras = 9;
      } else if (numStycheras === 4) {
        // in the current data format, 0th stychera is tone
        stycheras = psalm140OctoechosStycheras.slice(0, 5);
        // adding all the stycheas
        stycheras = stycheras.concat(psalm140menaionStycheras);
        stycheraScheme = Array(4).fill(1).concat([2, 2, 1, 1]);
        numStycheras = 8;
      } else if (numStycheras === 6) {
        // in the current data format, 0th stychera is tone
        stycheras = psalm140OctoechosStycheras.slice(0, 5);
        // adding all the stycheas
        stycheras = stycheras.concat(psalm140menaionStycheras);
        stycheraScheme = Array(10).fill(1);
        numStycheras = 10;
      }
    } else if (dayData["class"] === 5) {
      stycheras = psalm140OctoechosStycheras.slice(0, 5);
      // adding all the stycheas
      stycheras = stycheras.concat(psalm140menaionStycheras);
      stycheraScheme = Array(10).fill(1);
      numStycheras = 10;
    } else if (dayData["class"] === 4) {
      stycheras = psalm140OctoechosStycheras.slice(0, 8);
      // adding all the stycheas
      stycheras = stycheras.concat(psalm140menaionStycheras);
      stycheraScheme = Array(10).fill(1);
      numStycheras = 10;
    }
  } else if (
    !isGreatVespers &&
    (numSetsMenaionStycheras === 2 || dayData["class"] === 6)
  ) {
    // 2 saints or a 6-saint
    stycheras = psalm140menaionStycheras;
    if (numStycheras === 6) stycheraScheme = Array(6).fill(1);
    else if (numStycheras === 5) stycheraScheme = [2, 1, 1, 1, 1];
    else if (numStycheras === 4) {
      if (numSetsMenaionStycheras === 2) stycheraScheme = [2, 1, 2, 1];
      else stycheraScheme = [2, 2, 1, 1];
    } else if (numStycheras === 3) stycheraScheme = Array(3).fill(2);
    else if (numStycheras === 2) stycheraScheme = Array(2).fill(3);
  } else if (!isGreatVespers) {
    // one 4-saint
    if (numStycheras === 6) {
      // sometimes they have 6 sticheras (oct 14)
      stycheras = psalm140menaionStycheras;
    } else {
      psalm140OctoechosStycheras = vespersOctoechosData["ps140"];
      while (psalm140OctoechosStycheras.length < 4) {
        // there are sometimes less octoechos stychera (one is tone indication, so compare to 3)
        psalm140OctoechosStycheras.splice(1, 0, psalm140OctoechosStycheras[1]);
      }
      if (dayOfWeek === 6) {
        stycheras = psalm140menaionStycheras
          .slice(0, 4)
          .concat(psalm140OctoechosStycheras)
          .concat(psalm140menaionStycheras.slice(4));
      } else
        stycheras = psalm140OctoechosStycheras.concat(psalm140menaionStycheras);
      numStycheras = 6;
    }
    stycheraScheme = Array(numStycheras).fill(1);
  } else if (
    vespersTriodionData != undefined &&
    "ps140" in vespersTriodionData
  ) {
    // great vespers in triodion

    // find glory. we assume there is no "now"
    let iG = psalm140menaionStycheras.length - 1;
    while (iG > 0) {
      if (psalm140menaionStycheras[iG] === "g") break;
      iG -= 1;
    }
    stycheras = psalm140menaionStycheras
      .slice(0, 4)
      .concat(vespersTriodionData["ps140"].slice(0, 4))
      .concat(
        psalm140menaionStycheras.slice(iG, psalm140menaionStycheras.length),
      );
    stycheraScheme = Array(6).fill(1);
    numStycheras = 6;
    forceNumSticheras = 6;
  } else {
    // great vespers not on Sunday
    stycheras = psalm140menaionStycheras;
    if (
      "six stichera" in vespersMenaionData ||
      (season === "Forelent" && seasonWeek === 3 && dayData["class"] <= 8) // Dol 259
    ) {
      forceNumSticheras = 6;
      stycheraScheme = Array(numStycheras).fill(
        Math.floor(forceNumSticheras / numStycheras),
      );
      for (let i = 0; i < forceNumSticheras % numStycheras; i++)
        stycheraScheme[i] += 1;
    } else if (numStycheras === 2) stycheraScheme = Array(2).fill(4);
    else if (numStycheras === 3) stycheraScheme = [3, 3, 2];
    else if (numStycheras === 4) stycheraScheme = Array(4).fill(2);
    else if (numStycheras === 5) stycheraScheme = [2, 2, 2, 1, 1];
    else if (numStycheras === 6) {
      if (numSetsMenaionStycheras === 2 && prePostFeast === "") {
        stycheraScheme = [2, 1, 1, 2, 1, 1];
      } else if (numSetsMenaionStycheras === 2 && prePostFeast != "") {
        // the following is a workaround to avoid the repeated stychera between two psalms
        stycheras.splice(6, 0, stycheras[6]);
        numStycheras = 7;
        stycheraScheme = [1, 1, 1, 2, 1, 1, 1];
      } else {
        stycheraScheme = [2, 2, 1, 1, 1, 1];
      }
    } else if (numStycheras === 7) stycheraScheme = [1, 1, 1, 1, 2, 1, 1];
    else if (numStycheras === 10) {
      stycheraScheme = Array(10).fill(1);
      forceNumSticheras = 10;
    } // Sep 1
    else if (numStycheras > 7) stycheraScheme = Array(8).fill(1);
  }

  var i;
  var numVersesLeft;
  var currentPsalm;
  var nextPsalmList = [psalm116split];
  if (
    (!isGreatVespers && forceNumSticheras === undefined) ||
    forceNumSticheras === 6
  ) {
    i = 2; // start at 2nd verse of ps 129
    numVersesLeft = 6;
    currentPsalm = psalm129split;
  } else if (
    (dayOfWeek === 0 &&
      dayData["class"] < 12 &&
      forceNumSticheras === undefined) ||
    forceNumSticheras === 10
  ) {
    i = 9;
    numVersesLeft = 10;
    currentPsalm = psalm141split;
    nextPsalmList.splice(0, 0, psalm129split);
  } else if (forceNumSticheras > 10) {
    // These numbers all depend on 1) how the psalm is divided and 2) how to interpret the rubric.
    // I choose here to keep the 7 additional refrains, so the starting point of the verses is moved accordingly.
    // If a translation with a different division of psalms into verses is chosen, these numbers will need adjustment.
    numVersesLeft = forceNumSticheras;
    currentPsalm = psalm141split;
    i = 0;
    nextPsalmList.splice(0, 0, psalm129split);
  } else {
    i = 0;
    numVersesLeft = 8;
    currentPsalm = psalm129split;
  }
  // we'll be joining with no separator, so adding it to the verses with no stychera
  for (let j of Array(i).keys()) {
    currentPsalm[j] += "•";
  }
  if (i > 0) currentPsalm[i - 1] += "<br><br>";

  numStycheras = expandStycheraInPlace(stycheras, stycheraScheme, numStycheras);

  var ns = 0;
  var lastTone = -1;
  var theotokionWasAdded = false;
  var gloryWasAdded = false;
  for (let stychera of stycheras) {
    if (numVersesLeft === 2 && i > 1) {
      psalm140etc[5] = currentPsalm.join("");
      currentPsalm = nextPsalmList.shift();
      i = 0;
    } else if (numVersesLeft === 8 && i > 9) {
      psalm140etc[3] = currentPsalm.join("");
      currentPsalm = nextPsalmList.shift();
      i = 0;
    }

    if (!isNaN(parseInt(stychera[0]))) {
      // this is tone indication
      currentPsalm.splice(i, 0, `<div class="rubric">Tone ${stychera}</div>`);
      lastTone = stychera[0];
      i += 1;
      continue;
    }
    if (stychera in gloriaDict) {
      if (
        stychera === "n" &&
        ((dayOfWeek === 0 && dayData["class"] <= 10) ||
          (dayOfWeek === 6 &&
            dayData["class"] < 11 &&
            prePostFeast != "" &&
            dayData[prePostFeast] != "02//02") ||
          // july 31
          (dayOfWeek === 6 &&
            "crossDismissal" in dayData &&
            dayData["class"] < 7)) &&
        !(specialSundayName === "fathers" && prePostFeast != "") &&
        !(specialSundayName === "after_nativity" && "label" in dayData)
      ) {
        // do not add a festal theotokion if it is a Sunday
        // and not Lord's/Theotokos' feast
        var lastLine = currentPsalm[currentPsalm.length - 1];
        if (lastLine === "") {
          lastLine = currentPsalm[currentPsalm.length - 2];
          currentPsalm.pop();
        }
        // also remove tone indication if present
        if (lastLine.endsWith("div>")) {
          currentPsalm.pop();
        }
        break;
      }
      if (
        stychera === "gn" &&
        ((!gloryWasAdded &&
          dayOfWeek === 0 &&
          (prePostFeast != "" || dayData["class"] <= 10)) ||
          (dayOfWeek === 6 &&
            prePostFeast != "" &&
            !("special_prokimenon_index" in vespersMenaionData)))
      ) {
        // add festal theotokion as glory, if it is a Sunday
        stychera = "g";
      }
      if (gloryWasAdded) {
        // glory and now may have different tones.
        // this allows inserting a tone indication before "and now"
        i += 1;
        if (!currentPsalm[i]) currentPsalm[i] = "";
      }
      currentPsalm[i] += gloriaDict[stychera] + "<br><br>";
      if (stychera === "g" || stychera === "gn") gloryWasAdded = true;
      if (stychera === "n" || stychera === "gn") theotokionWasAdded = true;
      continue;
    }

    if (ns < numStycheras) {
      if (numVersesLeft > 0) {
        currentPsalm[i] =
          `${numVersesLeft}. <i>${currentPsalm[i]}</i><br><br>${stychera}<br><br>`;
      } else {
        currentPsalm[i] =
          `<i>${currentPsalm[i]}</i><br><br>${stychera}<br><br>`;
      }
      numVersesLeft -= 1;
      i += 1;
      ns += 1;
    } else {
      // glory, now
      currentPsalm[i] += `${stychera}<br><br>`;
    }
  }
  if (!theotokionWasAdded) {
    if (!gloryWasAdded) currentPsalm.push(`<i>${gloryAndNow}</i><br><br>`);
    else currentPsalm.push(`<i>${andNow}</i><br><br>`);
    var theotokiaData;
    if (
      (dayOfWeek != 0 && dayOfWeek != 6 && isGreatVespers) ||
      season === "EasterWeek"
    ) {
      theotokiaData = await getData(
        `${address}\\octoechos\\${lastTone}\\stychera_theotokia.json`,
      );
      currentPsalm.push(theotokiaData[0]);
    } else if (dayOfWeek === 0 || dayOfWeek === 6) {
      theotokiaData = await getData(
        `${address}\\octoechos\\${glas}\\stychera_theotokia.json`,
      );
      currentPsalm.splice(
        currentPsalm.length - 1,
        0,
        `<br><div class="rubric">Tone ${glas}</div>`,
      );
      currentPsalm.push(theotokiaData[0]);
    } else if (
      (dayOfWeek === 3 || dayOfWeek === 5) &&
      "stavrotheotokion" in vespersMenaionData
    ) {
      currentPsalm.push(vespersMenaionData["stavrotheotokion"]);
    } else if (
      !(dayOfWeek === 3 || dayOfWeek === 5) &&
      "theotokion" in vespersMenaionData
    ) {
      currentPsalm.push(vespersMenaionData["theotokion"]);
    } else {
      theotokiaData = await getData(
        `${address}\\octoechos\\${lastTone}\\stychera_theotokia.json`,
      );
      currentPsalm.push(theotokiaData[dayOfWeek]);
    }
  }

  psalm140etc[7] = currentPsalm.join("");

  psalm140etc.splice(
    1,
    0,
    `<div class="rubric">The following two verses are chanted in Tone ${stycheras[0][0]}</div>`,
  );
  document.getElementById("psalms").innerHTML = psalm140etc.join("");
}

function expandStycheraInPlace(stycheras, scheme, numStycheras) {
  let expanded = [];
  let ns = 0;
  let total = 0;

  for (let s of stycheras) {
    // tone → keep as is
    if (/^\d/.test(s)) {
      expanded.push(s);
      continue;
    }

    // gloria / special → keep as is
    if (Object.hasOwn(gloriaDict, s)) {
      expanded.push(s);
      continue;
    }

    // regular stychera → expand
    if (ns < numStycheras) {
      let count = scheme[ns];

      for (let i = 0; i < count; i++) {
        expanded.push(s);
      }

      ns++;
      total += count;
    } else {
      expanded.push(s);
    }
  }

  // mutate original array in place
  stycheras.length = 0;
  stycheras.push(...expanded);
  return total;
}

function makePrayers(prayersList, full, glas) {
  var instruction = document.querySelector(
    'input[name="prayersChoice"]:checked',
  )?.value;
  if (instruction === "hide") {
    document.getElementById("priestly_prayers").innerHTML = "";
    return "";
  } else if (full === "1")
    document.getElementById("priestly_prayers").innerHTML =
      prayersList.join("<br><br>") + "<br><br>";
  else
    document.getElementById("priestly_prayers").innerHTML =
      prayersList[glas - 1] + "<br><br>";
}

function makeSmallEktenia(priest, priestOrDeacon, ekteniaData) {
  // add small ektenia
  if (priest == "1") {
    document.getElementById("ektenia_small").innerHTML = makeEktenia(
      ekteniaData["small"],
      priestOrDeacon,
    );
  } else {
    document.getElementById("ektenia_small").innerHTML =
      `${LHM} <span class="redtext">(3)</span><br>${gloryAndNow}`;
  }
  document.getElementById("ektenia_small").innerHTML += "<br><br>";
}

async function makeKathisma(
  dayOfWeek,
  dayClass,
  mm,
  dd,
  season,
  seasonWeek,
  priest,
  priestOrDeacon,
  ekteniaData,
  omit_kathisma,
) {
  var instruction = document.querySelector(
    'input[name="kathismaChoice"]:checked',
  )?.value;

  if (instruction === "omit_kathisma") {
    document.getElementById("kathisma").innerHTML = "";
    document.getElementById("ektenia_small").innerHTML = "";
    return;
  }

  if (instruction === "verses" && !omit_kathisma) {
    var resp = await fetch(`${address}\\psalms\\1verses.txt`);
    var psalmData = await resp.text();
    document.getElementById("kathisma").innerHTML = `
        <div class="subhead">Verses of the 1st kathisma</div>
        ${psalmData}<br>
        ${tripleAlleluia.split("<br>")[1]}<br><br>`;
    makeSmallEktenia(priest, priestOrDeacon, ekteniaData);
    return;
  }

  // TODO: cancel kathisma if yesterday was a vigil
  // TODO: psalms instead of numbers

  // Dol. Typicon does not specify the order of kathismas, but in section on the lowest ranks of days, in a footnote,
  // he tells to take the order from the psalter.
  // The order here is from Psalter (Lviv, 1901) given at the web-page of the Liturgical Commission of UGCC.

  // there are long and short schemes.
  // in long one, there are 3 kathismas at Matins, and k 18 at weekday vespers
  // in short one, vespers kathisma is variable
  // The long one is used:
  // 1) [Sunday after leave-taking of Exaltation of the Cross, Dec 10] and
  // 2) [Jan 15, Saturday before the Sunday of Prodigal Son]
  // The short one is used the rest of the Year except Lent and Holy week
  // In Lent and Holy week, kathisma 18 is used too at vespers, except  5th week of Lent, when it's a different
  // schedule

  if (dayClass === 12 && dayOfWeek >= 2) {
    document.getElementById("kathisma").innerHTML =
      `<div class=\"rubric\">No kathisma on Lord's feasts.</div><br>`;
    return;
  }

  if (
    (mm === 3 && dd === 25 && dayOfWeek >= 2) ||
    (season === "HolyWeek" && dayOfWeek >= 5) ||
    season === "EasterWeek"
  ) {
    document.getElementById("kathisma").innerHTML =
      `<div class=\"rubric\">No kathisma today.</div><br>`;
    document.getElementById("kathismaSelector").innerHTML = "";
    return;
  }

  if (
    (dayOfWeek === 1 &&
      dayClass < 8 &&
      !(dayClass === 12 || (season === "Lent" && dayClass >= 8))) ||
    omit_kathisma
  ) {
    document.getElementById("kathisma").innerHTML =
      `<div class=\"rubric\">No kathisma on Sunday night and after vigil-ranked feasts.</div><br>`;
    document.getElementById("kathismaSelector").innerHTML = "";
    return;
  }

  var k;
  const isGreatVespers =
    dayClass >= 8 &&
    !(
      (season === "Lent" ||
        (season === "Forelent" && seasonWeek === 3 && dayClass === 8)) &&
      dayOfWeek > 1 &&
      dayOfWeek < 6
    );
  const long_scheme =
    season === "HolyWeek" ||
    season === "Lent" ||
    (season === "PostPentecost" &&
      (isBetweenDates(mm, dd, 9, 28, 12, 20) || // after the week after leave taking of Exaltation
        isBetweenDates(mm, dd, 1, 15, 3, 15) || // from jan 15 to a random date that is surely in Lent
        (isBetweenDates(mm, dd, 9, 22, 9, 27) && dd > dayOfWeek + 21))); // after Sun after leave-taking of Exaltation

  if (season === "Lent" && seasonWeek === 5) {
    // TODO this schedule should be adapted for when Annunciation/forefeast move the Canon
    if (dayOfWeek === 0) k = 1;
    else if (dayOfWeek === 2) k = 10;
    else if (dayOfWeek === 3) k = 19;
    else if (dayOfWeek === 4) k = 7;
    else if (dayOfWeek === 5) k = 12;
    else if (dayOfWeek === 6) k = 18;
  } else {
    if (dayOfWeek === 0 || isGreatVespers) k = 1;
    else if (dayOfWeek === 6 || long_scheme) k = 18;
    else if (dayOfWeek === 2) k = 6;
    else if (dayOfWeek === 3) k = 9;
    else if (dayOfWeek === 4) k = 12;
    else if (dayOfWeek === 5) k = 15;
  }

  const kathPsalmsToText = await kathismaToText(
    k,
    isGreatVespers,
    dayOfWeek,
    false,
  );
  if (isGreatVespers && dayOfWeek != 0) {
    document.getElementById("kathisma").innerHTML =
      `<div class="subhead">First stasis of Kathisma ${k}</div>${kathPsalmsToText}<br>`;
  } else {
    document.getElementById("kathisma").innerHTML =
      `<div class="subhead">Kathisma ${k}</div>${kathPsalmsToText}<br>`;
  }

  makeSmallEktenia(priest, priestOrDeacon, ekteniaData);
}

export function makeEktenia(ekteniaData, priestOrDeacon, key = false) {
  var ektenia = priestOrDeacon + " ";
  var num_petitions = ekteniaData.length - 2;

  for (const [index, petition] of ekteniaData.entries()) {
    if (
      !(key === "supplication" || key === "augmented") &&
      index < num_petitions
    )
      ektenia += `<b>${petition}</b><br>${LHM}<br><br>`;
    else if (key === "short") ektenia += `<b>${petition}</b><br>${LHM}<br><br>`;
    else if (key === "augmented" && index < num_petitions)
      ektenia += `<b>${petition}</b><br>${LHM} <span class="redtext">(3)</span><br><br>`;
    else if (key === "supplication" && index < 2)
      ektenia += `<b>${petition}</b><br>${LHM}<br><br>`;
    else if (index === num_petitions)
      ektenia += `<b>${petition}</b><br>${TYL}<br><br>`;
    else if (index === num_petitions + 1)
      ektenia += `<span class="redtext">${functionNames["priest"]} </span><b>${petition}</b><br>${amen}`;
    else if (key === "supplication")
      ektenia += `<b>${petition}</b><br>${GTL}<br><br>`;
  }
  return ektenia;
}

async function makePs103(great, isEasterWeek, priest) {
  var instruction = document.querySelector(
    'input[name="psalm103Choice"]:checked',
  )?.value;
  if (!great) instruction = "full";
  if (isEasterWeek) {
    const EasterData = await getData(
      `${address}\\triodion\\EasterWeek\\00_major.json`,
    );
    var roles;
    if (priest === "1")
      roles = [
        `<span class="redtext">${functionNames["priest"]}</span>`,
        `<span class="redtext">${functionNames["choir_present"]}</span>`,
      ];
    else
      roles = [
        `<span class="redtext">1:</span>`,
        `<span class="redtext">2:</span>`,
      ];
    const troparion = EasterData["troparion"];
    var res = `
             <div class="rubric">${EasterData["rubric_troparion"][priest]}</div>
            ${roles[0]} ${troparion.join(" ")}<br>
            ${roles[1]} ${troparion.join(" ")}<br>
            ${roles[0]} ${troparion[0]}<br>
            ${roles[1]} ${troparion[1]}<br><br>`;

    if (priest === "0")
      roles = [
        `<span class="redtext">v.</span>`,
        `<span class="redtext">${functionNames["choir_present"]}</span>`,
      ];
    var verses = EasterData["verses"];
    verses = verses.concat([glory, andNow]);
    for (let [i, verse] of verses.entries()) {
      res += `${roles[0]} ${verse}<br><br> ${roles[1]} ${troparion.join(" ")} <span class="redtext">(1 or 3)</span> <br><br>`;
    }
    res += `${roles[0]} ${troparion[0]}<br><br>
                ${roles[1]} ${troparion[1]}<br>`;

    document.getElementById("psalm103").innerHTML = res;
  } else if (instruction === "full") {
    var resp = await fetch(`${address}\\psalms\\103.txt`);
    var psalmData = await resp.text();
    document.getElementById("psalm103").innerHTML =
      `<div class="subhead">Psalm 103</div>${psalmData}<br>`;

    resp = await fetch(`${address}\\psalms\\103add.txt`);
    psalmData = await resp.text();
    document.getElementById("psalm103add").innerHTML =
      psalmData + "<br><br>" + tripleAlleluia + "<br>";
  } else {
    var resp = await fetch(`${address}\\psalms\\103verses.txt`);
    var psalmData = await resp.text();
    document.getElementById("psalm103").innerHTML =
      `<div class="subhead">Psalm 103 verses</div>${psalmData}`;
    document.getElementById("psalm103add").innerHTML = tripleAlleluia + "<br>";
  }
}
